import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface SongLibraryProps {
  onSongSelect: (songId: Id<"songs">) => void;
}

export function SongLibrary({ onSongSelect }: SongLibraryProps) {
  const songs = useQuery(api.songs.getUserSongs) || [];

  if (songs.length === 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-[#1a1a1a] rounded-lg p-8 border border-gray-800 text-center">
          <div className="text-6xl mb-4">🎤</div>
          <h2 className="text-2xl font-bold text-white mb-2">No songs yet</h2>
          <p className="text-gray-400">
            Add your first song to start creating karaoke tracks!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold text-white mb-6 text-center">
        My Karaoke Library
      </h2>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {songs.map((song) => (
          <div
            key={song._id}
            onClick={() => onSongSelect(song._id)}
            className="bg-[#1a1a1a] rounded-lg p-6 border border-gray-800 hover:border-[#FF4081] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-[#FF4081] rounded-lg flex items-center justify-center">
                <span className="text-white text-xl">🎵</span>
              </div>
              <div className={`px-2 py-1 rounded text-xs font-medium ${
                song.status === "ready" 
                  ? "bg-green-900 text-green-300" 
                  : song.status === "processing"
                  ? "bg-yellow-900 text-yellow-300"
                  : "bg-red-900 text-red-300"
              }`}>
                {song.status}
              </div>
            </div>
            
            <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-[#FF4081] transition-colors">
              {song.title}
            </h3>
            <p className="text-gray-400 text-sm mb-2">{song.artist}</p>
            <p className="text-gray-500 text-xs">
              {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
