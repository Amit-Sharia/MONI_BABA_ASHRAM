import React from 'react';
import { motion } from 'framer-motion';

/* ── Reusable animation presets ────────────────────────────── */
const presets = {
  up: {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0 },
  },
  down: {
    hidden: { opacity: 0, y: -16 },
    visible: { opacity: 1, y: 0 },
  },
  left: {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 },
  },
  right: {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.85 },
    visible: { opacity: 1, scale: 1 },
  },
  blur: {
    hidden: { opacity: 0, filter: 'blur(8px)', y: 8 },
    visible: { opacity: 1, filter: 'blur(0px)', y: 0 },
  },
};

/* ── Stagger container helper ──────────────────────────────── */
export const StaggerContainer = ({ children, className = '', staggerDelay = 0.08, direction = 'up' }) => {
  const preset = presets[direction] || presets.up;
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-20px' }}
      transition={{ staggerChildren: staggerDelay }}
      variants={{
        hidden: {},
        visible: {},
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ── Stagger child item ────────────────────────────────────── */
export const StaggerItem = ({ children, className = '', direction = 'up', duration = 0.4 }) => {
  const preset = presets[direction] || presets.up;
  return (
    <motion.div
      variants={preset}
      transition={{ duration, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ── Main FadeInWhenVisible (enhanced) ─────────────────────── */
export const FadeInWhenVisible = ({
  children,
  delay = 0,
  duration = 0.4,
  direction = 'up',
  className = '',
  once = true,
  margin = '-20px',
  scale,
  blur,
}) => {
  let hidden = { opacity: 0 };
  let visible = { opacity: 1 };

  const preset = presets[direction];
  if (preset) {
    hidden = { ...hidden, ...preset.hidden };
    visible = { ...visible, ...preset.visible };
  }

  if (scale !== undefined) {
    hidden.scale = scale;
    visible.scale = 1;
  }

  if (blur) {
    hidden.filter = 'blur(8px)';
    visible.filter = 'blur(0px)';
  }

  return (
    <motion.div
      initial={hidden}
      whileInView={visible}
      viewport={{ once, margin }}
      transition={{ duration, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default FadeInWhenVisible;
