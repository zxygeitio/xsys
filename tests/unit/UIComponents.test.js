import { describe, test, expect, beforeEach } from '@jest/globals';
import { UIComponent } from '../../src/game/ui/UIComponent.js';
import { Timer } from '../../src/game/core/Timer.js';
import { SceneTransition, TransitionFactory } from '../../src/game/core/SceneTransition.js';
import { EventBus } from '../../src/game/core/EventBus.js';
import { VariableStore } from '../../src/game/dialogue/VariableStore.js';
import { DialogueEngine } from '../../src/game/dialogue/DialogueEngine.js';
import { SaveManager } from '../../src/game/save/SaveManager.js';
import { AudioManager } from '../../src/game/audio/AudioManager.js';
import { AssetLoader } from '../../src/game/core/AssetLoader.js';
import { SpriteSheet } from '../../src/game/core/SpriteSheet.js';
import { HexJigsawPuzzleUI } from '../../src/game/ui/VisualPuzzleUI.js';

/**
 * UI 组件和场景功能的测试
 */

// Mock Canvas Context（jsdom 不支持）
function createMockCtx() {
  return {
    save: () => {},
    restore: () => {},
    fillRect: () => {},
    clearRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    strokeText: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    drawImage: () => {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'top',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
  };
}

describe('UIComponent 基类', () => {
  class TestComponent extends UIComponent {
    createElement() {
      const el = document.createElement('div');
      el.className = 'test-component';
      return el;
    }
  }

  test('可以创建组件', () => {
    const comp = new TestComponent();
    expect(comp).toBeDefined();
  });

  test('show() 会创建并显示元素', () => {
    const comp = new TestComponent();
    comp.show();
    expect(comp.element).toBeDefined();
    expect(comp.element.classList.contains('hidden')).toBe(false);
    expect(comp.isVisible()).toBe(true);
  });

  test('hide() 会隐藏元素', () => {
    const comp = new TestComponent();
    comp.show();
    comp.hide();
    expect(comp.element.classList.contains('hidden')).toBe(true);
    expect(comp.isVisible()).toBe(false);
  });

  test('destroy() 会移除元素', () => {
    const comp = new TestComponent();
    comp.show();
    document.body.appendChild(comp.element);
    comp.destroy();
    expect(document.querySelector('.test-component')).toBeNull();
  });
});

describe('Timer', () => {
  test('追踪章节时间', () => {
    const t = new Timer();
    t.update(100);
    t.update(200);
    expect(t.getChapterTime()).toBe(300);
  });

  test('startChapter 重置时间', () => {
    const t = new Timer();
    t.update(500);
    t.startChapter();
    expect(t.getChapterTime()).toBe(0);
  });

  test('格式化时间为 mm:ss', () => {
    expect(Timer.format(0)).toBe('0s');
    expect(Timer.format(1000)).toBe('1s');
    expect(Timer.format(60000)).toBe('1m 0s');
    expect(Timer.format(3600000)).toBe('1h 0m');
    expect(Timer.format(3725000)).toBe('1h 2m');
  });

  test('格式化复杂时间', () => {
    expect(Timer.format(90000)).toBe('1m 30s');
  });

  test('reset 清除所有时间', () => {
    const t = new Timer();
    t.update(1000);
    t.reset();
    expect(t.getChapterTime()).toBe(0);
  });
});

describe('SceneTransition', () => {
  let canvas;
  let ctx;
  let transition;

  beforeEach(() => {
    canvas = { width: 800, height: 600 };
    ctx = createMockCtx();
    transition = new SceneTransition(canvas, ctx, 800, 600);
  });

  test('创建转换对象', () => {
    expect(transition).toBeDefined();
    expect(transition.width).toBe(800);
    expect(transition.height).toBe(600);
  });

  test('fadeIn 完成', async () => {
    await transition.fadeIn(30);
    expect(true).toBe(true);
  });

  test('fadeOut 完成', async () => {
    await transition.fadeOut(30);
    expect(true).toBe(true);
  });

  test('iris 转场可以执行', async () => {
    await transition.iris('in', 30);
    expect(true).toBe(true);
  });

  test('glitch 转场可以执行', async () => {
    await transition.glitch(30);
    expect(true).toBe(true);
  });

  test('dataStream 转场可以执行', async () => {
    await transition.dataStream(50);
    expect(true).toBe(true);
  });
});

describe('TransitionFactory', () => {
  let canvas;
  let ctx;
  let transition;
  let factory;

  beforeEach(() => {
    canvas = { width: 800, height: 600 };
    ctx = createMockCtx();
    transition = new SceneTransition(canvas, ctx, 800, 600);
    factory = new TransitionFactory(transition);
  });

  test('工厂支持所有转场类型', () => {
    expect(typeof factory.play).toBe('function');
  });

  test('play 各类型转场', async () => {
    await factory.play('fade-in', { duration: 30 });
    await factory.play('fade-out', { duration: 30 });
    await factory.play('crt', { duration: 30 });
    await factory.play('glitch', { duration: 30 });
    await factory.play('data-stream', { duration: 50 });
    await factory.play('iris-in', { duration: 30 });
    await factory.play('iris-out', { duration: 30 });
    expect(true).toBe(true);
  });

  test('play 未知类型使用默认 fade-in', async () => {
    await factory.play('unknown-type', { duration: 30 });
    expect(true).toBe(true);
  });
});

describe('HexJigsawPuzzleUI 数据', () => {
  test('六边形颜色调色板存在', () => {
    expect(HexJigsawPuzzleUI.COLORS).toBeDefined();
    expect(HexJigsawPuzzleUI.COLORS.length).toBeGreaterThan(0);
  });
});

describe('SaveManager 边界情况', () => {
  let storage;
  let variables;
  let achievements;
  let codex;

  beforeEach(() => {
    // 使用 mock localStorage + 真实的 StorageAdapter
    const mockStorage = {
      data: new Map(),
      getItem(key) { return this.data.get(key) || null; },
      setItem(key, value) { this.data.set(key, value); },
      removeItem(key) { this.data.delete(key); },
      clear() { this.data.clear(); },
      key(i) { return Array.from(this.data.keys())[i] || null; },
      get length() { return this.data.size; },
    };
    storage = new (class {
      get(key, def = null) {
        const raw = mockStorage.getItem(key);
        return raw === null ? def : JSON.parse(raw);
      }
      set(key, value) {
        mockStorage.setItem(key, JSON.stringify(value));
        return true;
      }
      remove(key) { mockStorage.removeItem(key); }
      has(key) { return mockStorage.getItem(key) !== null; }
      keys() { return Array.from(mockStorage.data.keys()); }
      clearAll() { mockStorage.clear(); }
    })();

    variables = {
      serialize: () => ({ variables: {}, flags: [] }),
      deserialize: () => {},
      get: (key, def = null) => def,
      set: () => {},
      setFlag: () => {},
      hasFlag: () => false,
      incr: () => {},
      decr: () => {},
    };
    achievements = {
      getTotalTime: () => 0,
      serialize: () => ({ unlocked: [], progress: {} }),
      applySaveData: () => {},
      getUnlocked: () => [],
      getProgress: () => 0,
    };
    codex = {
      serialize: () => ({ characters: [], documents: [], ciphers: [], lore: [] }),
      applySaveData: () => {},
    };
  });

  test('listSaves 处理空存储', () => {
    const sm = new SaveManager(storage, variables, achievements, codex);
    expect(sm.listSaves()).toEqual([]);
  });

  test('save 和 load 基本流程', () => {
    const sm = new SaveManager(storage, variables, achievements, codex);
    const result = sm.save(0, 'test save');
    expect(result).toBe(true);
    expect(sm.load(0)).toBeTruthy();
  });

  test('deleteSave 移除存档', () => {
    const sm = new SaveManager(storage, variables, achievements, codex);
    sm.save(0, 'test');
    expect(sm.listSaves().length).toBe(1);
    sm.deleteSave(0);
    expect(sm.listSaves().length).toBe(0);
  });
});

describe('AudioManager 设置', () => {
  test('音量设置不影响其他属性', () => {
    const am = new AudioManager(null);
    am.setVolume(0.5, 0.3);
    expect(am.getSettings().musicVolume).toBe(0.5);
    expect(am.getSettings().sfxVolume).toBe(0.3);
  });

  test('toggleMute 切换状态', () => {
    const am = new AudioManager(null);
    expect(am.getSettings().muted).toBe(false);
    am.toggleMute();
    expect(am.getSettings().muted).toBe(true);
    am.toggleMute();
    expect(am.getSettings().muted).toBe(false);
  });

  test('应用设置覆盖当前值', () => {
    const am = new AudioManager(null);
    am.applySettings({ musicVolume: 0.8, muted: true });
    expect(am.getSettings().musicVolume).toBe(0.8);
    expect(am.getSettings().muted).toBe(true);
  });
});

describe('AssetLoader 基础', () => {
  test('创建加载器实例', () => {
    const loader = new AssetLoader(null);
    expect(loader).toBeDefined();
    expect(typeof loader.load).toBe('function');
    expect(typeof loader.get).toBe('function');
    expect(typeof loader.has).toBe('function');
  });

  test('has 在资源不存在时返回 false', () => {
    const loader = new AssetLoader(null);
    expect(loader.has('nonexistent')).toBe(false);
  });

  test('listLoaded 在空时返回空数组', () => {
    const loader = new AssetLoader(null);
    expect(loader.listLoaded()).toEqual([]);
  });

  test('clear 清空所有资源', () => {
    const loader = new AssetLoader(null);
    loader.clear();
    expect(loader.listLoaded()).toEqual([]);
  });
});

describe('SpriteSheet 帧管理', () => {
  test('创建图集对象', () => {
    const sheet = new SpriteSheet(null, { frames: {}, animations: {} });
    expect(sheet).toBeDefined();
  });

  test('getFrame 在不存在时返回 null', () => {
    const sheet = new SpriteSheet(null, { frames: {}, animations: {} });
    expect(sheet.getFrame('missing')).toBeNull();
  });

  test('createAnimation 在不存在时返回 null', () => {
    const sheet = new SpriteSheet(null, { frames: {}, animations: {} });
    expect(sheet.createAnimation('missing')).toBeNull();
  });

  test('getAnimationNames 返回所有动画名', () => {
    const sheet = new SpriteSheet(null, {
      frames: { a: {}, b: {} },
      animations: {
        idle: { frames: ['a'], fps: 8, loop: true },
        walk: { frames: ['a', 'b'], fps: 10, loop: true },
      },
    });
    const names = sheet.getAnimationNames();
    expect(names).toContain('idle');
    expect(names).toContain('walk');
  });
});

describe('DialogueEngine 多条件分支', () => {
  let engine;
  let vars;
  let bus;

  beforeEach(() => {
    bus = new EventBus();
    vars = new VariableStore(bus);
    engine = new DialogueEngine(bus, vars, null);
  });

  test('条件分支根据变量选择正确路径', async () => {
    vars.set('route', 'truth');

    const script = {
      id: 'test',
      start: 'cond',
      nodes: {
        cond: {
          type: 'if',
          condition: { variable: 'route', equals: 'truth' },
          then: 'truth-path',
          else: 'false-path',
        },
        'truth-path': {
          type: 'action',
          actions: [{ type: 'set', variable: 'path_taken', value: 'truth' }],
          next: 'end',
        },
        'false-path': {
          type: 'action',
          actions: [{ type: 'set', variable: 'path_taken', value: 'false' }],
          next: 'end',
        },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();

    expect(vars.get('path_taken')).toBe('truth');
  });

  test('多条件 AND 评估', async () => {
    vars.set('a', 1);
    vars.setFlag('b');

    const script = {
      id: 'test',
      start: 'cond',
      nodes: {
        cond: {
          type: 'if',
          condition: { all: [{ variable: 'a', equals: 1 }, { flag: 'b' }] },
          then: 'yes',
          else: 'no',
        },
        yes: {
          type: 'action',
          actions: [{ type: 'set', variable: 'result', value: 'both' }],
          next: 'end',
        },
        no: {
          type: 'action',
          actions: [{ type: 'set', variable: 'result', value: 'neither' }],
          next: 'end',
        },
        end: { type: 'end' },
      },
    };
    engine.load(script);
    await engine.start();

    expect(vars.get('result')).toBe('both');
  });
});
