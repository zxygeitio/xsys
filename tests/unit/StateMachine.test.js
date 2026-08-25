import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { StateMachine } from '../../src/game/core/StateMachine.js';
import { EventBus } from '../../src/game/core/EventBus.js';

describe('StateMachine', () => {
  let sm;
  let bus;

  beforeEach(() => {
    bus = new EventBus();
    sm = new StateMachine(bus);
    sm.register('BOOT', { allowedTransitions: ['MENU'] });
    sm.register('MENU', { allowedTransitions: ['PLAYING'] });
    sm.register('PLAYING', { allowedTransitions: ['PAUSED', 'MENU'] });
    sm.register('PAUSED', { allowedTransitions: ['PLAYING'] });
    sm.transition('BOOT');
  });

  test('starts in initial state', () => {
    expect(sm.getCurrent()).toBe('BOOT');
  });

  test('transitions between allowed states', () => {
    expect(sm.transition('MENU')).toBe(true);
    expect(sm.getCurrent()).toBe('MENU');
  });

  test('rejects disallowed transitions', () => {
    // BOOT → PAUSED 不允许
    expect(sm.transition('PAUSED')).toBe(false);
    expect(sm.getCurrent()).toBe('BOOT');
  });

  test('canTransition checks transition validity', () => {
    expect(sm.canTransition('MENU')).toBe(true);
    expect(sm.canTransition('PLAYING')).toBe(false);
  });

  test('emits state:change event', () => {
    const listener = jest.fn();
    bus.on('state:change', listener);
    sm.transition('MENU');
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'BOOT', to: 'MENU' }),
    );
  });

  test('calls onEnter on state entry', () => {
    const onEnter = jest.fn();
    sm.register('TEST', { onEnter });
    sm.register('BOOT', { allowedTransitions: ['TEST'] });
    sm.transition('TEST');
    expect(onEnter).toHaveBeenCalled();
  });

  test('calls onExit on state exit', () => {
    const onExit = jest.fn();
    sm.register('BOOT', { onExit, allowedTransitions: ['MENU'] });
    sm.transition('MENU');
    expect(onExit).toHaveBeenCalledWith('MENU');
  });

  test('update calls onUpdate of current state', () => {
    const onUpdate = jest.fn();
    sm.register('TEST', { onUpdate, allowedTransitions: [] });
    sm.register('BOOT', { allowedTransitions: ['TEST'] });
    sm.transition('TEST');
    sm.update(16);
    expect(onUpdate).toHaveBeenCalledWith(16);
  });
});
