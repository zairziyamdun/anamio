import type { ReactNode } from 'react';

type Tone = 'error' | 'info' | 'success' | 'warning' | 'clinical';

/** Знаки разные, чтобы клиническое предупреждение не путали со сбоем. */
const ICONS: Record<Tone, string> = {
  error: '✕',
  info: 'i',
  success: '✓',
  warning: '?',
  clinical: '!',
};

export function Notice({ tone, title, children }: {
  tone: Tone;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <span className="notice-icon" aria-hidden="true">
        {ICONS[tone]}
      </span>
      <div>
        <p className="notice-title">{title}</p>
        {children}
      </div>
    </div>
  );
}
