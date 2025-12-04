import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  songs: defineTable({
    title: v.string(),
    artist: v.string(),
    originalUrl: v.string(),
    instrumentalUrl: v.optional(v.string()),
    videoUrl: v.optional(v.string()),
    duration: v.number(), // in seconds
    status: v.union(
      v.literal("processing"),
      v.literal("ready"),
      v.literal("failed")
    ),
    createdBy: v.id("users"),
  }).index("by_user", ["createdBy"]),

  lyrics: defineTable({
    songId: v.id("songs"),
    text: v.string(),
    startTime: v.number(), // in seconds
    endTime: v.number(), // in seconds
    syllables: v.optional(v.array(v.object({
      text: v.string(),
      startTime: v.number(),
      endTime: v.number(),
    }))),
  }).index("by_song", ["songId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
