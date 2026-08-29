import { describe, test, expect, beforeEach } from '@jest/globals';
import { DialogueEngine } from '../../src/game/dialogue/DialogueEngine.js';
import { VariableStore } from '../../src/game/dialogue/VariableStore.js';
import { EventBus } from '../../src/game/core/EventBus.js';

describe('DialogueEngine', () => {
  let engine;
  let vars;
  let bus;

  beforeEach(() => {
    bus = new EventBus();
    vars = new VariableStore(bus);
    engine = new DialogueEngine(bus, vars, null);
  });

  test('loads a valid script', () => {
    const script = {
      id: 'test-1',
      start: 'a',
      nodes: {
        a: { type: 'line', character: 'ghost', text: 'hi', next: 'end' },
        end: { type: 'end' },
      },
    };
    expect(() => engine.load(script)).not.toThrow();
  });

  test('rejects invalid script', () => {
    expect(() => engine.load(null)).toThrow();
    expect(() => engine.load({})).toThrow();
  });

  test('plays dialogue line', async () => {
    const script = {
      id: 'test',
      start: 'a',
      nodes: {
        a: { type: 'line', character: 'ghost', text: 'hello', next: 'end' },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    // 模拟玩家继续
    await engine.continue();
    expect(engine.isEnded()).toBe(true);
  });

  test('handles choice branching', async () => {
    let selectedIndex = -1;
    engine.ui = {
      showLine: async () => {},
      showChoices: async (_prompt, _options) => {
        selectedIndex = 0;
        return 0;
      },
      hideChoices: () => {},
    };

    const script = {
      id: 'test',
      start: 'choice',
      nodes: {
        choice: {
          type: 'choice',
          prompt: 'pick',
          options: [
            { id: 'a', text: 'A', next: 'a-path' },
            { id: 'b', text: 'B', next: 'b-path' },
          ],
        },
        'a-path': { type: 'end' },
        'b-path': { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    expect(selectedIndex).toBe(0);
  });

  test('evaluates conditional', async () => {
    vars.setFlag('truth_route');

    const script = {
      id: 'test',
      start: 'cond',
      nodes: {
        cond: {
          type: 'if',
          condition: { flag: 'truth_route' },
          then: 'yes',
          else: 'no',
        },
        yes: { type: 'end' },
        no: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    expect(engine.isEnded()).toBe(true);
  });

  test('executes set action', async () => {
    engine.ui = { showLine: async () => {}, showChoices: async () => 0 };

    const script = {
      id: 'test',
      start: 'action',
      nodes: {
        action: {
          type: 'action',
          actions: [{ type: 'set', variable: 'x', value: 42 }],
          next: 'end',
        },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    expect(vars.get('x')).toBe(42);
  });

  test('executes incr action', async () => {
    engine.ui = { showLine: async () => {}, showChoices: async () => 0 };
    vars.set('count', 10);

    const script = {
      id: 'test',
      start: 'action',
      nodes: {
        action: {
          type: 'action',
          actions: [{ type: 'incr', variable: 'count', value: 5 }],
          next: 'end',
        },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    expect(vars.get('count')).toBe(15);
  });

  test('continues after line', async () => {
    engine.ui = {
      showLine: async () => {},
      showChoices: async () => 0,
    };

    const script = {
      id: 'test',
      start: 'a',
      nodes: {
        a: { type: 'line', character: 'ghost', text: 'first', next: 'b' },
        b: { type: 'line', character: 'ghost', text: 'second', next: 'end' },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();
    await engine.continue();
    await engine.continue();
    expect(engine.isEnded()).toBe(true);
  });

  test('hides option marked hidden without condition', () => {
    const node = {
      type: 'choice',
      options: [
        { id: 'visible', text: 'Visible' },
        { id: 'secret', text: 'Secret', hidden: true },
      ],
    };
    const visible = engine.getVisibleOptions(node);
    expect(visible.map((o) => o.id)).toEqual(['visible']);
  });

  test('shows hidden option when its condition evaluates true', () => {
    vars.set('all_truth_unlocked', true);
    const node = {
      type: 'choice',
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        {
          id: 'd',
          text: 'D',
          hidden: true,
          condition: { variable: 'all_truth_unlocked', equals: true },
        },
      ],
    };
    const visible = engine.getVisibleOptions(node);
    expect(visible.map((o) => o.id)).toEqual(['a', 'b', 'd']);
  });

  test('hides hidden option when its condition evaluates false', () => {
    // 不设 all_truth_unlocked → condition 假 → D 仍隐藏
    const node = {
      type: 'choice',
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        {
          id: 'd',
          text: 'D',
          hidden: true,
          condition: { variable: 'all_truth_unlocked', equals: true },
        },
      ],
    };
    const visible = engine.getVisibleOptions(node);
    expect(visible.map((o) => o.id)).toEqual(['a', 'b']);
  });
});
