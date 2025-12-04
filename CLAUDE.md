# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a karaoke application built with Convex backend and React/Vite frontend. The app allows users to process songs from URLs, display synchronized lyrics, and play karaoke-style content with instrumental tracks and video backgrounds.

## Development Commands

### Running the Application
- `npm run dev` - Starts both frontend (Vite) and backend (Convex) development servers in parallel
- `npm run dev:frontend` - Runs only the Vite frontend server (opens browser automatically)
- `npm run dev:backend` - Runs only the Convex backend in development mode

### Building and Linting
- `npm run build` - Builds the production frontend bundle
- `npm run lint` - Type checks both Convex and frontend code, runs Convex dev once, and builds

## Architecture

### Backend (Convex)

**Authentication System:**
- Uses Convex Auth with two providers: Password and Anonymous
- Auth configuration split between `convex/auth.ts` and `convex/auth.config.ts`
- Auth routes are automatically added in `convex/http.ts` via `auth.addHttpRoutes(http)`
- The `convex/router.ts` file contains user-defined HTTP routes (separated to prevent LLM modification of auth routes)

**Data Schema (`convex/schema.ts`):**
- `songs` table: Stores song metadata with fields for title, artist, URLs (original, instrumental, video), duration, status (processing/ready/failed), and creator reference
  - Index: `by_user` on `createdBy` field
- `lyrics` table: Stores timed lyrics with song reference, text content, start/end times, and optional syllable-level timing
  - Index: `by_song` on `songId` field
- Auth tables are imported from `@convex-dev/auth/server`

**Core Functions (`convex/songs.ts`):**
- `processSong`: Mutation that takes a URL, creates song and lyrics records (currently uses mock data)
- `getSong`: Query that retrieves a song with its lyrics sorted by startTime
- `getUserSongs`: Query that returns all songs created by the current user
- All functions use `getAuthUserId()` for authentication checks

**Important Implementation Details:**
- Songs currently use mock data (Rick Astley lyrics) for processing
- Status field tracks processing state: "processing" → "ready" or "failed"
- Lyrics support optional syllable-level timing for advanced karaoke features
- The schema enforces user ownership tracking via `createdBy` field

### Frontend (React + Vite)

**Entry Point:**
- `src/main.tsx` wraps the app with `ConvexAuthProvider`
- Uses `VITE_CONVEX_URL` environment variable for backend connection

**Main App Structure (`src/App.tsx`):**
- Two-state layout: Authenticated shows KaraokeApp, Unauthenticated shows SignInForm
- Uses Convex's `<Authenticated>` and `<Unauthenticated>` components for conditional rendering
- Dark theme with pink (#FF4081) accent color

**Component Architecture:**
- `KaraokeApp.tsx`: Main container switching between song input and player modes
- `KaraokePlayer.tsx`: Full karaoke player with video/audio sync, lyrics display, playback controls
  - Manages dual media: video (if available) or gradient background, plus instrumental audio
  - Synchronizes playback between video and audio elements
- `LyricsDisplay.tsx`: Shows time-synchronized lyrics with highlighting
- `PlaybackControls.tsx`: Play/pause button and seekable progress bar
- `SongInput.tsx`: URL input form for processing new songs
- `SongLibrary.tsx`: Grid display of user's processed songs

**Media Synchronization:**
- `KaraokePlayer` uses refs for both `<video>` and `<audio>` elements
- Single time state synchronized across both media sources
- Event listeners on both elements update shared `currentTime` and `duration` states

**Path Alias:**
- `@/` maps to `./src` directory (configured in `vite.config.ts`)

**Styling:**
- Uses Tailwind CSS with dark theme (#121212 background, #1a1a1a surfaces)
- Components from `sonner` library for toast notifications
- Uses `clsx` and `tailwind-merge` for conditional styling

### Development Environment Integration

**Chef Integration:**
- Vite config includes a development-only plugin that injects Chef preview scripts
- This allows taking screenshots while developing on chef.convex.dev
- Plugin transforms `main.tsx` to add message listener for Chef preview requests

## Key Convex Guidelines

When working with Convex code in this project, follow these patterns:

**Function Syntax:**
Always use the new function syntax with args, returns, and handler:
```typescript
export const myFunction = query({
  args: { id: v.id("songs") },
  returns: v.object({ title: v.string() }),
  handler: async (ctx, args) => {
    // Implementation
  },
});
```

**Function References:**
- Use `api.*` for public functions (query, mutation, action)
- Use `internal.*` for internal functions (internalQuery, internalMutation, internalAction)
- File path determines reference: `convex/songs.ts` → `api.songs.functionName`

**Authentication:**
- Always use `getAuthUserId(ctx)` to get current user ID in Convex functions
- Check for null before proceeding with authenticated operations
- User IDs are typed as `Id<"users">`

**Indexes and Queries:**
- DO NOT use `.filter()` - always define indexes and use `.withIndex()`
- Index fields must be queried in the order they're defined
- Default order is ascending by `_creationTime`
- Use `.order("desc")` for reverse chronological ordering

**HTTP Routes:**
- User-defined routes go in `convex/router.ts` (NOT `convex/http.ts`)
- Auth routes are automatically added in `convex/http.ts`
- This separation prevents accidental modification of auth endpoints

**Schema Design:**
- System fields (`_id`, `_creationTime`) are automatically added
- Index names should describe all fields: "by_field1_and_field2"
- Use `v.optional()` for nullable fields
- Use `v.union(v.literal(...))` for enum-like fields (e.g., status)

## Current Limitations & Future Work

- Song processing uses mock data - needs integration with real music processing service
- Instrumental and video URLs currently point to placeholder content
- No actual lyrics extraction or timing generation implemented
- Syllable-level timing structure exists in schema but isn't populated
