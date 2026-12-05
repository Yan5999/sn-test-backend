import { parseBoolean } from './parse-boolean.util';

describe('parseBoolean', () => {
  it.each([
    ['true', true],
    ['TRUE', true],
    ['  false  ', false],
    [true, true],
    [false, false],
  ])('parses %p as %p', (input, expected) => {
    expect(parseBoolean(input)).toBe(expected);
  });

  it.each(['yes', '1', '', 1, null, undefined])('throws on %p', (input) => {
    expect(() => parseBoolean(input)).toThrow('Unable to convert value');
  });
});
