import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { toast } from "sonner";

interface SongInputProps {
  onSongProcessed: (songId: Id<"songs">) => void;
}

export function SongInput({ onSongProcessed }: SongInputProps) {
  const [url, setUrl] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const processSong = useMutation(api.songs.processSong);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsProcessing(true);
    try {
      toast.info("Processing your song...", {
        description: "This may take a few moments while we separate the vocals and generate karaoke tracks."
      });
      
      const songId = await processSong({ url: url.trim() });
      
      toast.success("Song processed successfully!", {
        description: "Your karaoke track is ready to sing!"
      });
      
      onSongProcessed(songId);
      setUrl("");
    } catch (error) {
      toast.error("Failed to process song", {
        description: "Please check the URL and try again."
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-[#1a1a1a] rounded-lg p-8 border border-gray-800">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">
          Add a Song
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="song-url" className="block text-sm font-medium text-gray-300 mb-2">
              Song URL
            </label>
            <input
              id="song-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=... or https://spotify.com/..."
              className="w-full px-4 py-3 bg-[#2a2a2a] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-[#FF4081] focus:ring-1 focus:ring-[#FF4081] outline-none transition-colors"
              disabled={isProcessing}
            />
          </div>
          
          <button
            type="submit"
            disabled={!url.trim() || isProcessing}
            className="w-full px-6 py-3 bg-[#FF4081] text-white font-semibold rounded-lg hover:bg-[#e91e63] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Processing...
              </>
            ) : (
              "Create Karaoke Track"
            )}
          </button>
        </form>
        
        <div className="mt-6 p-4 bg-[#2a2a2a] rounded-lg">
          <h3 className="text-sm font-medium text-gray-300 mb-2">How it works:</h3>
          <ul className="text-sm text-gray-400 space-y-1">
            <li>• AI separates vocals from instrumental tracks</li>
            <li>• Lyrics are synchronized with the audio timeline</li>
            <li>• Karaoke video is generated with highlighted lyrics</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
