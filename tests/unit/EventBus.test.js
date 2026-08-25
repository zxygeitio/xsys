import { describe, test, expect, beforeEach, jest } from '@jest/globals';
import { EventBus } from '../../src/game/core/EventBus.js';

describe('EventBus', () => {
  let bus;

  beforeEach(() => {
    bus = new EventBus();
  });

  test('subscribes to events', () => {
    const listener = jest.fn();
    bus.on('test', listener);
    bus.emit('test', 'arg1', 'arg2');
    expect(listener).toHaveBeenCalledWith('arg1', 'arg2');
  });

  test('returns unsubscribe function', () => {
    const listener = jest.fn();
    const unsubscribe = bus.on('test', listener);
    bus.emit('test');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    bus.emit('test');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('once only fires once', () => {
    const listener = jest.fn();
    bus.once('test', listener);
    bus.emit('test');
    bus.emit('test');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('multiple subscribers', () => {
    const listener1 = jest.fn();
    const listener2 = jest.fn();
    bus.on('test', listener1);
    bus.on('test', listener2);
    bus.emit('test');
    expect(listener1).toHaveBeenCalled();
    expect(listener2).toHaveBeenCalled();
  });

  test('off removes specific listener', () => {
    const listener = jest.fn();
    bus.on('test', listener);
    bus.off('test', listener);
    bus.emit('test');
    expect(listener).not.toHaveBeenCalled();
  });

  test('handles errors in listeners gracefully', () => {
    const errorListener = jest.fn(() => {
      throw new Error('test error');
    });
    const normalListener = jest.fn();
    bus.on('test', errorListener);
    bus.on('test', normalListener);

    // 不应该让一个错误影响其他监听器
    bus.emit('test');
    expect(normalListener).toHaveBeenCalled();
  });

  test('listenerCount returns correct count', () => {
    expect(bus.listenerCount('test')).toBe(0);
    bus.on('test', () => {});
    bus.on('test', () => {});
    expect(bus.listenerCount('test')).toBe(2);
  });

  test('removeAll clears all listeners', () => {
    bus.on('test1', () => {});
    bus.on('test2', () => {});
    bus.removeAll();
    expect(bus.listenerCount('test1')).toBe(0);
    expect(bus.listenerCount('test2')).toBe(0);
  });
});
