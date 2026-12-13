// A thesis body: plain text with a small Markdown subset and variable tokens.
// Pure: parsing only. Rendering builds React elements from this tree, never HTML strings.
//
//   **bold**   *italic*   [text](https://…)   lines starting "- " form a list
//   {{nav_as}} a variable, frozen by the server at publish time
//   ![alt](img:<sha256>) on a line of its own: an image, named by the SHA-256 of its bytes

export type Inline =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'bold'; readonly children: readonly Inline[] }
  | { readonly kind: 'italic'; readonly children: readonly Inline[] }
  | { readonly kind: 'link'; readonly text: string; readonly href: string }
  | { readonly kind: 'var'; readonly id: string };

export type Block =
  | { readonly kind: 'p'; readonly inline: readonly Inline[] }
  | { readonly kind: 'list'; readonly items: readonly (readonly Inline[])[] }
  | { readonly kind: 'img'; readonly alt: string; readonly hash: string };

const IMAGE_LINE = /^\s*!\[([^\]\n]{0,120})\]\(img:([0-9a-f]{64})\)\s*$/;
const IMAGE = /!\[[^\]\n]{0,120}\]\(img:([0-9a-f]{64})\)/g;

/** Hashes of the images a body shows, in order, without repeats. */
export function imageHashes(body: string): readonly string[] {
  return [...new Set([...body.matchAll(IMAGE)].map((m) => m[1] ?? ''))];
}

export const imageRef = (hash: string, alt = 'Image'): string => `![${alt}](img:${hash})`;

const TOKEN = /\{\{([a-z0-9_]+)\}\}/g;

/** Variable ids in the order they first appear, without repeats. */
export function variableIds(body: string): readonly string[] {
  return [...new Set([...body.matchAll(TOKEN)].map((m) => m[1] ?? ''))];
}

export const token = (id: string): string => `{{${id}}}`;

// Earliest match wins; at the same index the longer marker (** before *) wins by order.
const INLINE: readonly { readonly re: RegExp; readonly make: (m: RegExpExecArray) => Inline }[] = [
  { re: /\{\{([a-z0-9_]+)\}\}/, make: (m) => ({ kind: 'var', id: m[1] ?? '' }) },
  { re: /\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/, make: (m) => ({ kind: 'link', text: m[1] ?? '', href: m[2] ?? '' }) },
  { re: /\*\*([^*\n]+?)\*\*/, make: (m) => ({ kind: 'bold', children: parseInline(m[1] ?? '') }) },
  { re: /\*([^*\n]+?)\*/, make: (m) => ({ kind: 'italic', children: parseInline(m[1] ?? '') }) },
];

export function parseInline(text: string): readonly Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    let best: { index: number; length: number; node: Inline } | null = null;
    for (const { re, make } of INLINE) {
      const m = re.exec(rest);
      if (m && (best === null || m.index < best.index)) best = { index: m.index, length: m[0].length, node: make(m) };
    }
    if (!best) {
      out.push({ kind: 'text', text: rest });
      break;
    }
    if (best.index > 0) out.push({ kind: 'text', text: rest.slice(0, best.index) });
    out.push(best.node);
    rest = rest.slice(best.index + best.length);
  }
  return out;
}

/** Blank lines split paragraphs; consecutive "- " lines form one list. */
export function parseThesis(body: string): readonly Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
    const lines = chunk.split('\n');
    let para: string[] = [];
    let items: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ kind: 'p', inline: parseInline(para.join('\n')) });
      if (items.length) blocks.push({ kind: 'list', items: items.map(parseInline) });
      para = [];
      items = [];
    };
    for (const line of lines) {
      const img = IMAGE_LINE.exec(line);
      const item = /^\s*[-•]\s+(.*)$/.exec(line);
      if (img) {
        flush();
        blocks.push({ kind: 'img', alt: img[1] ?? '', hash: img[2] ?? '' });
      } else if (item) {
        if (para.length) flush();
        items.push(item[1] ?? '');
      } else if (line.trim()) {
        if (items.length) flush();
        para.push(line);
      }
    }
    flush();
  }
  return blocks;
}
