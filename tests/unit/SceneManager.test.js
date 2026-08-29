import { jest } from '@jest/globals';
import { SceneManager } from '../../src/game/core/SceneManager.js';

describe('SceneManager 覆盖层防重入', () => {
  test('活动谜题重复入栈时只执行一次 onEnter', async () => {
    const eventBus = { emit: jest.fn() };
    const game = {
      eventBus,
      canvasAdapter: {
        getWidth: () => 1280,
        getHeight: () => 720,
      },
    };
    const manager = new SceneManager(game);
    const puzzleScene = {
      name: 'puzzle',
      onEnter: jest.fn(),
      onPause: jest.fn(),
      onResize: jest.fn(),
      onExit: jest.fn(),
      onResume: jest.fn(),
    };

    manager.register('puzzle', puzzleScene);

    await manager.push('puzzle', { puzzleId: 'caesar-1' });
    await manager.push('puzzle', { puzzleId: 'caesar-1' });

    expect(puzzleScene.onEnter).toHaveBeenCalledTimes(1);
    expect(puzzleScene.onPause).not.toHaveBeenCalled();
    expect(eventBus.emit).toHaveBeenCalledTimes(1);
    expect(eventBus.emit).toHaveBeenCalledWith('scene:push', { name: 'puzzle' });
  });
});

describe('SceneManager switchTo 清理场景栈', () => {
  const createGame = () => ({
    eventBus: { emit: jest.fn() },
    canvasAdapter: {
      getWidth: () => 1280,
      getHeight: () => 720,
    },
  });

  const createScene = (name) => ({
    name,
    onEnter: jest.fn(),
    onExit: jest.fn(),
    onPause: jest.fn(),
    onResume: jest.fn(),
    onResize: jest.fn(),
  });

  test('switchTo 会对栈内覆盖层逐个调用 onExit 并清空栈（防监听器泄漏）', async () => {
    const game = createGame();
    const manager = new SceneManager(game);
    const gameScene = createScene('game');
    const pauseScene = createScene('pause');
    const dialogueScene = createScene('dialogue');
    const menuScene = createScene('menu');

    manager.register('game', gameScene);
    manager.register('pause', pauseScene);
    manager.register('dialogue', dialogueScene);
    manager.register('menu', menuScene);

    await manager.push('game');
    await manager.push('pause');
    await manager.push('dialogue');

    await manager.switchTo('menu', undefined, 'none');

    // 栈内场景（pause、dialogue）与原当前场景（game）都必须收到 onExit
    expect(gameScene.onExit).toHaveBeenCalledTimes(1);
    expect(pauseScene.onExit).toHaveBeenCalledTimes(1);
    expect(dialogueScene.onExit).toHaveBeenCalledTimes(1);
    expect(menuScene.onEnter).toHaveBeenCalledTimes(1);
    expect(manager.getCurrent()).toBe(menuScene);
  });

  test('onEnter 内的 push 不被转场守卫拦截（章节开场对话回归）', async () => {
    const game = createGame();
    const manager = new SceneManager(game);
    const gameScene = createScene('game');
    const dialogueScene = createScene('dialogue');
    // 模拟 GameScene.onEnter 内 push('dialogue') 播放章节开场对话
    gameScene.onEnter = jest.fn(async () => {
      await manager.push('dialogue', { chapter: 1 });
    });

    manager.register('game', gameScene);
    manager.register('dialogue', dialogueScene);

    await manager.switchTo('game', undefined, 'none');

    expect(dialogueScene.onEnter).toHaveBeenCalledTimes(1);
    expect(gameScene.onPause).toHaveBeenCalledTimes(1);
    expect(manager.getCurrent()).toBe(dialogueScene);
  });

  test('淡出转场期间 push 仍被忽略（不压在退场场景上）', async () => {
    jest.useFakeTimers();
    try {
      const game = createGame();
      const manager = new SceneManager(game);
      const gameScene = createScene('game');
      const menuScene = createScene('menu');
      const puzzleScene = createScene('puzzle');

      manager.register('game', gameScene);
      manager.register('menu', menuScene);
      manager.register('puzzle', puzzleScene);

      await manager.push('game');

      const switching = manager.switchTo('menu', undefined, 'fade');
      // 淡出 setTimeout(320) 未到期：仍处于转场期
      await manager.push('puzzle', { puzzleId: 'x' });

      expect(puzzleScene.onEnter).not.toHaveBeenCalled();
      expect(gameScene.onPause).not.toHaveBeenCalled();

      // 走完淡出 + 淡入两个 320ms 转场窗口
      await jest.runAllTimersAsync();
      await jest.runAllTimersAsync();
      await switching;
      expect(manager.getCurrent()).toBe(menuScene);
    } finally {
      jest.useRealTimers();
    }
  });
});
