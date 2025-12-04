"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";

/**
 * Fetches track data including lyrics with timing from Spotify Scraper API
 */
export const fetchTrackData = internalAction({
  args: {
    track: v.string(), // e.g., "Lego House Ed Sheeran"
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const apiKey = process.env.RAPIDAPI_KEY;
    const apiHost = process.env.RAPIDAPI_HOST;

    if (!apiKey || !apiHost) {
      return {
        success: false as const,
        error: "RapidAPI credentials not configured in environment variables",
      };
    }

    try {
      const encodedTrack = encodeURIComponent(args.track);
      const url = `https://${apiHost}/v1/track/download?track=${encodedTrack}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "x-rapidapi-key": apiKey,
          "x-rapidapi-host": apiHost,
        },
      });

      if (!response.ok) {
        return {
          success: false as const,
          error: `API request failed with status ${response.status}`,
        };
      }

      const json = await response.json();

      // Check if API returned an error
      if (json.status === false) {
        return {
          success: false as const,
          error: json.reason || json.message || "API request failed",
        };
      }

      // Parse the successful response
      // NOTE: Structure needs to be updated based on actual API response
      // when the API comes back online
      const trackData = parseSpotifyResponse(json);

      return {
        success: true as const,
        data: trackData,
      };
    } catch (error) {
      return {
        success: false as const,
        error: `Failed to fetch track data: ${error}`,
      };
    }
  },
});

/**
 * Parse the Spotify API response into our internal format
 * This function will need to be updated when we see the actual API response structure
 */
function parseSpotifyResponse(apiResponse: any): {
  title: string;
  artist: string;
  duration: number;
  lyrics: Array<{ text: string; startTime: number; endTime: number }>;
  audioUrl?: string;
  videoUrl?: string;
  instrumentalUrl?: string;
} {
  // TODO: Update this based on actual API response structure
  // For now, we'll handle a generic structure
  return {
    title: apiResponse.title || apiResponse.track?.name || "Unknown Title",
    artist: apiResponse.artist || apiResponse.track?.artist || "Unknown Artist",
    duration: apiResponse.duration || apiResponse.track?.duration || 0,
    lyrics: apiResponse.lyrics || apiResponse.syncedLyrics || [],
    audioUrl: apiResponse.audioUrl || apiResponse.downloadUrl,
    videoUrl: apiResponse.videoUrl,
    instrumentalUrl: apiResponse.instrumentalUrl || apiResponse.karaokeUrl,
  };
}
