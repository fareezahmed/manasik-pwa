import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(join(root, 'manifest.webmanifest'), 'utf8')
);

describe('manifest.webmanifest', () => {
  it('uses /manasik/ scope for fareez.dev deployment', () => {
    assert.equal(manifest.start_url, '/manasik/');
    assert.equal(manifest.scope, '/manasik/');
  });

  it('includes required PWA icon sizes', () => {
    const sizes = manifest.icons.map((i) => i.sizes);
    assert.ok(sizes.includes('192x192'));
    assert.ok(sizes.includes('512x512'));
  });

  it('has standalone display and theme colors', () => {
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.theme_color);
    assert.ok(manifest.background_color);
  });
});
