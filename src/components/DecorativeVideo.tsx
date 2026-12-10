import { useEffect, useRef, useState } from 'react';

type Props = { src: string; mobileSrc: string; poster: string; priority?: boolean; className?: string };

// Keep the original background on phones using a smaller encode of the same video.
export function DecorativeVideo({ src, mobileSrc, poster, priority = false, className = '' }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [eligible, setEligible] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [mobile, setMobile] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const smallScreen = window.matchMedia('(max-width: 767px)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const update = () => {
      setEligible(media.matches && !connection?.saveData);
      setMobile(smallScreen.matches);
    };
    const updateVisibility = () => setPageVisible(!document.hidden);
    update();
    updateVisibility();
    media.addEventListener('change', update);
    smallScreen.addEventListener('change', update);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      media.removeEventListener('change', update);
      smallScreen.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!eligible || !container.current || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setLoaded(true);
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [eligible]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (visible && eligible && pageVisible) void element.play().catch(() => {});
    else element.pause();
  }, [visible, eligible, loaded, pageVisible, mobile]);

  return (
    <div ref={container} aria-hidden="true" className={`bg-gradient-to-br from-[#1a1b3a] via-[#0a0518] to-[#1a1b3a] ${className}`}>
      <img src={poster} alt="" width="720" height="406" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" className="absolute inset-0 h-full w-full object-cover pointer-events-none" />
      {eligible && loaded && (
        <video ref={video} src={mobile ? mobileSrc : src} poster={poster} muted loop playsInline preload="none" className="relative h-full w-full object-cover pointer-events-none" />
      )}
    </div>
  );
}
