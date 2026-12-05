import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

function readStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function syncDocumentColorScheme(theme) {
  const active = theme === 'dark' ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', active);
  }
  document.documentElement.dataset.theme = active;
  return active;
}

export function ThemeProvider({ children }) {
  const [resolvedTheme, setResolvedTheme] = useState(readStoredScheme);

  useEffect(() => {
    syncDocumentColorScheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'color-scheme') {
        setResolvedTheme(e.newValue === 'dark' ? 'dark' : 'light');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleTheme = useCallback(() => {
    setResolvedTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('color-scheme', next);
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ resolvedTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
