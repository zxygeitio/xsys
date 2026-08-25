import { describe, test, expect } from '@jest/globals';
import { Animation } from '../../src/game/core/Animation.js';

describe('Animation', () => {
  test('cycles through frames', () => {
    const anim = new Animation({
      frames: ['a', 'b', 'c'],
      fps: 10,
      loop: true,
    });
    expect(anim.getCurrentFrame()).toBe('a');
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('b');
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('c');
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('a');
  });

  test('loops when at end', () => {
    const anim = new Animation({
      frames: ['a', 'b'],
      fps: 10,
      loop: true,
    });
    anim.update(100);
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('a');
  });

  test('stops at end when not looping', () => {
    let completed = false;
    const anim = new Animation({
      frames: ['a', 'b'],
      fps: 10,
      loop: false,
    });
    anim.onComplete(() => {
      completed = true;
    });
    anim.update(100);
    anim.update(100);
    expect(anim.isFinished()).toBe(true);
    expect(completed).toBe(true);
    expect(anim.getCurrentFrame()).toBe('b');
  });

  test('resets to beginning', () => {
    const anim = new Animation({
      frames: ['a', 'b', 'c'],
      fps: 10,
      loop: true,
    });
    anim.update(200);
    anim.reset();
    expect(anim.getCurrentFrame()).toBe('a');
  });

  test('pause stops updating', () => {
    const anim = new Animation({
      frames: ['a', 'b'],
      fps: 10,
      loop: true,
    });
    anim.pause();
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('a');
    anim.play();
    anim.update(100);
    expect(anim.getCurrentFrame()).toBe('b');
  });
});
