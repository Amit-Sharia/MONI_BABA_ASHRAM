import React from 'react';
import { Inbox, Plus, Heart, Camera, CalendarDays, Users, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';

const iconMap = {
  default: Inbox,
  donate: Heart,
  gallery: Camera,
  events: CalendarDays,
  volunteers: Users,
  messages: MessageSquare,
};

export function EmptyState({
  icon = 'default',
  title = 'Nothing here yet',
  description = 'No data has been added to this section.',
  actionLabel,
  actionHref,
  onAction,
}) {
  const IconComponent = iconMap[icon] || Inbox;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <motion.div
        className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-5"
        initial={{ scale: 0.5, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 250, damping: 18 }}
      >
        <IconComponent className="w-7 h-7 text-gray-400" strokeWidth={1.5} />
      </motion.div>
      <motion.h3
        className="text-base font-bold text-gray-700 mb-1.5"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {title}
      </motion.h3>
      <motion.p
        className="text-sm text-gray-500 max-w-xs mb-5"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.18 }}
      >
        {description}
      </motion.p>
      {(actionLabel && (actionHref || onAction)) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.26 }}
        >
          {actionHref ? (
            <motion.a
              href={actionHref}
              className="inline-flex items-center px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              {actionLabel}
            </motion.a>
          ) : (
            <motion.button
              onClick={onAction}
              className="inline-flex items-center px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              {actionLabel}
            </motion.button>
          )}
        </motion.div>
      )}
    </div>
  );
}