import { describe, test, expect, beforeEach } from '@jest/globals';
import { AchievementManager } from '../../src/game/achievements/AchievementManager.js';
import { EventBus } from '../../src/game/core/EventBus.js';

describe('AchievementManager', () => {
  let achievements;
  let bus;

  beforeEach(() => {
    bus = new EventBus();
    achievements = new AchievementManager(bus);
  });

  test('unlocks an achievement', () => {
    let unlocked = null;
    bus.on('achievement:unlocked', (a) => {
      unlocked = a;
    });
    achievements.unlock('first-contact');
    expect(unlocked).toEqual(
      expect.objectContaining({
        id: 'first-contact',
        name: '第一次接触',
        points: 5,
      }),
    );
  });

  test('does not double-unlock', () => {
    let count = 0;
    bus.on('achievement:unlocked', () => count++);
    achievements.unlock('first-contact');
    achievements.unlock('first-contact');
    expect(count).toBe(1);
  });

  test('returns total count', () => {
    const total = achievements.getTotalCount();
    expect(total).toBeGreaterThan(0);
  });

  test('updates progress', () => {
    achievements.updateProgress('test-counter', 5, 10);
    expect(achievements.getProgress('test-counter')).toBe(5);
  });

  test('unlocks when progress reaches target', () => {
    let unlocked = null;
    bus.on('achievement:unlocked', (a) => {
      unlocked = a;
    });
    achievements.updateProgress('puzzle-master', 5, 10);
    expect(unlocked).toBeNull();
    achievements.updateProgress('puzzle-master', 10, 10);
    expect(unlocked).toBeTruthy();
  });

  test('calculates total points', () => {
    achievements.unlock('first-contact'); // 5
    achievements.unlock('ending-A-truth'); // 50
    expect(achievements.getTotalPoints()).toBe(55);
  });

  test('serializes and deserializes', () => {
    achievements.unlock('first-contact');
    const data = achievements.serialize();
    const newAch = new AchievementManager();
    newAch.applySaveData(data);
    expect(newAch.getUnlocked()).toContain('first-contact');
  });
});
