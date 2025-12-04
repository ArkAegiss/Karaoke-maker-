import { useState } from "react";
import { SongInput } from "./SongInput";
import { KaraokePlayer } from "./KaraokePlayer";
import { SongLibrary } from "./SongLibrary";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

export function KaraokeApp() {
  const [currentSongId, setCurrentSongId] = useState<Id<"songs"> | null>(null);
  const [activeTab, setActiveTab] = useState<"input" | "library">("input");
  
  const currentSong = useQuery(
    api.songs.getSong,
    currentSongId ? { songId: currentSongId } : "skip"
  );

  if (currentSongId && currentSong) {
    return (
      <KaraokePlayer 
        song={currentSong} 
        onBack={() => setCurrentSongId(null)} 
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <div className="flex bg-[#1a1a1a] rounded-lg p-1">
          <button
            onClick={() => setActiveTab("input")}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              activeTab === "input"
                ? "bg-[#FF4081] text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Add Song
          </button>
          <button
            onClick={() => setActiveTab("library")}
            className={`px-6 py-2 rounded-md font-medium transition-colors ${
              activeTab === "library"
                ? "bg-[#FF4081] text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            My Songs
          </button>
        </div>
      </div>

      {activeTab === "input" ? (
        <SongInput onSongProcessed={setCurrentSongId} />
      ) : (
        <SongLibrary onSongSelect={setCurrentSongId} />
      )}
    </div>
  );
}
