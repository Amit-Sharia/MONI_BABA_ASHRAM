import React, { useState, useEffect, useRef } from 'react';
import { Users, Heart, Award, Smile } from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { BASE } from '../../api/client.js';

const iconMap = { Users, Heart, Award, Smile };

const fallbackStats = [
  { key: 'residents', value: '80+', labelKey: 'residents', icon: 'Users', subtitle: 'Elderly Souls Supported', customLabel: 'Elderly People Supported' },
  { key: 'years', value: '2005', labelKey: 'years', icon: 'Award', subtitle: '21+ Years of Continuous Seva', customLabel: 'Serving Since 2005', prefix: 'Since ' },
  { key: 'lonavala', value: '3rd', labelKey: 'lonavala', icon: 'Heart', subtitle: 'Old Age Home Expansion', customLabel: 'Third Home at Lonavala' },
  { key: 'care', value: '100%', labelKey: 'care', icon: 'Smile', subtitle: 'Compassionate Care & Succour', customLabel: 'Non-Profit Elder Sanctuary' },
];

function formatCount(n) {
  if (n >= 100000) return (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + (n >= 100000 ? '' : 'K');
  return String(n);
}

/* ── Animated counter hook ─────────────────────────────── */
function useCountUp(end, inView, duration = 1.2) {
  const [display, setDisplay] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const from = 0;

    function tick(now) {
      const elapsed = (now - start) / 1000;
      const progress = Math.min(elapsed / duration, 1);
      // Fast-start, slow-settle (ease-out cubic with front-load)
      const eased = progress < 0.3
        ? (progress / 0.3) * 0.6 // Quick ramp to 60% in first 30% of time
        : 0.6 + 0.4 * (1 - Math.pow(1 - (progress - 0.3) / 0.7, 3));
      setDisplay(Math.round(from + (end - from) * eased));
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [end, inView, duration]);

  return display;
}

/* ── Single stat card ──────────────────────────────────── */
function StatCard({ stat, index, t, isLive }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });

  // Parse numeric value for count-up
  const numericVal = isLive && !String(stat.numericValue).includes('0')
    ? stat.numericValue
    : parseInt(String(stat.value).replace(/[^0-9]/g, ''), 10) || 0;
  const prefix = String(stat.value).match(/^[^0-9]*/)?.[0] || '';
  const suffix = String(stat.value).match(/[^0-9]*$/)?.[0] || '';
  const animatedNum = useCountUp(numericVal, isInView);

  const IconComponent = iconMap[stat.icon] || Award;

  const showCountUp = numericVal > 0 && isInView;
  // Graceful empty state: no fake "0+" — show an em dash until real data arrives
  const isEmptyStat = numericVal === 0 && stat.numericValue !== undefined;
  const displayValue = isEmptyStat ? '—' : (showCountUp ? `${prefix}${formatCount(animatedNum)}${suffix}` : stat.value);

  return (
    <motion.div
      ref={ref}
      className="p-2 xs:p-2.5 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl md:rounded-3xl bg-gradient-to-b from-orange-50/60 to-amber-50/30 border border-orange-100 hover:border-orange-300 shadow-xs hover:shadow-lg transition-all text-center group"
      initial={{ opacity: 0, y: 30, scale: 0.92 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 30, scale: 0.92 }}
      transition={{
        duration: 0.5,
        delay: index * 0.12,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      whileHover={{ y: -4, transition: { duration: 0.25 } }}
    >
      <motion.div
        className="w-7 h-7 xs:w-8 xs:h-8 sm:w-12 sm:h-12 md:w-14 md:h-14 mx-auto mb-1 sm:mb-3 rounded-lg sm:rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-md"
        whileHover={{ scale: [1, 1.1, 1] }}
        transition={{ type: 'spring', stiffness: 350, damping: 15 }}
      >
        <IconComponent className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-6 sm:h-6 md:w-7 md:h-7" />
      </motion.div>
      <motion.div
        className="text-xs xs:text-sm sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-900 mb-0.5"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={isInView ? { opacity: 1, scale: 1 } : {}}
        transition={{ duration: 0.4, delay: index * 0.12 + 0.15 }}
      >
        {displayValue}
      </motion.div>
      <motion.div
        className="text-[7.5px] xs:text-[9px] sm:text-xs md:text-sm font-bold text-gray-800 leading-tight"
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.4, delay: index * 0.12 + 0.25 }}
      >
        {t('stats', stat.labelKey)}
      </motion.div>
      {stat.subtitle && (
        <motion.div
          className="text-[6.5px] xs:text-[8px] sm:text-[10px] text-gray-400 mt-0.5 truncate hidden xs:block"
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ duration: 0.4, delay: index * 0.12 + 0.3 }}
        >
          {t('statsSubtitles', stat.key) || stat.subtitle}
        </motion.div>
      )}
    </motion.div>
  );
}

export const Stats = () => {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch(`${BASE}/stats`)
      .then(r => r.json())
      .then(data => { if (data.residents !== undefined) setStats(data); })
      .catch(() => {});
  }, []);

  const displayStats = [
    { key: 'residents', value: '80+', labelKey: 'residents', icon: 'Users', subtitle: 'Elderly Souls in Care', customLabel: '80+ Elderly People Supported', numericValue: 80 },
    { key: 'years', value: '2005', labelKey: 'years', icon: 'Award', subtitle: 'Serving Since 2005', customLabel: 'Serving Since 2005', prefix: 'Since ', numericValue: 2005 },
    { key: 'lonavala', value: '3rd', labelKey: 'lonavala', icon: 'Heart', subtitle: 'Under Active Construction', customLabel: 'Third Home at Lonavala', numericValue: 3 },
    { key: 'care', value: '100%', labelKey: 'care', icon: 'Smile', subtitle: 'Dedicated to Humanity', customLabel: '100% Non-Profit Trust', numericValue: 100 },
  ];

  return (
    <section className="py-6 sm:py-12 relative z-20 -mt-5 sm:-mt-10 bg-cream overflow-hidden">
      {/* Soft warmth behind the numbers */}
      <div aria-hidden="true" className="absolute -top-24 left-1/4 w-96 h-96 bg-orange-200/25 rounded-full blur-3xl pointer-events-none" />
      <div aria-hidden="true" className="absolute -bottom-24 right-1/4 w-96 h-96 bg-amber-200/25 rounded-full blur-3xl pointer-events-none" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-4 gap-1.5 xs:gap-2 sm:gap-4 md:gap-6">
          {displayStats.map((stat, i) => (
            <StatCard
              key={stat.key}
              stat={stat}
              index={i}
              t={t}
              isLive={!!stats}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
