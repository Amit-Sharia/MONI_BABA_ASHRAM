import React, { useState } from 'react';
import { MessageSquare, X, Send, Heart, UserPlus, PhoneCall, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export function WhatsAppWidget() {
  const { t, translateText } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [customMsg, setCustomMsg] = useState('');

  const ASHRAM_PHONE = '919822016299'; // Official Ashram WhatsApp Contact

  const quickOptions = [
    {
      id: 'annadaan',
      icon: Heart,
      title: 'Sponsor a Meal (Annadaan)',
      desc: 'Breakfast, Lunch, or Full Day Seva',
      msg: 'Namaste! I would like to sponsor a satvik meal / Annadaan for the elders at Sant Baba Moni Sahib Vriddh Anand Ashram.'
    },
    {
      id: 'admission',
      icon: UserPlus,
      title: 'Elder Admission & Care',
      desc: 'Inquire about admission at Akurdi/Kalhat',
      msg: 'Namaste! I would like to inquire about admission and care facilities for an elderly senior citizen at Vriddh Anand Ashram.'
    },
    {
      id: 'visit',
      icon: PhoneCall,
      title: 'Visit Ashram / Volunteer Seva',
      desc: 'Visiting hours & volunteer opportunities',
      msg: 'Namaste! I would like to visit the Ashram and understand how I can volunteer my time with the elders.'
    }
  ];

  const sendWhatsApp = (text) => {
    const encoded = encodeURIComponent(text);
    const url = `https://wa.me/${ASHRAM_PHONE}?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setIsOpen(false);
    setCustomMsg('');
  };

  return (
    <>
      {/* Floating Action Button — bottom left to avoid right-side action buttons */}
      <div className="fixed bottom-6 left-6 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Chat with Ashram Office on WhatsApp"
          className="group relative flex items-center justify-center w-13 h-13 rounded-full bg-gradient-to-tr from-[#128C7E] to-[#25D366] text-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
        >
          {/* Subtle pulse ring */}
          <span className="absolute -inset-1 rounded-full bg-[#25D366]/40 animate-ping opacity-60 pointer-events-none" />

          {/* Icon */}
          {isOpen ? (
            <X className="w-6 h-6 transition-transform rotate-90" />
          ) : (
            <svg
              className="w-7 h-7 fill-current"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          )}

          {/* Quick badge */}
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-orange-600 text-[10px] font-extrabold text-white rounded-full border-2 border-white shadow-xs">
            Seva
          </span>
        </button>
      </div>

      {/* WhatsApp Modal Dialog */}
      {isOpen && (
        <div className="fixed bottom-22 left-6 z-50 w-[90vw] max-w-sm bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200 print:hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#075E54] to-[#128C7E] p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center font-bold text-lg">
                  🕉️
                </div>
                <div>
                  <h3 className="font-extrabold text-sm leading-tight">Ashram Seva Helpdesk</h3>
                  <p className="text-[11px] text-emerald-100">Sant Baba Moni Sahib Vriddh Anand Ashram</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-white/90 mt-2.5 bg-black/10 px-3 py-1.5 rounded-xl">
              🙏 Namaste! Connect directly with the Ashram management for admission, donations & Annadaan.
            </p>
          </div>

          {/* Quick Action List */}
          <div className="p-3.5 space-y-2 max-h-60 overflow-y-auto">
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider px-1">
              Select inquiry topic:
            </p>
            {quickOptions.map(opt => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => sendWhatsApp(opt.msg)}
                  className="w-full text-left p-2.5 rounded-2xl border border-gray-100 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all cursor-pointer flex items-center space-x-3 group"
                >
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#128C7E] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-gray-800 group-hover:text-emerald-800 truncate">
                      {opt.title}
                    </h4>
                    <p className="text-[10px] text-gray-500 truncate">{opt.desc}</p>
                  </div>
                  <Send className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#128C7E] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Custom Message Field */}
          <div className="p-3 bg-gray-50 border-t border-gray-100">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customMsg.trim()) sendWhatsApp(customMsg.trim());
              }}
              className="flex items-center space-x-2"
            >
              <input
                type="text"
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                placeholder="Type your message to Ashram..."
                className="flex-1 px-3 py-2 bg-white rounded-xl border border-gray-200 text-xs focus:border-[#25D366] outline-none"
              />
              <button
                type="submit"
                disabled={!customMsg.trim()}
                className="px-3 py-2 bg-[#25D366] hover:bg-[#128C7E] disabled:opacity-50 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
