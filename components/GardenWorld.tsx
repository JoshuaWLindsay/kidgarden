'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';

import season from '@/public/garden-hub/season';

const initial = { night: false, still: false, christmas: false };
// Pages opened from a link inside the site change theme before they are drawn.
const useThemeEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
// The first page drawn is server HTML, so set its theme before React loads.
// Keep these rules in step with refresh() below and public/garden-hub/season.js.
const firstTheme = `(function (el) {
  var now = new Date(), hour = now.getHours(), night = hour < 6 || hour >= 19, christmas = now.getMonth() === 11;
  try {
    var time = sessionStorage.getItem('kidgarden-hub-time'), season = sessionStorage.getItem('kidgarden-season');
    if (time) night = time === 'night';
    if (season) christmas = season === 'christmas';
  } catch (e) {}
  el.dataset.night = night;
  el.dataset.christmas = christmas;
})(document.currentScript.parentElement)`;
const GardenSettings = createContext(initial);

export function useGardenWorld() {
  return useContext(GardenSettings);
}

export default function GardenWorld({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [world, setWorld] = useState(initial);

  useThemeEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function refresh() {
      const hour = new Date().getHours();
      let night = hour < 6 || hour >= 19;
      let still = reduced.matches;
      try {
        const time = sessionStorage.getItem('kidgarden-hub-time');
        if (time) night = time === 'night';
        still ||= JSON.parse(localStorage.getItem('kidgarden-hub-v1') || '{}')?.paused === true;
      } catch { /* Use device preferences when storage is unavailable. */ }
      setWorld({ night, still, christmas: season.active() });
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    reduced.addEventListener('change', refresh);
    return () => {
      window.removeEventListener('pageshow', refresh);
      reduced.removeEventListener('change', refresh);
    };
  }, []);

  return (
    <GardenSettings.Provider value={world}>
      <div className={`garden ${className}`} data-christmas={world.christmas} data-night={world.night} data-still={world.still} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: firstTheme }} />
        {children}
      </div>
    </GardenSettings.Provider>
  );
}
