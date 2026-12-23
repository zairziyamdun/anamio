import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');
const tokens = new Map(
  [...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
);

function hex(name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`Нет токена --${name}`);
  const alias = /^var\(--([\w-]+)\)$/.exec(value)?.[1];
  if (alias) return hex(alias);
  if (!/^#[\da-f]{6}$/i.test(value)) throw new Error(`--${name}: ожидался HEX, а не ${value}`);
  return value;
}

/** Относительная яркость по WCAG 2.2. */
function luminance(color: string): number {
  const channel = (offset: number) => {
    const value = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const first = luminance(hex(a));
  const second = luminance(hex(b));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const SURFACES = ['background', 'surface', 'surface-hover', 'surface-subtle', 'surface-selected'];
const STATES = ['success', 'warning', 'error', 'clinical-alert', 'info'];

const TEXT: [string, string[]][] = [
  ['foreground', SURFACES],
  ['foreground-secondary', ['background', 'surface']],
  ['foreground-inverse', ['surface-inverse', 'surface-brand']],
  ['foreground-inverse-secondary', ['surface-inverse', 'surface-brand']],
  ['action-primary', SURFACES],
  [
    'action-primary-foreground',
    ['action-primary', 'action-primary-hover', 'action-primary-pressed', 'error'],
  ],
  [
    'action-secondary-foreground',
    ['action-secondary', 'action-secondary-hover', 'action-secondary-pressed'],
  ],
  ...STATES.flatMap((state): [string, string[]][] => [
    [state, ['background', 'surface', `${state}-surface`]],
    [`${state}-foreground`, [`${state}-surface`]],
  ]),
];

const NON_TEXT: [string, string[]][] = [
  ['border-control', ['background', 'surface', 'surface-subtle']],
  ['border-hover', SURFACES],
  ['border-focus', SURFACES],
  ['focus-ring', SURFACES],
  ['border-control-inverse', ['surface-inverse', 'surface-brand']],
];

const pairs = (list: [string, string[]][]) =>
  list.flatMap(([color, backgrounds]) => backgrounds.map((background) => [color, background]));

describe('контраст токенов по WCAG 2.2 AA', () => {
  it.each(pairs(TEXT))('текст %s на %s — не ниже 4.5:1', (color, background) => {
    expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(pairs(NON_TEXT))('граница %s на %s — не ниже 3:1', (color, background) => {
    expect(contrast(color, background)).toBeGreaterThanOrEqual(3);
  });
});
