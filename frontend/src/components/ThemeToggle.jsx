import { ChevronDown, Moon, Sun } from 'lucide-react';
import useTheme from '../hooks/useTheme.js';

export default function ThemeToggle({ showLabel = false }) {
  const { isDark, toggleTheme } = useTheme();
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? 'Dark' : 'Light';

  return (
    <button
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={[
        'inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        showLabel ? 'gap-2 px-4' : 'w-10'
      ].join(' ')}
      onClick={toggleTheme}
      type="button"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      {showLabel ? <span className="text-sm font-medium text-foreground">{label}</span> : null}
      {showLabel ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : null}
    </button>
  );
}
