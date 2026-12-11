import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const ASHRAM_MEDIA_ITEMS = [
  {
    key: 'pick1',
    src: '/ashram-media/pickimage/ashram-pick-1.jpeg',
    defaultTitle: 'Ashram Community & Elder Care',
    defaultCaption: 'Residents and volunteers sharing joyful moments of seva',
    defaultLocation: 'SBMS Ashram, Akurdi',
    defaultTag: 'Community'
  },
  {
    key: 'pick2',
    src: '/ashram-media/pickimage/ashram-pick-2.jpeg',
    defaultTitle: 'Spiritual Gathering & Blessings',
    defaultCaption: 'Devotional assembly and spiritual activities at the Ashram',
    defaultLocation: 'Main Sanctuary, Pune',
    defaultTag: 'Spiritual Life'
  },
  {
    key: 'pick3',
    src: '/ashram-media/pickimage/ashram-pick-3.jpeg',
    defaultTitle: 'Ashram Grounds & Landscape',
    defaultCaption: 'Beautiful ashram campus with serene natural surroundings',
    defaultLocation: 'SBMS Ashram Campus',
    defaultTag: 'Campus Life'
  },
  {
    key: 'pick4',
    src: '/ashram-media/pickimage/ashram-pick-4.jpeg',
    defaultTitle: 'Elder Residents in Daily Activity',
    defaultCaption: 'Elders engaged in fulfilling daily routines and recreation',
    defaultLocation: 'Akurdi Ashram',
    defaultTag: 'Elder Care'
  },
  {
    key: 'pick5',
    src: '/ashram-media/pickimage/ashram-pick-5.jpeg',
    defaultTitle: 'Seva & Volunteering',
    defaultCaption: 'Dedicated volunteers providing compassionate seva to the elderly',
    defaultLocation: 'SBMS Vriddh Anand Ashram',
    defaultTag: 'Volunteer Seva'
  },
  {
    key: 'pick6',
    src: '/ashram-media/pickimage/ashram-pick-6.jpeg',
    defaultTitle: 'Nutritious Meals & Dining',
    defaultCaption: 'Fresh vegetarian meals served with love and care every day',
    defaultLocation: 'Ashram Dining Hall',
    defaultTag: 'Nutrition'
  },
  {
    key: 'pick7',
    src: '/ashram-media/pickimage/ashram-pick-7.jpeg',
    defaultTitle: 'Cultural Events & Celebrations',
    defaultCaption: 'Joyful cultural programs and festival celebrations for residents',
    defaultLocation: 'Event Hall, Ashram',
    defaultTag: 'Cultural Events'
  },
  {
    key: 'pick8',
    src: '/ashram-media/pickimage/ashram-pick-8.jpeg',
    defaultTitle: 'Prayer & Morning Devotion',
    defaultCaption: 'Peaceful morning prayers and devotional gatherings at the temple',
    defaultLocation: 'Ashram Temple',
    defaultTag: 'Spiritual Peace'
  },
  {
    key: 'pick9',
    src: '/ashram-media/pickimage/ashram-pick-9.jpeg',
    defaultTitle: 'Medical Care & Wellness',
    defaultCaption: 'Regular health checkups and medical support for all residents',
    defaultLocation: 'Healthcare Wing',
    defaultTag: 'Healthcare'
  },
  {
    key: 'pick10',
    src: '/ashram-media/pickimage/ashram-pick-10.jpeg',
    defaultTitle: 'Green Garden & Nature Walks',
    defaultCaption: 'Residents enjoying peaceful walks in the lush ashram gardens',
    defaultLocation: 'Ashram Garden',
    defaultTag: 'Nature & Wellness'
  },
  {
    key: 'pick11',
    src: '/ashram-media/pickimage/ashram-pick-11.jpeg',
    defaultTitle: 'Festive Celebrations',
    defaultCaption: 'Colourful festive events bringing joy to the ashram community',
    defaultLocation: 'SBMS Ashram Grounds',
    defaultTag: 'Festivals'
  },
  {
    key: 'pick12',
    src: '/ashram-media/pickimage/ashram-pick-12.jpeg',
    defaultTitle: 'Community Gathering & Bonding',
    defaultCaption: 'Elders and staff sharing heartfelt moments of community togetherness',
    defaultLocation: 'Common Hall',
    defaultTag: 'Community'
  },
];

// All 33 pickimage photos for infinite scroll strip
export const ALL_ASHRAM_PICK_IMAGES = [
  { id: 1, src: '/ashram-media/pickimage/ashram-pick-1.jpeg', name: 'Ashram Community Gathering' },
  { id: 2, src: '/ashram-media/pickimage/ashram-pick-2.jpeg', name: 'Spiritual Blessings & Prayers' },
  { id: 3, src: '/ashram-media/pickimage/ashram-pick-3.jpeg', name: 'Ashram Campus Grounds' },
  { id: 4, src: '/ashram-media/pickimage/ashram-pick-4.jpeg', name: 'Elder Daily Activities' },
  { id: 5, src: '/ashram-media/pickimage/ashram-pick-5.jpeg', name: 'Volunteer Seva' },
  { id: 6, src: '/ashram-media/pickimage/ashram-pick-6.jpeg', name: 'Nutritious Vegetarian Meals' },
  { id: 7, src: '/ashram-media/pickimage/ashram-pick-7.jpeg', name: 'Cultural Celebrations' },
  { id: 8, src: '/ashram-media/pickimage/ashram-pick-8.jpeg', name: 'Morning Devotion & Temple' },
  { id: 9, src: '/ashram-media/pickimage/ashram-pick-9.jpeg', name: 'Medical Care & Wellness' },
  { id: 10, src: '/ashram-media/pickimage/ashram-pick-10.jpeg', name: 'Garden Walks & Nature' },
  { id: 11, src: '/ashram-media/pickimage/ashram-pick-11.jpeg', name: 'Festive Events' },
  { id: 12, src: '/ashram-media/pickimage/ashram-pick-12.jpeg', name: 'Community Bonding' },
  { id: 13, src: '/ashram-media/pickimage/ashram-pick-13.jpeg', name: 'Ashram Infrastructure' },
  { id: 14, src: '/ashram-media/pickimage/ashram-pick-14.jpeg', name: 'Elder Personal Care' },
  { id: 15, src: '/ashram-media/pickimage/ashram-pick-15.jpeg', name: 'Recreation & Activities' },
  { id: 16, src: '/ashram-media/pickimage/ashram-pick-16.jpeg', name: 'Elders in Harmony' },
  { id: 17, src: '/ashram-media/pickimage/ashram-pick-17.jpeg', name: 'Ashram Garden Views' },
  { id: 18, src: '/ashram-media/pickimage/ashram-pick-18.jpeg', name: 'Cultural Programme' },
  { id: 19, src: '/ashram-media/pickimage/ashram-pick-19.jpeg', name: 'Resident Life & Comfort' },
  { id: 20, src: '/ashram-media/pickimage/ashram-pick-20.jpeg', name: 'Support & Compassionate Seva' },
  { id: 21, src: '/ashram-media/pickimage/ashram-pick-21.jpeg', name: 'Ashram Dining & Nutrition' },
  { id: 22, src: '/ashram-media/pickimage/ashram-pick-22.jpeg', name: 'Spiritual Retreat' },
  { id: 23, src: '/ashram-media/pickimage/ashram-pick-23.jpeg', name: 'Elder Welfare & Healthcare' },
  { id: 24, src: '/ashram-media/pickimage/ashram-pick-24.jpeg', name: 'Campus Life — Morning' },
  { id: 25, src: '/ashram-media/pickimage/ashram-pick-25.jpeg', name: 'Community Prayer Circle' },
  { id: 26, src: '/ashram-media/pickimage/ashram-pick-26.jpeg', name: 'Festival Celebration' },
  { id: 27, src: '/ashram-media/pickimage/ashram-pick-27.jpeg', name: 'Devoted Volunteers at Work' },
  { id: 28, src: '/ashram-media/pickimage/ashram-pick-28.jpeg', name: 'Ashram Hill View Grounds' },
  { id: 29, src: '/ashram-media/pickimage/ashram-pick-29.jpeg', name: 'Senior Care Excellence' },
  { id: 30, src: '/ashram-media/pickimage/ashram-pick-30.jpeg', name: 'Ashram Chapel & Sanctuary' },
  { id: 31, src: '/ashram-media/pickimage/ashram-pick-31.jpeg', name: 'Daily Life at the Ashram' },
  { id: 32, src: '/ashram-media/pickimage/ashram-pick-32.jpeg', name: 'Seva & Humanitarian Work' },
  { id: 33, src: '/ashram-media/pickimage/ashram-pick-33.jpeg', name: 'Ashram Family Portrait' },
];

const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0.6,
    scale: 0.98
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: 'spring', stiffness: 280, damping: 28 },
      opacity: { duration: 0.25 },
      scale: { duration: 0.25 }
    }
  },
  exit: (direction) => ({
    zIndex: 0,
    x: direction < 0 ? '100%' : '-100%',
    opacity: 0.6,
    scale: 0.98,
    transition: {
      x: { type: 'spring', stiffness: 280, damping: 28 },
      opacity: { duration: 0.25 },
      scale: { duration: 0.25 }
    }
  })
};

const swipeConfidenceThreshold = 10000;
const swipePower = (offset, velocity) => Math.abs(offset) * velocity;

// Infinite Horizontal Scroll Strip
export const AshramPhotoStrip = ({ className = '' }) => {
  const stripRef = useRef(null);
  // Duplicate the images array for seamless looping
  const doubled = [...ALL_ASHRAM_PICK_IMAGES, ...ALL_ASHRAM_PICK_IMAGES];

  return (
    <div className={`overflow-hidden ${className}`} aria-label="Ashram photo gallery strip">
      <style>{`
        @keyframes ashram-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .ashram-strip-inner {
          display: flex;
          gap: 12px;
          animation: ashram-scroll 60s linear infinite;
          width: max-content;
        }
        .ashram-strip-inner:hover {
          animation-play-state: paused;
        }
      `}</style>
      <div className="ashram-strip-inner" ref={stripRef}>
        {doubled.map((img, idx) => (
          <div
            key={`${img.id}-${idx}`}
            className="flex-shrink-0 group relative"
            style={{ width: '200px' }}
          >
            <div className="relative h-28 rounded-xl overflow-hidden shadow-md border border-orange-100 bg-gray-100">
              <img
                src={img.src}
                alt={img.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="absolute bottom-0 left-0 right-0 p-2 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                <p className="text-white text-[9px] font-bold leading-tight truncate drop-shadow">{img.name}</p>
              </div>
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-gray-600 text-center truncate px-1">{img.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AshramImageShowcase = ({ className = '' }) => {
  const { t } = useLanguage();
  const [[page, direction], setPage] = useState([0, 0]);
  const [isPaused, setIsPaused] = useState(false);

  const total = ASHRAM_MEDIA_ITEMS.length;
  const currentIndex = ((page % total) + total) % total;

  const paginate = useCallback((newDirection) => {
    setPage(([prevPage]) => [prevPage + newDirection, newDirection]);
  }, []);

  const goToSlide = useCallback((targetIndex) => {
    const newDir = targetIndex > currentIndex ? 1 : -1;
    setPage([targetIndex, newDir]);
  }, [currentIndex]);

  // Autoplay (5s cycle)
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      paginate(1);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, paginate]);

  const rawItem = ASHRAM_MEDIA_ITEMS[currentIndex];

  // Translated item attributes
  const title = t('showcase', rawItem.key + 'Title') || rawItem.defaultTitle;
  const caption = t('showcase', rawItem.key + 'Caption') || rawItem.defaultCaption;
  const location = t('showcase', rawItem.key + 'Loc') || rawItem.defaultLocation;
  const tag = t('showcase', rawItem.key + 'Tag') || rawItem.defaultTag;

  return (
    <div 
      className={`w-full ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* ── Outer Card Wrapper: 100% Unobstructed Image + Attached Clean Bar Below ── */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-lg sm:shadow-xl border border-gray-200/90 bg-white transition-all duration-300">
        
        {/* Generously Sized Aspect Ratio Container */}
        <div className="relative aspect-[4/3] sm:aspect-[16/10] md:aspect-[4/3] lg:aspect-[16/11] h-[200px] xs:h-[230px] sm:h-[310px] md:h-[380px] lg:h-[440px] w-full overflow-hidden bg-gray-900 group">
          
          {/* Sliding Carousel Images with Horizontal Animation */}
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={page}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.8}
              onDragEnd={(e, { offset, velocity }) => {
                const swipe = swipePower(offset.x, velocity.x);
                if (swipe < -swipeConfidenceThreshold) {
                  paginate(1);
                } else if (swipe > swipeConfidenceThreshold) {
                  paginate(-1);
                }
              }}
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
            >
              <img
                src={rawItem.src}
                alt={title}
                className="w-full h-full object-cover hero-showcase-img select-none pointer-events-none"
                loading="eager" fetchPriority="high" width="670" height="503"
              />
            </motion.div>
          </AnimatePresence>

          {/* Top Floating Badges */}
          <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-20 hidden sm:flex items-center space-x-1.5 sm:space-x-2 pointer-events-none">
            <span className="px-2.5 py-1 sm:px-3 sm:py-1 rounded-full bg-white/95 backdrop-blur-md text-gray-900 text-[9px] sm:text-xs font-bold inline-flex items-center space-x-1 shadow-sm border border-black/5">
              <MapPin className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-red-600 shrink-0" />
              <span>{location}</span>
            </span>
            <span className="px-2.5 py-1 sm:px-3 sm:py-1 rounded-full bg-orange-600/95 backdrop-blur-md text-white text-[9px] sm:text-xs font-bold shadow-sm">
              {tag}
            </span>
          </div>

          {/* Left / Right Circular Navigation Arrows */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); paginate(-1); }}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-sm shadow-md transition-all cursor-pointer hover:scale-110 active:scale-95 z-30 pointer-events-auto border border-white/20"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); paginate(1); }}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-sm shadow-md transition-all cursor-pointer hover:scale-110 active:scale-95 z-30 pointer-events-auto border border-white/20"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Faded inside-the-photo overlay with soft warm lighting */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent pt-8 sm:pt-12 pb-2 sm:pb-3 px-2.5 sm:px-4 pointer-events-none flex flex-col justify-end">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1 text-left space-y-1 pointer-events-auto">
                {/* Descriptive button / tag badge inside photo */}
                <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 text-white text-[9px] sm:text-[11px] font-semibold transition-all">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>{tag} • {location}</span>
                </div>
                <h3 className="text-xs sm:text-base font-extrabold text-white leading-tight drop-shadow-md truncate">
                  {title}
                </h3>
                <p className="hidden sm:block text-[10px] sm:text-xs text-white/85 font-medium leading-snug drop-shadow-sm line-clamp-1">
                  "{caption}"
                </p>
              </div>

              {/* Faded micro-dots inside the photo */}
              <div className="flex items-center gap-1 shrink-0 pb-1 pointer-events-auto">
                {ASHRAM_MEDIA_ITEMS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); goToSlide(idx); }}
                    aria-label={`Go to photo ${idx + 1}`}
                    className="p-0.5 cursor-pointer flex items-center justify-center transition-transform hover:scale-125"
                  >
                    <span
                      className={`block rounded-full transition-all duration-300 ${
                        idx === currentIndex
                          ? "w-4 h-1.5 bg-orange-500 shadow-md ring-1 ring-white/50"
                          : "w-1.5 h-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        
        
      </div>
    </div>
  );
};

export default AshramImageShowcase;
