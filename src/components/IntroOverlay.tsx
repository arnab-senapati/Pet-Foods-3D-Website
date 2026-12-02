'use client';

import React, { useEffect, useRef, useState } from 'react';
import { INTRO_VIDEO_URL } from '@/data/recipes';

interface IntroOverlayProps {
  reducedMotion: boolean;
  onEnterHero: () => void;
}

export default function IntroOverlay({ reducedMotion, onEnterHero }: IntroOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<'video' | 'stamp' | 'done'>('video');
  const finishedRef = useRef(false);
  const stampStartedRef = useRef(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase('done');
    onEnterHero();
  };

  const triggerStamp = () => {
    if (finishedRef.current || stampStartedRef.current) return;
    stampStartedRef.current = true;
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // ignore pause errors
      }
    }
    setPhase('stamp');
    window.setTimeout(() => {
      finishIntro();
    }, 380 + 650);
  };

  useEffect(() => {
    if (reducedMotion) {
      finishIntro();
      return;
    }

    const vid = videoRef.current;
    let playbackStarted = false;

    const startPlayback = () => {
      if (!vid || playbackStarted || stampStartedRef.current || finishedRef.current) return;
      playbackStarted = true;
      try {
        vid.currentTime = 0.55;
      } catch {
        // ignore seek errors
      }
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          triggerStamp();
        });
      }
    };

    const onCanPlay = () => startPlayback();
    const onTimeUpdate = () => {
      if (vid && vid.currentTime >= 4.6) {
        triggerStamp();
      }
    };
    const onEnded = () => triggerStamp();
    const onError = () => triggerStamp();

    if (vid) {
      if (vid.readyState >= 3) {
        startPlayback();
      } else {
        vid.addEventListener('canplay', onCanPlay, { once: true });
      }
      vid.addEventListener('timeupdate', onTimeUpdate);
      vid.addEventListener('ended', onEnded);
      vid.addEventListener('error', onError);
    }

    const noStartTimer = window.setTimeout(() => {
      if (!playbackStarted || (vid && vid.paused && vid.currentTime <= 0.6)) {
        triggerStamp();
      }
    }, 3500);

    const failsafeTimer = window.setTimeout(() => {
      finishIntro();
    }, 9000);

    return () => {
      window.clearTimeout(noStartTimer);
      window.clearTimeout(failsafeTimer);
      if (vid) {
        vid.removeEventListener('canplay', onCanPlay);
        vid.removeEventListener('timeupdate', onTimeUpdate);
        vid.removeEventListener('ended', onEnded);
        vid.removeEventListener('error', onError);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      id="intro"
      className={phase === 'stamp' ? 'stamp-bg' : phase === 'done' ? 'stamp-bg done' : undefined}
      aria-hidden={phase === 'done'}
    >
      <video
        ref={videoRef}
        src={INTRO_VIDEO_URL}
        muted
        playsInline
        preload="auto"
      />
      {phase === 'video' && (
        <button
          id="skip-intro"
          type="button"
          onClick={finishIntro}
        >
          Skip intro
        </button>
      )}
      <div className="intro-stamp">
        <svg className="intro-stamp-mark" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="18" fill="#1d1a22" />
          <path
            fill="#f8f2ea"
            d="M18 17.5c3.6 0 6.6 3.3 6.6 6.1 0 2.3-2 3-3.6 3-1.3 0-2-.7-3-.7s-1.7.7-3 .7c-1.6 0-3.6-.7-3.6-3 0-2.8 3-6.1 6.6-6.1z M11 12.2a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M25 12.2a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M15.4 7.8a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z M20.6 7.8a2.3 2.9 0 1 1 0 5.8 2.3 2.9 0 0 1 0-5.8z"
          />
        </svg>
        <span className="intro-stamp-word">WOOFLE</span>
      </div>
    </div>
  );
}
