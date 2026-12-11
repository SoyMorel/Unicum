import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('links viejos de productos', () => {
  it('las páginas /p/* redirigen a Trabajos (/) con 301', () => {
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').map((l) => l.trim().split(/\s+/).join(' '));
    expect(rules).toContain('/p/* / 301');
  });
});
