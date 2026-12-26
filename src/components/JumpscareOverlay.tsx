import { useEffect, useRef } from 'react';
import { JUMPSCARE_START_SEC, JUMPSCARE_VIDEO_URL } from '../house/gameConfig';

interface JumpscareOverlayProps {
  onDone: () => void;
}

export function JumpscareOverlay({ onDone }: JumpscareOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      const seekAndPlay = () => {
        try {
          v.currentTime = JUMPSCARE_START_SEC;
        } catch {
          // Ignore seek errors before metadata
        }
        v.play().catch(() => {
          // Fallback silently if autoplay blocked
        });
      };
      if (v.readyState >= 1) seekAndPlay();
      else v.addEventListener('loadedmetadata', seekAndPlay, { once: true });
    }
    const timer = window.setTimeout(() => {
      onDone();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black">
      <video
        ref={videoRef}
        src={JUMPSCARE_VIDEO_URL}
        playsInline
        autoPlay
        onEnded={onDone}
        className="h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={onDone}
        className="fixed right-4 bottom-4 rounded-lg border border-white/30 bg-black/65 px-3 py-1.5 text-xs font-bold text-white/80 hover:bg-black/90"
      >
        Bỏ qua
      </button>
    </div>
  );
}
