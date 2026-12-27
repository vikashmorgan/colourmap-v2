import { expect, it } from 'vitest';
import { DESERT_LIZARDS } from './desert-lizards';

it('are four and their chief, who comes last', () => {
  expect(new Set(DESERT_LIZARDS).size).toBe(5);
  expect(DESERT_LIZARDS.at(-1)).toBe('chief');
});
