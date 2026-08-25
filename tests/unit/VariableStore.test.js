import { describe, test, expect, beforeEach } from '@jest/globals';
import { VariableStore } from '../../src/game/dialogue/VariableStore.js';

describe('VariableStore', () => {
  let vars;

  beforeEach(() => {
    vars = new VariableStore();
  });

  test('sets and gets variables', () => {
    vars.set('name', 'Ghost');
    expect(vars.get('name')).toBe('Ghost');
  });

  test('returns default value for missing key', () => {
    expect(vars.get('missing', 'default')).toBe('default');
  });

  test('checks if variable exists', () => {
    expect(vars.has('key')).toBe(false);
    vars.set('key', 1);
    expect(vars.has('key')).toBe(true);
  });

  test('increments numeric variables', () => {
    vars.set('count', 5);
    vars.incr('count', 3);
    expect(vars.get('count')).toBe(8);
  });

  test('decrements numeric variables', () => {
    vars.set('count', 10);
    vars.decr('count', 3);
    expect(vars.get('count')).toBe(7);
  });

  test('sets and checks flags', () => {
    vars.setFlag('opened_door');
    expect(vars.hasFlag('opened_door')).toBe(true);
    vars.setFlag('opened_door', false);
    expect(vars.hasFlag('opened_door')).toBe(false);
  });

  test('toggles flags', () => {
    expect(vars.hasFlag('flag')).toBe(false);
    vars.toggleFlag('flag');
    expect(vars.hasFlag('flag')).toBe(true);
    vars.toggleFlag('flag');
    expect(vars.hasFlag('flag')).toBe(false);
  });

  describe('evaluate', () => {
    test('equals', () => {
      vars.set('x', 5);
      expect(vars.evaluate({ variable: 'x', equals: 5 })).toBe(true);
      expect(vars.evaluate({ variable: 'x', equals: 6 })).toBe(false);
    });

    test('gt / gte / lt / lte', () => {
      vars.set('trust', 50);
      expect(vars.evaluate({ variable: 'trust', gt: 30 })).toBe(true);
      expect(vars.evaluate({ variable: 'trust', gte: 50 })).toBe(true);
      expect(vars.evaluate({ variable: 'trust', lt: 100 })).toBe(true);
      expect(vars.evaluate({ variable: 'trust', lte: 50 })).toBe(true);
    });

    test('flag', () => {
      vars.setFlag('ch1_joined');
      expect(vars.evaluate({ flag: 'ch1_joined' })).toBe(true);
      expect(vars.evaluate({ flag: 'ch1_refused' })).toBe(false);
    });

    test('all (AND)', () => {
      vars.set('a', 1);
      vars.setFlag('b');
      expect(
        vars.evaluate({
          all: [{ variable: 'a', equals: 1 }, { flag: 'b' }],
        }),
      ).toBe(true);
      expect(
        vars.evaluate({
          all: [{ variable: 'a', equals: 1 }, { flag: 'c' }],
        }),
      ).toBe(false);
    });

    test('any (OR)', () => {
      vars.set('a', 1);
      expect(
        vars.evaluate({
          any: [{ variable: 'a', equals: 2 }, { flag: 'b' }],
        }),
      ).toBe(false);
      vars.setFlag('b');
      expect(
        vars.evaluate({
          any: [{ variable: 'a', equals: 2 }, { flag: 'b' }],
        }),
      ).toBe(true);
    });

    test('not', () => {
      vars.setFlag('flag');
      expect(vars.evaluate({ not: { flag: 'flag' } })).toBe(false);
      expect(vars.evaluate({ not: { flag: 'other' } })).toBe(true);
    });
  });

  test('serializes and deserializes', () => {
    vars.set('x', 5);
    vars.setFlag('flag');
    const data = vars.serialize();

    const newVars = new VariableStore();
    newVars.deserialize(data);

    expect(newVars.get('x')).toBe(5);
    expect(newVars.hasFlag('flag')).toBe(true);
  });

  test('resets all variables', () => {
    vars.set('x', 5);
    vars.setFlag('flag');
    vars.reset();
    expect(vars.get('x')).toBe(null);
    expect(vars.hasFlag('flag')).toBe(false);
  });
});
