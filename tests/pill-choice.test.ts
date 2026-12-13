import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PillChoice } from '@/features/theses/ui';

const options = [
  { value: 'at_or_above', label: 'At or Above' },
  { value: 'at_or_below', label: 'At or Below' },
];

describe('PillChoice', () => {
  it('marks the controlled value directly instead of relying on peer-checked', () => {
    const html = renderToStaticMarkup(createElement(PillChoice, { name: 'condition', value: 'at_or_below', options }));

    expect(html).not.toContain('peer-checked:bg-general-background');
    expect(html.indexOf('At or Above')).toBeLessThan(html.indexOf('bg-general-background'));
    expect(html.indexOf('bg-general-background')).toBeLessThan(html.indexOf('At or Below'));
  });

  it('keeps peer-checked for uncontrolled plain-form use', () => {
    const html = renderToStaticMarkup(
      createElement(PillChoice, { name: 'condition', defaultValue: 'at_or_below', options })
    );

    expect(html).toContain('peer-checked:bg-general-background');
  });
});
