import React, { useState, useEffect, useRef } from "react";
import { CloudUpload, CheckCircle2, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/** Helper to dispatch upload progress from any component */
export function reportUploadProgress(detail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("media_upload_progress", { detail }));
  }
}

export function reportUploadComplete(detail = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("media_upload_complete", { detail }));
  }
}

export function reportUploadError(detail = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("media_upload_error", { detail }));
  }
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UploadProgressBar = () => {
  const [active, setActive] = useState(false);
  const [percent, setPercent] = useState(0);
  const [filename, setFilename] = useState("");
  const [loaded, setLoaded] = useState(0);
  const [total, setTotal] = useState(0);
  const [fileIndex, setFileIndex] = useState(1);
  const [totalFiles, setTotalFiles] = useState(1);
  const [status, setStatus] = useState("uploading"); // "uploading" | "complete" | "error"
  const [errorMsg, setErrorMsg] = useState("");
  const dismissTimer = useRef(null);

  useEffect(() => {
    const handleProgress = (e) => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
      const d = e.detail || {};
      setActive(true);
      setStatus("uploading");
      setPercent(Math.min(Math.max(d.percent ?? 0, 0), 100));
      if (d.filename) setFilename(d.filename);
      if (d.loaded !== undefined) setLoaded(d.loaded);
      if (d.total !== undefined) setTotal(d.total);
      if (d.fileIndex !== undefined) setFileIndex(d.fileIndex);
      if (d.totalFiles !== undefined) setTotalFiles(d.totalFiles);
    };

    const handleComplete = (e) => {
      setPercent(100);
      setStatus("complete");
      dismissTimer.current = setTimeout(() => {
        setActive(false);
        setPercent(0);
        setStatus("uploading");
      }, 2800);
    };

    const handleError = (e) => {
      setStatus("error");
      setErrorMsg(e.detail?.error || "Upload failed");
      dismissTimer.current = setTimeout(() => {
        setActive(false);
        setPercent(0);
      }, 3500);
    };

    window.addEventListener("media_upload_progress", handleProgress);
    window.addEventListener("media_upload_complete", handleComplete);
    window.addEventListener("media_upload_error", handleError);

    return () => {
      window.removeEventListener("media_upload_progress", handleProgress);
      window.removeEventListener("media_upload_complete", handleComplete);
      window.removeEventListener("media_upload_error", handleError);
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
  }, []);

  if (!active) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-[120] pointer-events-none">
      {/* 1. Neon Glowing Progress Line at Top Viewport */}
      <div className="h-1.5 w-full bg-black/10 overflow-hidden shadow-sm backdrop-blur-xs">
        <motion.div
          className={`h-full transition-all duration-200 ${
            status === "error"
              ? "bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.8)]"
              : status === "complete"
              ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)]"
              : "bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 shadow-[0_0_14px_rgba(249,115,22,0.8)]"
          }`}
          initial={{ width: "0%" }}
          animate={{ width: `${percent}%` }}
          transition={{ ease: "easeOut", duration: 0.2 }}
        />
      </div>

      {/* 2. Floating Animated Status Pill right below top nav */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className="mx-auto mt-2.5 max-w-sm sm:max-w-md px-4 pointer-events-auto"
        >
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3 shadow-xl border border-orange-200/80 flex items-center space-x-3 text-xs">
            {status === "uploading" && (
              <div className="relative shrink-0 flex items-center justify-center">
                <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 animate-pulse">
                  <CloudUpload className="w-4 h-4" />
                </div>
              </div>
            )}

            {status === "complete" && (
              <div className="shrink-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-4.5 h-4.5" />
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="shrink-0">
                <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
                  <AlertCircle className="w-4.5 h-4.5" />
                </div>
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between font-bold">
                <span className="text-gray-900 truncate pr-2">
                  {status === "uploading" && (
                    <>
                      {totalFiles > 1 ? `Uploading (${fileIndex}/${totalFiles}): ` : "Uploading: "}
                      <span className="font-semibold text-gray-700">{filename || "media..."}</span>
                    </>
                  )}
                  {status === "complete" && <span className="text-emerald-700">Upload Complete & Published!</span>}
                  {status === "error" && <span className="text-rose-700">{errorMsg || "Upload Encountered an Error"}</span>}
                </span>
                <span className={`font-mono shrink-0 ${status === "complete" ? "text-emerald-700 font-extrabold" : status === "error" ? "text-rose-600" : "text-orange-600"}`}>
                  {status === "complete" ? "100%" : `${percent}%`}
                </span>
              </div>

              {/* Byte counter & mini animated track */}
              {status === "uploading" && (
                <div className="mt-1 flex items-center justify-between text-[10px] text-gray-500 font-medium">
                  <span>
                    {total > 0 ? `${formatBytes(loaded)} of ${formatBytes(total)}` : "Processing and publishing..."}
                  </span>
                  <span className="flex items-center space-x-1 text-orange-500 font-semibold">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                    <span>Real-time Sync</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default UploadProgressBar;
