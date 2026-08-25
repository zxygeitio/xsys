import { GameError } from '../../utils/GameError.js';

/**
 * DialogueParser - 对话脚本解析器
 */
export class DialogueParser {
  /**
   * 解析并验证脚本
   * @param {Object} script
   * @returns {Object}
   * @throws {GameError}
   */
  static parse(script) {
    DialogueParser.#validateStructure(script);
    DialogueParser.#validateNodes(script);
    return script;
  }

  /**
   * 验证结构
   * @param {Object} script
   * @private
   */
  static #validateStructure(script) {
    if (!script) throw new GameError('Script is null', 'DialogueParser', 'fatal');
    if (!script.id) throw new GameError('Missing script.id', 'DialogueParser');
    if (!script.start) throw new GameError('Missing script.start', 'DialogueParser');
    if (!script.nodes) throw new GameError('Missing script.nodes', 'DialogueParser');
    if (!script.nodes[script.start]) {
      throw new GameError(`Start node not found: ${script.start}`, 'DialogueParser');
    }
  }

  /**
   * 验证所有节点
   * @param {Object} script
   * @private
   */
  static #validateNodes(script) {
    for (const [id, node] of Object.entries(script.nodes)) {
      DialogueParser.#validateNode(id, node);

      if (node.next && !script.nodes[node.next]) {
        throw new GameError(
          `Node "${id}" references missing node: ${node.next}`,
          'DialogueParser',
        );
      }
      if (node.then && !script.nodes[node.then]) {
        throw new GameError(
          `Node "${id}" missing 'then' node: ${node.then}`,
          'DialogueParser',
        );
      }
      if (node.else && !script.nodes[node.else]) {
        throw new GameError(
          `Node "${id}" missing 'else' node: ${node.else}`,
          'DialogueParser',
        );
      }
      if (node.target && !script.nodes[node.target]) {
        throw new GameError(
          `Node "${id}" references missing jump target: ${node.target}`,
          'DialogueParser',
        );
      }
      if (node.options) {
        node.options.forEach((opt) => {
          if (opt.next && !script.nodes[opt.next]) {
            throw new GameError(
              `Choice in "${id}" references missing node: ${opt.next}`,
              'DialogueParser',
            );
          }
        });
      }
    }
  }

  /**
   * 验证单个节点
   * @param {string} id
   * @param {Object} node
   * @private
   */
  static #validateNode(id, node) {
    if (!node.type) {
      throw new GameError(`Node "${id}" missing type`, 'DialogueParser');
    }

    switch (node.type) {
      case 'line':
        if (!node.character || typeof node.text !== 'string') {
          throw new GameError(
            `Line node "${id}" requires character and text`,
            'DialogueParser',
          );
        }
        break;
      case 'choice':
        if (!Array.isArray(node.options) || node.options.length < 2) {
          throw new GameError(
            `Choice node "${id}" needs at least 2 options`,
            'DialogueParser',
          );
        }
        break;
      case 'action':
        if (!Array.isArray(node.actions)) {
          throw new GameError(
            `Action node "${id}" requires actions array`,
            'DialogueParser',
          );
        }
        break;
      case 'if':
        if (!node.condition || !node.then || !node.else) {
          throw new GameError(
            `If node "${id}" requires condition, then, else`,
            'DialogueParser',
          );
        }
        break;
      case 'jump':
        if (!node.target) {
          throw new GameError(
            `Jump node "${id}" requires target`,
            'DialogueParser',
          );
        }
        break;
      case 'end':
        // 无需验证
        break;
      default:
        throw new GameError(
          `Unknown node type "${node.type}" at "${id}"`,
          'DialogueParser',
        );
    }
  }
}
