import { Logger } from '../../utils/Logger.js';

const logger = new Logger('AudioManager');

/**
 * AudioManager - 音频管理器（程序化生成）
 * @class
 */
export class AudioManager {
  /** @type {AudioContext|null} */ #ctx = null;
  /** @type {GainNode|null} */ #masterGain = null;
  /** @type {string|null} */ #currentMood = null;
  /** @type {number} */ #musicTimer = null;
  // 默认值与 SettingsMenu 的 fallback (musicVolume: 0.5, sfxVolume: 0.7) 对齐，
  // 避免首次进入游戏时音频偏小 / 偏大。
  /** @type {number} */ #musicVolume = 0.5;
  /** @type {number} */ #sfxVolume = 0.7;
  /** @type {boolean} */ #muted = false;
  /** @type {boolean} */ #paused = false;
  /** @type {number} */ #savedMusicVolume = 0.7;
  /** @type {boolean} */ #musicMuted = false;
  /** @type {boolean} */ #sfxMuted = false;
  /** @type {EventBus|null} */ #eventBus;

  /**
   * @param {EventBus} [eventBus]
   */
  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#setupListeners();
  }

  /**
   * 初始化 AudioContext（需要用户交互）
   * 浏览器自动播放策略：只创建不播放，等用户首次点击后再 resume
   */
  init() {
    if (this.#ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.#ctx = new AudioCtx();
      this.#masterGain = this.#ctx.createGain();
      // 初始化音量：考虑 music + sfx 混合
      this.#updateMasterVolume();
      this.#masterGain.connect(this.#ctx.destination);

      // 如果 AudioContext 因为自动播放策略被挂起，保持挂起状态等用户交互
      if (this.#ctx.state === 'suspended') {
        this.#paused = true;
        // 监听用户首次交互后 resume
        const resume = () => {
          this.#ctx?.resume?.();
          this.#paused = false;
          this.#updateMasterVolume();
          document.removeEventListener('click', resume);
          document.removeEventListener('keydown', resume);
        };
        document.addEventListener('click', resume, { once: true });
        document.addEventListener('keydown', resume, { once: true });
      }

      // 应用已保存的设置
      this.applySettings(this.getSettings());
    } catch (err) {
      logger.warn('Web Audio API 不受当前浏览器支持，已静默禁用音频', err);
    }
  }

  /**
   * 更新主音量（根据 music + sfx）
   * @private
   */
  #updateMasterVolume() {
    if (!this.#masterGain || !this.#ctx) return;
    // 取两个音量中较大的作为主音量（避免静音）
    const volume = Math.max(this.#musicVolume, this.#sfxVolume);
    const target = this.#paused ? 0 : volume;
    this.#masterGain.gain.setTargetAtTime(target, this.#ctx.currentTime, 0.05);
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    if (!this.#eventBus) return;
    this.#eventBus.on('audio:music:change', ({ mood }) => {
      this.changeMusic(mood);
    });
    this.#eventBus.on('audio:sfx:play', ({ id }) => {
      this.playSFX(id);
    });
    this.#eventBus.on('game:pause', () => this.pause());
    this.#eventBus.on('game:resume', () => this.resume());
    // PauseScene 等使用 audio:pause / audio:resume 事件名，与 game:* 同等处理
    this.#eventBus.on('audio:pause', () => this.pause());
    this.#eventBus.on('audio:resume', () => this.resume());
  }

  /**
   * 暂停所有音频（保留状态以便恢复）
   */
  pause() {
    if (this.#paused) return;
    this.#paused = true;
    if (this.#masterGain) {
      // 保存当前音量并设为 0
      this.#savedMusicVolume = this.#masterGain.gain.value;
      this.#masterGain.gain.value = 0;
    }
    // 暂停背景音乐定时器
    if (this.#musicTimer !== null) {
      clearInterval(this.#musicTimer);
      this.#musicTimer = null;
    }
    // 尝试挂起 AudioContext（浏览器原生支持）
    if (this.#ctx?.state === 'running') {
      this.#ctx.suspend?.().catch(() => {});
    }
  }

  /**
   * 恢复音频播放
   */
  resume() {
    if (!this.#paused) return;
    this.#paused = false;
    if (this.#masterGain) {
      this.#masterGain.gain.value = this.#savedMusicVolume;
    }
    // 恢复音乐播放
    if (this.#currentMood) {
      this.startMusic();
    }
    // 恢复 AudioContext
    if (this.#ctx?.state === 'suspended') {
      this.#ctx.resume?.().catch(() => {});
    }
  }

  /**
   * 是否处于暂停状态
   * @returns {boolean}
   */
  isPaused() {
    return this.#paused;
  }

  /**
   * 切换音乐情绪
   * @param {string} mood
   */
  changeMusic(mood) {
    if (this.#currentMood === mood) return;
    this.stopMusic();
    this.#currentMood = mood;
    this.startMusic();
  }

  /**
   * 启动音乐（程序化循环）
   * @private
   */
  startMusic() {
    if (!this.#ctx || this.#muted) return;

    const MOODS = {
      menu:    { bpm: 90, root: 220, wave: 'sawtooth' },
      explore: { bpm: 70, root: 196, wave: 'sine' },
      puzzle:  { bpm: 110, root: 247, wave: 'sawtooth' },
      chase:   { bpm: 140, root: 196, wave: 'square' },
      dialogue:{ bpm: 80, root: 220, wave: 'triangle' },
      reveal:  { bpm: 100, root: 262, wave: 'sine' },
    };

    const config = MOODS[this.#currentMood] || MOODS.menu;
    const beatInterval = 60000 / config.bpm;

    let beatCount = 0;
    const playBeat = () => {
      if (!this.#ctx || this.#muted) return;

      // 简单的鼓点 + 贝斯
      if (beatCount % 2 === 0) {
        this.#playKick(config.root * 0.25);
      }
      if (beatCount % 4 === 2) {
        this.#playSnare();
      }
      // 每 4 拍一个低音
      if (beatCount % 4 === 0) {
        this.#playBass(config.root * 0.5);
      }
      beatCount++;
    };

    this.#musicTimer = setInterval(playBeat, beatInterval);
    playBeat();
  }

  /**
   * 停止音乐
   */
  stopMusic() {
    if (this.#musicTimer) {
      clearInterval(this.#musicTimer);
      this.#musicTimer = null;
    }
  }

  /**
   * 播放音效
   * @param {string} id
   */
  playSFX(id) {
    if (!this.#ctx || this.#muted) return;
    switch (id) {
      case 'sfx-click':
      case 'sfx-hover':
        this.#playBeep(800, 0.05, 'square', this.#sfxVolume * 0.3);
        break;
      case 'sfx-notification':
        this.#playBeep(600, 0.1, 'sine', this.#sfxVolume * 0.4);
        setTimeout(() => this.#playBeep(800, 0.1, 'sine', this.#sfxVolume * 0.4), 100);
        break;
      case 'sfx-success':
        this.#playArpeggio([523.25, 659.25, 783.99, 1046.5], 80, this.#sfxVolume * 0.5);
        break;
      case 'sfx-fail':
      case 'sfx-error':
        this.#playBeep(150, 0.3, 'sawtooth', this.#sfxVolume * 0.4);
        break;
      case 'sfx-keyboard':
        this.#playNoise(0.03, 2000, this.#sfxVolume * 0.1);
        break;
      case 'sfx-glitch':
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            this.#playBeep(
              100 + Math.random() * 1000,
              0.05,
              'sawtooth',
              this.#sfxVolume * 0.3,
            );
          }, i * 40);
        }
        break;
      case 'sfx-heartbeat':
        this.#playBeep(60, 0.2, 'sine', this.#sfxVolume * 0.6);
        setTimeout(() => this.#playBeep(50, 0.2, 'sine', this.#sfxVolume * 0.5), 200);
        break;
      default:
        // 未知 SFX - 静默
        break;
    }
  }

  /**
   * 播放音调
   * @param {number} freq
   * @param {number} duration 秒
   * @param {string} wave
   * @param {number} volume 0-1
   * @private
   */
  #playBeep(freq, duration, wave, volume) {
    if (!this.#ctx) return;
    const osc = this.#ctx.createOscillator();
    const gain = this.#ctx.createGain();

    osc.type = wave;
    osc.frequency.value = freq;

    const now = this.#ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    osc.connect(gain);
    gain.connect(this.#masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /**
   * 播放鼓点 kick
   * @param {number} freq
   * @private
   */
  #playKick(freq) {
    if (!this.#ctx) return;
    const osc = this.#ctx.createOscillator();
    const gain = this.#ctx.createGain();

    const now = this.#ctx.currentTime;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(0.001, now + 0.2);

    gain.gain.setValueAtTime(this.#musicVolume * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.#masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * 播放鼓点 snare
   * @private
   */
  #playSnare() {
    this.#playNoise(0.1, 4000, this.#musicVolume * 0.3);
  }

  /**
   * 播放贝斯
   * @param {number} freq
   * @private
   */
  #playBass(freq) {
    this.#playBeep(freq, 0.5, 'sawtooth', this.#musicVolume * 0.3);
  }

  /**
   * 播放白噪声
   * @param {number} duration 秒
   * @param {number} freq 滤波频率
   * @param {number} volume
   * @private
   */
  #playNoise(duration, freq, volume) {
    if (!this.#ctx) return;
    const bufferSize = this.#ctx.sampleRate * duration;
    const buffer = this.#ctx.createBuffer(1, bufferSize, this.#ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * volume;
    }

    const noise = this.#ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.#ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;

    noise.connect(filter);
    filter.connect(this.#masterGain);
    noise.start();
    noise.stop(this.#ctx.currentTime + duration);
  }

  /**
   * 播放琶音
   * @param {number[]} notes
   * @param {number} interval 毫秒
   * @param {number} volume
   * @private
   */
  #playArpeggio(notes, interval, volume) {
    notes.forEach((freq, i) => {
      setTimeout(() => this.#playBeep(freq, 0.2, 'sine', volume), i * interval);
    });
  }

  /**
   * 设置音量
   * @param {number} music
   * @param {number} sfx
   */
  setVolume(music, sfx) {
    if (music !== undefined) this.#musicVolume = music;
    if (sfx !== undefined) this.#sfxVolume = sfx;
    this.#updateMasterVolume();
  }

  /**
   * 静音切换
   */
  toggleMute() {
    this.#muted = !this.#muted;
    if (this.#masterGain) {
      this.#masterGain.gain.value = this.#muted ? 0 : 0.7;
    }
    return this.#muted;
  }

  /**
   * 获取设置
   * @returns {Object}
   */
  getSettings() {
    return {
      musicVolume: this.#musicVolume,
      sfxVolume: this.#sfxVolume,
      muted: this.#muted,
      musicMuted: this.#musicMuted,
      sfxMuted: this.#sfxMuted,
    };
  }

  /**
   * 应用设置
   * @param {Object} settings
   */
  applySettings(settings) {
    if (!settings) return;
    if (settings.musicVolume !== undefined) this.#musicVolume = settings.musicVolume;
    if (settings.sfxVolume !== undefined) this.#sfxVolume = settings.sfxVolume;
    if (settings.muted !== undefined) this.#muted = settings.muted;
    if (settings.musicMuted !== undefined) this.#musicMuted = settings.musicMuted;
    if (settings.sfxMuted !== undefined) this.#sfxMuted = settings.sfxMuted;
    this.#updateMasterVolume();
  }
}
