export type HapticPattern = 'selection' | 'impact' | 'success';

const VIBRATE_MS: Record<HapticPattern, number | number[]> = {
  selection: 8,
  impact: 14,
  success: [12, 40, 18],
};

/**
 * Optional, subtle tactile feedback matching iOS feedback categories.
 * Silently skipped when disabled, unsupported, or when reduced motion is active.
 */
export function triggerHaptic(enabled: boolean, pattern: HapticPattern = 'selection'): void {
  if (!enabled) return;
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATE_MS[pattern]);
    }
  } catch {
    // Never interrupt interactions if vibration API is blocked
  }
}
