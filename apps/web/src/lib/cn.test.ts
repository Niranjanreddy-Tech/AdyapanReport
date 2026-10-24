import { describe, it, expect } from 'vitest';
import { cn } from './cn.js';

describe('cn (classnames)', () => {
  it('joins two strings', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('filters out falsy values', () => {
    expect(cn('foo', false, null, undefined, 'bar')).toBe('foo bar');
  });

  it('returns empty string when all falsy', () => {
    expect(cn(false, null, undefined)).toBe('');
  });

  it('handles single value', () => {
    expect(cn('only')).toBe('only');
  });

  it('does not add extra spaces', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c');
  });
});
