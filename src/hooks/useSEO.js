import { useEffect } from 'react';

function updateMetaTag(selector, attribute, value) {
  let element = document.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    const isProperty = selector.startsWith('meta[property=');
    if (isProperty) {
      element.setAttribute('property', selector.slice(15, -2));
    } else {
      element.setAttribute('name', selector.slice(11, -2));
    }
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

/**
 * Custom hook to dynamically update page document title, meta description tag,
 * Open Graph, Twitter Cards, and robots indexing
 */
export function useSEO(title, description, options = {}) {
  // Support both useSEO('Title', 'Desc') and useSEO({ title: '...', description: '...' })
  let actualTitle = typeof title === 'object' && title !== null ? title.title : title;
  let actualDesc = typeof title === 'object' && title !== null ? title.description : description;
  let actualOptions = typeof title === 'object' && title !== null ? title : options;

  const {
    noindex = false,
    image = 'https://monibabaashram.org/logo.png',
    url = typeof window !== 'undefined' ? window.location.href : 'https://monibabaashram.org/'
  } = actualOptions;

  useEffect(() => {
    const fullTitle = actualTitle
      ? `${actualTitle} | Vriddhanand Ashram Non-Profit Trust`
      : 'Vriddhanand Ashram | Dignified Senior Care & Elder Welfare NGO';

    document.title = fullTitle;

    const fullDesc =
      actualDesc ||
      'Vriddhanand Ashram is a registered 80G non-profit organization dedicated to providing 24/7 medical care, housing, and dignity for senior citizens in Pune, Maharashtra.';

    // Description
    updateMetaTag('meta[name="description"]', 'content', fullDesc);

    // Open Graph (WhatsApp, Facebook, LinkedIn)
    updateMetaTag('meta[property="og:title"]', 'content', fullTitle);
    updateMetaTag('meta[property="og:description"]', 'content', fullDesc);
    updateMetaTag('meta[property="og:image"]', 'content', image);
    updateMetaTag('meta[property="og:url"]', 'content', url);
    updateMetaTag('meta[property="og:type"]', 'content', 'website');

    // Twitter Card
    updateMetaTag('meta[name="twitter:card"]', 'content', 'summary_large_image');
    updateMetaTag('meta[name="twitter:title"]', 'content', fullTitle);
    updateMetaTag('meta[name="twitter:description"]', 'content', fullDesc);
    updateMetaTag('meta[name="twitter:image"]', 'content', image);

    // Canonical link tag: guarantees clean URL indexing without session or query tokens
    if (typeof window !== 'undefined') {
      let linkCanonical = document.querySelector('link[rel="canonical"]');
      if (!linkCanonical) {
        linkCanonical = document.createElement('link');
        linkCanonical.setAttribute('rel', 'canonical');
        document.head.appendChild(linkCanonical);
      }
      const canonicalClean = `${window.location.origin}${window.location.pathname}`;
      linkCanonical.setAttribute('href', canonicalClean);
    }

    // Manage robots indexing tag
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!metaRobots) {
        metaRobots = document.createElement('meta');
        metaRobots.name = 'robots';
        document.head.appendChild(metaRobots);
      }
      metaRobots.content = 'noindex, nofollow';
    } else if (metaRobots) {
      metaRobots.content = 'index, follow';
    }
  }, [actualTitle, actualDesc, noindex, image, url]);
}

export default useSEO;
