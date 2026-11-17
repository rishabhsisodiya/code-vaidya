import { describe, expect, it } from 'vitest';
import { init } from './index.js';

describe('browser snippet', () => {
  it('exposes init() as a no-op that never throws', () => {
    expect(init()).toBeUndefined();
    expect(init({ key: 'pk_test', endpoint: 'https://example.test' })).toBeUndefined();
  });
});
