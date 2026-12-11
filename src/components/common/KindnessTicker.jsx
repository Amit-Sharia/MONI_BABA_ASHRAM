import React, { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { donationsApi } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';

export function KindnessTicker() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);

  useEffect(() => {
    donationsApi.getRecentWall()
      .then(res => {
        if (res?.items && res.items.length) {
          setItems(res.items);
        }
      })
      .catch(() => {});
  }, []);

  if (!items.length) return null;

  return (
    <div className="bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border-y border-orange-200/70 py-2.5 px-4 overflow-hidden relative">
      <div className="max-w-7xl mx-auto flex items-center">
        {/* Left Badge */}
        <div className="flex items-center space-x-1.5 px-2.5 py-1 bg-orange-600 text-white rounded-lg text-[11px] font-extrabold uppercase shrink-0 z-10 shadow-xs mr-3">
          <Heart className="w-3 h-3 fill-current text-rose-200 animate-pulse" />
          <span>Kindness Wall</span>
        </div>

        {/* Marquee Container */}
        <div className="overflow-x-auto no-scrollbar flex items-center space-x-6 text-xs text-gray-700 whitespace-nowrap">
          {items.map((item, idx) => (
            <div key={item.id || idx} className="inline-flex items-center space-x-2 shrink-0 bg-white/80 backdrop-blur-2xs px-3 py-1 rounded-xl border border-orange-100 shadow-2xs">
              <span className="font-extrabold text-gray-900">{item.name}</span>
              {item.city && <span className="text-[10px] text-gray-500 font-medium">({item.city})</span>}
              <span className="text-orange-600 font-extrabold">₹{Number(item.amount).toLocaleString('en-IN')}</span>
              <span className="text-[11px] text-gray-500 truncate max-w-[180px]">· {item.cause}</span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded-md">✓ Seva Blessed</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
