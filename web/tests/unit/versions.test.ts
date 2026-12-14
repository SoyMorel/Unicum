import { describe, it, expect } from 'vitest';
import options from '../../src/data/options.json';
import { isSpecialSize, resolveVersions, versionSizes } from '../../src/lib/versions';
import type { Options } from '../../src/lib/schema';

const opts = options as unknown as Options;

describe('versiones de cada prenda (sin precios)', () => {
  it('remera tiene sus versiones reales, en orden y sin precio', () => {
    const versions = resolveVersions(opts, 'remera');
    expect(versions.map((v) => v.id)).toEqual(['premium', 'premium-nino', 'oversize']);
    expect(versions[0].label).toBe('Premium adulto');
    for (const v of versions) expect(v).not.toHaveProperty('price');
  });
  it('los talles salen del grupo de options.json y los especiales van al final', () => {
    const premium = resolveVersions(opts, 'remera')[0];
    expect(premium.sizes).toEqual(['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL']);
    expect(premium.specialSizes).toEqual(['6', '8', '10']);
    expect(versionSizes(premium)).toEqual(['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6', '8', '10']);
    expect(isSpecialSize(premium, '8')).toBe(true);
    expect(isSpecialSize(premium, 'M')).toBe(false);
  });
  it('una versión sin talles especiales tiene la lista vacía', () => {
    const nino = resolveVersions(opts, 'remera')[1];
    expect(nino.specialSizes).toEqual([]);
    expect(isSpecialSize(nino, '8')).toBe(false);
  });
  it('una prenda sin versiones devuelve una lista vacía', () => {
    expect(resolveVersions(opts, 'no-existe')).toEqual([]);
  });
});
