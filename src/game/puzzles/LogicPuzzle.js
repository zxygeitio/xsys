import { PuzzleBase } from './PuzzleBase.js';

/**
 * LogicPuzzle - 逻辑谜题基类
 * @abstract
 * @extends PuzzleBase
 */
export class LogicPuzzle extends PuzzleBase {}

/**
 * NumberSequence - 数字序列
 * @extends LogicPuzzle
 */
export class NumberSequence extends LogicPuzzle {
  validate(input) {
    // 严格整数校验：parseInt('12abc') === 12 会把脏输入误判为正确。
    if (typeof input === 'number') return input === this.data.answer;
    if (typeof input !== 'string' || !/^-?\d+$/.test(input.trim())) return false;
    return parseInt(input, 10) === this.data.answer;
  }

  /**
   * 获取显示序列
   * @returns {string}
   */
  getDisplaySequence() {
    return (this.data.sequence || [])
      .map((n) => (n === null || n === undefined ? '?' : n))
      .join(', ');
  }
}

/**
 * BooleanLogic - 布尔逻辑
 * @extends LogicPuzzle
 */
export class BooleanLogic extends LogicPuzzle {
  /**
   * 评估表达式
   * @param {Object} inputs
   * @returns {boolean}
   */
  evaluate(inputs) {
    // 简单实现：硬编码真值表
    const truthTable = this.data.truthTable || {};
    const key = Object.keys(inputs)
      .sort()
      .map((k) => (inputs[k] ? '1' : '0'))
      .join('');
    return Boolean(truthTable[key]);
  }

  validate(inputs) {
    return this.evaluate(inputs) === this.data.expected;
  }
}

/**
 * LogicCircuit - 逻辑电路
 * @extends LogicPuzzle
 */
export class LogicCircuit extends LogicPuzzle {
  /**
   * 模拟电路
   * @param {Object} gates 门定义 { id: { type, inputs } }
   * @returns {Object} 输出
   */
  simulate(gates) {
    // 简单实现：返回最终输出
    const outputs = {};
    Object.entries(gates).forEach(([id, gate]) => {
      switch (gate.type) {
        case 'AND':
          outputs[id] = gate.inputs.every((i) => i);
          break;
        case 'OR':
          outputs[id] = gate.inputs.some((i) => i);
          break;
        case 'NOT':
          outputs[id] = !gate.inputs[0];
          break;
        case 'XOR':
          outputs[id] = gate.inputs.reduce((a, b) => a !== b, false);
          break;
        case 'NAND':
          outputs[id] = !gate.inputs.every((i) => i);
          break;
      }
    });
    return outputs;
  }

  validate(circuit) {
    const outputs = this.simulate(circuit);
    const targetOutput = this.data.targetOutput || 'RESULT';
    return outputs[targetOutput] === this.data.expected;
  }
}
