import React, { Suspense } from 'react';
import 'yet-another-react-lightbox/styles.css';

/* Lazy-load the lightbox component so the JS bundle isn't blocked */
const Lightbox = React.lazy(() =>
  import('yet-another-react-lightbox').then((mod) => ({
    default: mod.Lightbox,
  }))
);

/* ── Fallback shown while the lightbox chunk loads ──────────────────────── */
function LightboxFallback() {
  return (
    <div className="fixed inset-0 z-[70] bg-black/95 flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-white/30 border-t-white rounded-full" />
    </div>
  );
}

/**
 * PhotoLightbox — full-screen zoomable / swipeable viewer.
 *
 * Props:
 *   slides   : [{ src, alt, title }]   — images to display
 *   index    : number                   — initially selected slide
 *   open     : boolean                  — visibility toggle
 *   onClose  : () => void              — close handler (Escape / click outside)
 *   onIndexChange : (idx: number) => void  — callback when user navigates
 */
export function PhotoLightbox({ slides, index, open, onClose, onIndexChange }) {
  if (!open || !slides?.length) return null;

  /* Build the slide array that yarl expects (it reads `src` and optional `alt`) */
  const lightboxSlides = slides.map((s) => ({
    src: s.src,
    alt: s.alt || '',
    title: s.title || '',
  }));

  return (
    <Suspense fallback={<LightboxFallback />}>
      <Lightbox
        open={open}
        close={onClose}
        index={index}
        slides={lightboxSlides}
        on={{ view: ({ index: idx }) => onIndexChange?.(idx) }}
        render={{
          /* Show caption below the image */
          caption: ({ slide }) =>
            slide.title ? (
              <div className="yarll-caption">
                <span>{slide.title}</span>
              </div>
            ) : undefined,
        }}
        /* Enable pinch-zoom on mobile via the built-in Zoom plugin */
        zoom={{
          scrollToZoom: true,
          maxZoomPixelRatio: 3,
        }}
        /* Keyboard navigation (arrow keys, Escape) is built-in */
        keyboard={{ move: true, close: true }}
        styles={{
          container: {
            backgroundColor: 'rgba(0,0,0,0.95)',
          },
          thumbnail: {
            borderColor: '#fff',
          },
        }}
      />
    </Suspense>
  );
}
