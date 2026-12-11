import React, { useEffect } from 'react';
import { Check, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const toastVariants = {
  hidden: { opacity: 0, x: 80, y: 0, scale: 0.85 },
  visible: {
    opacity: 1, x: 0, y: 0, scale: 1,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  exit: {
    opacity: 0, x: 80, y: 0, scale: 0.9,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
};

const iconVariants = {
  hidden: { scale: 0, rotate: -90 },
  visible: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 500, damping: 15, delay: 0.1 } },
};

const progressBarVariants = {
  hidden: { scaleX: 1 },
  visible: {
    scaleX: 0,
    transition: { duration: 4, ease: 'linear' },
  },
};

export const Toast = ({ message, type = 'info', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: 'bg-emerald-600 text-white border-emerald-700',
    error: 'bg-rose-600 text-white border-rose-700',
    info: 'bg-blue-600 text-white border-blue-700',
  };

  const progressStyles = {
    success: 'bg-emerald-400',
    error: 'bg-rose-400',
    info: 'bg-blue-400',
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed bottom-6 right-6 z-50 flex flex-col"
        variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
        initial="hidden"
        animate="visible"
        exit="hidden"
      >
        <motion.div
          className={`relative flex items-center space-x-3 px-5 py-3.5 rounded-2xl shadow-2xl border text-sm font-medium overflow-hidden ${styles[type]}`}
          variants={toastVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          layout
        >
          <motion.div variants={iconVariants}>
            {type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          </motion.div>
          <span>{message}</span>
          <motion.button
            onClick={onClose}
            className="p-1 hover:opacity-80 transition-opacity cursor-pointer"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.85 }}
          >
            <X className="w-4 h-4" />
          </motion.button>

          {/* Shrinking progress bar at bottom */}
          <motion.div
            className={`absolute bottom-0 left-0 right-0 h-1 origin-left ${progressStyles[type]}`}
            variants={progressBarVariants}
            initial="hidden"
            animate="visible"
          />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
