import { Link } from 'react-router-dom';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Camera, X, Plus, Play, Pause, RotateCcw, RotateCw, Wifi, WifiOff, Trash2, ArrowLeft, CloudUpload, Video, Image as ImageIcon, Maximize2, Minimize2, Volume2, VolumeX, Sparkles, ArrowRight, Download } from 'lucide-react';
import videojs from 'video.js';
import 'video.js/dist/video-js.css';
import { galleryApi, getMediaUrl, invalidateCache } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { SkeletonGalleryGrid } from './SkeletonLoader';
import { EmptyState } from './EmptyState';
import { Toast } from './Toast';
import { galleryData } from '../../data/mockData';

const API_URL = import.meta.env.VITE_API_URL || '';
const _strip = new RegExp('[\\/]$');
const BASE = API_URL ? API_URL.replace(_strip, '') + '/api' : '/api';

function getToken() {
  if (typeof window === "undefined") return "";
  const candidates = [
    localStorage.getItem("va_token"),
    localStorage.getItem("token"),
    sessionStorage.getItem("va_token"),
    sessionStorage.getItem("token")
  ];
  return candidates.find(t => typeof t === "string" && t.split(".").length === 3) || candidates.find(Boolean) || "";
}


function isVideoUrl(url, mediaType) {
  if (mediaType === 'video') return true;
  if (!url) return false;
  const videoRx = new RegExp('\\.(mp4|webm|mov|avi|mkv|ogv|3gp|m4v)(\\?.*)?$', 'i');
  return videoRx.test(url);
}

/** Format file size: show KB for small files, MB for larger */
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ── Enlarged Photo Viewer — modal with next/prev + optional fullscreen ── */
function EnlargedPhotoViewer({ slides, index, open, onClose, onIndexChange }) {
  const { translateText } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const containerRef = useRef(null);
  const closeBtnRef = useRef(null);

  // Auto-focus close button when modal opens for a11y focus management
  useEffect(() => {
    if (open && closeBtnRef.current) {
      closeBtnRef.current.focus();
    }
  }, [open]);

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (!touchStart) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (diff > 50 && slides && index < slides.length - 1) {
      onIndexChange?.(index + 1);
    } else if (diff < -50 && slides && index > 0) {
      onIndexChange?.(index - 1);
    }
    setTouchStart(null);
  };

  const currentSlide = slides?.[index];

  // Reset error state when slide changes
  useEffect(() => { setImgError(false); }, [index]);

  // ESC to close, arrow keys to navigate
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && slides && index < slides.length - 1) onIndexChange?.(index + 1);
      if (e.key === 'ArrowLeft' && slides && index > 0) onIndexChange?.(index - 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, index, slides, onClose, onIndexChange]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) { /* fullscreen not supported */ }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  if (!open || !currentSlide) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo Viewer"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Top bar: caption, navigation, controls */}
      <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1 rounded-full bg-emerald-600/95 text-white text-xs font-bold shadow-xs flex items-center space-x-1.5 backdrop-blur-xs">
            <span>✓</span>
            <span>{translateText ? translateText("Approved") : "Approved"}</span>
          </span>
          {currentSlide.title && (
            <p className="text-white/80 text-sm font-medium truncate ml-1">{currentSlide.title}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-4">
          <span className="text-white/50 text-xs">{index + 1} / {slides.length}</span>
                    <button
            onClick={(e) => {
              e.stopPropagation();
              const a = document.createElement("a");
              a.href = getMediaUrl(currentSlide.src);
              a.download = "ashram-photo-" + (index + 1) + ".jpg";
              a.target = "_blank";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            }}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors cursor-pointer flex items-center space-x-1"
            title="Download Image"
            aria-label="Download Image"
          >
            <Download className="w-4 h-4" />
            <span className="text-xs hidden sm:inline">Save</span>
          </button>
          <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            ref={closeBtnRef}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors cursor-pointer focus:ring-2 focus:ring-orange-400"
            title="Close Photo Viewer"
            aria-label="Close Photo Viewer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation arrows */}
      {slides.length > 1 && (
        <>
          {index > 0 && (
            <button onClick={(e) => { e.stopPropagation(); onIndexChange?.(index - 1); }}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white/70 hover:text-white transition-colors cursor-pointer">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
          )}
          {index < slides.length - 1 && (
            <button onClick={(e) => { e.stopPropagation(); onIndexChange?.(index + 1); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white/70 hover:text-white transition-colors cursor-pointer">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          )}
        </>
      )}

      {/* Image container */}
      <div ref={containerRef} className="flex items-center justify-center max-w-5xl max-h-[80vh] w-full" onClick={(e) => e.stopPropagation()}>
        {imgError ? (
          <div className="flex flex-col items-center text-white/50 space-y-3">
            <ImageIcon className="w-12 h-12" />
            <p className="text-sm">Failed to load image</p>
            <p className="text-xs text-white/30 max-w-xs truncate">{currentSlide.src}</p>
          </div>
        ) : (
          <img loading="lazy" decoding="async"
            src={getMediaUrl(currentSlide.src)}
            alt={currentSlide.alt || ''}
            className="max-w-full max-h-[78vh] object-contain rounded-lg shadow-2xl"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </div>
  );
}

/* ── Advanced Responsive Video Player Modal with Low-Data & Hardware Acceleration ── */
function VideoPlayerModal({ url, poster, mediaItem, onClose }) {
  const { translateText } = useLanguage();
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  // Auto-detect slow connection (2G, 3G, slow-2g, saveData)
  const isSlowNetworkDetected = typeof navigator !== "undefined" && (
    navigator.connection?.saveData ||
    navigator.connection?.effectiveType === "2g" ||
    navigator.connection?.effectiveType === "3g" ||
    navigator.connection?.effectiveType === "slow-2g"
  );

  const [lowDataMode, setLowDataMode] = useState(() => {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem("va_video_low_data");
      if (saved !== null) return saved === "true";
    }
    return Boolean(isSlowNetworkDetected);
  });

  const toggleLowDataMode = () => {
    setLowDataMode(prev => {
      const next = !prev;
      try { localStorage.setItem("va_video_low_data", String(next)); } catch {}
      return next;
    });
  };

  const ytId = youtubeId(url);

  // Auto-hide controls overlay while playing
  const resetControlsTimer = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [isPlaying]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    resetControlsTimer();
  };

  const seekBy = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
    resetControlsTimer();
  };

  const handleSeekChange = (e) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const target = (parseFloat(e.target.value) / 100) * duration;
    video.currentTime = target;
    setCurrentTime(target);
    resetControlsTimer();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
    resetControlsTimer();
  };

  const handleVolumeChange = (e) => {
    const video = videoRef.current;
    if (!video) return;
    const val = parseFloat(e.target.value);
    video.volume = val;
    setVolume(val);
    video.muted = val === 0;
    setIsMuted(val === 0);
    resetControlsTimer();
  };

  const cyclePlaybackRate = () => {
    const rates = [0.75, 1, 1.25, 1.5];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    if (videoRef.current) videoRef.current.playbackRate = nextRate;
    setPlaybackRate(nextRate);
    resetControlsTimer();
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
    resetControlsTimer();
  };

  // Keyboard navigation & playback controls
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekBy(5);
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isPlaying, isMuted, isFullscreen, onClose]);

  // Video progress & buffer tracking
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) {
        setBufferedEnd(video.buffered.end(video.buffered.length - 1));
      }
    };

    const onLoadedMetadata = () => {
      setDuration(video.duration || 0);
      if (video.buffered.length > 0) {
        setBufferedEnd(video.buffered.end(video.buffered.length - 1));
      }
    };

    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => { setIsBuffering(false); setIsPlaying(true); };
    const onPause = () => { setIsPlaying(false); setShowControls(true); };
    const onEnded = () => { setIsPlaying(false); setShowControls(true); };

    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);

    return () => {
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
    };
  }, [url]);

  const formatTime = (sec) => {
    if (!sec || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const bufferPercent = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div 
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6"
      onClick={onClose}
    >
      <div 
        ref={containerRef}
        className="w-full max-w-4xl bg-gray-950 rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-3 bg-gray-900/95 border-b border-gray-800 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-full bg-emerald-600/90 text-white text-[11px] font-bold shadow-xs flex items-center space-x-1 shrink-0">
              <span>✓</span>
              <span>{translateText ? translateText("Approved") : "Approved"}</span>
            </span>
            {mediaItem?.caption && (
              <span className="text-white/90 font-medium truncate max-w-[200px] sm:max-w-md">
                {translateText ? translateText(mediaItem.caption) : mediaItem.caption}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Low Data Mode Toggle */}
            <button
              type="button"
              onClick={toggleLowDataMode}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer ${
                lowDataMode
                  ? "bg-amber-500/25 text-amber-300 border border-amber-500/50 shadow-xs"
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
              title="Toggle low-data connection optimization"
            >
              {lowDataMode ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
              <span>{translateText ? translateText(lowDataMode ? "Low Data Mode" : "Standard") : (lowDataMode ? "Low Data Mode" : "Standard")}</span>
            </button>

            {/* Save / Download Video */}
            <a
              href={url}
              download="ashram-video.mp4"
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer flex items-center space-x-1"
              title="Save Video"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px] font-semibold">{translateText ? translateText("Save Video") : "Save Video"}</span>
            </a>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
              title="Close Video"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Video Canvas */}
        {ytId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
            title="Video player"
            className="w-full"
            style={{ aspectRatio: "16/9", border: 0 }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div 
            className="relative w-full bg-black flex items-center justify-center overflow-hidden select-none group"
            style={{ minHeight: "280px", maxHeight: "75vh" }}
            onMouseMove={resetControlsTimer}
            onClick={togglePlay}
          >
            <video
              ref={videoRef}
              src={url}
              poster={poster}
              playsInline
              preload={lowDataMode ? "metadata" : "auto"}
              className="max-h-[75vh] w-auto max-w-full mx-auto object-contain cursor-pointer"
            />

            {/* Buffering Indicator for Slow Connections */}
            {isBuffering && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xs pointer-events-none">
                <div className="w-12 h-12 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
                <span className="mt-3 px-3 py-1 bg-black/80 rounded-full text-xs font-semibold text-white/95">
                  {translateText ? translateText("Buffering video...") : "Buffering video..."}
                </span>
              </div>
            )}

            {/* Large Center Play Button Overlay */}
            {!isPlaying && !isBuffering && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/30 pointer-events-none">
                <div className="w-16 h-16 rounded-full bg-orange-500/90 text-white flex items-center justify-center shadow-2xl transition-transform transform scale-100 group-hover:scale-110">
                  <Play className="w-8 h-8 fill-white ml-1" />
                </div>
              </div>
            )}

            {/* Modern Control Bar Overlay */}
            <div 
              className={`absolute bottom-0 inset-x-0 z-20 p-3 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 ${
                showControls ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Scrub / Progress Bar with Buffered Track */}
              <div className="relative w-full h-2.5 mb-3 bg-white/20 rounded-full overflow-hidden cursor-pointer group/bar">
                {/* Buffered Track for Low Data / Slow Internet */}
                <div 
                  className="absolute inset-y-0 left-0 bg-white/40 transition-all duration-150"
                  style={{ width: `${bufferPercent}%` }}
                  title={`Buffered: ${bufferPercent.toFixed(0)}%`}
                />
                {/* Played Track */}
                <div 
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-orange-500 to-amber-500"
                  style={{ width: `${progressPercent}%` }}
                />
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.1"
                  value={progressPercent}
                  onChange={handleSeekChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between text-white text-xs">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  {/* Play/Pause Button */}
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer transition-colors"
                    title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
                  </button>

                  {/* 10s Rewind */}
                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors flex items-center space-x-0.5 text-[10px] font-bold"
                    title="Rewind 10s"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">10s</span>
                  </button>

                  {/* 10s Forward */}
                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors flex items-center space-x-0.5 text-[10px] font-bold"
                    title="Forward 10s"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">10s</span>
                  </button>

                  {/* Time Label */}
                  <span className="text-[11px] font-mono text-white/90">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center space-x-2 sm:space-x-3">
                  {/* Volume Controls */}
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                      title={isMuted ? "Unmute (M)" : "Mute (M)"}
                    >
                      {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-12 sm:w-16 h-1 bg-white/30 rounded-lg accent-orange-500 cursor-pointer hidden xs:inline-block"
                    />
                  </div>

                  {/* Playback Speed */}
                  <button
                    type="button"
                    onClick={cyclePlaybackRate}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold font-mono cursor-pointer"
                    title="Playback Speed"
                  >
                    {playbackRate}x
                  </button>

                  {/* Fullscreen Toggle */}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title="Toggle Fullscreen (F)"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* Guess MIME type from URL extension */
export function youtubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}

function guessType(url) {
  if (/\.m3u8/i.test(url)) return 'application/x-mpegURL'; // HLS — video.js built-in http-streaming
  if (/\.webm/i.test(url)) return 'video/webm';
  if (/\.ogv|\.ogg/i.test(url)) return 'video/ogg';
  return 'video/mp4';
}

/* ── Album-focused view: photo viewer + video player + in-album filter ───── */
export function AlbumView({ album, onBack, isAdmin, onRefresh, entryTab, allAlbums = [], onSelectAlbum }) {
  const { t, translateText } = useLanguage();
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'info') => setToast({ message, type });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [caption, setCaption] = useState('');
  const [deletingMedia, setDeletingMedia] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [albumFilter, setAlbumFilter] = useState(entryTab && entryTab !== 'all' ? entryTab : 'all');
  const [viewerOpen, setViewerOpen] = useState(false);
  const [videoModalPoster, setVideoModalPoster] = useState(null);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [videoModalUrl, setVideoModalUrl] = useState(null);
  const [videoModalItem, setVideoModalItem] = useState(null);
  const token = getToken();

  // Local media state for INSTANT 0-second UI reflection upon upload or deletion
  const [localMedia, setLocalMedia] = useState(album.subPhotos || []);
  useEffect(() => {
    if (album?.subPhotos) {
      setLocalMedia(prev => {
        const serverUrls = new Set(album.subPhotos.map(m => m.url));
        const serverIds = new Set(album.subPhotos.map(m => String(m.id)));
        const retained = prev.filter(m => m.isLocalOptimistic && !serverIds.has(String(m.id)) && !serverUrls.has(m.url));
        return [...retained, ...album.subPhotos];
      });
    }
  }, [album.subPhotos, album.id]);

  // Live multi-tab and backend synchronization
  useEffect(() => {
    const handleSync = () => { if (onRefresh) onRefresh(); };
    window.addEventListener('gallery_updated', handleSync);
    window.addEventListener('cache_updated', handleSync);
    const handleStorage = (e) => {
      if (e.key === 'va_gallery_sync_ts') {
        if (onRefresh) onRefresh();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('gallery_updated', handleSync);
      window.removeEventListener('cache_updated', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [onRefresh]);

  // Target folder confirmation state
  const [pendingUploadFiles, setPendingUploadFiles] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState(album.rawId || album.id || '1');
  const [selectedFolderTitle, setSelectedFolderTitle] = useState(album.title || '');
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [isCreatingNewAlbum, setIsCreatingNewAlbum] = useState(false);
  const [newAlbumData, setNewAlbumData] = useState({
    title: "",
    category: "Daily Life",
    date: "",
    description: ""
  });

  useEffect(() => {
    setSelectedFolderId(album.rawId || album.id || '1');
    setSelectedFolderTitle(album.title || '');
  }, [album]);

  const executeUpload = useCallback(async (filesToUpload, folderId, folderTitle) => {
    if (!filesToUpload.length || !isAdmin) return;
    setUploading(true);
    let anyError = null;

    let targetId = folderId || album.rawId || album.id || '1';
    let targetTitle = folderTitle || album.title || '';

    if (isCreatingNewAlbum && newAlbumData.title.trim()) {
      try {
        const createdRes = await galleryApi.createAlbum({
          title: newAlbumData.title.trim(),
          category: newAlbumData.category || "Daily Life",
          date_label: newAlbumData.date || "",
          description: newAlbumData.description || ""
        });
        if (createdRes?.album) {
          targetId = createdRes.album.id;
          targetTitle = createdRes.album.title;
          try {
            const deleted = JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]");
            const filtered = deleted.filter(x => String(x).toLowerCase() !== String(targetTitle).toLowerCase());
            localStorage.setItem("va_deleted_album_ids", JSON.stringify(filtered));
          } catch {}
          invalidateCache("/gallery");
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("gallery_updated"));
            localStorage.setItem("va_gallery_sync_ts", Date.now().toString());
          }
        }
      } catch (cErr) {
        console.error("Failed to pre-create album:", cErr);
      }
    }

    for (const file of filesToUpload) {
      const fd = new FormData();
      fd.append('file', file);
      if (caption.trim()) fd.append('caption', caption.trim());
      fd.append('album_title', targetTitle);
      fd.append('category', album.category || 'Ashram Life');
      fd.append('date', album.date || '');
      fd.append('description', album.description || '');
      try {
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.withCredentials = true;
          xhr.open('POST', `${BASE}/gallery/album/${targetId}/upload`);
          if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
          const csrf = typeof document !== 'undefined' ? document.cookie.match(/(^|;\s*)_ashram_csrf=([^;]*)/)?.[3] : null;
          if (csrf) xhr.setRequestHeader('X-CSRF-Token', decodeURIComponent(csrf));
          const sessionTk = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('_ashram_session_token') : null;
          if (sessionTk) xhr.setRequestHeader('X-Session-Token', sessionTk);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round((e.loaded / e.total) * 100);
              setUploadProgress(p => ({ ...p, [file.name]: pct }));
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("media_upload_progress", {
                  detail: { percent: pct, loaded: e.loaded, total: e.total, filename: file.name, fileIndex: filesToUpload.indexOf(file) + 1, totalFiles: filesToUpload.length }
                }));
              }
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const resp = JSON.parse(xhr.responseText);
                if (resp?.media) {
                  const m = resp.media;
                  const newItem = {
                    id: m.id,
                    url: getMediaUrl(m.url),
                    thumbnail: m.thumbnail_url ? getMediaUrl(m.thumbnail_url) : null,
                    caption: m.caption || file.name,
                    mediaType: m.media_type || (isVideoUrl(m.url) ? 'video' : 'image'),
                    is_cover: m.is_cover || 0,
                    status: m.status || 'ready',
                    isLocalOptimistic: true
                  };
                  // Instantly show in gallery grid in 0 milliseconds
                  setLocalMedia(prev => [newItem, ...prev]);
                }
              } catch (parseErr) {}
              resolve();
            } else {
              let msg = 'Upload failed';
              try { msg = JSON.parse(xhr.responseText).error || msg; } catch {}
              reject(new Error(msg));
            }
          };
          xhr.onerror = () => reject(new Error('Network error during upload'));
          xhr.send(fd);
        });
      } catch (err) {
        console.error('Upload failed:', file.name, err);
        anyError = err.message;
      }
      setUploadProgress(p => ({ ...p, [file.name]: 100 }));
    }
    setUploading(false);
    setUploadProgress({});
    setCaption('');
    setPendingUploadFiles([]);
    setShowFolderModal(false);

    if (anyError) {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("media_upload_error", { detail: { error: anyError } }));
      showToast(anyError, 'error');
    } else {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("media_upload_complete", { detail: { count: filesToUpload.length } }));
      showToast(`Media added successfully to "${targetTitle}"!`, 'success');
    }
    onRefresh?.();
  }, [album, isAdmin, token, caption, onRefresh, isCreatingNewAlbum, newAlbumData]);

  const handleFilesDropped = (droppedFiles) => {
    if (!droppedFiles || !droppedFiles.length) return;
    setPendingUploadFiles(droppedFiles);
    setShowFolderModal(true);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFilesDropped,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.tiff', '.heic', '.heif', '.raw'],
      'video/*': ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.3gp', '.m4v', '.ogv'],
    },
    maxSize: 100 * 1024 * 1024,
    multiple: true,
    disabled: uploading || !isAdmin,
  });

  const handleUrlSubmit = async (e) => {
    e.preventDefault();
    if (!urlValue.trim()) return;
    setUrlLoading(true);
    try {
      await galleryApi.addMediaByUrl(album.rawId || album.id || '1', urlValue.trim(), caption.trim(), '', album.title);
      setUrlValue(''); setCaption('');
      showToast('Media added successfully!', 'success');
      onRefresh();
    } catch (err) { showToast(err.message || 'Failed to add by URL', 'error'); }
    finally { setUrlLoading(false); }
  };

  const handleDelete = async (mediaId, mediaUrl) => {
    if (!window.confirm('Delete this media permanently?')) return;

    // 1. Instant 0ms optimistic removal from UI
    setLocalMedia(prev => prev.filter(m => m.id !== mediaId && (!mediaUrl || m.url !== mediaUrl)));

    // 2. Persist deleted identifiers to localStorage so re-render/refresh never brings it back
    try {
      const stored = JSON.parse(localStorage.getItem('va_deleted_media_ids') || '[]');
      if (!stored.includes(mediaId)) stored.push(mediaId);
      if (mediaUrl && !stored.includes(mediaUrl)) stored.push(mediaUrl);
      localStorage.setItem('va_deleted_media_ids', JSON.stringify(stored));
    } catch {}

    setDeletingMedia(mediaId);
    showToast('Media deleted successfully.', 'success');

    // 3. Background server deletion
    try {
      await galleryApi.deleteMedia(mediaId, { url: mediaUrl });
      onRefresh?.();
    } catch (e) {
      const msg = (e.message || '').toLowerCase();
      // If server returned 404/not found, it means it is already deleted — do not show error
      if (!msg.includes('not found') && !msg.includes('404')) {
        console.warn('[Gallery Delete Notice]:', e.message);
      }
    } finally {
      setDeletingMedia(null);
    }
  };

  const handleSetCover = async (mediaId) => {
    try { await galleryApi.setCover(mediaId); onRefresh(); } catch (e) { showToast(e.message, 'error'); }
  };

  const allMedia = [...localMedia].sort((a, b) => {
    if ((b.is_cover ? 1 : 0) !== (a.is_cover ? 1 : 0)) {
      return (b.is_cover ? 1 : 0) - (a.is_cover ? 1 : 0);
    }
    const ordA = a.display_order !== undefined && a.display_order !== null ? a.display_order : 999999;
    const ordB = b.display_order !== undefined && b.display_order !== null ? b.display_order : 999999;
    if (ordA !== ordB) return ordA - ordB;
    return (b.id || 0) - (a.id || 0);
  });
  const needsMoreBand = allMedia.length < 3;
  const filteredMedia = allMedia.filter(m => {
    if (albumFilter === 'photos') return !isVideoUrl(m.url, m.mediaType);
    if (albumFilter === 'videos') return isVideoUrl(m.url, m.mediaType);
    return true;
  });

  const photoSlides = filteredMedia
    .filter(m => !isVideoUrl(m.url, m.mediaType))
    .map((m, idx) => ({
      src: m.url,
      alt: translateText ? translateText(m.caption || '') : (m.caption || ''),
      title: translateText ? translateText(m.caption || '') : (m.caption || ''),
      mediaNumber: m.media_number || (100000 + (m.id || idx + 1)),
      displayOrder: m.display_order || (idx + 1)
    }));

  const handlePhotoClick = (mediaItem) => {
    let idx = photoSlides.findIndex(s => s.src === mediaItem.url || s.src === getMediaUrl(mediaItem.url));
    if (idx < 0) idx = 0;
    setViewerIndex(idx);
    setViewerOpen(true);
  };

  const handleVideoClick = (mediaItem) => {
    setVideoModalPoster(mediaItem.thumbnail || null);
    setVideoModalUrl(mediaItem.url);
    setVideoModalItem(mediaItem);
  };

  const mediaCounts = {
    photos: allMedia.filter(m => !isVideoUrl(m.url, m.mediaType)).length,
    videos: allMedia.filter(m => isVideoUrl(m.url, m.mediaType)).length,
  };

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <button onClick={onBack} className="flex items-center space-x-1.5 text-sm text-gray-500 hover:text-orange-600 mb-4 cursor-pointer transition-colors">
          <ArrowLeft className="w-4 h-4" /><span>{translateText ? translateText("Back to Gallery") : "Back to Gallery"}</span>
        </button>

        <div className="flex items-start space-x-4 mb-5">
          {album.coverPhoto ? (
            <img loading="lazy" decoding="async" src={album.coverPhoto} alt="" className="w-16 h-16 rounded-2xl object-cover border border-gray-200 shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0">
              <ImageIcon className="w-7 h-7 text-orange-300" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 flex-wrap">
              <h1 className="text-2xl font-extrabold text-gray-900">{translateText ? translateText(album.title) : album.title}</h1>
              <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-bold uppercase">{translateText ? translateText(album.category) : album.category}</span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{translateText ? translateText(album.date) : album.date}{album.description ? ` · ${translateText ? translateText(album.description) : album.description}` : ''}</p>
            <p className="text-xs text-gray-400">{allMedia.length} {translateText ? translateText("files") : "files"} ({mediaCounts.photos} {translateText ? translateText("photos") : "photos"}, {mediaCounts.videos} {translateText ? translateText("videos") : "videos"})</p>
          </div>
        </div>

        {/* In-album filter toggle */}
        <div className="bg-white p-1.5 rounded-2xl max-w-xs mb-6 shadow-sm border border-gray-200 flex items-center gap-1">
          {['all', 'photos', 'videos'].map(tab => (
            <button key={tab} onClick={() => setAlbumFilter(tab)}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                albumFilter === tab ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm' : 'text-gray-600 hover:text-orange-600 hover:bg-orange-50'
              }`}>
              {tab === 'all' ? <><Camera className="w-3.5 h-3.5" /><span>{translateText ? translateText("All") : "All"}</span></> : tab === 'photos' ? <><ImageIcon className="w-3.5 h-3.5" /><span>{translateText ? translateText("Photos") : "Photos"}</span></> : <><Play className="w-3.5 h-3.5 fill-current" /><span>{translateText ? translateText("Videos") : "Videos"}</span></>}
            </button>
          ))}
        </div>

        {/* Drop zone (admin only) */}
        {isAdmin && (
          <div className="mb-6">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragActive ? 'border-orange-500 bg-orange-50/50' : 'border-gray-300 bg-white hover:border-orange-400 hover:bg-orange-50/20'
              } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
            >
              <input {...getInputProps()} />
              {uploading ? (
                <div className="space-y-3 py-2">
                  <div className="relative w-12 h-12 mx-auto flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-orange-500/20 animate-ping" />
                    <div className="absolute inset-0 rounded-full border-2 border-t-orange-500 border-r-amber-400 border-b-transparent border-l-transparent animate-spin" />
                    <CloudUpload className="w-6 h-6 text-orange-600 animate-pulse" />
                  </div>
                  <p className="text-sm font-bold text-orange-600 animate-pulse">{translateText ? translateText("Uploading & Processing Media...") : "Uploading & Processing Media..."}</p>
                  <div className="w-full max-w-xs mx-auto bg-gray-200 rounded-full h-2.5 overflow-hidden p-0.5 shadow-inner">
                    <div className="bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500 h-full rounded-full transition-all duration-300 shadow-sm"
                      style={{ width: `${Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Math.max(Object.keys(uploadProgress).length, 1)}%` }} />
                  </div>
                </div>
              ) : isDragActive ? (
                <p className="text-sm font-bold text-orange-600">Drop files here...</p>
              ) : (
                <>
                  <CloudUpload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm font-semibold text-gray-700">Drag photos or videos here</p>
                  <p className="text-xs text-gray-400 mt-1">or click to browse · JPG, PNG, GIF, WebP, MP4, MOV, AVI · Max 100MB</p>
                </>
              )}
            </div>
            <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Caption (optional)"
                className="flex-1 max-w-xs px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none bg-white focus:border-orange-500 transition-colors" />
              <button
                type="button"
                onClick={() => { setPendingUploadFiles([]); setShowFolderModal(true); }}
                className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>Upload Photos / Videos</span>
              </button>
              {!showUrlInput ? (
                <button type="button" onClick={() => setShowUrlInput(true)}
                  className="text-xs text-gray-400 hover:text-orange-600 underline underline-offset-2 transition-colors cursor-pointer">
                  or paste a link instead
                </button>
              ) : (
                <form onSubmit={handleUrlSubmit} className="flex items-center gap-2">
                  <input value={urlValue} onChange={e => setUrlValue(e.target.value)} placeholder="https://..."
                    className="w-48 px-3 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-orange-500 transition-colors" />
                  <button type="submit" disabled={urlLoading || !urlValue.trim()} className="px-3 py-1.5 bg-orange-500 text-white text-xs font-bold rounded-lg disabled:opacity-50 cursor-pointer">
                    {urlLoading ? '...' : 'Add'}
                  </button>
                  <button type="button" onClick={() => { setShowUrlInput(false); setUrlValue(''); }} className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">cancel</button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Media grid */}
        {filteredMedia.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Camera className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="font-semibold">No {albumFilter === 'videos' ? 'videos' : albumFilter === 'photos' ? 'photos' : 'media'} yet</p>
            {isAdmin && <p className="text-xs mt-1">Drop files above to add.</p>}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            <AnimatePresence mode="popLayout" initial={false}>
            {filteredMedia.map((m, idx) => {
              const isVid = isVideoUrl(m.url, m.mediaType);
              const mediaNum = m.media_number || (typeof m.id === 'number' ? m.id + 100000 : 100000 + idx * 7);
              const dispOrder = m.display_order !== undefined && m.display_order !== null ? m.display_order : (idx + 1);
              return (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="relative group rounded-2xl overflow-hidden bg-gray-900 aspect-square cursor-pointer"
                  onClick={(e) => {
                    if (e.target.closest('button')) return;
                    if (isVid) handleVideoClick(m);
                    else handlePhotoClick(m);
                  }}
                >
                  {isVid ? (
                    <div className="w-full h-full relative flex items-center justify-center bg-gray-900">
                      {m.thumbnail || youtubeId(m.url) ? (
                        <img src={m.thumbnail || `https://i.ytimg.com/vi/${youtubeId(m.url)}/hqdefault.jpg`} alt={m.caption || 'Video thumbnail'} loading="lazy" className="w-full h-full object-cover opacity-90" />
                      ) : null}
                      <div className="absolute inset-0 flex items-center justify-center">
                        {m.status === 'processing' ? (
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                            <span className="text-[10px] font-bold text-white/90">Processing…</span>
                          </div>
                        ) : m.status === 'failed' ? (
                          <div className="flex flex-col items-center gap-1 px-2 text-center">
                            <Video className="w-6 h-6 text-rose-400" />
                            <span className="text-[10px] font-bold text-rose-200">Processing failed</span>
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-orange-500/80 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <img src={m.thumbnail || m.url} alt={m.caption || ''} loading="lazy" className="w-full h-full object-cover" />
                  )}

                  {m.caption && (
                    <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/70 to-transparent">
                      <p className="text-[10px] text-white truncate">{translateText ? translateText(m.caption) : m.caption}</p>
                    </div>
                  )}

                  {/* Approved Status Badge */}
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-1 pointer-events-none">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold shadow-xs flex items-center space-x-1 backdrop-blur-xs">
                      <span>✓</span>
                      <span>{translateText ? translateText('Approved') : 'Approved'}</span>
                    </span>
                  </div>

                  {/* Expand icon for photos */}
                  {!isVid && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <div className="w-7 h-7 rounded-lg bg-black/50 backdrop-blur-sm flex items-center justify-center">
                        <Maximize2 className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>
                  )}

                  {/* Admin actions & Position control */}
                  {isAdmin && (
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2 pointer-events-none z-20">
                      <div className="flex items-center justify-between w-full pointer-events-auto">
                        <div className="flex items-center bg-black/80 rounded-lg px-2 py-1 gap-1 border border-white/20">
                          <span className="text-[10px] text-gray-300 font-bold uppercase">Pos:</span>
                          <input
                            type="number"
                            min="1"
                            key={dispOrder}
                            defaultValue={dispOrder}
                            onClick={e => e.stopPropagation()}
                            onBlur={async (e) => {
                              const newPos = parseInt(e.target.value, 10);
                              if (!isNaN(newPos) && newPos !== dispOrder) {
                                try {
                                  await galleryApi.updatePosition(m.id, newPos);
                                  showToast(`Position updated to #${newPos}`, 'success');
                                  if (onRefresh) onRefresh();
                                } catch (err) {
                                  showToast(err.message, 'error');
                                }
                              }
                            }}
                            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
                            className="w-10 text-center text-xs font-bold bg-white text-gray-900 rounded px-1 py-0.5 outline-none"
                            title="Edit gallery position"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between w-full pointer-events-auto">
                        <div>
                          {!m.is_cover && !isVid && (
                            <button onClick={(e) => { e.stopPropagation(); handleSetCover(m.id); }} className="px-2 py-1 bg-amber-500 text-white rounded-lg text-[10px] font-bold cursor-pointer hover:bg-amber-600">
                              Set Cover
                            </button>
                          )}
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(m.id, m.url); }} disabled={deletingMedia === m.id}
                          className="p-1.5 bg-red-600 text-white rounded-lg cursor-pointer hover:bg-red-700 disabled:opacity-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
            </AnimatePresence>
          </div>
        )}

        {needsMoreBand && (
          <div className="mt-8 bg-cream py-12 md:py-24 px-4 text-center rounded-3xl border border-sage-light">
            <p className="text-base md:text-lg font-semibold text-gray-700">
              More moments from this album coming soon
            </p>
            <a href="/events" className="mt-6 inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer">
              <span>Explore Upcoming Events</span>
            </a>
          </div>
        )}
      </div>

      {/* Photo Viewer — enlarged modal, NOT fullscreen */}
      <EnlargedPhotoViewer
        slides={photoSlides}
        index={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
        onIndexChange={setViewerIndex}
      />

      {/* Video Player Modal — standard inline player, NOT forced fullscreen */}
      {videoModalUrl && (
        <VideoPlayerModal url={videoModalUrl} poster={videoModalPoster} mediaItem={videoModalItem} onClose={() => { setVideoModalUrl(null); setVideoModalItem(null); }} />
      )}

        {/* You May Also Like / Recommended Albums Suggestion System */}
        {allAlbums && allAlbums.length > 1 && (
          <div className="mt-12 pt-8 border-t border-gray-200/80 space-y-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <h3 className="text-lg font-bold text-gray-900 font-serif-display">You May Also Like</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {allAlbums
                .filter(a => (a.rawId || a.id) !== (album.rawId || album.id))
                .slice(0, 3)
                .map(s => (
                  <div
                    key={s.rawId || s.id}
                    onClick={() => {
                      if (onSelectAlbum) {
                        onSelectAlbum(s);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="p-4 rounded-2xl bg-white border border-orange-100 hover:border-orange-300 shadow-sm hover:shadow-md transition-all cursor-pointer group flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={s.coverPhoto}
                        alt={s.title}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-gray-100"
                        loading="lazy"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-gray-900 truncate group-hover:text-orange-600 transition-colors">
                          {s.title}
                        </h4>
                        <span className="text-[11px] text-gray-500 block truncate">{translateText ? translateText(s.category) : s.category}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-orange-500 shrink-0 ml-2 group-hover:translate-x-1 transition-transform" />
                  </div>
                ))}
            </div>
          </div>
        )}

      {/* Target Folder & Details Modal for Admin Direct Upload */}
      {showFolderModal && (
        <AdminDirectUploadModal
          isOpen={showFolderModal}
          onClose={() => { setShowFolderModal(false); setPendingUploadFiles([]); }}
          allAlbums={allAlbums && allAlbums.length ? allAlbums : [album]}
          defaultAlbum={album}
          initialFiles={pendingUploadFiles}
          onSuccess={({ targetId, targetTitle, uploadedMedia }) => {
            const matchesCurrentAlbum = 
              String(targetId) === String(album.rawId || album.id) ||
              (targetTitle && album.title && targetTitle.toLowerCase() === album.title.toLowerCase()) ||
              (String(targetId).includes("core-1") && (album.title || "").toLowerCase().includes("hill view"));

            if (uploadedMedia && uploadedMedia.length && matchesCurrentAlbum) {
              const formatted = uploadedMedia.map(m => ({
                id: m.id,
                url: getMediaUrl(m.url),
                thumbnail: m.thumbnail_url ? getMediaUrl(m.thumbnail_url) : null,
                caption: m.caption || "Ashram Media",
                mediaType: m.media_type || (isVideoUrl(m.url) ? "video" : "image"),
                is_cover: m.is_cover || 0,
                status: m.status || "ready",
                isLocalOptimistic: true
              }));
              setLocalMedia(prev => [...formatted, ...prev]);
            }
            invalidateCache("/gallery");
            onRefresh?.(true);
          }}
          showToast={showToast}
        />
      )}

    </div>
  );
}

/* ── Clean Image-First 16:9 Album Card ───────────────────────────────── */
function AlbumCard({ album, onClick, isAdmin, onDropFiles }) {
  const { translateText } = useLanguage();
  const [isDragOver, setIsDragOver] = useState(false);

  const { getRootProps, getInputProps } = useDropzone({
    onDragEnter: () => setIsDragOver(true),
    onDragLeave: () => setIsDragOver(false),
    onDrop: (files) => { setIsDragOver(false); if (isAdmin && files.length) { onClick(); onDropFiles(album, files); } },
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"], "video/*": [".mp4", ".webm", ".mov"] },
    multiple: true, noClick: true, disabled: !isAdmin,
  });

  const media = album.subPhotos || [];
  const hasVideo = media.some(m => isVideoUrl(m.url, m.mediaType));
  const count = media.length;

  return (
    <div
      {...getRootProps()}
      onClick={() => !isDragOver && onClick()}
      className={`group relative rounded-3xl overflow-hidden aspect-video bg-gray-950 border border-gray-200/80 shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer ${
        isDragOver ? "ring-4 ring-orange-500 scale-[1.02]" : "hover:-translate-y-1"
      }`}
    >
      <input {...getInputProps()} />

      {/* 16:9 Cover Image */}
      {album.coverPhoto ? (
        <img
          src={album.coverPhoto}
          alt={album.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-gray-600 bg-gray-900">
          <Camera className="w-12 h-12" />
        </div>
      )}

      {/* Subtle Dark Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent pointer-events-none" />

      {/* Top Badges: Category & Item Count */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
        <span className="px-3 py-1 rounded-full bg-white text-gray-950 text-xs font-black shadow-md border border-white/50">
          {translateText ? translateText(album.category) : album.category}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-white text-[11px] font-bold flex items-center space-x-1 border border-white/20">
          {hasVideo ? <Play className="w-3 h-3 text-amber-400 fill-amber-400" /> : <ImageIcon className="w-3 h-3 text-orange-300" />}
          <span>{count} {hasVideo ? (translateText ? translateText("Videos") : "Videos") : (translateText ? translateText("Photos") : "Photos")}</span>
        </span>
      </div>

      {/* Bottom Title & Date Overlay */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white pointer-events-none">
        {album.date && (
          <p className="text-[11px] text-amber-300 font-bold mb-0.5 font-mono drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {translateText ? translateText(album.date) : album.date}
          </p>
        )}
        <h3 className="text-base sm:text-lg font-black font-serif-display leading-tight text-white group-hover:text-amber-200 transition-colors drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] line-clamp-1">
          {translateText ? translateText(album.title) : album.title}
        </h3>
      </div>
    </div>
  );
}
/* ── Create Album + Upload First Photos in One Step ────────────────────── */
function CreateAlbumModal({ onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('events');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [extraFiles, setExtraFiles] = useState([]);
  const [creating, setCreating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [error, setError] = useState('');
  const token = getToken();
  const coverBlobRef = useRef(null);

  const { getRootProps: getCoverRootProps, getInputProps: getCoverInputProps, isDragActive: isCoverDragActive } = useDropzone({
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.tiff', '.heic'], 'video/*': ['.mp4', '.webm', '.mov', '.avi'] },
    maxSize: 100 * 1024 * 1024, maxFiles: 1,
    onDrop: (files) => {
      const f = files[0]; if (!f) return;
      // Revoke previous blob URL
      if (coverBlobRef.current) URL.revokeObjectURL(coverBlobRef.current);
      setCoverFile(f);
      setError('');
      // Use URL.createObjectURL for reliable preview
      if (f.type.startsWith('image/')) {
        const blobUrl = URL.createObjectURL(f);
        coverBlobRef.current = blobUrl;
        setCoverPreview(blobUrl);
      } else {
        coverBlobRef.current = null;
        setCoverPreview(null);
      }
    },
  });

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => { if (coverBlobRef.current) URL.revokeObjectURL(coverBlobRef.current); };
  }, []);

  const { getRootProps: getFilesRootProps, getInputProps: getFilesInputProps, isDragActive: isFilesDragActive } = useDropzone({
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.tiff', '.heic', '.heif'], 'video/*': ['.mp4', '.webm', '.mov', '.avi', '.mkv'] },
    maxSize: 100 * 1024 * 1024, multiple: true,
    onDrop: (files) => { setExtraFiles(prev => [...prev, ...files]); setError(''); },
  });

  const removeExtraFile = (idx) => setExtraFiles(prev => prev.filter((_, i) => i !== idx));

  const handleCreate = async (e) => {
    e.preventDefault(); if (!title.trim()) return; setError(''); setCreating(true);
    try {
      const cleanTitle = title.trim();
      try {
        const deleted = JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]");
        const filtered = deleted.filter(x => String(x).toLowerCase() !== cleanTitle.toLowerCase());
        localStorage.setItem("va_deleted_album_ids", JSON.stringify(filtered));
      } catch {}
      const res = await galleryApi.createAlbum({ title: cleanTitle, category, date_label: date, description });
      const albumId = res.album?.id; if (!albumId) throw new Error('Album creation returned no ID');
      if (coverFile) { await galleryApi.uploadMedia(albumId, coverFile, description || title); }
      if (extraFiles.length > 0) {
        for (const file of extraFiles) {
          setUploadProgress(p => ({ ...p, [file.name]: 0 }));
          await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `${BASE}/gallery/album/${albumId}/upload`);
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.upload.onprogress = (ev) => {
              if (ev.lengthComputable) setUploadProgress(p => ({ ...p, [file.name]: Math.round((ev.loaded / ev.total) * 100) }));
            };
            xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.statusText)));
            xhr.onerror = () => reject(new Error('Network error'));
            const fd = new FormData(); fd.append('file', file); xhr.send(fd);
          });
          setUploadProgress(p => ({ ...p, [file.name]: 100 }));
        }
      }
      invalidateCache("/gallery");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("gallery_updated"));
        localStorage.setItem("va_gallery_sync_ts", Date.now().toString());
      }
      onCreated();
    } catch (err) { setError(err.message || "Failed to create album"); setCreating(false); }
  };

  const doneSteps = Object.values(uploadProgress).filter(v => v === 100).length;
  const isUploading = extraFiles.length > 0 && doneSteps < extraFiles.length;
  const totalFiles = (coverFile ? 1 : 0) + extraFiles.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-bold text-gray-900">Create New Album</h3>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-xl cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-semibold">{error}</div>}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Album Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Diwali Celebration 2026" required autoFocus className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none transition-colors" />
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Suggested themes:</span>
              {['Health Checkup Camp', 'Diwali Celebration', 'Morning Yoga & Pranayama', 'Satvik Meals & Feast', 'Garden Harvest Day'].map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTitle(s)}
                  className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 hover:bg-orange-100 text-[11px] font-medium border border-orange-200/60 cursor-pointer"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none bg-white transition-colors">
                <option value="Daily Life">Daily Life</option>
                <option value="Elder Activities">Elder Activities</option>
                <option value="Cultural Events">Cultural Events</option>
                <option value="Festivals">Festivals & Celebrations</option>
                <option value="Medical & Care">Medical & Care</option>
                <option value="Volunteers">Volunteers</option>
                <option value="Ashram Life">Ashram Life</option>
                <option value="Fundraising Events">Fundraising Events</option>
                <option value="Lonavala Project">Lonavala Project</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Date Label</label>
              <input value={date} onChange={e => setDate(e.target.value)} placeholder="Aug 2026" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none transition-colors" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description..." rows={2} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-orange-500 outline-none resize-none transition-colors" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Cover Photo <span className="text-gray-400 font-normal">(optional — drag or click)</span></label>
            <div {...getCoverRootProps()} className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${isCoverDragActive ? 'border-orange-500 bg-orange-50' : coverFile ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-200 bg-gray-50 hover:border-orange-300'}`}>
              <input {...getCoverInputProps()} />
              {coverPreview ? (
                <img loading="lazy" decoding="async" src={coverPreview} alt="Cover preview" className="max-h-32 mx-auto rounded-xl" />
              ) : coverFile ? (
                <div className="flex items-center justify-center space-x-2 text-emerald-700"><Video className="w-5 h-5" /><span className="text-sm font-semibold">{coverFile.name}</span></div>
              ) : isCoverDragActive ? (
                <p className="text-sm font-bold text-orange-600">Drop cover here...</p>
              ) : (
                <><CloudUpload className="w-6 h-6 mx-auto mb-1.5 text-gray-400" /><p className="text-xs text-gray-500">Drag cover image here, or click to browse</p></>
              )}
            </div>
            {coverFile && (
              <p className="text-[10px] text-gray-400 mt-1">
                {coverFile.name} ({formatFileSize(coverFile.size)}) —{' '}
                <button type="button" onClick={() => {
                  if (coverBlobRef.current) URL.revokeObjectURL(coverBlobRef.current);
                  coverBlobRef.current = null;
                  setCoverFile(null); setCoverPreview(null);
                }} className="text-red-500 underline cursor-pointer">remove</button>
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Add Photos / Videos <span className="text-gray-400 font-normal">(optional — drag multiple)</span></label>
            <div {...getFilesRootProps()} className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${isFilesDragActive ? 'border-orange-500 bg-orange-50' : extraFiles.length ? 'border-emerald-300 bg-emerald-50/20' : 'border-gray-200 bg-gray-50 hover:border-orange-300'}`}>
              <input {...getFilesInputProps()} />
              {isFilesDragActive ? (
                <p className="text-sm font-bold text-orange-600">Drop files here...</p>
              ) : (
                <><CloudUpload className="w-6 h-6 mx-auto mb-1.5 text-gray-400" /><p className="text-xs text-gray-500">Drag additional photos/videos here</p></>
              )}
            </div>
            {extraFiles.length > 0 && (
              <div className="mt-2 space-y-1">
                {extraFiles.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-[10px] text-gray-600 bg-gray-50 rounded-lg px-2.5 py-1.5">
                    <span className="truncate max-w-[200px]">{f.name} ({formatFileSize(f.size)})</span>
                    <div className="flex items-center space-x-2 shrink-0">
                      {uploadProgress[f.name] !== undefined && <span className="text-orange-600 font-semibold">{uploadProgress[f.name]}%</span>}
                      <button type="button" onClick={() => removeExtraFile(i)} className="text-red-500 hover:text-red-700 cursor-pointer">remove</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button type="submit" disabled={creating} className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-sm rounded-xl shadow-md hover:from-orange-600 hover:to-amber-600 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2">
            {creating ? (
              <><CloudUpload className="w-4 h-4 animate-pulse" /><span>{isUploading ? `Uploading ${doneSteps}/${extraFiles.length}...` : 'Creating...'}</span></>
            ) : (
              <><Plus className="w-4 h-4" /><span>Create Album{totalFiles > 0 ? ` & Upload ${totalFiles} File${totalFiles > 1 ? 's' : ''}` : ''}</span></>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ── User Upload Request Modal (non-admin) ────────────────────────────── */
function UserUploadModal({ existingAlbums = [], onClose, onSuccess }) {
  const defaultSuggestions = [
    'Ashram Sanctuaries & Hill View Grounds',
    'Elder Care & Daily Living',
    'Spiritual Serenity & Meditation',
    'Recreation & Community Bonding',
    'Historic Milestone: Ghazal Bahaar'
  ];
  const availableTitles = Array.from(new Set([
    ...existingAlbums.map(a => a.title).filter(Boolean),
    ...defaultSuggestions
  ]));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [albumTitle, setAlbumTitle] = useState(availableTitles[0] || 'Daily Life');
  const [isCustomTitle, setIsCustomTitle] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const blobRef = useRef(null);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': [], 'video/*': [] }, maxSize: 100 * 1024 * 1024, maxFiles: 1,
    onDrop: ([f]) => {
      if (!f) return;
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
      setFile(f); setError('');
      if (f.type.startsWith('image/')) {
        const blobUrl = URL.createObjectURL(f);
        blobRef.current = blobUrl;
        setPreview(blobUrl);
      } else {
        blobRef.current = null;
        setPreview(null);
      }
    },
  });

  useEffect(() => {
    return () => { if (blobRef.current) URL.revokeObjectURL(blobRef.current); };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault(); if (!file) { setError('Please select a file.'); return; }
    setUploading(true); setError('');
    const finalAlbumTitle = (isCustomTitle ? customTitle.trim() : albumTitle) || 'Daily Life';
    try { await galleryApi.submitUploadRequest(file, finalAlbumTitle, message); setSuccess(true); } catch (err) { setError(err.message); } finally { setUploading(false); }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl text-center space-y-4">
          <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto"><Camera className="w-7 h-7 text-emerald-600" /></div>
          <h3 className="text-xl font-bold text-gray-900">Submitted!</h3>
          <p className="text-sm text-gray-600">Your media has been sent to the admin for review. You will see it on the gallery once approved.</p>
          <button onClick={() => { onSuccess(); onClose(); }} className="px-6 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-bold cursor-pointer hover:bg-orange-600">Done</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative">
        <div className="flex justify-between items-start">
          <div><h3 className="text-xl font-bold text-gray-900">Upload Photo / Video</h3><p className="text-xs text-gray-500 mt-1">Your file will be reviewed by an admin before publishing.</p></div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-xl cursor-pointer"><X className="w-5 h-5" /></button>
        </div>
        {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-semibold">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${isDragActive ? 'border-orange-500 bg-orange-50' : file ? 'border-emerald-300 bg-emerald-50/30' : 'border-gray-200 bg-gray-50 hover:border-orange-300'}`}>
            <input {...getInputProps()} />
            {preview ? (
              <img loading="lazy" decoding="async" src={preview} alt="Preview" className="max-h-40 mx-auto rounded-xl" />
            ) : file ? (
              <div className="flex items-center justify-center space-x-2 text-emerald-700"><Video className="w-5 h-5" /><span className="text-sm font-semibold">{file.name}</span></div>
            ) : isDragActive ? (
              <p className="text-sm font-bold text-orange-600">Drop file here...</p>
            ) : (
              <><CloudUpload className="w-7 h-7 mx-auto mb-2 text-gray-400" /><p className="text-xs text-gray-500">Drag a photo or video here, or click to browse</p></>
            )}
          </div>
          {file && (
            <p className="text-[10px] text-gray-400">
              {file.name} ({formatFileSize(file.size)}) —{' '}
              <button type="button" onClick={() => {
                if (blobRef.current) URL.revokeObjectURL(blobRef.current);
                blobRef.current = null;
                setFile(null); setPreview(null);
              }} className="text-red-500 underline cursor-pointer">remove</button>
            </p>
          )}
          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-bold text-gray-700 flex items-center justify-between">
              <span>Target Album / Theme *</span>
              <span className="text-[10px] text-gray-400 font-normal">({availableTitles.length} active albums)</span>
            </label>
            <select
              value={isCustomTitle ? '__NEW__' : albumTitle}
              onChange={e => {
                if (e.target.value === '__NEW__') {
                  setIsCustomTitle(true);
                  setCustomTitle('');
                  setAlbumTitle('');
                } else {
                  setIsCustomTitle(false);
                  setAlbumTitle(e.target.value);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none bg-white focus:border-orange-500 font-semibold text-gray-800 cursor-pointer shadow-xs"
            >
              {availableTitles.map(t => (
                <option key={t} value={t}>📁 {t}</option>
              ))}
              <option value="__NEW__">➕ Create / Propose New Album...</option>
            </select>

            {isCustomTitle && (
              <div className="pt-2 animate-in fade-in duration-150 space-y-1">
                <label className="block text-[11px] font-bold text-orange-700">New Album Title *</label>
                <input 
                  value={customTitle} 
                  onChange={e => {
                    setCustomTitle(e.target.value);
                    setAlbumTitle(e.target.value);
                  }} 
                  placeholder="Type new album title..." 
                  className="w-full px-3.5 py-2 rounded-xl border border-orange-300 text-sm outline-none bg-white focus:border-orange-500 font-medium"
                  autoFocus 
                />
              </div>
            )}
          </div>
          <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Caption or note for admin (optional)" rows={2} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm outline-none bg-white focus:border-orange-500 transition-colors resize-none" />
          <button type="submit" disabled={uploading} className="w-full py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-sm rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2">
            <CloudUpload className="w-4 h-4" /><span>{uploading ? 'Uploading...' : 'Submit for Review'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}


/* ── Admin Direct Upload & Folder Choice Modal ──────────────────────── */
export function AdminDirectUploadModal({
  isOpen,
  onClose,
  allAlbums = [],
  defaultAlbum = null,
  initialFiles = [],
  onSuccess,
  showToast = () => {}
}) {
  const token = getToken();
  const [files, setFiles] = useState(initialFiles || []);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const CORE_BASELINE_ALBUMS = [
    { id: "core-1", title: "Ashram Sanctuaries & Hill View Grounds", category: "campuses" },
    { id: "core-2", title: "Elder Care & Daily Living", category: "daily" },
    { id: "core-3", title: "Spiritual Serenity & Meditation", category: "spiritual" },
    { id: "core-4", title: "Recreation & Community Bonding", category: "daily" },
    { id: "core-5", title: "Historic Milestone: Ghazal Bahaar", category: "celebrations" }
  ];

  const deletedAlbumIds = (() => {
    try { return JSON.parse(localStorage.getItem('va_deleted_album_ids') || '[]'); } catch { return []; }
  })();

  // Merge provided albums with core baseline albums excluding deleted albums
  const mergedAlbums = [...(allAlbums || [])].filter(a => 
    !deletedAlbumIds.includes(String(a.id)) && 
    !deletedAlbumIds.includes(String(a.title || '').toLowerCase())
  );
  CORE_BASELINE_ALBUMS.forEach(c => {
    const isDeleted = deletedAlbumIds.includes(String(c.id)) || deletedAlbumIds.includes(String(c.title || '').toLowerCase());
    if (!isDeleted && !mergedAlbums.some(m => (m.title || "").toLowerCase() === c.title.toLowerCase())) {
      mergedAlbums.push(c);
    }
  });

  const [selectedFolderTitle, setSelectedFolderTitle] = useState(defaultAlbum?.title || (mergedAlbums[0]?.title || "Elder Care & Daily Living"));
  const [selectedFolderId, setSelectedFolderId] = useState(defaultAlbum?.rawId || defaultAlbum?.id || (mergedAlbums[0]?.rawId || mergedAlbums[0]?.id || "1"));
  const [newAlbum, setNewAlbum] = useState({
    title: "",
    category: "Daily Life",
    date: "",
    description: ""
  });
  const [caption, setCaption] = useState("");
  const [customPosition, setCustomPosition] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});

  useEffect(() => {
    if (initialFiles && initialFiles.length) {
      setFiles(initialFiles);
    }
  }, [initialFiles]);

  useEffect(() => {
    if (defaultAlbum) {
      setSelectedFolderTitle(defaultAlbum.title || "");
      setSelectedFolderId(defaultAlbum.rawId || defaultAlbum.id || "1");
    } else if (allAlbums.length && !selectedFolderTitle) {
      setSelectedFolderTitle(allAlbums[0].title);
      setSelectedFolderId(allAlbums[0].rawId || allAlbums[0].id || "1");
    }
  }, [defaultAlbum, allAlbums]);

  if (!isOpen) return null;

  const handleUpload = async () => {
    if (!files.length) {
      showToast("Please select at least one photo or video.", "error");
      return;
    }
    setUploading(true);

    let targetId = selectedFolderId;
    let targetTitle = selectedFolderTitle;

    if (isCreatingNew) {
      if (!newAlbum.title.trim()) {
        showToast("Please enter a title for the new album.", "error");
        setUploading(false);
        return;
      }
      try {
        const createdRes = await galleryApi.createAlbum({
          title: newAlbum.title.trim(),
          category: newAlbum.category || "Daily Life",
          date_label: newAlbum.date || "",
          description: newAlbum.description || ""
        });
        if (createdRes?.album) {
          targetId = createdRes.album.id;
          targetTitle = createdRes.album.title;
        }
      } catch (err) {
        showToast("Failed to create album: " + err.message, "error");
        setUploading(false);
        return;
      }
    }

    let successCount = 0;
    const uploadedMedia = [];

    for (const file of files) {
      const fd = new FormData();
      fd.append("file", file);
      if (caption.trim()) fd.append("caption", caption.trim());
      if (customPosition) fd.append("display_order", customPosition);
      fd.append("album_title", targetTitle);
      fd.append("category", isCreatingNew ? newAlbum.category : (defaultAlbum?.category || "Ashram Life"));
      fd.append("date", isCreatingNew ? newAlbum.date : (defaultAlbum?.date || ""));
      fd.append("description", isCreatingNew ? newAlbum.description : (defaultAlbum?.description || ""));

      try {
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.withCredentials = true;
          xhr.open("POST", `${BASE}/gallery/album/${targetId}/upload`);
          if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
          const csrf = typeof document !== 'undefined' ? document.cookie.match(/(^|;\s*)_ashram_csrf=([^;]*)/)?.[3] : null;
          if (csrf) xhr.setRequestHeader("X-CSRF-Token", decodeURIComponent(csrf));
          const sessionTk = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('_ashram_session_token') : null;
          if (sessionTk) xhr.setRequestHeader("X-Session-Token", sessionTk);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round((e.loaded / e.total) * 100);
              setUploadProgress(p => ({ ...p, [file.name]: pct }));
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("media_upload_progress", {
                  detail: { percent: pct, loaded: e.loaded, total: e.total, filename: file.name, fileIndex: files.indexOf(file) + 1, totalFiles: files.length }
                }));
              }
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const resp = JSON.parse(xhr.responseText);
                if (resp?.media) uploadedMedia.push(resp.media);
              } catch (e) {}
              resolve();
            } else {
              let msg = "Upload failed";
              try { msg = JSON.parse(xhr.responseText).error || msg; } catch {}
              reject(new Error(msg));
            }
          };
          xhr.onerror = () => reject(new Error("Network error during upload"));
          xhr.send(fd);
        });
        successCount++;
      } catch (err) {
        console.error("Upload error for file:", file.name, err);
        showToast(`Failed to upload ${file.name}: ${err.message}`, "error");
      }
      setUploadProgress(p => ({ ...p, [file.name]: 100 }));
    }

    setUploading(false);
    setUploadProgress({});
    setFiles([]);
    setCaption("");
    setCustomPosition("");
    setIsCreatingNew(false);
    onClose();

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("media_upload_complete", { detail: { count: successCount } }));
      window.dispatchEvent(new CustomEvent("gallery_updated"));
    }
    showToast(`${successCount}/${files.length} media file(s) published directly to "${targetTitle}"!`, "success");
    onSuccess?.({ targetId, targetTitle, uploadedMedia });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-orange-100 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-orange-100 text-orange-600 rounded-2xl">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-gray-900 text-sm sm:text-base">Upload Media Directly to Website</h4>
              <p className="text-[11px] text-gray-500">Choose album folder destination and details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { onClose(); setFiles([]); setIsCreatingNew(false); }}
            className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected files info / picker */}
        <div className="p-3 bg-orange-50/70 rounded-2xl border border-orange-200/70 text-xs space-y-2">
          <div className="flex items-center justify-between font-bold text-orange-950">
            <span>Selected Media: {files.length} file(s)</span>
            <label className="text-[11px] text-orange-600 hover:text-orange-800 underline cursor-pointer font-bold">
              + Browse more files
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    setFiles(prev => [...prev, ...Array.from(e.target.files)]);
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          {files.length > 0 ? (
            <div className="max-h-28 overflow-y-auto divide-y divide-orange-100 text-[11px] text-gray-600 font-medium">
              {files.map((f, idx) => (
                <div key={idx} className="py-1.5 flex items-center justify-between">
                  <span className="truncate max-w-[260px]">{f.name}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] text-gray-400 font-mono">{(f.size / (1024 * 1024)).toFixed(2)} MB</span>
                    <button
                      type="button"
                      onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700 text-xs cursor-pointer font-bold"
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-4 text-center">
              <label className="inline-flex items-center space-x-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-2xs">
                <CloudUpload className="w-4 h-4" />
                <span>Select Photos or Videos from Device</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      setFiles(Array.from(e.target.files));
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>

        {/* Folder Destination Choice Toggle */}
        <div className="space-y-2">
          <label className="block text-[11px] font-bold text-gray-700 uppercase tracking-wider">
            Target Folder / Album Destination:
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setIsCreatingNew(false)}
              className={`py-1.5 px-3 rounded-lg transition-all cursor-pointer ${!isCreatingNew ? "bg-white text-gray-900 shadow-2xs" : "text-gray-500 hover:text-gray-800"}`}
            >
              📁 Select Existing Folder
            </button>
            <button
              type="button"
              onClick={() => setIsCreatingNew(true)}
              className={`py-1.5 px-3 rounded-lg transition-all cursor-pointer ${isCreatingNew ? "bg-white text-orange-700 shadow-2xs" : "text-gray-500 hover:text-gray-800"}`}
            >
              ➕ Create Brand New Folder
            </button>
          </div>

          {!isCreatingNew ? (
            <div>
              <select
                value={selectedFolderTitle}
                onChange={(e) => {
                  const chosenTitle = e.target.value;
                  setSelectedFolderTitle(chosenTitle);
                  const matching = allAlbums.find(a => a.title === chosenTitle);
                  if (matching) setSelectedFolderId(matching.rawId || matching.id);
                }}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500 bg-white font-bold text-xs"
              >
                {(mergedAlbums || allAlbums).map((a, idx) => (
                  <option key={a.id || idx} value={a.title}>
                    📁 {a.title} ({a.category || "Ashram Life"})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-0.5">New Album / Folder Title *</label>
                <input
                  type="text"
                  required
                  value={newAlbum.title}
                  onChange={(e) => setNewAlbum({ ...newAlbum, title: e.target.value })}
                  placeholder="e.g. Sant Baba Moni Sahib Smriti Diwas"
                  className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Category *</label>
                  <select
                    value={newAlbum.category}
                    onChange={(e) => setNewAlbum({ ...newAlbum, category: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs font-semibold"
                  >
                    <option value="Daily Life">Daily Life</option>
                    <option value="Elder Care & Facilities">Elder Care & Facilities</option>
                    <option value="Spiritual Serenity">Spiritual Serenity</option>
                    <option value="Campuses & Hill View">Campuses & Hill View</option>
                    <option value="Celebrations">Celebrations</option>
                    <option value="Ashram Life">Ashram Life</option>
                    <option value="Cultural Events">Cultural Events</option>
                    <option value="Medical & Care">Medical & Care</option>
                    <option value="Volunteers">Volunteers</option>
                    <option value="Lonavala Project">Lonavala Project</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Date Label</label>
                  <input
                    type="text"
                    value={newAlbum.date}
                    onChange={(e) => setNewAlbum({ ...newAlbum, date: e.target.value })}
                    placeholder="e.g. Oct 2026"
                    className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-0.5">Album Description</label>
                <input
                  type="text"
                  value={newAlbum.description}
                  onChange={(e) => setNewAlbum({ ...newAlbum, description: e.target.value })}
                  placeholder="Moments of devotion, care, and peaceful ashram living..."
                  className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Caption / Title & Target Position */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Caption / Description for these Photos/Videos:
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g. Morning prayers, dining hall service..."
              className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Target Position:
            </label>
            <input
              type="number"
              min="1"
              value={customPosition}
              onChange={(e) => setCustomPosition(e.target.value)}
              placeholder="e.g. 1 (Top spot)"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-500 text-xs"
            />
          </div>
        </div>

        {/* Upload Progress */}
        {uploading && (
          <div className="space-y-1.5 p-3 bg-orange-50 rounded-xl border border-orange-200">
            <div className="flex items-center justify-between text-xs font-bold text-orange-900">
              <span className="flex items-center space-x-1.5">
                <CloudUpload className="w-4 h-4 animate-bounce text-orange-600" />
                <span>Uploading to live website...</span>
              </span>
              <span>{Math.round(Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Math.max(Object.keys(uploadProgress).length, 1))}%</span>
            </div>
            <div className="w-full bg-orange-200/60 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-orange-600 h-2 rounded-full transition-all duration-200"
                style={{ width: `${Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Math.max(Object.keys(uploadProgress).length, 1)}%` }}
              />
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading || files.length === 0}
            className="flex-1 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer text-xs flex items-center justify-center space-x-2"
          >
            <CloudUpload className="w-4 h-4" />
            <span>{uploading ? "Publishing to Website..." : "✓ Confirm & Upload to Live Gallery"}</span>
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => { onClose(); setFiles([]); setIsCreatingNew(false); }}
            className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl cursor-pointer text-xs transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Gallery Page ────────────────────────────────────────────────── */
export const GalleryPage = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { t, translateText } = useLanguage();
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [activeCategory, setActiveCategory] = useState('all');
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUserUploadModal, setShowUserUploadModal] = useState(false);
  const [showDirectUploadModal, setShowDirectUploadModal] = useState(false);
  const [directUploadFiles, setDirectUploadFiles] = useState([]);
  const [directUploadAlbum, setDirectUploadAlbum] = useState(null);
  const [toast, setToast] = useState(null);
  const showToast = (message, type = "info") => setToast({ message, type });
  const pendingUploadRef = useRef(null);

  const categoryLabels = {
    all: 'All Albums',
    campuses: 'Campuses & Hill View',
    health: 'Elder Care & Facilities',
    spiritual: 'Spiritual Serenity',
    daily: 'Recreation & Life',
    celebrations: 'Cultural Milestones'
  };

  const categories = [
    { id: "all", label: t("gallery.allAlbums", "All Albums") },
    { id: "campuses", label: t("gallery.campusesCat", "Campuses & Hill View") },
    { id: "health", label: t("gallery.careCat", "Elder Care & Facilities") },
    { id: "spiritual", label: t("gallery.spiritualCat", "Spiritual Serenity") },
    { id: "daily", label: t("gallery.recreationCat", "Recreation & Life") },
    { id: "celebrations", label: t("gallery.culturalCat", "Cultural Milestones") }
  ];

  const fetchAlbums = useCallback((bypass = true) => {
    galleryApi.getAll(bypass).then(res => {
      let apiAlbums = [];
      if (res?.albums && res.albums.length > 0) {
        apiAlbums = res.albums.map((a, i) => ({
          rawId: a.id || `api-${i}`,
          id: a.id || `api-${i}`,Source: 'api',
          title: a.title,
          category: a.category || 'Ashram Life',
          date: a.date_label || '',
          description: a.description || '',
          coverPhoto: getMediaUrl(a.cover_url || a.media?.[0]?.url),
          subPhotos: (a.media || []).map((m, idx) => ({
            id: m.id,
            url: getMediaUrl(m.url),
            thumbnail: m.thumbnail_url ? getMediaUrl(m.thumbnail_url) : null,
            status: m.status,
            caption: m.caption,
            mediaType: m.media_type,
            is_cover: m.is_cover,
            media_number: m.media_number || (typeof m.id === 'number' ? m.id + 100000 : 100000 + idx * 7),
            display_order: m.display_order !== undefined && m.display_order !== null ? m.display_order : (idx + 1),
          })),
        }));
      }

      // Merge mockData 9 official albums as default baseline
      const mockFormatted = galleryData.map(g => ({
        rawId: `mock-${g.id}`,
        id: g.id,
        title: g.title,
        category: g.category,
        date: g.date,
        description: g.description,
        coverPhoto: g.coverPhoto,
        subPhotos: g.subPhotos.map((p, idx) => ({
          id: p.id,
          url: p.url,
          caption: p.caption,
          mediaType: p.mediaType || 'image',
          is_cover: p.id === g.subPhotos[0]?.id ? 1 : 0,
          media_number: 100000 + (typeof p.id === 'number' ? p.id * 137 : 1000 + idx * 47) % 900000,
          display_order: idx + 1,
        }))
      }));

      const serverDeleted = (res?.deleted_albums || []).map(x => String(x.title || x.raw_id || "").toLowerCase());
      const localDeleted = (() => {
        try { return JSON.parse(localStorage.getItem("va_deleted_album_ids") || "[]"); } catch { return []; }
      })();
      const deletedAlbumIds = Array.from(new Set([...serverDeleted, ...localDeleted.map(s => String(s).toLowerCase())]));
      try {
        localStorage.setItem("va_deleted_album_ids", JSON.stringify(deletedAlbumIds));
      } catch {}

      const filteredApi = apiAlbums.filter(a => 
        !deletedAlbumIds.includes(String(a.id)) && 
        !deletedAlbumIds.includes(String(a.title || '').toLowerCase())
      );

      // Combine: API uploaded albums first, then mock albums not overlapping (excluding deleted)
      const combined = [...filteredApi];
      mockFormatted.forEach(m => {
        const isDeleted = deletedAlbumIds.includes(String(m.id)) || deletedAlbumIds.includes(String(m.title || '').toLowerCase());
        if (!isDeleted && !combined.some(c => c.title.toLowerCase() === m.title.toLowerCase())) {
          combined.push(m);
        }
      });

      const deletedMediaIds = (() => {
        try { return JSON.parse(localStorage.getItem('va_deleted_media_ids') || '[]'); } catch { return []; }
      })();

      const cleanedCombined = combined.map(a => ({
        ...a,
        subPhotos: (a.subPhotos || []).filter(p => !deletedMediaIds.includes(p.id) && !deletedMediaIds.includes(p.url))
      }));

      setAlbums(cleanedCombined);
      setSelectedAlbum(prev => {
        if (!prev) return null;
        const match = combined.find(c => c.title?.toLowerCase() === prev.title?.toLowerCase() || c.id === prev.id);
        return match || prev;
      });
      setLoading(false);
    }).catch(() => {
      const mockFormatted = galleryData.map(g => ({
        rawId: `mock-${g.id}`,
        id: g.id,
        title: g.title,
        category: g.category,
        date: g.date,
        description: g.description,
        coverPhoto: g.coverPhoto,
        subPhotos: g.subPhotos.map(p => ({
          id: p.id,
          url: p.url,
          caption: p.caption,
          mediaType: p.mediaType || 'image',
          is_cover: p.id === g.subPhotos[0]?.id ? 1 : 0
        }))
      }));
      setAlbums(mockFormatted);
      setLoading(false);
    });
  }, []);

  const handleDropOnAlbum = useCallback((album, files) => {
    if (!isAdmin || !files.length) return;
    setDirectUploadAlbum(album);
    setDirectUploadFiles(files);
    setShowDirectUploadModal(true);
  }, [isAdmin]);

  useEffect(() => {
    fetchAlbums();
    const handleUpdate = () => fetchAlbums(true);
    const handleCache = (e) => {
      if (!e.detail?.endpoint || e.detail?.endpoint === "/gallery") {
        fetchAlbums(true);
      }
    };
    const handleStorage = (e) => {
      if (e.key === "va_gallery_sync_ts") fetchAlbums(true);
    };
    window.addEventListener("gallery_updated", handleUpdate);
    window.addEventListener("cache_updated", handleCache);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("gallery_updated", handleUpdate);
      window.removeEventListener("cache_updated", handleCache);
      window.removeEventListener("storage", handleStorage);
    };
  }, [fetchAlbums]);

  // Keep selectedAlbum in sync with live album data
  useEffect(() => {
    if (selectedAlbum) {
      const fresh = albums.find(a => (a.rawId || a.id) === (selectedAlbum.rawId || selectedAlbum.id));
      if (fresh) setSelectedAlbum(fresh);
    }
  }, [albums]);
  useEffect(() => { setVisibleCount(12); }, [activeTab, activeCategory]);

  const filtered = albums.filter(a => {
    if (activeCategory !== 'all') {
      const aCat = (a.category || '').toLowerCase();
      const targetCat = activeCategory.toLowerCase();
      const matches = aCat === targetCat || 
                      aCat.includes(targetCat) || 
                      (targetCat === 'spiritual' && aCat.includes('spiritual')) ||
                      (targetCat === 'campuses' && (aCat.includes('campus') || aCat.includes('hill view'))) ||
                      (targetCat === 'health' && (aCat.includes('care') || aCat.includes('elder') || aCat.includes('facility') || aCat.includes('health'))) ||
                      (targetCat === 'daily' && (aCat.includes('daily') || aCat.includes('life') || aCat.includes('recreation'))) ||
                      (targetCat === 'celebrations' && (aCat.includes('cultural') || aCat.includes('milestone') || aCat.includes('celebration')));
      if (!matches) return false;
    }
    const hasVideo = a.subPhotos?.some(m => isVideoUrl(m.url, m.mediaType));
    const hasPhoto = a.subPhotos?.some(m => !isVideoUrl(m.url, m.mediaType));
    if (activeTab === 'photos') return hasPhoto;
    if (activeTab === 'videos') return hasVideo;
    return true;
  });

  const visible = filtered.slice(0, visibleCount);

  if (selectedAlbum) {
    return (
      <AlbumView
        album={selectedAlbum}
        onBack={() => setSelectedAlbum(null)}
        isAdmin={isAdmin}
        onRefresh={fetchAlbums}
        entryTab={activeTab === 'all' ? 'all' : activeTab}
        allAlbums={albums}
        onSelectAlbum={(alb) => setSelectedAlbum(alb)}
      />
    );
  }

  let bannerTitle = t("gallery.title", "Moments & Sanctuaries of Care");
  let bannerSubtitle = t("gallery.subtitle", "Authentic glimpses into daily life, peaceful hill retreats, and community service across our Ashrams.");
  if (activeCategory === "campuses") {
    bannerTitle = translateText ? translateText("Campuses & Hill View") : "Campuses & Hill View";
    bannerSubtitle = translateText ? translateText("Picturesque surroundings of Anandham Hill View Stay at Kalhat Maval and the peaceful grounds of our Ashram.") : "Authentic glimpses into our scenic campuses and peaceful hill sanctuaries.";
  } else if (activeCategory === "health") {
    bannerTitle = translateText ? translateText("Elder Care & Facilities") : "Elder Care & Facilities";
    bannerSubtitle = translateText ? translateText("Clean living rooms, assisted accommodations, hygienic communal dining, and caring nursing support.") : "Dignified accommodations, daily medical care, and specialized senior facilities.";
  } else if (activeCategory === "spiritual") {
    bannerTitle = translateText ? translateText("Spiritual Serenity") : "Spiritual Serenity";
    bannerSubtitle = translateText ? translateText("Daily prayers, tranquil temple mandir, sacred shrines, and meditative open-air courtyards.") : "Sacred mandirs, morning prayers, meditation spots, and spiritual gatherings.";
  } else if (activeCategory === "daily") {
    bannerTitle = translateText ? translateText("Recreation & Life") : "Recreation & Life";
    bannerSubtitle = translateText ? translateText("Friendly games of carrom, conversations under the garden gazebo, and gentle walks in nature.") : "Cherished moments of camaraderie, games, recreation, and communal joy.";
  } else if (activeCategory === "celebrations") {
    bannerTitle = translateText ? translateText("Cultural Milestones") : "Cultural Milestones";
    bannerSubtitle = translateText ? translateText("Grand cultural musical concert for humanity featuring maestros Anup Jalota, Ashok Khosla, and Shivani Vaswani.") : "Historic cultural milestones, concerts, and festivals of selfless service.";
  } else if (activeTab === "videos") {
    bannerTitle = translateText ? translateText("Video Archives & Stories") : "Video Archives & Stories";
  } else if (activeTab === "photos") {
    bannerTitle = translateText ? translateText("Photo Albums & Sanctuaries") : "Photo Albums & Sanctuaries";
  }

  return (
    <div className="pt-28 pb-20 bg-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase mb-2">
              <Camera className="w-3.5 h-3.5" /><span>{t("gallery.badge", "Gallery")}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 font-serif-display">{bannerTitle}</h1>
            <p className="text-gray-700 dark:text-gray-300 calm:text-[#2b2016] text-sm mt-1 font-medium">{bannerSubtitle}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/submit-media"
              id="gallery-submit-media-btn"
              className="px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{t("gallery.submitBtn", "Submit Photo / Video")}</span>
            </Link>
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDirectUploadAlbum(null);
                    setDirectUploadFiles([]);
                    setShowDirectUploadModal(true);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>Upload Media Directly</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /><span>New Album</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* All / Photos / Videos toggle */}
        <div className="bg-white/95 dark:bg-slate-900 calm:bg-[#f2e7d3] p-1.5 rounded-2xl max-w-sm mx-auto shadow-md border border-gray-300 dark:border-slate-700 calm:border-[#c9b99e] flex items-center gap-1">
          {['all', 'photos', 'videos'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                activeTab === tab ? 'bg-orange-600 text-white shadow-md' : 'filter-pill-inactive'
              }`}>
              {tab === 'all' ? <><Camera className="w-4 h-4" /><span>{t('gallery.all') || 'All'}</span></> : tab === 'photos' ? <><ImageIcon className="w-4 h-4" /><span>{t('gallery.photos') || 'Photos'}</span></> : <><Play className="w-4 h-4 fill-current" /><span>{t('gallery.videos') || 'Videos'}</span></>}
            </button>
          ))}
        </div>

        {/* Clean Category Filter Chips */}
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeCategory === cat.id
                  ? "bg-orange-600 text-white shadow-xs"
                  : "category-chip-inactive hover:bg-orange-50/60"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        {/* Album grid */}
        {loading ? (
          <SkeletonGalleryGrid count={6} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="gallery"
            title={activeTab === 'videos' ? 'No videos yet' : activeTab === 'photos' ? 'No photo albums yet' : 'No albums found'}
            description={activeTab === 'videos'
              ? 'Videos from ashram events and daily life will appear here once published.'
              : 'Photo and video albums from ashram life will appear here. Check back soon!'}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((album, idx) => (
                <AlbumCard key={album.rawId || album.id || `alb-card-${idx}`} album={album} onClick={() => setSelectedAlbum(album)} isAdmin={isAdmin} onDropFiles={handleDropOnAlbum} />
              ))}
            </div>
            {visibleCount < filtered.length && (
              <div className="text-center pt-4">
                <button onClick={() => setVisibleCount(p => p + 12)} className="px-8 py-3 bg-white hover:bg-orange-500 text-orange-600 hover:text-white border-2 border-orange-200 hover:border-orange-500 font-extrabold text-sm rounded-2xl shadow-md transition-all cursor-pointer">
                  Load More (+{filtered.length - visibleCount} albums)
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && <CreateAlbumModal onClose={() => setShowCreateModal(false)} onCreated={() => { setShowCreateModal(false); fetchAlbums(); }} />}
      {showUserUploadModal && <UserUploadModal existingAlbums={albums} onClose={() => setShowUserUploadModal(false)} onSuccess={fetchAlbums} />}
      {showDirectUploadModal && (
        <AdminDirectUploadModal
          isOpen={showDirectUploadModal}
          onClose={() => { setShowDirectUploadModal(false); setDirectUploadFiles([]); setDirectUploadAlbum(null); }}
          allAlbums={albums}
          defaultAlbum={directUploadAlbum}
          initialFiles={directUploadFiles}
          onSuccess={() => fetchAlbums()}
          showToast={showToast}
        />
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

        {/* Warm closing band so the page never ends in blank space (sparse-albums state) */}
        {albums.length < 4 && (
          <div id="more-stories" className="mt-10 bg-cream py-12 md:py-24 px-4 text-center rounded-3xl border border-sage-light">
            <p className="text-base md:text-lg font-semibold text-gray-700">
              More stories from daily life at the Ashram are added regularly
            </p>
            <a href="/events" className="mt-6 inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all cursor-pointer">
              <span>Explore Upcoming Events</span>
            </a>
          </div>
        )}
    </div>
  );
};
