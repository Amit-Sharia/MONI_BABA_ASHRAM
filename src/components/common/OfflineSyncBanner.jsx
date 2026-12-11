import React, { useState, useEffect } from "react";
import { WifiOff, Wifi, CheckCircle2 } from "lucide-react";
import { useLanguage } from '../../context/LanguageContext';

export default function OfflineSyncBanner() {
  const { translateText } = useLanguage();
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowRestored(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline && !showRestored) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 inset-x-0 z-[9999] pointer-events-none flex justify-center px-4 pt-2 transition-all duration-300 animate-in fade-in slide-in-from-top-4"
    >
      {!isOnline ? (
        <div className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-full bg-amber-900/95 text-amber-100 shadow-xl border border-amber-700/50 backdrop-blur-md text-xs sm:text-sm font-medium">
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          <span>
            <strong>{translateText ? translateText("Offline Mode:") : "Offline Mode:"}</strong> {translateText ? translateText("Browsing cached data. Your inputs will sync when connected.") : "Browsing cached data. Your inputs will sync when connected."}
          </span>
        </div>
      ) : (
        <div className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-full bg-emerald-900/95 text-emerald-100 shadow-xl border border-emerald-700/50 backdrop-blur-md text-xs sm:text-sm font-medium animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong>{translateText ? translateText("Connection Restored:") : "Connection Restored:"}</strong> {translateText ? translateText("Online and synchronizing latest ashram updates.") : "Online and synchronizing latest ashram updates."}
          </span>
        </div>
      )}
    </div>
  );
}
