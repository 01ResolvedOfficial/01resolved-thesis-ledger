import { describe, expect, it } from 'vitest';
import { parseInline, parseThesis, variableIds } from '@/lib/thesis-text';

describe('variableIds', () => {
  it('lists each token once, in order', () => {
    expect(variableIds('NAV {{nav_as}} vs {{price}}, again {{nav_as}}')).toEqual(['nav_as', 'price']);
  });
  it('ignores malformed tokens', () => {
    expect(variableIds('{{Nav}} {nav_as} {{ price }}')).toEqual([]);
  });
});

describe('parseInline', () => {
  it('reads bold, italic, links and variables', () => {
    expect(parseInline('a **b {{fdv}}** *c* [d](https://x.io/p)')).toEqual([
      { kind: 'text', text: 'a ' },
      {
        kind: 'bold',
        children: [
          { kind: 'text', text: 'b ' },
          { kind: 'var', id: 'fdv' },
        ],
      },
      { kind: 'text', text: ' ' },
      { kind: 'italic', children: [{ kind: 'text', text: 'c' }] },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'd', href: 'https://x.io/p' },
    ]);
  });
  it('leaves non-https links as text', () => {
    expect(parseInline('[x](javascript:alert(1))')).toEqual([{ kind: 'text', text: '[x](javascript:alert(1))' }]);
    expect(parseInline('[x](http://a.io)')).toEqual([{ kind: 'text', text: '[x](http://a.io)' }]);
  });
  it('keeps an unclosed marker as text', () => {
    expect(parseInline('2 * 3 = 6')).toEqual([{ kind: 'text', text: '2 * 3 = 6' }]);
  });
});

describe('parseThesis', () => {
  it('splits paragraphs and lists', () => {
    const blocks = parseThesis('First line\nsame para\n\n- one\n- **two**\nafter');
    expect(blocks).toEqual([
      { kind: 'p', inline: [{ kind: 'text', text: 'First line\nsame para' }] },
      {
        kind: 'list',
        items: [[{ kind: 'text', text: 'one' }], [{ kind: 'bold', children: [{ kind: 'text', text: 'two' }] }]],
      },
      { kind: 'p', inline: [{ kind: 'text', text: 'after' }] },
    ]);
  });
});
