"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";

/**
 * Generates timed lyrics using OpenAI based on song metadata
 * Takes scraped data and enhances it with AI-generated timing
 */
export const generateTimedLyrics = internalAction({
  args: {
    title: v.string(),
    artist: v.string(),
    duration: v.number(), // in seconds
    rawLyrics: v.optional(v.string()), // If we got lyrics from scraper
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return {
        success: false as const,
        error: "OpenAI API key not configured",
      };
    }

    try {
      const openai = new OpenAI({ apiKey });

      // Build prompt based on whether we have raw lyrics or need to generate them
      const prompt = args.rawLyrics
        ? buildLyricsTimingPrompt(args.title, args.artist, args.duration, args.rawLyrics)
        : buildFullLyricsPrompt(args.title, args.artist, args.duration);

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a music expert that generates perfectly timed karaoke lyrics. You always respond with valid JSON only, no additional text.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const content = response.choices[0].message.content;
      if (!content) {
        return {
          success: false as const,
          error: "No response from OpenAI",
        };
      }

      const parsed = JSON.parse(content);

      // Validate the response structure
      if (!parsed.lyrics || !Array.isArray(parsed.lyrics)) {
        return {
          success: false as const,
          error: "Invalid response format from OpenAI",
        };
      }

      return {
        success: true as const,
        data: {
          lyrics: parsed.lyrics.map((lyric: any) => ({
            text: lyric.text,
            startTime: parseFloat(lyric.startTime),
            endTime: parseFloat(lyric.endTime),
          })),
        },
      };
    } catch (error) {
      return {
        success: false as const,
        error: `OpenAI error: ${error}`,
      };
    }
  },
});

/**
 * Build prompt when we have raw lyrics and need timing
 */
function buildLyricsTimingPrompt(
  title: string,
  artist: string,
  duration: number,
  rawLyrics: string
): string {
  return `Generate timed karaoke lyrics for the song "${title}" by ${artist}.
The song duration is ${duration} seconds.

Here are the raw lyrics:
${rawLyrics}

Instructions:
1. Split the lyrics into individual lines appropriate for karaoke display
2. Assign realistic start and end times (in seconds) to each line
3. Distribute the timing naturally across the ${duration} second duration
4. Leave appropriate gaps between lines for instrumental breaks
5. First lyrics should typically start around 10-20 seconds in
6. Last lyrics should end before the song duration

Return a JSON object with this exact structure:
{
  "lyrics": [
    {
      "text": "First line of lyrics",
      "startTime": 15.5,
      "endTime": 18.0
    },
    {
      "text": "Second line of lyrics",
      "startTime": 18.5,
      "endTime": 21.0
    }
  ]
}`;
}

/**
 * Build prompt when we need to generate lyrics from scratch
 */
function buildFullLyricsPrompt(
  title: string,
  artist: string,
  duration: number
): string {
  return `Generate timed karaoke lyrics for the song "${title}" by ${artist}.
The song duration is ${duration} seconds.

Instructions:
1. Generate the accurate lyrics for this song
2. Split them into individual lines appropriate for karaoke display
3. Assign realistic start and end times (in seconds) to each line
4. Distribute the timing naturally across the ${duration} second duration
5. Leave appropriate gaps between lines for instrumental breaks
6. First lyrics should typically start around 10-20 seconds in
7. Last lyrics should end before the song duration

Return a JSON object with this exact structure:
{
  "lyrics": [
    {
      "text": "First line of lyrics",
      "startTime": 15.5,
      "endTime": 18.0
    },
    {
      "text": "Second line of lyrics",
      "startTime": 18.5,
      "endTime": 21.0
    }
  ]
}`;
}
