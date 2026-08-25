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
