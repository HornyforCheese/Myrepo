/** Replace the legacy wordmark assembled across multiple JSX children. */
export function brandSplitWordmarks(source) {
  const split = /\bHarb\s*<(?:span\b[^>]*>\s*o\s*<\/span>|img\b[^>]*\bsrc="\/kids\/wheel\.png"[^>]*\/>)\s*r(?=\s*<\/span>)/g;
  return source.replace(split, 'Mutiny Media');
}
