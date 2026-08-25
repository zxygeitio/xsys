import { CaesarCipher, VigenereCipher, Base64Cipher, MorseCode, BinaryCipher } from './CipherPuzzle.js';
import { NumberSequence, BooleanLogic, LogicCircuit } from './LogicPuzzle.js';
import { HexJigsaw, SpotDifference, MirrorFlip, ConnectPath } from './VisualPuzzle.js';
import { CodeLogReader, FileCompare, TimelineReconstruct } from './NarrativePuzzle.js';
import { GenericAnswerPuzzle } from './GenericAnswerPuzzle.js';
import { GameError } from '../../utils/GameError.js';

/**
 * PuzzleManager - 谜题管理器
 * @class
 */
export class PuzzleManager {
  /** @type {Map<string, import('./PuzzleBase.js').PuzzleBase>} */ #puzzles = new Map();
  /** @type {EventBus|null} */ #eventBus;

  /**
   * @param {EventBus} eventBus
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
  }

  /**
   * 注册谜题
   * @param {import('./PuzzleBase.js').PuzzleBase} puzzle
   */
  register(puzzle) {
    this.#puzzles.set(puzzle.id, puzzle);
    if (this.#eventBus) puzzle.eventBus = this.#eventBus;
  }

  /**
   * 创建并注册谜题
   * @param {Object} config
   * @returns {import('./PuzzleBase.js').PuzzleBase}
   */
  create(config) {
    const PuzzleClass = this.#getPuzzleClass(config.type);
    const puzzle = new PuzzleClass(config);
    this.register(puzzle);
    return puzzle;
  }

  /**
   * 获取谜题类
   * @param {string} type
   * @returns {typeof import('./PuzzleBase.js').PuzzleBase}
   * @private
   */
  #getPuzzleClass(type) {
    const map = {
      'cipher-caesar': CaesarCipher,
      'cipher-vigenere': VigenereCipher,
      'cipher-base64': Base64Cipher,
      'cipher-morse': MorseCode,
      'cipher-binary': BinaryCipher,
      'logic-sequence': NumberSequence,
      'logic-boolean': BooleanLogic,
      'logic-circuit': LogicCircuit,
      'visual-hex-jigsaw': HexJigsaw,
      'visual-spot-difference': SpotDifference,
      'visual-mirror-flip': MirrorFlip,
      'visual-connect-path': ConnectPath,
      'narrative-code-log': CodeLogReader,
      'narrative-file-compare': FileCompare,
      'narrative-timeline': TimelineReconstruct,
      // 以下专属工作台沿用 GenericAnswerPuzzle 的规范化答案校验；交互完成条件由 UI 提供。
      'visual-jigsaw-map': GenericAnswerPuzzle,
      'cipher-mixed': GenericAnswerPuzzle,
      'logic-grid': GenericAnswerPuzzle,
      'visual-construction': GenericAnswerPuzzle,
      'narrative-multiple-choice': GenericAnswerPuzzle,
      'cipher-paradox': GenericAnswerPuzzle,
      'puzzle-ultimate': GenericAnswerPuzzle,
      'generic-answer': GenericAnswerPuzzle,
    };
    const Cls = map[type];
    if (!Cls) {
      throw new GameError(`Unknown puzzle type: ${type}`, 'PuzzleManager');
    }
    return Cls;
  }

  /**
   * 获取已注册的谜题
   * @param {string} id
   * @returns {import('./PuzzleBase.js').PuzzleBase|undefined}
   */
  get(id) {
    return this.#puzzles.get(id);
  }

  /**
   * 列出所有谜题
   * @returns {string[]}
   */
  list() {
    return Array.from(this.#puzzles.keys());
  }
}
