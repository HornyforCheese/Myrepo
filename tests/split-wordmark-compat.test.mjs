import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brandSplitWordmarks } from '../tools/split-wordmark-compat.mjs';
test('split desktop and kids wordmarks become one brand label', () => {
  for (const middle of ['<span className="inline-block" style={{ transform: "rotate(7deg)" }}>o</span>', '<img src="/kids/wheel.png" alt="o" className="h-4" />']) {
    const source = `<span data-harbor-sidebar-label>Harb\n${middle}\nr</span>`;
    const result = brandSplitWordmarks(source);
    assert.equal(result, '<span data-harbor-sidebar-label>Mutiny Media</span>');
    assert.equal(brandSplitWordmarks(result), result);
  }
});
test('unrelated names and attribution stay unchanged', () => {
  const source = '<span>Harbor contributors</span><span>Pearl Harbor</span>';
  assert.equal(brandSplitWordmarks(source), source);
});
