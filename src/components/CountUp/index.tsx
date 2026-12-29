import { useEffect, useState } from 'react';
import type { Locale } from '../../i18n/messages';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function formatCount(value: number, decimals: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export default function CountUp({
  to,
  decimals = 0,
  locale,
  delay = 0,
  duration = 1200,
}: {
  to: number;
  decimals?: number;
  locale: Locale;
  delay?: number;
  duration?: number;
}) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? to : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;
    const startAt = performance.now() + delay;

    function tick(now: number) {
      if (now < startAt) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, (now - startAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(to * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, delay, duration]);

  return (
    <>
      <span aria-hidden="true">{formatCount(value, decimals, locale)}</span>
      <span className="sr-only">{formatCount(to, decimals, locale)}</span>
    </>
  );
}
