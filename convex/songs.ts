import { v } from "convex/values";
import { mutation, query, internalMutation, internalAction } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

/**
 * Helper function to extract track info from URL
 * Attempts to parse artist and title from common URL formats
 */
function extractTrackFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);

    // YouTube URLs
    if (urlObj.hostname.includes("youtube.com") || urlObj.hostname.includes("youtu.be")) {
      const searchParams = urlObj.searchParams;
      const videoId = searchParams.get("v") || urlObj.pathname.slice(1);
      return videoId;
    }

    // Spotify URLs
    if (urlObj.hostname.includes("spotify.com")) {
      const pathParts = urlObj.pathname.split("/");
      const trackId = pathParts[pathParts.length - 1];
      return trackId;
    }

    return url;
  } catch {
    return url;
  }
}

/**
 * Parse track query to extract title and artist
 * Handles formats like "Song Title Artist Name" or "Artist - Song Title"
 */
function parseTrackQuery(query: string): { title: string; artist: string } {
  // Try to parse "Artist - Title" format
  if (query.includes(" - ")) {
    const parts = query.split(" - ");
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(" - ").trim(),
    };
  }

  // Try to parse "Title Artist" format (last word as artist)
  const words = query.trim().split(" ");
  if (words.length >= 2) {
    return {
      title: words.slice(0, -1).join(" "),
      artist: words[words.length - 1],
    };
  }

  // Fallback: use query as title
  return {
    title: query,
    artist: "Unknown Artist",
  };
}

/**
 * Process a song from a URL
 * Creates a song record and schedules background processing
 */
export const processSong = mutation({
  args: {
    url: v.string(),
  },
  returns: v.id("songs"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in to process songs");
    }

    // Extract track info from URL (basic parsing)
    const trackInfo = extractTrackFromUrl(args.url);

    // Create song record with processing status
    const songId = await ctx.db.insert("songs", {
      title: trackInfo || "Processing...",
      artist: "Loading...",
      originalUrl: args.url,
      duration: 0,
      status: "processing",
      createdBy: userId,
    });

    // Schedule background processing
    await ctx.scheduler.runAfter(0, internal.songs.processTrackData, {
      songId,
      trackQuery: trackInfo || args.url,
    });

    return songId;
  },
});

/**
 * Internal action to fetch and process track data from Spotify API + OpenAI
 */
export const processTrackData = internalAction({
  args: {
    songId: v.id("songs"),
    trackQuery: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Step 1: Try to fetch track data from Spotify API
    const spotifyResult = await ctx.runAction(internal.spotifyApi.fetchTrackData, {
      track: args.trackQuery,
    });

    let finalData;

    if (spotifyResult.success && spotifyResult.data.lyrics.length > 0) {
      // Spotify API provided data with lyrics - use it directly
      finalData = spotifyResult.data;
    } else if (spotifyResult.success) {
      // Spotify API provided metadata but no lyrics - use OpenAI to generate them
      const aiResult = await ctx.runAction(internal.openai.generateTimedLyrics, {
        title: spotifyResult.data.title,
        artist: spotifyResult.data.artist,
        duration: spotifyResult.data.duration,
      });

      if (!aiResult.success) {
        await ctx.runMutation(internal.songs.updateSongStatus, {
          songId: args.songId,
          status: "failed",
          error: `OpenAI failed: ${aiResult.error}`,
        });
        return null;
      }

      // Combine Spotify metadata with OpenAI lyrics
      finalData = {
        ...spotifyResult.data,
        lyrics: aiResult.data.lyrics,
      };
    } else {
      // Spotify API failed - try to extract info from query and use OpenAI
      const { title, artist } = parseTrackQuery(args.trackQuery);

      // Use estimated duration (3.5 minutes as default for popular songs)
      const estimatedDuration = 210;

      const aiResult = await ctx.runAction(internal.openai.generateTimedLyrics, {
        title,
        artist,
        duration: estimatedDuration,
      });

      if (!aiResult.success) {
        await ctx.runMutation(internal.songs.updateSongStatus, {
          songId: args.songId,
          status: "failed",
          error: `Both APIs failed. Spotify: ${spotifyResult.error}, OpenAI: ${aiResult.error}`,
        });
        return null;
      }

      finalData = {
        title,
        artist,
        duration: estimatedDuration,
        lyrics: aiResult.data.lyrics,
        audioUrl: undefined,
        videoUrl: undefined,
        instrumentalUrl: undefined,
      };
    }

    // Store the final processed data
    await ctx.runMutation(internal.songs.updateSongWithData, {
      songId: args.songId,
      data: finalData,
    });

    return null;
  },
});

/**
 * Internal mutation to update song with fetched data
 */
export const updateSongWithData = internalMutation({
  args: {
    songId: v.id("songs"),
    data: v.object({
      title: v.string(),
      artist: v.string(),
      duration: v.number(),
      lyrics: v.array(
        v.object({
          text: v.string(),
          startTime: v.number(),
          endTime: v.number(),
        })
      ),
      audioUrl: v.optional(v.string()),
      videoUrl: v.optional(v.string()),
      instrumentalUrl: v.optional(v.string()),
    }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const song = await ctx.db.get(args.songId);
    if (!song) {
      throw new Error("Song not found");
    }

    // Update song metadata
    await ctx.db.patch(args.songId, {
      title: args.data.title,
      artist: args.data.artist,
      duration: args.data.duration,
      instrumentalUrl: args.data.instrumentalUrl || args.data.audioUrl,
      videoUrl: args.data.videoUrl,
      status: "ready",
    });

    // Insert lyrics
    for (const lyric of args.data.lyrics) {
      await ctx.db.insert("lyrics", {
        songId: args.songId,
        text: lyric.text,
        startTime: lyric.startTime,
        endTime: lyric.endTime,
      });
    }

    return null;
  },
});

/**
 * Internal mutation to update song status (for failures)
 */
export const updateSongStatus = internalMutation({
  args: {
    songId: v.id("songs"),
    status: v.union(
      v.literal("processing"),
      v.literal("ready"),
      v.literal("failed")
    ),
    error: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const song = await ctx.db.get(args.songId);
    if (!song) {
      throw new Error("Song not found");
    }

    // Update with error info if provided
    if (args.error && args.status === "failed") {
      await ctx.db.patch(args.songId, {
        status: args.status,
        artist: args.error, // Store error in artist field temporarily for display
      });
    } else {
      await ctx.db.patch(args.songId, {
        status: args.status,
      });
    }

    return null;
  },
});

/**
 * Get a song with its lyrics
 */
export const getSong = query({
  args: { songId: v.id("songs") },
  returns: v.union(
    v.object({
      _id: v.id("songs"),
      _creationTime: v.number(),
      title: v.string(),
      artist: v.string(),
      originalUrl: v.string(),
      instrumentalUrl: v.optional(v.string()),
      videoUrl: v.optional(v.string()),
      duration: v.number(),
      status: v.union(
        v.literal("processing"),
        v.literal("ready"),
        v.literal("failed")
      ),
      createdBy: v.id("users"),
      lyrics: v.array(
        v.object({
          _id: v.id("lyrics"),
          _creationTime: v.number(),
          songId: v.id("songs"),
          text: v.string(),
          startTime: v.number(),
          endTime: v.number(),
          syllables: v.optional(
            v.array(
              v.object({
                text: v.string(),
                startTime: v.number(),
                endTime: v.number(),
              })
            )
          ),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const song = await ctx.db.get(args.songId);
    if (!song) {
      return null;
    }

    const lyrics = await ctx.db
      .query("lyrics")
      .withIndex("by_song", (q) => q.eq("songId", args.songId))
      .collect();

    return {
      ...song,
      lyrics: lyrics.sort((a, b) => a.startTime - b.startTime),
    };
  },
});

/**
 * Get all songs for the current user
 */
export const getUserSongs = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("songs"),
      _creationTime: v.number(),
      title: v.string(),
      artist: v.string(),
      originalUrl: v.string(),
      instrumentalUrl: v.optional(v.string()),
      videoUrl: v.optional(v.string()),
      duration: v.number(),
      status: v.union(
        v.literal("processing"),
        v.literal("ready"),
        v.literal("failed")
      ),
      createdBy: v.id("users"),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    return await ctx.db
      .query("songs")
      .withIndex("by_user", (q) => q.eq("createdBy", userId))
      .collect();
  },
});
