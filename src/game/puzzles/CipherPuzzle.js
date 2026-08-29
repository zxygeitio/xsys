import { PuzzleBase } from './PuzzleBase.js';
import { fuzzyEquals } from '../../utils/String.js';

/**
 * CipherPuzzle - 加密密码谜题基类
 * @abstract
 * @extends PuzzleBase
 */
export class CipherPuzzle extends PuzzleBase {
  /**
   * 规范化输入
   * @param {string} input
   * @returns {string}
   */
  normalize(input) {
    let s = (input || '').trim();
    if (this.ui.ignorePunctuation !== false) {
      s = s.replace(/[.,!?;:'"()[\]{}]/g, '');
    }
    if (this.ui.caseSensitive !== true) {
      s = s.toUpperCase();
    }
    return s.replace(/\s+/g, ' ');
  }

  validate(input) {
    return fuzzyEquals(this.normalize(input), this.normalize(this.data.answer));
  }
}

/**
 * CaesarCipher - 凯撒密码
 * @extends CipherPuzzle
 */
export class CaesarCipher extends CipherPuzzle {
  /**
   * 解密
   * 统一使用 ((x % 26) + 26) % 26：裸 % 26 在 x 为负时（如负 shift）结果会落出字母域。
   * @param {string} ciphertext
   * @param {number} shift
   * @returns {string}
   */
  static decode(ciphertext, shift) {
    return ciphertext.replace(/[A-Za-z]/g, (char) => {
      const base = char <= 'Z' ? 65 : 97;
      const offset = (((char.charCodeAt(0) - base - shift) % 26) + 26) % 26;
      return String.fromCharCode(offset + base);
    });
  }

  /**
   * 加密
   * @param {string} plaintext
   * @param {number} shift
   * @returns {string}
   */
  static encode(plaintext, shift) {
    return plaintext.replace(/[A-Za-z]/g, (char) => {
      const base = char <= 'Z' ? 65 : 97;
      const offset = (((char.charCodeAt(0) - base + shift) % 26) + 26) % 26;
      return String.fromCharCode(offset + base);
    });
  }

  /**
   * 预览（实时显示）
   * @param {number} shift
   * @returns {string}
   */
  previewDecode(shift) {
    return CaesarCipher.decode(this.data.ciphertext, shift);
  }

  getShift() {
    return this.data.shift;
  }
}

/**
 * VigenereCipher - 维吉尼亚密码
 * @extends CipherPuzzle
 */
export class VigenereCipher extends CipherPuzzle {
  static decode(ciphertext, key) {
    let result = '';
    let keyIndex = 0;
    for (const char of ciphertext) {
      if (/[A-Za-z]/.test(char)) {
        const base = char <= 'Z' ? 65 : 97;
        const keyChar = key[keyIndex % key.length].toUpperCase();
        const shift = keyChar.charCodeAt(0) - 65;
        // ((x % 26) + 26) % 26 保证负 shift（异常密钥字符）仍落在字母域
        const offset = (((char.toUpperCase().charCodeAt(0) - 65 - shift) % 26) + 26) % 26;
        const decoded = String.fromCharCode(offset + base);
        result += decoded;
        keyIndex++;
      } else {
        result += char;
      }
    }
    return result;
  }

  previewDecode(key) {
    return VigenereCipher.decode(this.data.ciphertext, key);
  }
}

/**
 * Base64Cipher - Base64 编码
 * @extends CipherPuzzle
 */
export class Base64Cipher extends CipherPuzzle {
  static encode(text) {
    return btoa(unescape(encodeURIComponent(text)));
  }

  static decode(base64) {
    try {
      return decodeURIComponent(escape(atob(base64)));
    } catch {
      return '';
    }
  }

  previewDecode() {
    return Base64Cipher.decode(this.data.ciphertext);
  }
}

/**
 * MorseCode - 摩斯电码
 * @extends CipherPuzzle
 */
export class MorseCode extends CipherPuzzle {
  static MORSE_MAP = {
    A: '.-', B: '-...', C: '-.-.', D: '-..',
    E: '.', F: '..-.', G: '--.', H: '....',
    I: '..', J: '.---', K: '-.-', L: '.-..',
    M: '--', N: '-.', O: '---', P: '.--.',
    Q: '--.-', R: '.-.', S: '...', T: '-',
    U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..',
    '0': '-----', '1': '.----', '2': '..---',
    '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  };

  static encode(text) {
    return text
      .toUpperCase()
      .split('')
      .map((c) => MorseCode.MORSE_MAP[c] || c)
      .join(' ');
  }

  /**
   * 解码摩斯电码。
   * 标准词分隔符 '/' 与连续空格（≥2，encode 会为词间空格产生）都还原为词间空格；
   * 单个空格只是字母间隔。否则带空格结构的答案（如 level-07 "HELP ME FUND"）永远解不出。
   * @param {string} morse
   * @returns {string}
   */
  static decode(morse) {
    const reversed = Object.fromEntries(
      Object.entries(MorseCode.MORSE_MAP).map(([k, v]) => [v, k]),
    );
    return String(morse || '')
      .trim()
      .replace(/\s*\/\s*/g, '  ')
      .split(/\s{2,}/)
      .map((word) => word
        .split(' ')
        .map((code) => reversed[code] || '?')
        .join(''))
      .join(' ');
  }

  previewDecode() {
    return MorseCode.decode(this.data.morse || MorseCode.encode(this.data.ciphertext));
  }
}

/**
 * BinaryCipher - 二进制/十六进制编码
 * @extends CipherPuzzle
 */
export class BinaryCipher extends CipherPuzzle {
  static textToBinary(text) {
    return text
      .split('')
      .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
      .join(' ');
  }

  static binaryToText(binary) {
    return binary
      .split(' ')
      .map((b) => String.fromCharCode(parseInt(b, 2)))
      .join('');
  }

  static textToHex(text) {
    return text
      .split('')
      .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join(' ');
  }

  static hexToText(hex) {
    return hex
      .split(' ')
      .map((h) => String.fromCharCode(parseInt(h, 16)))
      .join('');
  }

  previewDecode() {
    return this.data.encoding === 'hex'
      ? BinaryCipher.hexToText(this.data.ciphertext)
      : BinaryCipher.binaryToText(this.data.ciphertext);
  }
}
