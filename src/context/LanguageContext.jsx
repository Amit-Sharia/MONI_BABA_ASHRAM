import { translateUniversalText } from '../utils/universalTranslator';
import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { translations } from "../data/translations";
import { realLocations } from "../data/locationsData";

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => {
    try {
      const stored = localStorage.getItem("sbms_ashram_lang");
      if (stored && ["en", "hi", "mr"].includes(stored)) {
        return stored;
      }
      return "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
    } catch (e) {}
  }, [lang]);

  const setLang = (newLang) => {
    if (!["en", "hi", "mr"].includes(newLang)) return;
    setLangState(newLang);
    try {
      localStorage.setItem("sbms_ashram_lang", newLang);
      document.documentElement.lang = newLang;
    } catch (e) {
      console.warn("Language preference storage unavailable:", e);
    }
  };

  /**
   * Flexible translation helper
   * Supports:
   *  - t("nav", "home")
   *  - t("nav.home")
   *  - t("nav", "home", "Home Fallback")
   *  - t("nav.home", "Home Fallback")
   */
  const t = useMemo(() => {
    return (sectionOrPath, keyOrDefault, maybeDefault) => {
      if (!sectionOrPath) return "";

      let section, key, defaultVal;

      if (sectionOrPath.includes(".")) {
        const parts = sectionOrPath.split(".");
        section = parts[0];
        key = parts.slice(1).join(".");
        defaultVal = keyOrDefault;
      } else {
        section = sectionOrPath;
        key = keyOrDefault;
        defaultVal = maybeDefault;
      }

      // 1. Direct dictionary match: translations[section]?.[key]
      const dict = translations[section]?.[key];
      if (dict && typeof dict === "object") {
        if (dict[lang]) return dict[lang];
        if (dict["en"]) return dict["en"];
      }

      // 2. Nested property match: translations[section] -> subkeys
      if (translations[section]) {
        let curr = translations[section];
        const subParts = key ? key.split(".") : [];
        for (const p of subParts) {
          if (curr && curr[p] !== undefined) {
            curr = curr[p];
          } else {
            curr = null;
            break;
          }
        }
        if (curr && typeof curr === "object") {
          if (curr[lang]) return curr[lang];
          if (curr["en"]) return curr["en"];
        }
        if (typeof curr === "string") return curr;
      }

      // 2b. Check Universal Offline Dictionary for key or defaultVal if in Hindi or Marathi
      if (lang !== "en") {
        if (key) {
          const transKey = translateUniversalText(key, lang);
          if (transKey && transKey !== key) return transKey;
        }
        if (defaultVal) {
          const transDef = translateUniversalText(defaultVal, lang);
          if (transDef && transDef !== defaultVal) return transDef;
        }
      }

      // 3. Fallback: Return defaultVal if provided
      if (defaultVal !== undefined && defaultVal !== null && defaultVal !== "") {
        return defaultVal;
      }

      // Return empty string or null so fallback operator || works seamlessly
      return "";
    };
  }, [lang]);

  // ── Dynamic Localized Content Allocators ──
  const getServices = useMemo(() => {
    return () => {
      const list = translations.servicesList || [];
      return list.map(s => ({
        id: s.id,
        key: s.key,
        titleKey: s.key,
        title: s.title?.[lang] || s.title?.en || s.key,
        description: s.description?.[lang] || s.description?.en || "",
        features: s.features?.[lang] || s.features?.en || [],
        icon: s.icon,
        color: s.color
      }));
    };
  }, [lang]);

  const getLocations = useMemo(() => {
    return () => {
      const list = translations.locationsList || [];
      return list.map(loc => {
        const verified = realLocations.find(r => r.id === loc.id) || {};
        return {
          ...verified,
          ...loc,
          name: loc.name?.[lang] || loc.name?.en || verified.name || "",
          badge: loc.badge?.[lang] || loc.badge?.en || verified.badge || "",
          type: loc.type?.[lang] || loc.type?.en || verified.type || "",
          address: loc.address?.[lang] || loc.address?.en || verified.address || "",
          highlights: loc.highlights?.[lang] || loc.highlights?.en || verified.highlights || [],
          facilities: loc.facilities?.[lang] || loc.facilities?.en || verified.facilities || [],
          lat: verified.lat || loc.lat,
          lng: verified.lng || loc.lng,
          directionsUrl: verified.directionsUrl || loc.directionsUrl || (verified.lat ? "https://www.google.com/maps/dir/?api=1&destination=" + verified.lat + "," + verified.lng : undefined),
          mapsEmbedUrl: verified.mapsEmbedUrl || loc.mapsEmbedUrl
        };
      });
    };
  }, [lang]);

  const getDonationCategories = useMemo(() => {
    return () => {
      const list = translations.donationCategories || [];
      return list.map(c => ({
        id: c.id,
        label: c.label?.[lang] || c.label?.en || "",
        description: c.description?.[lang] || c.description?.en || "",
        icon: c.icon,
        isSpecial: c.isSpecial
      }));
    };
  }, [lang]);

  const getPresetAmounts = useMemo(() => {
    return () => {
      const list = translations.presetAmounts || [];
      return list.map(p => ({
        amount: p.amount,
        label: p.label?.[lang] || p.label?.en || "",
        popular: p.popular
      }));
    };
  }, [lang]);

  const getHistoricalEvents = useMemo(() => {
    return () => {
      const list = translations.historicalEventsList || [];
      return list.map(e => ({
        ...e,
        title: e.title?.[lang] || e.title?.en || "",
        category: e.category?.[lang] || e.category?.en || "",
        dateLabel: e.dateLabel?.[lang] || e.dateLabel?.en || "",
        description: e.description?.[lang] || e.description?.en || "",
        purpose: e.purpose?.[lang] || e.purpose?.en || ""
      }));
    };
  }, [lang]);

  const getTestimonials = useMemo(() => {
    return () => {
      const list = translations.testimonialsList || [];
      return list.map(t => ({
        id: t.id,
        quote: t.quote?.[lang] || t.quote?.en || "",
        author: t.author?.[lang] || t.author?.en || "",
        role: t.role?.[lang] || t.role?.en || "",
        rating: t.rating
      }));
    };
  }, [lang]);

  const getFaqs = useMemo(() => {
    return () => {
      const list = translations.faqsList || [];
      return list.map(f => ({
        q: f.q?.[lang] || f.q?.en || "",
        a: f.a?.[lang] || f.a?.en || ""
      }));
    };
  }, [lang]);

    const getActivities = useMemo(() => {
    return () => {
      const list = translations.activitiesList || [];
      return list.map(a => ({
        id: a.id,
        category: a.category,
        categoryLabel: a.categoryLabel?.[lang] || a.categoryLabel?.en || "",
        title: a.title?.[lang] || a.title?.en || "",
        desc: a.desc?.[lang] || a.desc?.en || "",
        time: a.time?.[lang] || a.time?.en || "",
        location: a.location?.[lang] || a.location?.en || "",
        icon: a.icon,
        color: a.color
      }));
    };
  }, [lang]);

  const getActivityTabs = useMemo(() => {
    return () => {
      const tabs = translations.activityTabs || {};
      return [
        { id: "all", label: tabs.all?.[lang] || tabs.all?.en || "All Activities" },
        { id: "elder_activities", label: tabs.elder_activities?.[lang] || tabs.elder_activities?.en || "Elder Wellness" },
        { id: "cultural", label: tabs.cultural?.[lang] || tabs.cultural?.en || "Cultural & Kirtan" },
        { id: "medical", label: tabs.medical?.[lang] || tabs.medical?.en || "Medical Initiatives" },
      ];
    };
  }, [lang]);

  const getFounders = useMemo(() => {
    return () => {
      const f = translations.founders || {};
      const creds = f.credentialsList?.[lang] || f.credentialsList?.en || [];
      return [{
        id: 'ashok-khosla',
        name: f.title?.[lang] || f.title?.en || "Dr. Ashok Khosla",
        role: f.role?.[lang] || f.role?.en || "Chairman & Founder Trustee",
        image: '/ashram-media/founder-ashok-khosla.jpg',
        wikipedia: 'https://en.wikipedia.org/wiki/Ashok_Khosla',
        quote: f.quote?.[lang] || f.quote?.en || "",
        bio: f.bio?.[lang] || f.bio?.en || "",
        credentialsTitle: f.credentialsTitle?.[lang] || f.credentialsTitle?.en || "Distinguished Leadership & Global Milestones",
        credentials: creds
      }];
    };
  }, [lang]);

  return (
    <LanguageContext.Provider value={{
      lang,
      setLang,
      t,
      translateText: (text) => translateUniversalText(text, lang),
      getServices,
      getLocations,
      getDonationCategories,
      getPresetAmounts,
      getHistoricalEvents,
      getTestimonials,
      getFaqs,
      getActivities,
      getActivityTabs,
      getFounders
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider wrapper");
  }
  return context;
};

export default LanguageContext;
