import React, { useRef, useEffect, useState } from 'react';

/**
 * VideoPlayer Component
 * Handles both HLS and standard MP4 video playback
 * Optimized for CloudFront CDN delivery
 */
const VideoPlayer = ({ src, poster, onEnded, onError }) => {
  const videoRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playbackStats, setPlaybackStats] = useState({
    buffered: 0,
    currentTime: 0,
    duration: 0,
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    setIsLoading(true);
    setError(null);

    // Check if HLS stream
    const isHLS = src.includes('.m3u8');

    if (isHLS && window.Hls && window.Hls.isSupported()) {
      // Use HLS.js for HLS streams
      const hls = new window.Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      });

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
      });

      hls.on(window.Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          setError('Failed to load HLS stream');
          onError?.(data);
        }
      });

      return () => {
        hls.destroy();
      };
    } else {
      // Standard MP4 playback (native browser support)
      video.src = src;
    }
  }, [src, onError]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedData = () => setIsLoading(false);
    const handleError = (e) => {
      setError('Failed to load video');
      setIsLoading(false);
      onError?.(e);
    };
    const handleTimeUpdate = () => {
      const buffered = video.buffered.length > 0 
        ? (video.buffered.end(video.buffered.length - 1) / video.duration) * 100 
        : 0;
      setPlaybackStats({
        buffered,
        currentTime: video.currentTime,
        duration: video.duration,
      });
    };
    const handleEnded = () => onEnded?.();

    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('error', handleError);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('error', handleError);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
    };
  }, [onEnded, onError]);

  if (!src) {
    return (
      <div className="relative w-full aspect-video bg-gradient-to-br from-aws-dark via-aws-squid to-aws-dark rounded-xl flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-mesh opacity-30"></div>
        <div className="relative z-10 text-center animate-fade-in">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-aws-orange to-stream-teal p-[2px]">
            <div className="w-full h-full rounded-full bg-aws-dark flex items-center justify-center">
              <svg className="w-12 h-12 text-aws-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-white/70 font-display text-lg">Select a video to start streaming</p>
          <p className="text-white/40 text-sm mt-2 font-mono">Powered by CloudFront CDN</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl group">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-aws-dark/90 z-10">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-aws-orange/30 border-t-aws-orange rounded-full animate-spin"></div>
            <p className="mt-4 text-white/70 font-mono text-sm">Loading stream...</p>
          </div>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-900/20 z-10">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="mt-4 text-red-300">{error}</p>
          </div>
        </div>
      )}

      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        controls
        poster={poster}
        playsInline
        preload="metadata"
      >
        Your browser does not support the video tag.
      </video>

      {/* Playback stats overlay (shown on hover) */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="flex items-center justify-between text-xs font-mono text-white/60">
          <span>CDN: CloudFront</span>
          <span>Buffered: {playbackStats.buffered.toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;

