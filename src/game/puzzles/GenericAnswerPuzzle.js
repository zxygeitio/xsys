import { PuzzleBase } from './PuzzleBase.js';

function normalize(value) {
  return String(value ?? '')
    .trim()
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLocaleUpperCase();
}

/**
 * GenericAnswerPuzzle - 适用于特殊章节的文本答案谜题。
 * 当关卡类型尚无专属交互组件时，保留关卡线索与答案校验，
 * 让玩家仍可完整推进主线而不会被未知类型阻断。
 */
export class GenericAnswerPuzzle extends PuzzleBase {
  validate(input) {
    const expectedAnswers = this.#getExpectedAnswers();
    return expectedAnswers.includes(normalize(input));
  }

  #getExpectedAnswers() {
    const data = this.data || {};
    const rawAnswers = data.answers
      || data.answer
      || data.correctAnswer
      || data.correctStrategy
      || data.target
      || data.playerPath
      || (Array.isArray(data.components) ? 'CONFIRM' : []);
    const answers = Array.isArray(rawAnswers) ? rawAnswers : [rawAnswers];
    return answers.map(normalize).filter(Boolean);
  }
}
