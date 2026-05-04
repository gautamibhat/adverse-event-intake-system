import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'ae-assist-theme';
const THEMES = ['light', 'dark'];

function getSystemTheme() {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme() {
  if (typeof window === 'undefined') {
    return 'light';
  }

  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  return THEMES.includes(savedTheme) ? savedTheme : getSystemTheme();
}

function applyTheme(theme) {
  const nextTheme = THEMES.includes(theme) ? theme : 'light';
  document.documentElement.classList.toggle('dark', nextTheme === 'dark');
  document.documentElement.dataset.theme = nextTheme;
  window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
}

export default function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  return {
    isDark: theme === 'dark',
    setTheme,
    theme,
    toggleTheme
  };
}
