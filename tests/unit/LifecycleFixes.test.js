import { jest } from '@jest/globals';
import { StorageAdapter } from '../../src/platform/StorageAdapter.js';
import { SaveManager } from '../../src/game/save/SaveManager.js';
import { GameLoop } from '../../src/game/core/GameLoop.js';
import { AudioManager } from '../../src/game/audio/AudioManager.js';
import { EventBus } from '../../src/game/core/EventBus.js';
import { AssetLoader } from '../../src/game/core/AssetLoader.js';

/**
 * 构造简单的内存 Storage 兼容实现（模拟 SaveManager 需要的接口）
 */
class MemoryStorage {
  #map = new Map();

  get(key, defaultValue = null) {
    const raw = this.#map.get(key);
    return raw === undefined ? defaultValue : JSON.parse(raw);
  }

  set(key, value) {
    this.#map.set(key, JSON.stringify(value));
    return true;
  }

  remove(key) {
    this.#map.delete(key);
  }

  has(key) {
    return this.#map.has(key);
  }

  keys() {
    return Array.from(this.#map.keys());
  }

  clearAll() {
    this.#map.clear();
  }
}

/**
 * 构造底层 localStorage 风格的 mock（StorageAdapter 探测/读写用）
 */
function createBackendStorage() {
  const data = new Map();
  return {
    data,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
    key: (i) => Array.from(data.keys())[i] ?? null,
    get length() {
      return data.size;
    },
  };
}

function createSaveDeps() {
  return {
    storage: new MemoryStorage(),
    variables: {
      serialize: () => ({ variables: {}, flags: [] }),
      deserialize: jest.fn(),
      get: (key, def = null) => def,
      set: () => {},
      setFlag: () => {},
      hasFlag: () => false,
      incr: () => {},
      decr: () => {},
    },
    achievements: {
      getTotalTime: jest.fn(() => 0),
      serialize: () => ({ unlocked: [], progress: {} }),
      applySaveData: jest.fn(),
    },
    codex: {
      serialize: () => ({}),
      applySaveData: jest.fn(),
    },
    eventBus: {
      on: jest.fn(),
      emit: jest.fn(),
    },
  };
}

describe('StorageAdapter 隐私模式回退与容错', () => {
  test('后端读写抛错时回退内存实现，接口全部可用', () => {
    const denied = new Error('SecurityError: 存储被禁用');
    const throwingBackend = {
      getItem: () => { throw denied; },
      setItem: () => { throw denied; },
      removeItem: () => { throw denied; },
      key: () => null,
      length: 0,
    };

    const adapter = new StorageAdapter(throwingBackend);

    expect(adapter.set('foo', { a: 1 })).toBe(true);
    expect(adapter.get('foo')).toEqual({ a: 1 });
    expect(adapter.has('foo')).toBe(true);
    expect(adapter.keys()).toEqual(['foo']);
    adapter.remove('foo');
    expect(adapter.has('foo')).toBe(false);
    expect(adapter.get('foo', 'default')).toBe('default');
  });

  test('构造时访问全局 localStorage 抛 SecurityError 不再导致崩溃', () => {
    const original = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      get() {
        throw new Error('SecurityError: The operation is insecure.');
      },
      configurable: true,
    });

    try {
      const adapter = new StorageAdapter();
      expect(() => adapter.set('k', { v: 1 })).not.toThrow();
      expect(adapter.get('k')).toEqual({ v: 1 });
      expect(adapter.has('k')).toBe(true);
      expect(adapter.keys()).toEqual(['k']);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        value: original,
        configurable: true,
        writable: true,
      });
    }
  });

  test('配额清理保护设置、成就与玩家存档', () => {
    const backend = createBackendStorage();
    const adapter = new StorageAdapter(backend);

    adapter.set('settings', { music: 0.5 });
    adapter.set('achievements', { unlocked: [] });
    adapter.set('save_slot_0', { chapter: 1 });
    adapter.set('save_auto_0', { chapter: 2 });
    adapter.set('temp_cache_1', { t: 1 });
    adapter.set('temp_cache_2', { t: 2 });

    // 触发 QuotaExceededError：set 应先清理非关键数据再重试
    const originalSetItem = backend.setItem;
    backend.setItem = () => {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    };

    expect(adapter.set('new_key', { n: 1 })).toBe(false);

    backend.setItem = originalSetItem;

    // 关键数据全部保留
    expect(adapter.has('settings')).toBe(true);
    expect(adapter.has('achievements')).toBe(true);
    expect(adapter.has('save_slot_0')).toBe(true);
    expect(adapter.has('save_auto_0')).toBe(true);
    // 非关键数据被清理了一半
    expect(adapter.has('temp_cache_1')).toBe(false);
    expect(adapter.has('temp_cache_2')).toBe(true);
  });
});

describe('SaveManager 版本校验与游玩时长持久化', () => {
  test('无法识别的高版本存档拒绝加载，不静默错读', () => {
    const deps = createSaveDeps();
    deps.storage.set('save_slot_0', {
      version: '9.9.9',
      timestamp: 1,
      variables: { hp: 3 },
      flags: [],
    });

    const sm = new SaveManager(deps.storage, deps.variables, deps.achievements, deps.codex, deps.eventBus);

    expect(sm.load(0)).toBeNull();
    expect(deps.variables.deserialize).not.toHaveBeenCalled();
    expect(deps.eventBus.emit).toHaveBeenCalledWith(
      'save:failed',
      expect.objectContaining({ reason: 'version_mismatch', slot: 0 }),
    );
  });

  test('playTime 写入存档并随读档恢复到后续存档', () => {
    const deps = createSaveDeps();
    deps.storage.set('save_slot_1', {
      version: '1.0.0',
      timestamp: 1,
      playTime: 5000,
      variables: {},
      flags: [],
    });

    const sm = new SaveManager(deps.storage, deps.variables, deps.achievements, deps.codex);
    expect(sm.load(1)).not.toBeNull();

    sm.save(2, 'continue');
    const saved = deps.storage.get('save_slot_2');
    expect(saved.playTime).toBe(5000);
  });

  test('legacy 存档（无 version/playTime 字段）按现行为加载', () => {
    const deps = createSaveDeps();
    deps.storage.set('save_slot_0', {
      timestamp: 1,
      variables: { hp: 5 },
      flags: ['flag_a'],
    });

    const sm = new SaveManager(deps.storage, deps.variables, deps.achievements, deps.codex);
    expect(sm.load(0)).not.toBeNull();
    expect(deps.variables.deserialize).toHaveBeenCalledWith({
      variables: { hp: 5 },
      flags: ['flag_a'],
    });

    // 旧档无 playTime 字段：不注入虚拟时长，保持现行为
    sm.save(1);
    expect(deps.storage.get('save_slot_1').playTime).toBe(0);
  });
});

describe('GameLoop 失焦自动暂停与聚焦自动恢复', () => {
  const waitFrames = async (count) => {
    for (let i = 0; i < count; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  };

  test('blur 暂停后 focus 恢复主循环并通知外部', async () => {
    const loop = new GameLoop();
    const onBlurCallback = jest.fn();
    const render = jest.fn();
    loop.setBlurCallback(onBlurCallback);
    loop.setRenderCallback(render);

    loop.start();
    try {
      await waitFrames(2);
      expect(render).toHaveBeenCalled();

      window.dispatchEvent(new window.Event('blur'));
      await waitFrames(2);
      expect(onBlurCallback).toHaveBeenCalledWith(true);
      const renderCountWhilePaused = render.mock.calls.length;

      window.dispatchEvent(new window.Event('focus'));
      await waitFrames(2);
      expect(onBlurCallback).toHaveBeenCalledWith(false);
      // 重新聚焦后循环恢复渲染
      expect(render.mock.calls.length).toBeGreaterThan(renderCountWhilePaused);
    } finally {
      loop.stop();
    }
  });
});

describe('AudioManager audio:pause / audio:resume 事件', () => {
  test('PauseScene 使用的事件名也能暂停/恢复音频', () => {
    const eventBus = new EventBus();
    const audioManager = new AudioManager(eventBus);

    expect(audioManager.isPaused()).toBe(false);
    eventBus.emit('audio:pause');
    expect(audioManager.isPaused()).toBe(true);
    eventBus.emit('audio:resume');
    expect(audioManager.isPaused()).toBe(false);
  });
});

describe('AssetLoader SVG objectURL 释放', () => {
  test('图片加载完成后 revoke objectURL', async () => {
    const fakeUrl = 'blob:mock-svg-url';
    const createObjectURL = jest.fn(() => fakeUrl);
    const revokeObjectURL = jest.fn();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const originalFetch = globalThis.fetch;
    const originalImage = globalThis.Image;

    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    globalThis.fetch = jest.fn(async () => ({ ok: true, text: async () => '<svg></svg>' }));
    class FakeImage {
      set src(value) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = FakeImage;

    try {
      const loader = new AssetLoader({ emit: jest.fn() });
      await loader.load([{ id: 'svg-asset', type: 'svg', src: 'mock.svg' }]);

      expect(createObjectURL).toHaveBeenCalled();
      expect(revokeObjectURL).toHaveBeenCalledWith(fakeUrl);
      expect(loader.get('svg-asset')).toBeInstanceOf(FakeImage);
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
      globalThis.fetch = originalFetch;
      globalThis.Image = originalImage;
    }
  });
});
