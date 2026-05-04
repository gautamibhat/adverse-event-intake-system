import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      className="fixed inset-x-0 bottom-0 z-50 flex h-14 items-center justify-between border-t border-border bg-card/95 px-6 text-sm text-muted-foreground backdrop-blur"
    >
      <div className="flex min-w-0 items-center gap-3">
        <ShieldCheck className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
        <p className="hidden max-w-xl sm:block">
          AE Assist is a secure adverse event intake system designed to support pharmacovigilance and patient safety.
        </p>
        <p className="sm:hidden">Secure adverse event intake.</p>
      </div>

      <div className="hidden text-right lg:block">
        <div className="flex items-center justify-end gap-5 text-primary">
          <a className="hover:no-underline" href="/privacy">Privacy Policy</a>
          <span className="text-muted-foreground">•</span>
          <a className="hover:no-underline" href="/terms">Terms of Use</a>
          <span className="text-muted-foreground">•</span>
          <a className="hover:no-underline" href="mailto:support@example.com">Contact Us</a>
        </div>
        <p className="mt-0.5">© 2024 AE Assist. All rights reserved.</p>
      </div>
    </footer>
  );
}
