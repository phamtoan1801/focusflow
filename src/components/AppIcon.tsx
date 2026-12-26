import type { AppIconTheme } from '../types';

export interface AppIconPalette {
  id: AppIconTheme;
  label: string;
  lightTop: string;
  lightBottom: string;
  darkTop: string;
  darkBottom: string;
  darkArcStart: string;
  darkArcEnd: string;
  darkDot: string;
}

export const APP_ICON_PALETTES: Record<AppIconTheme, AppIconPalette> = {
  blue: {
    id: 'blue',
    label: 'Xanh Cổ Điển',
    lightTop: '#0a8cff',
    lightBottom: '#0055d4',
    darkTop: '#1b202c',
    darkBottom: '#0c0e14',
    darkArcStart: '#5ac8fa',
    darkArcEnd: '#0a84ff',
    darkDot: '#64d2ff',
  },
  mint: {
    id: 'mint',
    label: 'Bạc Hà',
    lightTop: '#00c8b3',
    lightBottom: '#007f8c',
    darkTop: '#142326',
    darkBottom: '#0a1214',
    darkArcStart: '#5eead4',
    darkArcEnd: '#00c8b3',
    darkDot: '#64f4de',
  },
  orange: {
    id: 'orange',
    label: 'Cam Năng Lượng',
    lightTop: '#ff9500',
    lightBottom: '#d94e07',
    darkTop: '#261b12',
    darkBottom: '#140e09',
    darkArcStart: '#ffd60a',
    darkArcEnd: '#ff9f0a',
    darkDot: '#ffd60a',
  },
};

export const APP_ICON_ORDER: AppIconTheme[] = ['blue', 'mint', 'orange'];

interface AppIconProps {
  theme?: AppIconTheme;
  size?: number;
  className?: string;
}

/**
 * Layered geometric FocusFlow app icon matching Apple HIG (app-icons.md):
 * full-bleed square artwork inside a squircle mask, concentric track,
 * 270° luminous sweep arc, and centered focal dot. Adapts to light/dark mode.
 */
export function AppIcon({ theme = 'blue', size = 32, className }: AppIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`ff-app-icon ff-app-icon--${theme}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <rect className="ff-app-icon__bg" x="0" y="0" width="64" height="64" rx="14.5" />
      <circle
        className="ff-app-icon__track"
        cx="32"
        cy="32"
        r="18"
        fill="none"
        strokeWidth="5.5"
      />
      <path
        className="ff-app-icon__arc"
        d="M 32 14 A 18 18 0 1 1 14 32"
        fill="none"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle className="ff-app-icon__dot" cx="32" cy="32" r="4.2" />
    </svg>
  );
}

/** Updates browser tab favicon dynamically when user switches App Icon theme. */
export function updateDocumentFavicon(theme: AppIconTheme): void {
  const p = APP_ICON_PALETTES[theme];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.lightTop}"/><stop offset="100%" stop-color="${p.lightBottom}"/></linearGradient><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.darkTop}"/><stop offset="100%" stop-color="${p.darkBottom}"/></linearGradient><style>rect{fill:url(#l)}.t{stroke:rgba(255,255,255,.28)}.a{stroke:#fff}.o{fill:#fff}@media(prefers-color-scheme:dark){rect{fill:url(#d)}.t{stroke:rgba(255,255,255,.16)}.a{stroke:${p.darkArcStart}}.o{fill:${p.darkDot}}}</style></defs><rect width="64" height="64" rx="14"/><circle class="t" cx="32" cy="32" r="18" fill="none" stroke-width="5.5"/><path class="a" d="M32 14A18 18 0 1 1 14 32" fill="none" stroke-width="5.5" stroke-linecap="round"/><circle class="o" cx="32" cy="32" r="4.2"/></svg>`;
  const dataUri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  try {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      document.head.appendChild(link);
    }
    link.href = dataUri;
  } catch {
    // ignore
  }
}
