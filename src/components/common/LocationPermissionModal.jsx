import React, { useState } from "react";
import { MapPin, Navigation, ShieldCheck, AlertCircle, X, CheckCircle2, ExternalLink } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

export const LocationPermissionModal = ({ isOpen, onClose, onLocationAcquired }) => {
  const { translateText } = useLanguage();
  const [status, setStatus] = useState("idle"); // idle | requesting | success | denied | unsupported
  const [errorMessage, setErrorMessage] = useState("");

  if (!isOpen) return null;

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setStatus("unsupported");
      setErrorMessage("Geolocation is not supported by your browser.");
      return;
    }

    setStatus("requesting");
    setErrorMessage("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("success");
        setTimeout(() => {
          onLocationAcquired?.(pos);
          onClose();
        }, 600);
      },
      (err) => {
        setStatus("denied");
        if (err.code === 1) {
          setErrorMessage("Location access was denied or blocked in browser settings. Please allow location permissions in your browser address bar.");
        } else if (err.code === 2) {
          setErrorMessage("Location position unavailable. Please ensure your device GPS is turned on.");
        } else if (err.code === 3) {
          setErrorMessage("Location request timed out. Please try again.");
        } else {
          setErrorMessage(err.message || "Unable to acquire location.");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-orange-100 overflow-hidden transform transition-all">
        {/* Header with warm ashram gradient */}
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/20 rounded-2xl backdrop-blur-md">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg">{translateText ? translateText("Ashram Location Services") : "Ashram Location Services"}</h3>
              <p className="text-white/85 text-xs">{translateText ? translateText("Verify campuses & find nearest sanctuaries") : "Verify campuses & find nearest sanctuaries"}</p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-xs text-gray-600">
          <div className="space-y-2">
            <p className="font-semibold text-gray-800 text-sm">
              {translateText ? translateText("Allow location access to Sant Baba Moni Sahib Vriddh Anand Ashram:") : "Allow location access to Sant Baba Moni Sahib Vriddh Anand Ashram:"}
            </p>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{translateText ? translateText("Automatically pin verified campus coordinates on the interactive live map") : "Automatically pin verified campus coordinates on the interactive live map"}</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{translateText ? translateText("Find the closest elder sanctuary (Nigdi, Akurdi, or Lonavala) and get direct driving directions") : "Find the closest elder sanctuary (Nigdi, Akurdi, or Lonavala) and get direct driving directions"}</span>
              </li>
              <li className="flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <span>{translateText ? translateText("Your privacy is protected: location data is only used locally in your browser") : "Your privacy is protected: location data is only used locally in your browser"}</span>
              </li>
            </ul>
          </div>

          {/* Feedback & Error states */}
          {status === "requesting" && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 flex items-center space-x-2 animate-pulse">
              <Navigation className="w-4 h-4 text-amber-600 animate-spin" />
              <span>Prompting browser for permission... Please click "Allow" in the browser popup.</span>
            </div>
          )}

          {status === "success" && (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-bold">{translateText ? translateText("Location acquired successfully! Pinning map...") : "Location acquired successfully! Pinning map..."}</span>
            </div>
          )}

          {status === "denied" && (
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-800 space-y-2">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-semibold">{errorMessage}</span>
              </div>
              <div className="text-[11px] bg-white/80 p-2 rounded-lg text-gray-700 space-y-1">
                <strong>How to unblock:</strong>
                <ol className="list-decimal pl-4 space-y-0.5">
                  <li>Click the 🔒 lock or site settings icon next to <code>monibabaashram.org</code> in your browser address bar.</li>
                  <li>Toggle <strong>Location</strong> from "Block" to <strong>"Allow"</strong>.</li>
                  <li>Click the retry button below or reload page.</li>
                </ol>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleRequestLocation}
              disabled={status === "requesting"}
              className="flex-1 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs"
            >
              <Navigation className="w-4 h-4" />
              <span>{status === "denied" ? (translateText ? translateText("Retry Location Access") : "Retry Location Access") : (translateText ? translateText("Allow Location Access") : "Allow Location Access")}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors cursor-pointer text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationPermissionModal;
