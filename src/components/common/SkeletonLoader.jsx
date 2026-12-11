import React from 'react';

/* Shimmer animation is defined globally in index.css as .skeleton-shimmer —
   no per-component <style> injection needed. */

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`rounded-2xl bg-gray-100 p-6 ${className}`}>
      <div className="flex items-center space-x-4 mb-4">
        <div className="w-12 h-12 rounded-2xl skeleton-shimmer" />
        <div className="flex-1 space-y-2">
          <div className="h-4 rounded w-3/4 skeleton-shimmer" />
          <div className="h-3 rounded w-1/2 skeleton-shimmer" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 rounded w-full skeleton-shimmer" />
        <div className="h-3 rounded w-5/6 skeleton-shimmer" />
        <div className="h-3 rounded w-4/6 skeleton-shimmer" />
      </div>
    </div>
  );
}

export function SkeletonRow({ className = '' }) {
  return (
    <div className={`flex items-center space-x-4 py-3 ${className}`}>
      <div className="w-8 h-8 rounded-full skeleton-shimmer" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 rounded w-1/3 skeleton-shimmer" />
        <div className="h-3 rounded w-1/5 skeleton-shimmer" />
      </div>
      <div className="h-6 w-16 rounded-lg skeleton-shimmer" />
    </div>
  );
}

export function SkeletonTable({ rows = 5, className = '' }) {
  return (
    <div className={`space-y-0 ${className}`}>
      <div className="flex items-center px-4 py-3 border-b border-gray-100">
        {['w-1/4', 'w-1/4', 'w-1/6', 'w-1/6'].map((w, i) => (
          <div key={i} className={`h-3 skeleton-shimmer ${w}`} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} className="border-b border-gray-50" />
      ))}
    </div>
  );
}

export function SkeletonGrid({ count = 6, className = '' }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonGalleryGrid({ count = 6, className = '' }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-lift bg-white overflow-hidden border border-gray-100">
          {/* 16:9 image placeholder */}
          <div className="w-full aspect-video skeleton-shimmer" />
          {/* Title bar + category pill */}
          <div className="p-4 space-y-3">
            <div className="h-4 rounded w-3/4 skeleton-shimmer" />
            <div className="h-3 rounded w-1/2 skeleton-shimmer" />
            <div className="flex items-center justify-between">
              <div className="h-5 w-20 rounded-full skeleton-shimmer" />
              <div className="h-5 w-14 rounded-full skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
