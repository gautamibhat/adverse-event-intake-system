import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur">
      <div className="flex h-12 items-center justify-center px-4 text-xs text-muted-foreground sm:justify-between sm:px-6 lg:px-8">
        <p className="hidden sm:block">
          © 2026 AE Assist. All rights reserved.
        </p>

        <nav className="flex items-center gap-3 text-primary">
          <Link className="hover:text-primary/80 hover:no-underline" to="/privacy">
            Privacy
          </Link>
          <span className="text-muted-foreground">•</span>
          <Link className="hover:text-primary/80 hover:no-underline" to="/terms">
            Terms
          </Link>
          <span className="text-muted-foreground">•</span>
          <a
            className="hover:text-primary/80 hover:no-underline"
            href="mailto:support@example.com"
          >
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}