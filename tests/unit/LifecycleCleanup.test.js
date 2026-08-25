import { jest } from '@jest/globals';
import { HUD } from '../../src/game/ui/HUD.js';

describe('UI 生命周期资源释放', () => {
  test('HUD 销毁时释放自动存档订阅与 Esc 监听', () => {
    const unsubscribe = jest.fn();
    const eventBus = {
      on: jest.fn(() => unsubscribe),
      emit: jest.fn(),
    };
    const game = { eventBus };
    const removeSpy = jest.spyOn(window, 'removeEventListener');

    const hud = new HUD(game);
    hud.show();
    document.body.appendChild(hud.element);
    hud.destroy();

    expect(eventBus.on).toHaveBeenCalledWith('save:autosaved', expect.any(Function));
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(document.querySelector('.game-hud')).toBeNull();

    removeSpy.mockRestore();
  });
});
