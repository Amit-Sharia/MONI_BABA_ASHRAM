import { LocationPermissionModal } from "../components/common/LocationPermissionModal";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, CheckCircle2, Navigation, Heart, ArrowRight, Mail, Compass, Sparkles } from "lucide-react";
import InteractiveAshramMap from "../components/common/InteractiveAshramMap";
import { useLanguage } from "../context/LanguageContext";
import { useSEO } from "../hooks/useSEO";
import FadeInWhenVisible from "../components/common/FadeInWhenVisible";

export const LocationsPage = () => {
  const { lang, t, translateText, getLocations } = useLanguage();
  const locations = getLocations();

  useSEO(
    "Real Ashram Locations — Anandham Hill View Stay & Moni Sahib Vridh Anand Ashram",
    "Official verified locations of Sant Baba Moni Sahib Vriddh Anand Ashram: Anandham Hill View Stay at Kalhat Maval and Moni Sahib Ashram at Nigdi, Pimpri-Chinchwad."
  );

  const [selectedLoc, setSelectedLoc] = useState(locations[0]);
  const [activeEmbeddedMap, setActiveEmbeddedMap] = useState(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [userCoords, setUserCoords] = useState(null);
  const [nearestDistance, setNearestDistance] = useState(null);
  const computeDistanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return parseFloat((R * c).toFixed(1));
  };

  const handleLocationAcquired = (pos) => {
    const uLat = pos.coords.latitude;
    const uLng = pos.coords.longitude;
    setUserCoords({ lat: uLat, lng: uLng });
    if (locations && locations.length > 0) {
      let closest = locations[0];
      let minDis = 999999;
      locations.forEach(loc => {
        const d = computeDistanceKm(uLat, uLng, loc.lat, loc.lng);
        if (d < minDis) {
          minDis = d;
          closest = loc;
        }
      });
      setSelectedLoc(closest);
      setNearestDistance(minDis);
    }
  };
  


  return (
    <div className="pt-24 sm:pt-28 pb-28 md:pb-20 bg-[#faf8f5] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold tracking-wide uppercase">
            <Compass className="w-3.5 h-3.5 text-orange-600" />
            <span>{t("locationsPage", "badge") || "Official Ashram Locations"}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 font-serif-display tracking-tight">
            {t("locationsPage", "title") || "Our Real Ashrams & Sanctuaries"}
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            {t("locationsPage", "subtitle") || "Sant Baba Moni Sahib Vriddh Anand Ashram welcomes elders and visitors across two real, verified campuses in Maharashtra: our serene hill retreat at Kalhat, Maval and our main urban care sanctuary at Nigdi, Pimpri-Chinchwad."}
          </p>
        </div>

        {/* Interactive Map Section */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-orange-100 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100">
            <div>
              <h2 className="text-xl font-bold text-gray-900 font-serif-display flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-orange-600" />
                <span>{t("locationsPage", "mapTitle") || "Interactive Campus Map"}</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {t("locationsPage", "mapSubtitle") || "Click any marker to inspect campus details, Plus Codes, or launch real-time GPS navigation."}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white shadow-xs transition-colors cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{nearestDistance ? `Nearest: ${selectedLoc.name} (${nearestDistance} km)` : "Find Nearest Ashram to Me"}</span>
              </button>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200/60">
                ● {t("locationsPage", "activeCount") || "2 Active Verified Locations"}
              </span>
            </div>
            <LocationPermissionModal
              isOpen={showLocationModal}
              onClose={() => setShowLocationModal(false)}
              onLocationAcquired={handleLocationAcquired}
            />
          </div>

          <InteractiveAshramMap 
            selectedLocationId={selectedLoc?.id}
            onSelectLocation={(loc) => setSelectedLoc(loc)}
          />
        </div>

        {/* Two Real Locations Grid (Dynamically Localized) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {locations.map((loc, idx) => {
            return (
              <FadeInWhenVisible key={loc.id} delay={idx * 0.15}>
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-orange-100 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between h-full space-y-6">
                  
                  <div className="space-y-5">
                    {/* Real Photo Banner */}
                    <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-gray-100 shadow-inner group">
                      <img
                        src={loc.image}
                        alt={loc.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-gray-950/85 via-gray-950/20 to-transparent" />
                      
                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-orange-950 text-xs font-extrabold shadow-sm flex items-center space-x-1.5">
                        <span>{loc.id === "anandham-hill-view" ? "🏔️" : "🏛️"}</span>
                        <span>{loc.badge}</span>
                      </span>

                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <p className="text-xs text-orange-300 font-semibold font-mono">Plus Code: {loc.plusCode}</p>
                        <h3 className="text-xl font-bold font-serif-display leading-tight drop-shadow-sm">
                          {loc.name}
                        </h3>
                      </div>
                    </div>

                    {/* Address & Contact Information */}
                    <div className="space-y-3 bg-[#faf7f2] p-4 rounded-2xl border border-orange-100/70 text-xs sm:text-sm text-gray-700">
                      <p className="flex items-start space-x-2.5">
                        <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <span className="leading-relaxed font-medium">{loc.address}</span>
                      </p>
                      <p className="flex items-center space-x-2.5">
                        <Phone className="w-4 h-4 text-orange-600 shrink-0" />
                        <a href="tel:7745070544" className="hover:text-orange-600 transition-colors font-mono font-bold">
                          {loc.phone}
                        </a>
                      </p>
                      <p className="flex items-center space-x-2.5">
                        <Mail className="w-4 h-4 text-orange-600 shrink-0" />
                        <a href={`mailto:${loc.email}`} className="hover:text-orange-600 transition-colors font-mono font-medium">
                          {loc.email}
                        </a>
                      </p>
                    </div>

                    {/* Highlights / Features */}
                    <div>
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                        {t("locationsPage", "campusHighlights") || "Campus Highlights"}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {loc.facilities.map((fac, fIdx) => (
                          <div key={fIdx} className="flex items-center space-x-2 text-xs font-semibold text-gray-700 bg-white p-2 rounded-xl border border-gray-100">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                            <span>{fac}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Direct Action Buttons & Live Embedded Map */}
                  {activeEmbeddedMap === loc.id && (
                    <div className="pt-2 rounded-2xl overflow-hidden border border-orange-200 shadow-sm">
                      <div className="flex items-center justify-between bg-orange-50 px-3 py-2 text-xs font-bold text-orange-900 border-b border-orange-100">
                        <span>{t("locationsPage", "liveMapFor") || "Live Location Map:"} {loc.name}</span>
                        <button 
                          type="button"
                          onClick={() => setActiveEmbeddedMap(null)}
                          className="text-gray-500 hover:text-gray-800 text-xs px-2 py-0.5 rounded cursor-pointer"
                        >
                          ✕ Close
                        </button>
                      </div>
                      <iframe
                        title={loc.name}
                        width="100%"
                        height="260"
                        className="border-0"
                        loading="lazy"
                        src={loc.mapsEmbedUrl || `https://maps.google.com/maps?q=${loc.lat},${loc.lng}&hl=${lang === 'hi' ? 'hi' : lang === 'mr' ? 'mr' : 'en'}&z=14&output=embed`}
                      />
                    </div>
                  )}

                  <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-2.5">
                    <a
                      aria-label={`Get GPS directions to ${loc.name || "Ashram"}`} href={loc.directionsUrl || (loc.lat && loc.lng ? `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}` : undefined)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>{t("locationsPage", "directionsBtn") || "Get Directions"}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setActiveEmbeddedMap(activeEmbeddedMap === loc.id ? null : loc.id)}
                      className="py-3 px-4 bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-xl text-xs sm:text-sm font-bold border border-orange-200 transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-orange-600" />
                      <span>{activeEmbeddedMap === loc.id ? (t("locationsPage", "hideMap") || "Hide Map") : (t("locationsPage", "viewMap") || "View Map")}</span>
                    </button>
                  </div>

                </div>
              </FadeInWhenVisible>
            );
          })}
        </div>

        {/* Third Expansion Project Spotlight: Lonavala */}
        <div className="bg-gradient-to-br from-gray-900 via-stone-900 to-gray-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-6 border border-orange-500/20">
          <div className="max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-400/30 text-xs font-bold uppercase inline-flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{translateText ? translateText("3rd Ashram — 2 Acres Sanctuary Under Construction") : "3rd Ashram — 2 Acres Sanctuary Under Construction"}</span>
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-400/30 text-xs font-bold">
                🚩 {translateText ? translateText("Village Kurvande, Lonavala") : "Village Kurvande, Lonavala"}
              </span>
            </div>
            
            <h3 className="text-2xl sm:text-4xl font-extrabold font-serif-display text-white">
              {translateText ? translateText('"Apna Ghar" Senior Living & Shri Durga Mata Temple') : '"Apna Ghar" Senior Living & Shri Durga Mata Temple'}
            </h3>

            <div className="p-4 rounded-2xl bg-orange-950/40 border border-orange-500/30 text-orange-200 text-xs sm:text-sm font-medium italic">
              {translateText ? translateText("Service to Humanity is Service to God | Jai Mata Di — Where the blessings of elders and Maa Durga reside, peace, health, and prosperity abide.") : "Service to Humanity is Service to God | Jai Mata Di — Where the blessings of elders and Maa Durga reside, peace, health, and prosperity abide."}
            </div>

            <p className="text-gray-300 text-xs sm:text-base leading-relaxed">
              {translateText ? translateText("At our upcoming 2-acre campus at Village Kurvande, Lonavala, construction of a grand and divine 'Shri Durga Mata Temple' is currently underway alongside specialized residential cottages, geriatric medical beds, and daily Langar Seva for senior citizens.") : "At our upcoming 2-acre campus at Village Kurvande, Lonavala, construction of a grand and divine 'Shri Durga Mata Temple' is currently underway alongside specialized residential cottages, geriatric medical beds, and daily Langar Seva for senior citizens."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-gray-200">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <strong className="block text-orange-400 font-semibold mb-0.5">🛕 {translateText ? translateText("Durga Mata Mandir") : "Durga Mata Mandir"}</strong>
                <span>{translateText ? translateText("Sacred temple for daily aarti, prayers, and spiritual solace.") : "Sacred temple for daily aarti, prayers, and spiritual solace."}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <strong className="block text-orange-400 font-semibold mb-0.5">🏡 {translateText ? translateText("Apna Ghar Cottages") : "Apna Ghar Cottages"}</strong>
                <span>{translateText ? translateText("Wheelchair accessible cottages with 24/7 geriatric care.") : "Wheelchair accessible cottages with 24/7 geriatric care."}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <strong className="block text-orange-400 font-semibold mb-0.5">🍲 {translateText ? translateText("Langar & Nutrition") : "Langar & Nutrition"}</strong>
                <span>{translateText ? translateText("Nutritious Satvik meals prepared in our hygienic communal kitchen.") : "Nutritious Satvik meals prepared in our hygienic communal kitchen."}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/donate?category=lonavala_project"
              className="px-6 py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center space-x-2"
            >
              <Heart className="w-4 h-4 fill-current text-white" />
              <span>{translateText ? translateText("Support Lonavala Construction") : (t("locationsPage", "supportLonavala") || "Support Lonavala Construction")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/admission"
              className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-2xl border border-white/20 transition-all flex items-center space-x-2"
            >
              <span>{translateText ? translateText("Inquire for Elder Admission") : (t("locationsPage", "admitElder") || "Inquire for Elder Admission")}</span>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LocationsPage;
