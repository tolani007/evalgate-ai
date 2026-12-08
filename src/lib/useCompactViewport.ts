import { useEffect, useState } from 'react';

export function useCompactViewport(maxWidthPx = 560): boolean {
  const query = `(max-width: ${maxWidthPx}px)`;

  const [isCompact, setIsCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia(query);
    setIsCompact(mql.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsCompact(e.matches);
    };

    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [query]);

  return isCompact;
}
