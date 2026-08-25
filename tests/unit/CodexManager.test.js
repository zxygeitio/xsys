import { describe, test, expect, beforeEach } from '@jest/globals';
import { CodexManager } from '../../src/game/codex/CodexManager.js';
import { EventBus } from '../../src/game/core/EventBus.js';

describe('CodexManager', () => {
  let codex;
  let bus;

  beforeEach(() => {
    bus = new EventBus();
    codex = new CodexManager(bus);
  });

  test('discovers a new entry', () => {
    let discovered = null;
    bus.on('codex:new-entry', (e) => {
      discovered = e;
    });
    codex.discover('char-omega');
    expect(discovered).toEqual(
      expect.objectContaining({
        id: 'char-omega',
        category: 'character',
      }),
    );
  });

  test('does not double-discover', () => {
    let count = 0;
    bus.on('codex:new-entry', () => count++);
    codex.discover('char-omega');
    codex.discover('char-omega');
    expect(count).toBe(1);
  });

  test('responds to codex:discovered event', () => {
    codex.discover('char-ghost');
    bus.emit('codex:discovered', { id: 'char-ava', category: 'character' });
    expect(codex.getStats().unlocked).toBe(2);
  });

  test('returns stats with category breakdown', () => {
    codex.discover('char-ghost');
    codex.discover('char-omega');
    codex.discover('doc-email-001');
    const stats = codex.getStats();
    expect(stats.byCategory.character.unlocked).toBe(2);
    expect(stats.byCategory.document.unlocked).toBe(1);
  });

  test('filters by category', () => {
    const characters = codex.getAll('character');
    expect(characters.length).toBeGreaterThan(0);
    characters.forEach((e) => expect(e.category).toBe('character'));
  });

  test('serializes and deserializes', () => {
    codex.discover('char-ghost');
    codex.discover('doc-email-001');
    const data = codex.serialize();
    const newCodex = new CodexManager();
    newCodex.applySaveData(data);
    expect(newCodex.getStats().unlocked).toBe(2);
  });
});
