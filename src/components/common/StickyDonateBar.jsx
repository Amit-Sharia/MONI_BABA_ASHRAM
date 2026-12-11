import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Heart, ArrowRight, MessageCircle } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

export function StickyDonateBar() {
  const location = useLocation();
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  const excluded = location.pathname === "/donate"
    || location.pathname.startsWith("/admin")
    || location.pathname.startsWith("/dashboard")
    || location.pathname === "/login";

  useEffect(() => {
    if (excluded) {
      setVisible(false);
      return;
    }
    const handleScroll = () => {
      // Show sticky bar once user scrolls slightly (past top hero)
      setVisible(window.scrollY > 180);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname, excluded]);

  if (excluded || !visible) return null;

  const phoneNumber = '917745070544';
  const defaultMessage = encodeURIComponent(
    'Namaste, I am reaching out to Sant Baba Moni Sahib Vriddh Anand Ashram regarding elder care / donation support.'
  );
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${defaultMessage}`;

  return (
    <aside
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-orange-200/80 px-3 sm:px-6 py-2 shadow-2xl transition-all duration-300"
      aria-label="Support Our Elders action bar"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Purpose label & subtext */}
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 fill-current text-rose-500" />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-xs sm:text-sm text-gray-900 dark:text-gray-100 truncate">
              {t("stickyBar", "title") || "Support Our Elders"}
            </div>
            <div className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 truncate hidden xs:block">
              {t("stickyBar", "desc") || "Your kindness helps us provide food, shelter and care."}
            </div>
          </div>
        </div>

        {/* Right: Donate button & WhatsApp chat button */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
          <Link
            to="/donate"
            className="px-3 sm:px-5 py-1.5 sm:py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs active:scale-95 transition-all flex items-center space-x-1 sm:space-x-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>{t("nav", "donateNow") || "Donate Now"}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden xs:inline" />
          </Link>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs active:scale-95 transition-all flex items-center space-x-1 sm:space-x-1.5 cursor-pointer whitespace-nowrap"
            aria-label="Chat with Vriddhanand Ashram on WhatsApp"
          >
            <MessageCircle className="w-3.5 h-3.5 fill-current shrink-0" />
            <span className="hidden sm:inline">{t("stickyBar", "whatsapp") || "Chat on WhatsApp"}</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        </div>
      </div>
    </aside>
  );
}

export default StickyDonateBar;
