import { useState, useEffect } from 'react';

/**
 * Adaptive Network Status Hook
 * Detects 2G/3G/4G, Data Saver, and offline state to allow UI components
 * to adapt gracefully on slow networks and preserve mobile battery/data.
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSlowConnection, setIsSlowConnection] = useState(() => {
    if (typeof navigator === 'undefined' || !navigator.connection) return false;
    const conn = navigator.connection;
    return Boolean(conn.saveData || ['slow-2g', '2g', '3g'].includes(conn.effectiveType));
  });
  const [effectiveType, setEffectiveType] = useState(() => {
    return typeof navigator !== 'undefined' && navigator.connection ? navigator.connection.effectiveType : '4g';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const conn = navigator.connection;
    const handleConnectionChange = () => {
      if (conn) {
        setIsSlowConnection(Boolean(conn.saveData || ['slow-2g', '2g', '3g'].includes(conn.effectiveType)));
        setEffectiveType(conn.effectiveType || '4g');
      }
    };

    if (conn) {
      conn.addEventListener('change', handleConnectionChange);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (conn) {
        conn.removeEventListener('change', handleConnectionChange);
      }
    };
  }, []);

  return { isOnline, isSlowConnection, effectiveType };
}
