import { PuzzleUI } from './PuzzleUI.js';

/**
 * VisualPuzzleUI - 视觉谜题 UI 基类
 * @class
 * @extends PuzzleUI
 */
export class VisualPuzzleUI extends PuzzleUI {
  /** @type {HTMLCanvasElement|null} */ canvas;
}

/**
 * HexJigsawPuzzleUI - 六边形拼图
 * @class
 * @extends VisualPuzzleUI
 */
export class HexJigsawPuzzleUI extends VisualPuzzleUI {
  #canvas = null;
  #pieces = [];
  #selectedPiece = null;
  #gridPositions = new Map();
  #palettePositions = new Map();
  #progressEl = null;
  #mode = 'palette'; // 'palette' | 'placed'
  #hoverPos = null;
  #draggingPiece = null;
  #dragOrigin = null;
  #dragMoved = false;
  // 跟踪 canvas 事件监听器，便于 destroy 时清理
  #canvasListeners = null;

  // 颜色调色板（六边形边的可能颜色）
  static COLORS = ['#a9c6a2', '#728f73', '#d2b57a', '#799999', '#b37b68'];

  renderContent(container) {
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction hex-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '将六个防火墙模块拖入蜂巢插槽，建立完整的诺瓦盾突破路径。';
    container.appendChild(intro);

    const progress = document.createElement('div');
    progress.className = 'hex-progress';
    progress.innerHTML = `<span class="hex-progress-label">MODULES LINKED</span><b>0/${this.puzzle.config.data.pieceCount || 6}</b><span class="hex-progress-state">等待模块接入</span>`;
    container.appendChild(progress);
    this.#progressEl = progress;

    const wrap = document.createElement('div');
    wrap.className = 'hex-workspace';
    wrap.setAttribute('aria-label', '诺瓦盾六边形模块工作区');

    this.#canvas = document.createElement('canvas');
    this.#canvas.width = 900;
    this.#canvas.height = 230;
    this.#canvas.className = 'hex-canvas';
    this.#canvas.setAttribute('aria-label', '六边形模块拖拽工作区');
    wrap.appendChild(this.#canvas);
    container.appendChild(wrap);

    const tip = document.createElement('p');
    tip.className = 'hex-tip';
    tip.innerHTML = 'FLOW // <b>拖动模块</b>到右侧插槽 · <b>右键</b>旋转已放置模块 · 边缘高亮表示可吸附位置';
    container.appendChild(tip);

    this.#setupPieces();
    this.#setupEvents();
    this.#draw();
  }

  onSubmit() {
    const correct = this.puzzle.validate();
    this.handleResult(correct);
  }

  /**
   * 销毁：移除 canvas 上的事件监听，避免已销毁的工作区继续响应指针事件。
   */
  destroy() {
    this.#teardownEvents();
    super.destroy();
  }

  /**
   * 初始化拼图块
   * @private
   */
  #setupPieces() {
    const count = this.puzzle.config.data.pieceCount || 6;
    const colors = HexJigsawPuzzleUI.COLORS;

    this.#pieces = Array.from({ length: count }, (_, i) => {
      // 每块有 6 条边，每条边一个颜色
      const edges = Array.from({ length: 6 }, () =>
        colors[Math.floor(Math.random() * colors.length)],
      );
      return {
        id: `piece-${i}`,
        index: i,
        edges,
        rotation: 0,
        gridX: -1,
        gridY: -1,
        x: 0,
        y: 0,
      };
    });

    const gridPieceCount = this.#pieces.length;
    const compact = gridPieceCount <= 6;
    if (this.#canvas) {
      this.#canvas.width = 900;
      this.#canvas.height = compact ? 230 : 460;
    }

    // 左侧模块仓：扩大第 3 章单元与间距，同时让第 17 章自动扩展。
    const paletteCols = 3;
    const paletteStartX = compact ? 95 : 80;
    const paletteStartY = compact ? 58 : 70;
    const paletteGapX = compact ? 132 : 110;
    const paletteGapY = compact ? 90 : 105;
    this.#pieces.forEach((piece, i) => {
      const col = i % paletteCols;
      const row = Math.floor(i / paletteCols);
      piece.x = paletteStartX + col * paletteGapX;
      piece.y = paletteStartY + row * paletteGapY;
      this.#palettePositions.set(piece.id, { x: piece.x, y: piece.y });
    });

    // 右侧蜂巢插槽：更大的目标尺寸和间距使拖放更明确。
    this.#gridPositions.clear();
    const gridCols = gridPieceCount > 6 ? 4 : 3;
    const gridRows = Math.ceil(gridPieceCount / gridCols);
    const cellSize = gridPieceCount > 6 ? 78 : 78;
    const startX = gridPieceCount > 6 ? 545 : 548;
    const startY = gridPieceCount > 6 ? 100 : 62;

    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const key = `${col}-${row}`;
        const offsetX = col * cellSize + (row % 2) * (cellSize / 2);
        const offsetY = row * cellSize * 0.866;
        this.#gridPositions.set(key, {
          x: startX + offsetX,
          y: startY + offsetY,
          col,
          row,
        });
      }
    }
  }

  /**
   * 设置事件
   * @private
   */
  #setupEvents() {
    if (!this.#canvas) return;

    const pointerDownHandler = (event) => {
      const point = this.#pointFromEvent(event);
      const piece = this.#findPieceAt(point.x, point.y);
      const slot = this.#findSlotAt(point.x, point.y);

      // 兼容点选：已选择模块时，点击空插槽即可完成放置。
      if (!piece && this.#selectedPiece && slot && !this.#slotIsOccupied(slot.key, this.#selectedPiece)) {
        this.#placePiece(this.#selectedPiece, slot);
        return;
      }

      if (!piece) {
        this.#selectedPiece = null;
        this.#draw();
        return;
      }

      this.#selectedPiece = piece;
      this.#draggingPiece = piece;
      this.#dragMoved = false;
      this.#dragOrigin = {
        x: piece.x,
        y: piece.y,
        gridX: piece.gridX,
        gridY: piece.gridY,
      };
      this.#canvas.setPointerCapture?.(event.pointerId);
      this.#canvas.classList.add('is-dragging');
      this.#draw();
    };

    const pointerMoveHandler = (event) => {
      const point = this.#pointFromEvent(event);
      this.#hoverPos = point;
      if (!this.#draggingPiece) {
        this.#draw();
        return;
      }

      const moved = Math.hypot(point.x - this.#dragOrigin.x, point.y - this.#dragOrigin.y) > 5;
      this.#dragMoved = this.#dragMoved || moved;
      this.#draggingPiece.x = point.x;
      this.#draggingPiece.y = point.y;
      this.#draw();
    };

    const pointerUpHandler = (event) => {
      const piece = this.#draggingPiece;
      if (!piece) return;
      const point = this.#pointFromEvent(event);
      const slot = this.#findSlotAt(point.x, point.y);
      this.#canvas.releasePointerCapture?.(event.pointerId);
      this.#canvas.classList.remove('is-dragging');
      this.#draggingPiece = null;

      if (slot && !this.#slotIsOccupied(slot.key, piece)) {
        this.#placePiece(piece, slot);
      } else if (this.#dragMoved && this.#dragOrigin) {
        piece.x = this.#dragOrigin.x;
        piece.y = this.#dragOrigin.y;
        piece.gridX = this.#dragOrigin.gridX;
        piece.gridY = this.#dragOrigin.gridY;
        this.#draw();
      } else {
        this.#draw();
      }
      this.#dragOrigin = null;
    };

    const contextMenuHandler = (event) => {
      event.preventDefault();
      const point = this.#pointFromEvent(event);
      const piece = this.#findPieceAt(point.x, point.y);
      if (!piece || piece.gridX < 0) return;
      piece.rotation = (piece.rotation + 60) % 360;
      this.puzzle.rotate?.(piece.id);
      this.#selectedPiece = piece;
      this.#draw();
    };

    this.#canvas.addEventListener('pointerdown', pointerDownHandler);
    this.#canvas.addEventListener('pointermove', pointerMoveHandler);
    this.#canvas.addEventListener('pointerup', pointerUpHandler);
    this.#canvas.addEventListener('pointercancel', pointerUpHandler);
    this.#canvas.addEventListener('contextmenu', contextMenuHandler);

    this.#canvasListeners = {
      pointerdown: pointerDownHandler,
      pointermove: pointerMoveHandler,
      pointerup: pointerUpHandler,
      pointercancel: pointerUpHandler,
      contextmenu: contextMenuHandler,
    };
  }

  /** @private */
  #pointFromEvent(event) {
    const rect = this.#canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.#canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.#canvas.height,
    };
  }

  /** @private */
  #findPieceAt(x, y) {
    return this.#pieces.find((piece) => Math.hypot(x - piece.x, y - piece.y) < 46) || null;
  }

  /** @private */
  #findSlotAt(x, y) {
    for (const [key, position] of this.#gridPositions) {
      if (Math.hypot(x - position.x, y - position.y) < 58) return { key, position };
    }
    return null;
  }

  /** @private */
  #slotIsOccupied(key, movingPiece) {
    return this.#pieces.some((piece) => piece !== movingPiece && `${piece.gridX}-${piece.gridY}` === key && piece.gridX >= 0);
  }

  /** @private */
  #placePiece(piece, slot) {
    const [col, row] = slot.key.split('-').map(Number);
    piece.gridX = col;
    piece.gridY = row;
    piece.x = slot.position.x;
    piece.y = slot.position.y;
    this.puzzle.placePiece?.(piece.id, col, row);
    this.#selectedPiece = null;
    this.#updateProgress();
    this.#draw();
  }

  /**
   * 清理 canvas 事件监听器（由 destroy 调用）
   * @private
   */
  #teardownEvents() {
    if (this.#canvas && this.#canvasListeners) {
      Object.entries(this.#canvasListeners).forEach(([event, handler]) => {
        this.#canvas.removeEventListener(event, handler);
      });
      this.#canvasListeners = null;
    }
  }

  /**
   * 绘制
   * @private
   */
  #draw() {
    if (!this.#canvas) return;
    const ctx = this.#canvas.getContext('2d');
    ctx.fillStyle = '#080d09';
    ctx.fillRect(0, 0, this.#canvas.width, this.#canvas.height);

    // 工作区标签：使用低饱和终端信息色，避免与原图和 HUD 争夺焦点。
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9eb89a';
    ctx.fillText('01 / MODULE BAY', 44, 30);

    ctx.fillStyle = '#c7d8c0';
    ctx.fillText('02 / SHIELD ARRAY', 525, 30);

    // 绘制网格位置（蜂巢布局）
    for (const [key, pos] of this.#gridPositions) {
      const occupied = this.#pieces.find((p) => `${p.gridX}-${p.gridY}` === key);
      const hoverable = this.#selectedPiece && !occupied && this.#hoverPos && Math.hypot(this.#hoverPos.x - pos.x, this.#hoverPos.y - pos.y) < 42;
      ctx.strokeStyle = occupied ? '#a9c6a2' : (hoverable ? '#d2b57a' : '#3f5944');
      ctx.lineWidth = occupied || hoverable ? 2 : 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const px = pos.x + 30 * Math.cos(angle);
        const py = pos.y + 30 * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 绘制六边形
    this.#pieces.forEach((piece => {
      const isSelected = this.#selectedPiece === piece;
      this.#drawHexagon(ctx, piece, isSelected);
    }));
  }

  /**
   * 绘制单个六边形
   * @private
   */
  #drawHexagon(ctx, piece, selected) {
    const radius = 40;
    const angleOffset = (piece.rotation * Math.PI) / 180;

    // 旋转
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(angleOffset);

    // 填充背景
    if (selected) {
      ctx.fillStyle = 'rgba(210, 181, 122, 0.22)';
    } else if (piece.gridX >= 0) {
      ctx.fillStyle = 'rgba(169, 198, 162, 0.16)';
    } else {
      ctx.fillStyle = '#142016';
    }
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const px = radius * Math.cos(angle);
      const py = radius * Math.sin(angle);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 描边
    ctx.strokeStyle = selected ? '#d2b57a' : (piece.gridX >= 0 ? '#a9c6a2' : '#607a64');
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();

    // 边的颜色（沿 6 条边各画一条彩色短线）
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const px1 = (radius - 4) * Math.cos(angle);
      const py1 = (radius - 4) * Math.sin(angle);
      const px2 = (radius - 12) * Math.cos(angle);
      const py2 = (radius - 12) * Math.sin(angle);
      ctx.strokeStyle = piece.edges[i];
      ctx.beginPath();
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
      ctx.stroke();
    }

    // 索引
    ctx.fillStyle = '#e3efe0';
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${piece.index + 1}`, 0, 3);

    ctx.restore();
  }

  /**
   * 更新进度
   * @private
   */
  #updateProgress() {
    if (!this.#progressEl) return;
    const placed = this.#pieces.filter((p) => p.gridX >= 0).length;
    const done = placed === this.#pieces.length;
    this.#progressEl.innerHTML = `<span class="hex-progress-label">MODULES LINKED</span><b>${placed}/${this.#pieces.length}</b><span class="hex-progress-state">${done ? '屏障已就绪 · 可执行验证' : '拖入右侧蜂巢插槽'}</span>`;
  }
}

/**
 * SpotDifferencePuzzleUI - 找不同
 * @class
 * @extends VisualPuzzleUI
 */
export class SpotDifferencePuzzleUI extends VisualPuzzleUI {
  #found = new Set();
  #canvas = null;
  #progressEl = null;
  #imageWidth = 1280;
  #imageHeight = 720;

  renderContent(container) {
    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent =
      this.puzzle.config.data.instruction ||
      '对比左右两张图，找出所有不同之处并点击。';
    container.appendChild(intro);

    // 进度
    const progress = document.createElement('div');
    progress.className = 'spot-progress';
    progress.innerHTML = `<span>已找到：<b>0/${this.puzzle.config.data.differences?.length || 0}</b></span>`;
    container.appendChild(progress);
    this.#progressEl = progress;

    // 画布（暂时用占位符，真实图片加载后会替换）
    const wrap = document.createElement('div');
    wrap.className = 'spot-workspace';

    this.#canvas = document.createElement('canvas');
    this.#canvas.width = 1280;
    this.#canvas.height = 720;
    this.#canvas.className = 'spot-canvas';
    wrap.appendChild(this.#canvas);

    container.appendChild(wrap);

    this.#setupEvents();
    this.#draw();
  }

  onSubmit() {
    const correct = this.puzzle.validate();
    this.handleResult(correct);
  }

  /**
   * 设置事件
   * @private
   */
  #setupEvents() {
    if (!this.#canvas) return;
    this.#canvas.addEventListener('click', (e) => {
      const rect = this.#canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.#canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.#canvas.height;
      const found = this.puzzle.click(x, y);
      if (found) {
        const foundDifference = (this.puzzle.config.data.differences || []).find((diff) => {
          const dx = x - diff.x;
          const dy = y - diff.y;
          return Math.sqrt(dx * dx + dy * dy) <= (diff.radius || 25);
        });
        if (foundDifference) this.#found.add(foundDifference.id);
        this.#updateProgress();
        this.#draw();
      }
    });
  }

  /**
   * 更新进度
   * @private
   */
  #updateProgress() {
    if (!this.#progressEl) return;
    const total = this.puzzle.getTotalCount();
    const found = this.puzzle.getFoundCount();
    this.#progressEl.innerHTML = `<span>已找到：<b>${found}/${total}</b></span>`;
  }

  /**
   * 绘制
   * @private
   */
  #draw() {
    if (!this.#canvas) return;
    const ctx = this.#canvas.getContext('2d');
    const w = this.#canvas.width;
    const h = this.#canvas.height;

    // 左半图
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(0, 0, w / 2, h);

    // 右半图（带高亮差异）
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(w / 2, 0, w / 2, h);

    // 分隔线
    ctx.strokeStyle = '#05d9e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    // 绘制内容（占位 - 实际显示图片）
    ctx.fillStyle = '#3a3a52';
    ctx.font = '16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[ 图像 A（原始） ]', w / 4, h / 2);
    ctx.fillText('[ 图像 B（有差异） ]', w * 3 / 4, h / 2);

    // 高亮已找到的差异
    const differences = this.puzzle.config.data.differences || [];
    differences.forEach((diff) => {
      if (this.puzzle.isFound?.(diff.id)) {
        ctx.strokeStyle = '#39ff14';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(diff.x, diff.y, diff.radius || 25, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
}

/**
 * ConnectPathPuzzleUI - 数据桥路径连接。
 */
export class ConnectPathPuzzleUI extends VisualPuzzleUI {
  /** @type {Set<string>} */ #connectedTargets = new Set();

  renderContent(container) {
    const data = this.puzzle.config.data || {};
    const source = data.source || 'source';
    const targets = data.targets || [];

    const intro = document.createElement('p');
    intro.className = 'puzzle-instruction';
    intro.textContent = data.instruction || '从源节点建立到所有目标节点的数据通路。';
    container.appendChild(intro);

    const diagram = document.createElement('div');
    diagram.className = 'connect-path-diagram';
    const sourceNode = document.createElement('div');
    sourceNode.className = 'connect-node connect-source';
    sourceNode.textContent = `源节点：${source}`;
    diagram.appendChild(sourceNode);

    const targetList = document.createElement('div');
    targetList.className = 'connect-targets';
    targets.forEach((target) => {
      const targetButton = document.createElement('button');
      targetButton.className = 'connect-target';
      targetButton.textContent = `连接 ${target}`;
      targetButton.addEventListener('click', () => {
        if (this.#connectedTargets.has(target)) {
          this.#connectedTargets.delete(target);
          // 同步断开模型侧连接，否则 validate 仍会认为目标连通。
          this.puzzle.disconnect?.(source, target);
          targetButton.classList.remove('connected');
          targetButton.textContent = `连接 ${target}`;
        } else {
          this.#connectedTargets.add(target);
          this.puzzle.connect?.(source, target);
          targetButton.classList.add('connected');
          targetButton.textContent = `已连接 ${target}`;
        }
      });
      targetList.appendChild(targetButton);
    });
    diagram.appendChild(targetList);
    container.appendChild(diagram);
  }

  onSubmit() {
    this.handleResult(this.puzzle.validate());
  }
}
