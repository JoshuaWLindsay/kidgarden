'use strict';
// Shared by the static games and Next. Never overwrite the map or crop saves.
const gardenSeason = (() => {
  const key = 'kidgarden-season';
  const pending = 'kidgarden-new-ornament';
  const colors = ['red', 'blue', 'gold'];
  const ornament = color => 'kidgarden-ornament-' + color;

  function active(date = new Date()) {
    try {
      const choice = sessionStorage.getItem(key);
      if (choice) return choice === 'christmas';
    } catch {}
    return date.getMonth() === 11;
  }

  function choose(christmas) {
    try { sessionStorage.setItem(key, christmas ? 'christmas' : 'garden'); } catch {}
  }

  function found(color) {
    try { if (localStorage.getItem(ornament(color)) === '1') return true; } catch {}
    try { return sessionStorage.getItem(ornament(color)) === '1'; } catch { return false; }
  }

  function collect(color) {
    if (!colors.includes(color) || found(color)) return false;
    try { localStorage.setItem(ornament(color), '1'); }
    catch {
      try { sessionStorage.setItem(ornament(color), '1'); } catch { return false; }
    }
    try { sessionStorage.setItem(pending, color); } catch {}
    return true;
  }

  function homecoming() {
    try {
      const color = sessionStorage.getItem(pending);
      sessionStorage.removeItem(pending);
      if (colors.includes(color)) return color;
    } catch {}
    return null;
  }
  return { active, choose, colors, found, collect, homecoming };
})();

if (typeof module !== 'undefined') module.exports = gardenSeason;
