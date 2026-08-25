import { describe, test, expect } from '@jest/globals';
import { clamp, lerp, easeInOut, distance, pointInRect } from '../../src/utils/Math.js';
import { normalize, fuzzyEquals, levenshtein, truncate, template } from '../../src/utils/String.js';
import { hexToRgb, rgbToHex, mixColors, darken, lighten, PALETTE } from '../../src/utils/Color.js';
import { Random } from '../../src/utils/Random.js';
import { Timer } from '../../src/game/core/Timer.js';

describe('Math utilities', () => {
  test('clamps values', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });

  test('linear interpolation', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 1)).toBe(10);
  });

  test('easeInOut curve', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBe(0.5);
  });

  test('distance calculation', () => {
    expect(distance(0, 0, 3, 4)).toBe(5);
    expect(distance(1, 1, 1, 1)).toBe(0);
  });

  test('pointInRect detection', () => {
    expect(pointInRect(5, 5, 0, 0, 10, 10)).toBe(true);
    expect(pointInRect(15, 5, 0, 0, 10, 10)).toBe(false);
    expect(pointInRect(-1, 5, 0, 0, 10, 10)).toBe(false);
  });
});

describe('String utilities', () => {
  test('normalize removes punctuation and case', () => {
    expect(normalize('Hello, World!')).toBe('HELLO WORLD');
    expect(normalize('  spaces   ')).toBe('SPACES');
  });

  test('fuzzyEquals compares normalized', () => {
    expect(fuzzyEquals('Hello, World!', 'hello world')).toBe(true);
    expect(fuzzyEquals('hello', 'world')).toBe(false);
  });

  test('levenshtein distance', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('abc', 'abc')).toBe(0);
  });

  test('truncate', () => {
    expect(truncate('Hello World', 8)).toBe('Hello...');
    expect(truncate('Short', 10)).toBe('Short');
  });

  test('template interpolation', () => {
    expect(template('Hello {name}!', { name: 'Ghost' })).toBe('Hello Ghost!');
    expect(template('{a} and {b}', { a: 1, b: 2 })).toBe('1 and 2');
  });
});

describe('Color utilities', () => {
  test('hexToRgb conversion', () => {
    expect(hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    expect(hexToRgb('#00ff00')).toEqual({ r: 0, g: 255, b: 0 });
    expect(hexToRgb('#0000ff')).toEqual({ r: 0, g: 0, b: 255 });
  });

  test('rgbToHex conversion', () => {
    expect(rgbToHex(255, 0, 0)).toBe('#ff0000');
    expect(rgbToHex(0, 255, 0)).toBe('#00ff00');
  });

  test('mixColors blends colors', () => {
    const mixed = mixColors('#ff0000', '#0000ff', 0.5);
    expect(mixed).toBe('#800080');
  });

  test('darken makes color darker', () => {
    const darker = darken('#ffffff', 0.5);
    expect(darker).toBe('#808080');
  });

  test('lighten makes color lighter', () => {
    const lighter = lighten('#000000', 0.5);
    expect(lighter).toBe('#808080');
  });

  test('palette has expected colors', () => {
    expect(PALETTE.CYAN_NEON).toBe('#05d9e8');
    expect(PALETTE.PURPLE_NEON).toBe('#d300c5');
  });
});

describe('Random', () => {
  test('produces deterministic results with same seed', () => {
    const r1 = new Random(42);
    const r2 = new Random(42);
    expect(r1.next()).toBe(r2.next());
  });

  test('produces different results with different seeds', () => {
    const r1 = new Random(1);
    const r2 = new Random(2);
    expect(r1.next()).not.toBe(r2.next());
  });

  test('int generates values in range', () => {
    const r = new Random(42);
    for (let i = 0; i < 100; i++) {
      const v = r.int(5, 10);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(10);
    }
  });

  test('pick from array', () => {
    const r = new Random(42);
    const arr = [1, 2, 3];
    expect(arr).toContain(r.pick(arr));
  });

  test('shuffle preserves elements', () => {
    const r = new Random(42);
    const arr = [1, 2, 3, 4, 5];
    const shuffled = r.shuffle(arr);
    expect(shuffled.sort()).toEqual(arr.sort());
    expect(shuffled.length).toBe(arr.length);
  });
});

describe('Timer', () => {
  test('tracks elapsed time', () => {
    const timer = new Timer();
    timer.update(100);
    timer.update(200);
    expect(timer.getChapterTime()).toBe(300);
  });

  test('resets chapter time', () => {
    const timer = new Timer();
    timer.update(500);
    timer.startChapter();
    expect(timer.getChapterTime()).toBe(0);
    timer.update(100);
    expect(timer.getChapterTime()).toBe(100);
  });

  test('formats time correctly', () => {
    expect(Timer.format(1000)).toBe('1s');
    expect(Timer.format(60000)).toBe('1m 0s');
    expect(Timer.format(3600000)).toBe('1h 0m');
    expect(Timer.format(3661000)).toBe('1h 1m');
  });
});
