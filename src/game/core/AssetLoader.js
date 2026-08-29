import { Logger } from '../../utils/Logger.js';

const logger = new Logger('AssetLoader');

/**
 * AssetLoader - 资源加载器
 * @class
 */
export class AssetLoader {
  /** @type {Map<string, any>} */
  #cache = new Map();

  /** @type {Function|null} */
  #onProgress = null;

  /** @type {EventBus} */
  #eventBus;

  /**
   * @param {EventBus} eventBus
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
  }

  /**
   * 设置进度回调
   * @param {(progress: number, current: string) => void} callback
   */
  onProgress(callback) {
    this.#onProgress = callback;
  }

  /**
   * 加载资源列表
   * @param {AssetDescriptor[]} descriptors
   * @returns {Promise<void>}
   */
  async load(descriptors) {
    let loaded = 0;
    const total = descriptors.length;

    for (const desc of descriptors) {
      try {
        const asset = await this.#loadOne(desc);
        this.#cache.set(desc.id, asset);
        loaded++;
        const progress = loaded / total;
        if (this.#onProgress) {
          this.#onProgress(progress, desc.id);
        }
        this.#eventBus?.emit('asset:loaded', { id: desc.id, progress });
      } catch (err) {
        logger.warn(`资源加载失败：${desc.id}`, err);
        this.#eventBus?.emit('asset:error', { id: desc.id, error: err });
        // 继续加载其他资源
        if (desc.required !== false) {
          throw err;
        }
      }
    }

    this.#eventBus?.emit('asset:all-loaded', {});
  }

  /**
   * 加载单个资源
   * @param {AssetDescriptor} desc
   * @returns {Promise<any>}
   * @private
   */
  async #loadOne(desc) {
    switch (desc.type) {
      case 'image':
        return this.#loadImage(desc.src);
      case 'json':
        return this.#loadJson(desc.src);
      case 'audio':
        return this.#loadAudio(desc.src);
      case 'svg':
        return this.#loadSvg(desc.src);
      default:
        throw new Error(`Unknown asset type: ${desc.type}`);
    }
  }

  /**
   * 加载图片
   * @param {string} src
   * @returns {Promise<HTMLImageElement>}
   * @private
   */
  #loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  /**
   * 加载 JSON
   * @param {string} src
   * @returns {Promise<any>}
   * @private
   */
  async #loadJson(src) {
    const response = await fetch(src);
    if (!response.ok) {
      throw new Error(`Failed to load JSON: ${src} (${response.status})`);
    }
    return response.json();
  }

  /**
   * 加载音频（程序化生成，无文件）
   * @param {string} id
   * @returns {Promise<string>} 返回 id 本身（程序化资源）
   * @private
   */
  async #loadAudio(id) {
    // 音频是程序化的，只需返回 id
    return id;
  }

  /**
   * 加载 SVG
   * @param {string} src
   * @returns {Promise<HTMLImageElement>}
   * @private
   */
  async #loadSvg(src) {
    const response = await fetch(src);
    const text = await response.text();
    const blob = new Blob([text], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    try {
      return await this.#loadImage(url);
    } finally {
      // 图片加载完成后 objectURL 不再被引用，及时释放避免内存泄漏
      URL.revokeObjectURL(url);
    }
  }

  /**
   * 获取已加载资源
   * @template T
   * @param {string} id
   * @returns {T}
   */
  get(id) {
    return this.#cache.get(id);
  }

  /**
   * 检查是否已加载
   * @param {string} id
   * @returns {boolean}
   */
  has(id) {
    return this.#cache.has(id);
  }

  /**
   * 卸载资源
   * @param {string} id
   */
  unload(id) {
    this.#cache.delete(id);
  }

  /**
   * 清空所有资源
   */
  clear() {
    this.#cache.clear();
  }

  /**
   * 获取已加载资源 ID 列表
   * @returns {string[]}
   */
  listLoaded() {
    return Array.from(this.#cache.keys());
  }
}

/**
 * @typedef {Object} AssetDescriptor
 * @property {string} id
 * @property {'image'|'json'|'audio'|'svg'} type
 * @property {string} src
 * @property {boolean} [required=true] 加载失败是否中止
 */
