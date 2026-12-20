'use client';
import { createContext, useContext, useEffect, useState } from 'react';

type Preference = 'yes' | 'no' | null;
const MuzakContext = createContext({ preference: null as Preference, appleDevice: false, ready: false, muzak: false, remember: (_value: 'yes' | 'no') => {} });

export default function MuzakProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreference] = useState<Preference>(null);
  const [ready, setReady] = useState(false);
  const [appleDevice, setAppleDevice] = useState(false);
  const remember = (value: 'yes' | 'no') => {
    setPreference(value);
    try { localStorage.setItem('slub.muzak', value); } catch {}
  };
  useEffect(() => {
    setAppleDevice(/Mac|iPhone|iPad|iPod/.test(navigator.platform) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0));
    const url = new URL(window.location.href);
    if (url.searchParams.get('muzak') === '1') {
      remember('yes');
      url.searchParams.delete('muzak');
      window.history.replaceState(window.history.state, '', url.href);
    } else {
      try {
        const value = localStorage.getItem('slub.muzak');
        if (value === 'yes' || value === 'no') setPreference(value);
      } catch {}
    }
    setReady(true);
  }, []);
  return <MuzakContext.Provider value={{ preference, appleDevice, ready, muzak: appleDevice && preference === 'yes', remember }}>{children}</MuzakContext.Provider>;
}

export const useMuzak = () => useContext(MuzakContext);
