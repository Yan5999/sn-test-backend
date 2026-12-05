import ms, { type StringValue } from './ms.util';

describe('ms', () => {
  it('converts strings to milliseconds', () => {
    expect(ms('100')).toBe(100);
    expect(ms('1s')).toBe(1000);
    expect(ms('2m')).toBe(120_000);
    expect(ms('1h')).toBe(3_600_000);
    expect(ms('30d')).toBe(30 * 24 * 3_600_000);
    expect(ms('1.5 hours')).toBe(5_400_000);
  });

  it('returns NaN for unknown formats', () => {
    expect(ms('abc' as StringValue)).toBeNaN();
  });

  it('formats numbers back to strings', () => {
    expect(ms(60_000)).toBe('1m');
    expect(ms(2 * 24 * 3_600_000, { long: true })).toBe('2 days');
  });

  it('throws on non-finite numbers', () => {
    expect(() => ms(Infinity)).toThrow('[Error thrown from ms]');
  });
});
