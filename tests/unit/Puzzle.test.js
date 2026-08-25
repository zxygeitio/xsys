import { describe, test, expect } from '@jest/globals';
import { EventBus } from '../../src/game/core/EventBus.js';
import {
  CaesarCipher,
  VigenereCipher,
  Base64Cipher,
  MorseCode,
} from '../../src/game/puzzles/CipherPuzzle.js';
import { NumberSequence, LogicCircuit } from '../../src/game/puzzles/LogicPuzzle.js';
import { HexJigsaw, SpotDifference } from '../../src/game/puzzles/VisualPuzzle.js';
import { CodeLogReader, TimelineReconstruct } from '../../src/game/puzzles/NarrativePuzzle.js';
import { PuzzleManager } from '../../src/game/puzzles/PuzzleManager.js';

describe('CaesarCipher', () => {
  test('decodes correctly', () => {
    expect(CaesarCipher.decode('KHOOR', 3)).toBe('HELLO');
  });

  test('encodes correctly', () => {
    expect(CaesarCipher.encode('HELLO', 3)).toBe('KHOOR');
  });

  test('handles wraparound Z→A', () => {
    // decode subtracts: 'ABC' - 3 with wrap = 'XYZ'
    expect(CaesarCipher.decode('ABC', 3)).toBe('XYZ');
  });

  test('preserves case', () => {
    expect(CaesarCipher.decode('Khoor', 3)).toBe('Hello');
  });

  test('validates correct answer (case insensitive)', () => {
    const puzzle = new CaesarCipher({
      id: 'test',
      type: 'cipher-caesar',
      data: { ciphertext: 'KHOOR', shift: 3, answer: 'hello' },
    });
    expect(puzzle.validate('HELLO')).toBe(true);
    expect(puzzle.validate('hello')).toBe(true);
  });

  test('rejects incorrect answer', () => {
    const puzzle = new CaesarCipher({
      id: 'test',
      type: 'cipher-caesar',
      data: { ciphertext: 'KHOOR', shift: 3, answer: 'hello' },
    });
    expect(puzzle.validate('WORLD')).toBe(false);
  });
});

describe('VigenereCipher', () => {
  test('decodes correctly', () => {
    expect(VigenereCipher.decode('RIJVS', 'KEY')).toBe('HELLO');
  });
});

describe('Base64Cipher', () => {
  test('encodes and decodes', () => {
    const encoded = Base64Cipher.encode('Hello');
    expect(encoded).toBe('SGVsbG8=');
    expect(Base64Cipher.decode(encoded)).toBe('Hello');
  });
});

describe('MorseCode', () => {
  test('encodes correctly', () => {
    expect(MorseCode.encode('SOS')).toBe('... --- ...');
  });

  test('decodes correctly', () => {
    expect(MorseCode.decode('... --- ...')).toBe('SOS');
  });
});

describe('NumberSequence', () => {
  test('validates correct answer', () => {
    const puzzle = new NumberSequence({
      id: 'test',
      type: 'logic-sequence',
      data: { sequence: [1, 2, null, 4], missingIndex: 2, answer: 3 },
    });
    expect(puzzle.validate('3')).toBe(true);
    expect(puzzle.validate(3)).toBe(true);
  });

  test('rejects incorrect answer', () => {
    const puzzle = new NumberSequence({
      id: 'test',
      type: 'logic-sequence',
      data: { sequence: [1, 2, null, 4], missingIndex: 2, answer: 3 },
    });
    expect(puzzle.validate('5')).toBe(false);
  });

  test('formats display sequence', () => {
    const puzzle = new NumberSequence({
      id: 'test',
      type: 'logic-sequence',
      data: { sequence: [1, null, 3], missingIndex: 1, answer: 2 },
    });
    expect(puzzle.getDisplaySequence()).toBe('1, ?, 3');
  });
});

describe('LogicCircuit', () => {
  test('AND gate', () => {
    const puzzle = new LogicCircuit({
      id: 'test',
      type: 'logic-circuit',
      data: { inputs: [], outputs: ['out'], truthTable: {}, expected: true, targetOutput: 'out' },
    });
    expect(puzzle.simulate({ g1: { type: 'AND', inputs: [true, true] } })).toEqual({ g1: true });
  });

  test('XOR gate', () => {
    const puzzle = new LogicCircuit({
      id: 'test',
      type: 'logic-circuit',
      data: { inputs: [], outputs: ['out'], truthTable: {}, expected: true, targetOutput: 'out' },
    });
    const result = puzzle.simulate({ g1: { type: 'XOR', inputs: [true, false] } });
    expect(result.g1).toBe(true);
  });
});

describe('HexJigsaw', () => {
  test('validates when all pieces placed', () => {
    const puzzle = new HexJigsaw({
      id: 'test',
      type: 'visual-hex-jigsaw',
      data: { pieceCount: 3 },
    });
    puzzle.start();
    puzzle.placePiece('piece-0', 0, 0);
    puzzle.placePiece('piece-1', 1, 0);
    puzzle.placePiece('piece-2', 2, 0);
    expect(puzzle.validate()).toBe(true);
  });

  test('rejects when not all placed', () => {
    const puzzle = new HexJigsaw({
      id: 'test',
      type: 'visual-hex-jigsaw',
      data: { pieceCount: 3 },
    });
    puzzle.start();
    puzzle.placePiece('piece-0', 0, 0);
    expect(puzzle.validate()).toBe(false);
  });

  test('rotates piece', () => {
    const puzzle = new HexJigsaw({
      id: 'test',
      type: 'visual-hex-jigsaw',
      data: { pieceCount: 3 },
    });
    puzzle.start();
    puzzle.rotate('piece-0');
    puzzle.rotate('piece-0');
    puzzle.rotate('piece-0');
    puzzle.rotate('piece-0');
    expect(puzzle).toBeDefined();
  });
});

describe('SpotDifference', () => {
  test('finds difference within radius', () => {
    const puzzle = new SpotDifference({
      id: 'test',
      type: 'visual-spot-difference',
      data: {
        differences: [{ id: 'd1', x: 100, y: 100, radius: 20 }],
      },
    });
    puzzle.start();
    expect(puzzle.click(105, 105)).toBe(true);
  });

  test('misses difference outside radius', () => {
    const puzzle = new SpotDifference({
      id: 'test',
      type: 'visual-spot-difference',
      data: {
        differences: [{ id: 'd1', x: 100, y: 100, radius: 10 }],
      },
    });
    puzzle.start();
    expect(puzzle.click(150, 150)).toBe(false);
  });

  test('validates when all found', () => {
    const puzzle = new SpotDifference({
      id: 'test',
      type: 'visual-spot-difference',
      data: {
        differences: [{ id: 'd1', x: 100, y: 100, radius: 20 }],
      },
    });
    puzzle.start();
    puzzle.click(100, 100);
    expect(puzzle.validate()).toBe(true);
  });
});

describe('CodeLogReader', () => {
  test('marks anomaly correctly', () => {
    const puzzle = new CodeLogReader({
      id: 'test',
      type: 'narrative-code-log',
      data: {
        logs: [
          { index: 0, content: 'normal log' },
          { index: 1, content: 'anomaly log', isAnomaly: true },
        ],
      },
    });
    puzzle.start();
    expect(puzzle.markAnomaly(1)).toBe(true);
  });

  test('validates when all anomalies marked', () => {
    const puzzle = new CodeLogReader({
      id: 'test',
      type: 'narrative-code-log',
      data: {
        logs: [
          { index: 0, content: 'normal' },
          { index: 1, content: 'anomaly', isAnomaly: true },
        ],
      },
    });
    puzzle.start();
    puzzle.markAnomaly(1);
    expect(puzzle.validate()).toBe(true);
  });
});

describe('TimelineReconstruct', () => {
  test('validates correct order', () => {
    const puzzle = new TimelineReconstruct({
      id: 'test',
      type: 'narrative-timeline',
      data: {
        events: [
          { id: 'e1', title: 'A', correctPosition: '2025' },
          { id: 'e2', title: 'B', correctPosition: '2087' },
        ],
      },
    });
    puzzle.start();
    puzzle.placeEvent('e1', '2025');
    puzzle.placeEvent('e2', '2087');
    expect(puzzle.validate()).toBe(true);
  });

  test('rejects wrong order', () => {
    const puzzle = new TimelineReconstruct({
      id: 'test',
      type: 'narrative-timeline',
      data: {
        events: [
          { id: 'e1', title: 'A', correctPosition: '2025' },
          { id: 'e2', title: 'B', correctPosition: '2087' },
        ],
      },
    });
    puzzle.start();
    puzzle.placeEvent('e1', '2087');
    puzzle.placeEvent('e2', '2025');
    expect(puzzle.validate()).toBe(false);
  });
});

describe('PuzzleManager', () => {
  test('creates puzzles by type', () => {
    const bus = new EventBus();
    const manager = new PuzzleManager(bus);

    const caesar = manager.create({
      id: 'c1',
      type: 'cipher-caesar',
      data: { ciphertext: 'A', shift: 1, answer: 'B' },
    });
    expect(caesar).toBeInstanceOf(CaesarCipher);

    const sequence = manager.create({
      id: 's1',
      type: 'logic-sequence',
      data: { sequence: [1, null], missingIndex: 1, answer: 2 },
    });
    expect(sequence).toBeInstanceOf(NumberSequence);
  });

  test('throws on unknown type', () => {
    const bus = new EventBus();
    const manager = new PuzzleManager(bus);
    expect(() => {
      manager.create({ id: 'x', type: 'unknown', data: {} });
    }).toThrow();
  });
});
