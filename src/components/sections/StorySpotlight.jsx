import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const StorySpotlight = () => {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);

  const stories = [
    {
      text: t('storySpotlight', 'story1') || "When Shantabai first arrived, she barely spoke. Three months later, she leads our morning prayer group and has become everyone's \"aai.\" Her transformation reminds us why we do this work.",
      label: t('storySpotlight', 'label1') || "A Resident's Journey",
    },
    {
      text: t('storySpotlight', 'story2') || "At 82, Mr. Deshmukh told us he hadn't celebrated his birthday in 15 years. Our volunteers threw him a surprise party — he cried tears of joy and said it was the happiest day of his life.",
      label: t('storySpotlight', 'label2') || "A Birthday Remembered",
    },
    {
      text: t('storySpotlight', 'story3') || "During the floods, our staff carried 12 bedridden residents to safety on their backs. Not a single life was lost. That night, we all slept in the dining hall together.",
      label: t('storySpotlight', 'label3') || "Through the Storm",
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(c => (c + 1) % stories.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [stories.length]);

  const story = stories[current] || stories[0];

  return (
    <section className="py-16 bg-white card-section">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <div className="flex items-center justify-center space-x-2 mb-6">
          <Heart className="w-4 h-4 text-orange-400 fill-current" />
          <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">
            {t('storySpotlight', 'badge') || 'Stories from the Ashram'}
          </span>
        </div>

        <div className="relative min-h-[140px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 flex flex-col items-center justify-center px-4"
            >
              <p className="text-gray-700 text-base sm:text-lg italic leading-relaxed max-w-2xl">
                &ldquo;{story.text}&rdquo;
              </p>
              <p className="text-orange-700 text-xs font-bold mt-4 uppercase tracking-wider">{story.label}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-center space-x-3 mt-8">
          <button
            type="button"
            onClick={() => setCurrent(c => (c - 1 + stories.length) % stories.length)}
            className="p-2 rounded-full border border-gray-200 text-gray-400 hover:text-orange-500 hover:border-orange-300 transition-colors cursor-pointer"
            aria-label="Previous story"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex space-x-1">
            {stories.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Go to story ${i + 1}`}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer p-1"
              >
                <span className={`h-2 rounded-full transition-all block ${i === current ? 'bg-orange-600 w-6' : 'bg-gray-300 w-2'}`} />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCurrent(c => (c + 1) % stories.length)}
            className="p-2 rounded-full border border-gray-200 text-gray-400 hover:text-orange-500 hover:border-orange-300 transition-colors cursor-pointer"
            aria-label="Next story"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default StorySpotlight;
