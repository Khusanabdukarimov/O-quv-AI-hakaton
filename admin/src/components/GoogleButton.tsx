import { useEffect, useRef, useState } from 'react';

/** Google Identity Services client id, baked in at build time. Empty = the whole Google block is hidden. */
export const GOOGLE_CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';

interface Gsi {
  accounts: { id: {
    initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
    renderButton(el: HTMLElement, o: Record<string, unknown>): void;
  } };
}
declare global { interface Window { google?: Gsi } }

let scriptP: Promise<Gsi> | null = null;
const loadGsi = () => (scriptP ??= new Promise<Gsi>((ok, fail) => {
  if (window.google?.accounts) return ok(window.google);
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = () => { if (window.google) ok(window.google); else { scriptP = null; fail(new Error('Google xizmati yuklanmadi')); } };
  s.onerror = () => { scriptP = null; s.remove(); fail(new Error("Google xizmatiga ulanib bo'lmadi")); };
  document.head.appendChild(s);
}));

const GLogo = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/**
 * "Google bilan kirish" for the login card. Renders Google's own button (Identity Services) and hands the
 * ID-token `credential` to `onCredential`; the caller posts it to POST /auth/google and checks the role.
 * Returns null when no client id is set. If Google's script cannot load, a plain button retries on click.
 */
export function GoogleButton({ onCredential, onError }: { onCredential: (credential: string) => void; onError: (message: string) => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const credRef = useRef(onCredential);
  credRef.current = onCredential;
  const errRef = useRef(onError);
  errRef.current = onError;
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let gone = false;
    loadGsi().then(g => {
      if (gone || !slot.current) return;
      g.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: ({ credential }) => credRef.current(credential) });
      slot.current.replaceChildren();
      const dark = document.documentElement.classList.contains('dark');
      g.accounts.id.renderButton(slot.current, {
        theme: dark ? 'filled_black' : 'outline', size: 'large', shape: 'pill', text: 'signin_with',
        logo_alignment: 'center', width: Math.min(Math.round(slot.current.offsetWidth) || 324, 400), locale: 'uz',
      });
    }).catch(e => { if (gone) return; setFailed(true); errRef.current(e instanceof Error ? e.message : 'Google xizmati yuklanmadi'); });
    return () => { gone = true; };
  }, [attempt]);

  if (!GOOGLE_CLIENT_ID) return null;
  if (failed) {
    return <button type="button" className="btn btn-soft min-h-[44px] w-full" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}><GLogo />Google bilan kirish</button>;
  }
  return <div ref={slot} className="flex min-h-[44px] w-full justify-center" data-testid="google-slot" />;
}
