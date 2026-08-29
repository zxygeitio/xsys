import { PuzzleBase } from './PuzzleBase.js';

/**
 * VisualPuzzle - 视觉谜题基类
 * @abstract
 * @extends PuzzleBase
 */
export class VisualPuzzle extends PuzzleBase {}

/**
 * HexJigsaw - 六边形拼图
 * @extends VisualPuzzle
 */
export class HexJigsaw extends VisualPuzzle {
  /** @type {Array} */ #pieces = [];

  start() {
    super.start();
    this.#initializePieces();
  }

  /**
   * 初始化拼图块
   * @private
   */
  #initializePieces() {
    const count = this.data.pieceCount || 6;
    this.#pieces = Array.from({ length: count }, (_, i) => ({
      id: `piece-${i}`,
      gridX: -1,
      gridY: -1,
      rotation: 0,
      pattern: this.#generatePattern(i),
    }));
    // 打乱
    this.#pieces = this.#pieces.sort(() => Math.random() - 0.5);
  }

  /**
   * 生成图案
   * @param {number} index
   * @returns {string[]}
   * @private
   */
  #generatePattern(_index) {
    return Array.from({ length: 6 }, () => {
      const colors = ['#d300c5', '#05d9e8', '#39ff14', '#ff2a6d', '#f9f871'];
      return colors[Math.floor(Math.random() * colors.length)];
    });
  }

  /**
   * 放置拼图块
   * @param {string} pieceId
   * @param {number} x
   * @param {number} y
   */
  placePiece(pieceId, x, y) {
    const piece = this.#pieces.find((p) => p.id === pieceId);
    if (piece) {
      piece.gridX = x;
      piece.gridY = y;
    }
  }

  /**
   * 旋转
   * @param {string} pieceId
   */
  rotate(pieceId) {
    const piece = this.#pieces.find((p) => p.id === pieceId);
    if (piece) {
      piece.rotation = (piece.rotation + 60) % 360;
    }
  }

  validate() {
    // 简化：所有块都已放置即为通过
    return this.#pieces.every((p) => p.gridX >= 0 && p.gridY >= 0);
  }
}

/**
 * SpotDifference - 找不同
 * @extends VisualPuzzle
 */
export class SpotDifference extends VisualPuzzle {
  /** @type {Set<string>} */ #found = new Set();

  start() {
    super.start();
    this.#found = new Set();
  }

  /**
   * 点击
   * @param {number} x
   * @param {number} y
   * @returns {boolean}
   */
  click(x, y) {
    const differences = this.data.differences || [];
    for (const diff of differences) {
      if (this.#found.has(diff.id)) continue;
      const dx = x - diff.x;
      const dy = y - diff.y;
      if (Math.sqrt(dx * dx + dy * dy) <= (diff.radius || 20)) {
        this.#found.add(diff.id);
        this.eventBus?.emit('puzzle:difference-found', diff);
        return true;
      }
    }
    return false;
  }

  validate() {
    const total = (this.data.differences || []).length;
    return this.#found.size >= total;
  }

  getFoundCount() {
    return this.#found.size;
  }

  /**
   * 指定差异是否已被玩家发现。
   * @param {string} id
   * @returns {boolean}
   */
  isFound(id) {
    return this.#found.has(id);
  }

  getTotalCount() {
    return (this.data.differences || []).length;
  }
}

/**
 * MirrorFlip - 镜像翻转
 * @extends VisualPuzzle
 */
export class MirrorFlip extends VisualPuzzle {
  /** @type {Array} */ #pieces = [];

  start() {
    super.start();
    this.#pieces = (this.data.pieces || []).map((p) => ({
      ...p,
      state: 'original',
    }));
  }

  /**
   * 翻转
   * @param {string} pieceId
   * @param {string} direction
   */
  flip(pieceId, direction) {
    const piece = this.#pieces.find((p) => p.id === pieceId);
    if (!piece) return;
    if (direction === 'horizontal') {
      piece.state = piece.state === 'flipped-h' ? 'original' : 'flipped-h';
    } else {
      piece.state = piece.state === 'flipped-v' ? 'original' : 'flipped-v';
    }
  }

  validate() {
    return this.#pieces.every((p) => p.state === 'original');
  }
}

/**
 * ConnectPath - 路径连接
 * @extends VisualPuzzle
 */
export class ConnectPath extends VisualPuzzle {
  /** @type {Array} */ #connections = [];

  start() {
    super.start();
    this.#connections = [];
  }

  /**
   * 连接
   * @param {string} fromId
   * @param {string} toId
   */
  connect(fromId, toId) {
    if (!this.#connections.find((c) => c.from === fromId && c.to === toId)) {
      this.#connections.push({ from: fromId, to: toId });
    }
  }

  /**
   * 断开连接（UI 的“取消连接”必须同步到模型，
   * 否则 validate 会忽略玩家的断开操作、连接只增不减）。
   * @param {string} fromId
   * @param {string} toId
   */
  disconnect(fromId, toId) {
    this.#connections = this.#connections.filter(
      (c) => !(c.from === fromId && c.to === toId),
    );
  }

  validate() {
    // 检查是否所有目标节点都连通
    const targets = this.data.targets || [];
    return targets.every((target) =>
      this.#connections.some(
        (c) =>
          (c.from === target && c.to === this.data.source) ||
          (c.to === target && c.from === this.data.source),
      ),
    );
  }
}
