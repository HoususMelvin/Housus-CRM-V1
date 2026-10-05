import { describe, it, expect } from 'vitest';
import config from '../../tailwind.config';

describe('brand theme tokens', () => {
  it('defines every brand color', () => {
    const colors = (config.theme?.extend?.colors ?? {}) as Record<string, string>;
    expect(colors.navy).toBe('#1E2C52');
    expect(colors.ivory).toBe('#F8F6F2');
    expect(colors.sand).toBe('#C9B28A');
    expect(colors.stone).toBe('#D9D7D2');
    expect(colors.slate).toBe('#8B99AE');
    expect(colors.brick).toBe('#B5484B');
    expect(colors.sage).toBe('#5B7A5E');
    expect(colors.cream).toBe('#EFEBE3');
  });
});
