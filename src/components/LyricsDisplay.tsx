import { useMemo } from "react";

interface Lyric {
  text: string;
  startTime: number;
  endTime: number;
}

interface LyricsDisplayProps {
  lyrics: Lyric[];
  currentTime: number;
}

export function LyricsDisplay({ lyrics, currentTime }: LyricsDisplayProps) {
  const { currentLyricIndex, nextLyricIndex } = useMemo(() => {
    let current = -1;
    let next = -1;

    for (let i = 0; i < lyrics.length; i++) {
      const lyric = lyrics[i];
      if (currentTime >= lyric.startTime && currentTime <= lyric.endTime) {
        current = i;
        next = i + 1 < lyrics.length ? i + 1 : -1;
        break;
      } else if (currentTime < lyric.startTime) {
        next = i;
        break;
      }
    }

    return { currentLyricIndex: current, nextLyricIndex: next };
  }, [lyrics, currentTime]);

  const getWordHighlight = (text: string, lyric: Lyric) => {
    const words = text.split(' ');
    
    if (currentTime < lyric.startTime || currentTime > lyric.endTime) {
      return words.map((word, index) => (
        <span
          key={index}
          className={`transition-colors duration-300 ${
            currentTime > lyric.endTime ? 'text-gray-600' : 'text-gray-400'
          }`}
        >
          {word}{index < words.length - 1 ? ' ' : ''}
        </span>
      ));
    }

    const lyricDuration = lyric.endTime - lyric.startTime;
    const elapsed = currentTime - lyric.startTime;
    const progress = elapsed / lyricDuration;
    const currentWordIndex = Math.floor(progress * words.length);

    return words.map((word, index) => {
      let className = 'transition-all duration-200 ';
      
      if (index < currentWordIndex) {
        className += 'text-[#FF4081] font-semibold';
      } else if (index === currentWordIndex) {
        className += 'text-[#FF4081] font-bold transform scale-110 animate-pulse';
      } else {
        className += 'text-gray-400';
      }

      return (
        <span
          key={index}
          className={className}
          style={{
            textShadow: index === currentWordIndex ? '0 0 10px #FF4081' : 'none',
            display: 'inline-block',
            transformOrigin: 'center'
          }}
        >
          {word}{index < words.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  if (lyrics.length === 0) {
    return (
      <div className="bg-[#1a1a1a] rounded-lg p-8 border border-gray-800 text-center">
        <div className="text-4xl mb-4">🎵</div>
        <p className="text-gray-400">No lyrics available for this song</p>
      </div>
    );
  }

  return (
    <div className="bg-[#1a1a1a] rounded-lg p-8 border border-gray-800">
      <h3 className="text-lg font-semibold text-white mb-6 text-center">Lyrics</h3>
      
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {lyrics.map((lyric, index) => {
          const isCurrent = index === currentLyricIndex;
          const isNext = index === nextLyricIndex;
          const isPast = currentTime > lyric.endTime;
          const isFuture = currentTime < lyric.startTime;

          return (
            <div
              key={index}
              className={`text-center transition-all duration-300 ${
                isCurrent
                  ? 'text-3xl font-bold transform scale-110'
                  : isNext
                  ? 'text-xl text-gray-300'
                  : isPast
                  ? 'text-lg text-gray-600'
                  : isFuture
                  ? 'text-lg text-gray-500'
                  : 'text-lg text-gray-400'
              }`}
              style={{
                textShadow: isCurrent ? '0 0 20px #FF4081, 0 0 40px #FF408150' : 'none'
              }}
            >
              {isCurrent ? (
                <div>
                  {getWordHighlight(lyric.text, lyric)}
                </div>
              ) : (
                <span className={isPast ? 'text-gray-600' : ''}>{lyric.text}</span>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Progress indicator */}
      <div className="mt-6 text-center text-sm text-gray-500">
        {currentLyricIndex >= 0 ? (
          `Line ${currentLyricIndex + 1} of ${lyrics.length}`
        ) : nextLyricIndex >= 0 ? (
          `Starting soon...`
        ) : (
          'Song complete'
        )}
      </div>
    </div>
  );
}
