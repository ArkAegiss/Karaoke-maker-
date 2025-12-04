import { useState, useRef, useEffect } from "react";
import { PlaybackControls } from "./PlaybackControls";
import { LyricsDisplay } from "./LyricsDisplay";

interface Song {
  _id: string;
  title: string;
  artist: string;
  videoUrl?: string;
  instrumentalUrl?: string;
  duration: number;
  lyrics: Array<{
    text: string;
    startTime: number;
    endTime: number;
  }>;
}

interface KaraokePlayerProps {
  song: Song;
  onBack: () => void;
}

export function KaraokePlayer({ song, onBack }: KaraokePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(song.duration);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;

    const updateTime = () => {
      if (audio) {
        setCurrentTime(audio.currentTime);
      } else if (video) {
        setCurrentTime(video.currentTime);
      }
    };

    const updateDuration = () => {
      if (audio) {
        setDuration(audio.duration || song.duration);
      } else if (video) {
        setDuration(video.duration || song.duration);
      }
    };

    if (audio) {
      audio.addEventListener('timeupdate', updateTime);
      audio.addEventListener('loadedmetadata', updateDuration);
    }
    if (video) {
      video.addEventListener('timeupdate', updateTime);
      video.addEventListener('loadedmetadata', updateDuration);
    }

    return () => {
      if (audio) {
        audio.removeEventListener('timeupdate', updateTime);
        audio.removeEventListener('loadedmetadata', updateDuration);
      }
      if (video) {
        video.removeEventListener('timeupdate', updateTime);
        video.removeEventListener('loadedmetadata', updateDuration);
      }
    };
  }, [song.duration]);

  const handlePlayPause = () => {
    const video = videoRef.current;
    const audio = audioRef.current;
    
    if (isPlaying) {
      video?.pause();
      audio?.pause();
    } else {
      video?.play();
      audio?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (time: number) => {
    const video = videoRef.current;
    const audio = audioRef.current;
    
    if (video) video.currentTime = time;
    if (audio) audio.currentTime = time;
    setCurrentTime(time);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Library
        </button>
        
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">{song.title}</h1>
          <p className="text-gray-400">{song.artist}</p>
        </div>
        
        <div className="w-24"></div> {/* Spacer for centering */}
      </div>

      {/* Video/Audio Player */}
      <div className="bg-[#1a1a1a] rounded-lg overflow-hidden">
        {song.videoUrl ? (
          <video
            ref={videoRef}
            src={song.videoUrl}
            className="w-full aspect-video bg-black"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        ) : (
          <div className="w-full aspect-video bg-gradient-to-br from-[#FF4081] to-[#e91e63] flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl mb-4">🎤</div>
              <h2 className="text-2xl font-bold text-white">{song.title}</h2>
              <p className="text-white/80">{song.artist}</p>
            </div>
          </div>
        )}
        
        {song.instrumentalUrl && (
          <audio
            ref={audioRef}
            src={song.instrumentalUrl}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        )}
      </div>

      {/* Playback Controls */}
      <PlaybackControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        onPlayPause={handlePlayPause}
        onSeek={handleSeek}
      />

      {/* Lyrics Display */}
      <LyricsDisplay
        lyrics={song.lyrics}
        currentTime={currentTime}
      />
    </div>
  );
}
