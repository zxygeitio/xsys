# OMEGA PROTOCOL — 音频系统设计
## Audio System Design v1.0

> 完全基于 Web Audio API 的程序化音频生成。无需外部音频文件，体积小、可定制、可响应游戏状态。

> ⚠️ **当前实现范围**：源码中音频仅保留 `src/game/audio/AudioManager.js`（事件总线订阅 + 音量控制 + 占位接口），尚未实现本文档描述的 `SynthEngine` / `MusicManager` / `SFXLibrary` / `SceneMoodMap` / `MusicSequencer` 等完整模块。
> 本文档作为 v1.0 时期的设计意图保留，实际播放策略以 `AudioManager.js` 内的实现为准。如需启用完整程序化音乐，需要把本设计重新落地到代码（详见 roadmap M5+ 候选工作）。

---

## 🎵 设计目标

1. **零依赖**：不加载任何外部音频文件
2. **程序化生成**：所有音乐、音效用 OscillatorNode 合成
3. **动态响应**：音乐随游戏状态实时变化
4. **风格统一**：Synthwave（合成波）风格贯穿全游戏
5. **小包体**：音频部分 < 100KB 代码

---

## 📦 系统架构

### 层次结构

```
AudioManager（主管理器）
├── SynthEngine（合成引擎）
│   ├── OscillatorNode 封装
│   ├── Filter / Envelope
│   └── Effects（混响、延迟、失真）
├── MusicManager（音乐管理）
│   ├── MusicSequencer（音序器）
│   ├── ChordProgression（和弦进行）
│   └── MoodController（情绪控制）
├── SFXLibrary（音效库）
│   ├── KeyboardSFX
│   ├── NotificationSFX
│   ├── GlitchSFX
│   └── AmbientSFX
└── VoiceSynth（语音合成 - 可选）
    └── Omega 语音（程序化）
```

---

## 🎹 1. SynthEngine（合成引擎）

### 核心类

```javascript
/**
 * 合成引擎 - Web Audio API 封装
 * @class
 */
export class SynthEngine {
  /** @type {AudioContext} */
  #ctx;

  /** @type {ConvolverNode} */
  #convolver;

  /** @type {GainNode} 主音量 */
  #masterGain;

  /** @type {BiquadFilterNode} 主滤波器 */
  #masterFilter;

  constructor() {
    this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.#setupMasterBus();
    this.#setupReverb();
  }

  /**
   * 设置主输出总线
   * @private
   */
  #setupMasterBus() {
    this.#masterGain = this.#ctx.createGain();
    this.#masterGain.gain.value = 0.7;

    this.#masterFilter = this.#ctx.createBiquadFilter();
    this.#masterFilter.type = 'lowpass';
    this.#masterFilter.frequency.value = 18000;
    this.#masterFilter.Q.value = 1;

    this.#masterFilter.connect(this.#masterGain);
    this.#masterGain.connect(this.#ctx.destination);
  }

  /**
   * 设置混响
   * @private
   */
  #setupReverb() {
    this.#convolver = this.#ctx.createConvolver();
    // 生成冲击响应
    this.#convolver.buffer = this.#generateImpulseResponse(2, 2);
    this.#convolver.connect(this.#masterFilter);
  }

  /**
   * 生成冲击响应（用于混响）
   * @private
   */
  #generateImpulseResponse(duration, decay) {
    const sampleRate = this.#ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.#ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }

    return impulse;
  }

  /**
   * 播放音调
   * @param {OscillatorConfig} config
   * @returns {OscillatorHandle}
   */
  playTone(config) {
    const osc = this.#ctx.createOscillator();
    const gain = this.#ctx.createGain();

    osc.type = config.waveform || 'sine';
    osc.frequency.value = config.frequency;

    // ADSR 包络
    const now = this.#ctx.currentTime;
    const attack = config.attack || 0.01;
    const decay = config.decay || 0.1;
    const sustain = config.sustain ?? 0.7;
    const release = config.release || 0.2;
    const duration = config.duration || 0.5;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(config.volume || 0.5, now + attack);
    gain.gain.linearRampToValueAtTime(
      (config.volume || 0.5) * sustain,
      now + attack + decay
    );
    gain.gain.setValueAtTime(
      (config.volume || 0.5) * sustain,
      now + duration - release
    );
    gain.gain.linearRampToValueAtTime(0, now + duration);

    osc.connect(gain);

    // 添加滤波器（如配置）
    if (config.filter) {
      const filter = this.#ctx.createBiquadFilter();
      filter.type = config.filter.type;
      filter.frequency.value = config.filter.frequency;
      filter.Q.value = config.filter.Q || 1;
      gain.connect(filter);
      filter.connect(this.#getOutput(config.destination));
    } else {
      gain.connect(this.#getOutput(config.destination));
    }

    osc.start(now);
    osc.stop(now + duration + 0.1);

    return {
      osc,
      gain,
      stop: (when = 0) => osc.stop(this.#ctx.currentTime + when),
      setFrequency: (f) => osc.frequency.setValueAtTime(f, this.#ctx.currentTime)
    };
  }

  /**
   * 获取输出目标
   * @private
   */
  #getOutput(destination = 'master') {
    switch (destination) {
      case 'reverb': return this.#convolver;
      case 'master': return this.#masterFilter;
      default: return this.#masterFilter;
    }
  }

  /**
   * 播放白噪声（用于故障声、雨声等）
   * @param {NoiseConfig} config
   */
  playNoise(config) {
    const bufferSize = this.#ctx.sampleRate * (config.duration || 1);
    const buffer = this.#ctx.createBuffer(1, bufferSize, this.#ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (config.volume || 0.3);
    }

    const noise = this.#ctx.createBufferSource();
    noise.buffer = buffer;

    const gain = this.#ctx.createGain();
    const filter = this.#ctx.createBiquadFilter();
    filter.type = config.filterType || 'lowpass';
    filter.frequency.value = config.filterFreq || 1000;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.#getOutput(config.destination));

    const now = this.#ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(config.volume || 0.3, now + 0.05);
    gain.gain.linearRampToValueAtTime(0, now + (config.duration || 1));

    noise.start(now);
    noise.stop(now + (config.duration || 1) + 0.1);
  }

  /**
   * 设置主音量
   * @param {number} value 0-1
   */
  setMasterVolume(value) {
    this.#masterGain.gain.setValueAtTime(value, this.#ctx.currentTime);
  }

  /**
   * 恢复 AudioContext（首次用户交互后）
   */
  async resume() {
    if (this.#ctx.state === 'suspended') {
      await this.#ctx.resume();
    }
  }

  get currentTime() {
    return this.#ctx.currentTime;
  }

  get sampleRate() {
    return this.#ctx.sampleRate;
  }
}
```

---

## 🎼 2. MusicManager（音乐管理）

### 6 种音乐情绪

| 情绪 ID | 名称 | BPM | 调性 | 特征 |
|---------|------|-----|------|------|
| `menu` | 主菜单 | 90 | C 小调 | 史诗、欢迎 |
| `explore` | 探索 | 70 | A 小调 | 神秘、缓慢 |
| `puzzle` | 谜题 | 110 | E 小调 | 紧张、节奏感 |
| `chase` | 危机/追击 | 140 | D 小调 | 激烈、压迫 |
| `dialogue` | 对话 | 80 | F 大调 | 温柔、思考 |
| `reveal` | 真相揭示 | 100 | C 大调 | 壮阔、震撼 |
| `ending-A` | 真相结局 | 75 | A 小调 | 悲伤、希望 |
| `ending-B` | 共生结局 | 85 | C 大调 | 史诗、深思 |
| `ending-C` | 解放结局 | 95 | G 大调 | 温暖、充满希望 |
| `ending-D` | 隐藏结局 | 100 | C 大调 | 最温柔、最史诗 |

### 和弦进行库

```javascript
/**
 * 合成波风格和弦进行
 */
const CHORD_PROGRESSIONS = {
  // 史诗、欢迎
  menu: {
    key: 'C',
    scale: 'minor',
    bpm: 90,
    chords: [
      { name: 'Cm', notes: [60, 63, 67] },      // C 小调
      { name: 'Ab', notes: [56, 60, 63] },      // Ab 大调
      { name: 'Eb', notes: [51, 55, 58] },      // Eb 大调
      { name: 'Bb', notes: [58, 62, 65] },      // Bb 大调
      { name: 'Fm', notes: [53, 56, 60] },      // F 小调
      { name: 'G', notes: [55, 59, 62] },       // G 大调
      { name: 'Cm', notes: [60, 63, 67] }       // C 小调
    ]
  },

  // 神秘、缓慢
  explore: {
    key: 'A',
    scale: 'minor',
    bpm: 70,
    chords: [
      { name: 'Am', notes: [57, 60, 64] },
      { name: 'F', notes: [53, 57, 60] },
      { name: 'C', notes: [60, 64, 67] },
      { name: 'G', notes: [55, 59, 62] }
    ]
  },

  // 紧张、节奏感
  puzzle: {
    key: 'E',
    scale: 'minor',
    bpm: 110,
    chords: [
      { name: 'Em', notes: [52, 55, 59] },
      { name: 'C', notes: [60, 64, 67] },
      { name: 'D', notes: [50, 54, 57] },
      { name: 'B', notes: [59, 63, 66] }
    ]
  },

  // 激烈、压迫
  chase: {
    key: 'D',
    scale: 'minor',
    bpm: 140,
    chords: [
      { name: 'Dm', notes: [50, 53, 57] },
      { name: 'C', notes: [60, 64, 67] },
      { name: 'Bb', notes: [58, 62, 65] },
      { name: 'A', notes: [57, 61, 64] }
    ]
  },

  // 温柔、思考
  dialogue: {
    key: 'F',
    scale: 'major',
    bpm: 80,
    chords: [
      { name: 'Fmaj7', notes: [53, 57, 60, 64] },
      { name: 'Cmaj7', notes: [60, 64, 67, 71] },
      { name: 'Dm7', notes: [50, 53, 57, 60] },
      { name: 'Em7', notes: [52, 55, 59, 62] }
    ]
  },

  // 壮阔、震撼
  reveal: {
    key: 'C',
    scale: 'major',
    bpm: 100,
    chords: [
      { name: 'C', notes: [60, 64, 67] },
      { name: 'G', notes: [55, 59, 62] },
      { name: 'Am', notes: [57, 60, 64] },
      { name: 'F', notes: [53, 57, 60] },
      { name: 'C', notes: [60, 64, 67] },
      { name: 'Dm', notes: [50, 53, 57] },
      { name: 'G', notes: [55, 59, 62] },
      { name: 'C', notes: [60, 64, 67] }
    ]
  }
};
```

---

### 音乐管理器实现

```javascript
/**
 * 音乐管理器
 * @class
 */
export class MusicManager {
  /** @type {SynthEngine} */
  #synth;

  /** @type {string|null} 当前情绪 */
  #currentMood = null;

  /** @type {boolean} */
  #isPlaying = false;

  /** @type {Object|null} 当前音序器 */
  #sequencer = null;

  /** @type {number} 主音量 */
  #musicVolume = 0.5;

  constructor(synth) {
    this.#synth = synth;
  }

  /**
   * 切换音乐情绪（带平滑过渡）
   * @param {string} mood
   */
  async changeMood(mood) {
    if (this.#currentMood === mood) return;

    // 淡出当前音乐
    if (this.#isPlaying) {
      await this.#fadeOut(2000);
      this.#stop();
    }

    this.#currentMood = mood;
    this.#start();
    await this.#fadeIn(2000);
  }

  /**
   * 启动音乐
   * @private
   */
  #start() {
    const config = CHORD_PROGRESSIONS[this.#currentMood];
    if (!config) {
      console.warn(`Unknown mood: ${this.#currentMood}`);
      return;
    }

    this.#isPlaying = true;
    this.#sequencer = new MusicSequencer(this.#synth, config);
    this.#sequencer.start();
  }

  /**
   * 停止音乐
   * @private
   */
  #stop() {
    if (this.#sequencer) {
      this.#sequencer.stop();
      this.#sequencer = null;
    }
    this.#isPlaying = false;
  }

  /**
   * 淡入
   * @private
   */
  async #fadeIn(duration) {
    if (this.#sequencer) {
      await this.#sequencer.fadeIn(duration);
    }
  }

  /**
   * 淡出
   * @private
   */
  async #fadeOut(duration) {
    if (this.#sequencer) {
      await this.#sequencer.fadeOut(duration);
    }
  }

  setMusicVolume(v) {
    this.#musicVolume = v;
    if (this.#sequencer) {
      this.#sequencer.setVolume(v);
    }
  }
}

/**
 * 音乐音序器
 * @class
 */
class MusicSequencer {
  #synth;
  #config;
  #currentChordIndex = 0;
  #bpm;
  #isPlaying = false;
  #volume = 0.5;
  #scheduledNotes = [];

  constructor(synth, config) {
    this.#synth = synth;
    this.#config = config;
    this.#bpm = config.bpm;
  }

  /**
   * 启动音序
   */
  start() {
    this.#isPlaying = true;
    this.#scheduleNext();
  }

  /**
   * 调度下一组音符
   * @private
   */
  #scheduleNext() {
    if (!this.#isPlaying) return;

    const beatDuration = 60 / this.#bpm;
    const chord = this.#config.chords[this.#currentChordIndex];

    // 播放和弦（pad）
    this.#playPad(chord.notes, beatDuration * 4);

    // 播放低音（bass）
    this.#playBass(chord.notes[0] - 12, beatDuration * 4);

    // 播放旋律（每 2 小节一次）
    if (this.#currentChordIndex % 2 === 0) {
      this.#playMelody(chord.notes, beatDuration * 4);
    }

    // 播放鼓点
    this.#playDrums(beatDuration * 4);

    // 下一和弦
    this.#currentChordIndex =
      (this.#currentChordIndex + 1) % this.#config.chords.length;

    setTimeout(() => this.#scheduleNext(), beatDuration * 4 * 1000);
  }

  /**
   * 播放 Pad 音色（和弦铺垫）
   * @private
   */
  #playPad(notes, duration) {
    notes.forEach((note, i) => {
      setTimeout(() => {
        if (!this.#isPlaying) return;
        const freq = this.#midiToFreq(note);

        this.#synth.playTone({
          frequency: freq,
          waveform: 'sawtooth',
          attack: 0.5,
          decay: 0.5,
          sustain: 0.6,
          release: 1.0,
          duration: duration,
          volume: this.#volume * 0.15,
          filter: {
            type: 'lowpass',
            frequency: 800,
            Q: 2
          },
          destination: 'reverb'
        });
      }, i * 50);  // 错开一点，更柔和
    });
  }

  /**
   * 播放低音
   * @private
   */
  #playBass(rootNote, duration) {
    const freq = this.#midiToFreq(rootNote);
    this.#synth.playTone({
      frequency: freq,
      waveform: 'sawtooth',
      attack: 0.05,
      decay: 0.2,
      sustain: 0.7,
      release: 0.3,
      duration: duration * 0.9,
      volume: this.#volume * 0.2,
      filter: {
        type: 'lowpass',
        frequency: 400,
        Q: 3
      }
    });
  }

  /**
   * 播放旋律（程序化生成）
   * @private
   */
  #playMelody(chordNotes, duration) {
    const scale = this.#getScaleNotes(this.#config.key, this.#config.scale);
    const numNotes = 4;
    const noteDuration = duration / numNotes;

    for (let i = 0; i < numNotes; i++) {
      setTimeout(() => {
        if (!this.#isPlaying) return;
        const noteIndex = Math.floor(Math.random() * scale.length);
        const note = scale[noteIndex] + 12;  // 高八度
        const freq = this.#midiToFreq(note);

        this.#synth.playTone({
          frequency: freq,
          waveform: 'square',
          attack: 0.02,
          decay: 0.1,
          sustain: 0.5,
          release: 0.2,
          duration: noteDuration * 0.9,
          volume: this.#volume * 0.1,
          filter: {
            type: 'lowpass',
            frequency: 2000,
            Q: 1
          },
          destination: 'reverb'
        });
      }, i * noteDuration * 1000);
    }
  }

  /**
   * 播放鼓点（TR-808 风格）
   * @private
   */
  #playDrums(duration) {
    const beatDuration = 60 / this.#bpm;
    const numBeats = Math.floor(duration / beatDuration);

    for (let i = 0; i < numBeats; i++) {
      setTimeout(() => {
        if (!this.#isPlaying) return;

        // Kick（每拍）
        if (i % 1 === 0) {
          this.#playKick();
        }

        // Snare（2、4 拍）
        if (i % 2 === 1) {
          this.#playSnare();
        }

        // Hi-hat（每半拍）
        if (i % 0.5 === 0) {
          this.#playHiHat();
        }
      }, i * beatDuration * 1000);
    }
  }

  #playKick() {
    const osc = this.#synth.ctx.createOscillator();
    const gain = this.#synth.ctx.createGain();

    osc.frequency.setValueAtTime(150, this.#synth.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.001, this.#synth.currentTime + 0.5);

    gain.gain.setValueAtTime(0.8, this.#synth.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.#synth.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(this.#synth.masterFilter);

    osc.start();
    osc.stop(this.#synth.currentTime + 0.5);
  }

  #playSnare() {
    this.#synth.playNoise({
      duration: 0.2,
      volume: this.#volume * 0.3,
      filterType: 'highpass',
      filterFreq: 1500
    });
  }

  #playHiHat() {
    this.#synth.playNoise({
      duration: 0.05,
      volume: this.#volume * 0.1,
      filterType: 'highpass',
      filterFreq: 7000
    });
  }

  #midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  #getScaleNotes(key, scale) {
    const SCALES = {
      major: [0, 2, 4, 5, 7, 9, 11],
      minor: [0, 2, 3, 5, 7, 8, 10]
    };
    const KEYS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const root = KEYS[key] || 0;
    return SCALES[scale].map(interval => root + 60 + interval);
  }

  fadeIn(duration) {
    this.#volume = 0;
    const targetVolume = 0.5;
    const steps = 30;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      setTimeout(() => {
        if (this.#isPlaying) {
          this.#volume = (i / steps) * targetVolume;
        }
      }, i * stepDuration);
    }
  }

  fadeOut(duration) {
    const startVolume = this.#volume;
    const steps = 30;
    const stepDuration = duration / steps;

    for (let i = 0; i <= steps; i++) {
      setTimeout(() => {
        this.#volume = startVolume * (1 - i / steps);
        if (i === steps) {
          this.stop();
        }
      }, i * stepDuration);
    }
  }

  setVolume(v) {
    this.#volume = v;
  }

  stop() {
    this.#isPlaying = false;
    this.#scheduledNotes.forEach(id => clearTimeout(id));
    this.#scheduledNotes = [];
  }
}
```

---

## 🔊 3. SFXLibrary（音效库）

### 音效清单（按场景分类）

#### UI 音效

```javascript
const UI_SFX = {
  'sfx-click': {
    description: '按钮点击',
    generator: (synth) => synth.playTone({
      frequency: 800,
      waveform: 'square',
      attack: 0.001,
      decay: 0.05,
      sustain: 0,
      release: 0.05,
      duration: 0.05,
      volume: 0.3
    })
  },

  'sfx-hover': {
    description: '按钮悬停',
    generator: (synth) => synth.playTone({
      frequency: 1200,
      waveform: 'sine',
      attack: 0.001,
      decay: 0.03,
      sustain: 0,
      release: 0.05,
      duration: 0.05,
      volume: 0.15
    })
  },

  'sfx-notification': {
    description: '通知音',
    generator: (synth) => {
      synth.playTone({
        frequency: 600, waveform: 'sine',
        attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.1,
        duration: 0.15, volume: 0.3
      });
      setTimeout(() => synth.playTone({
        frequency: 800, waveform: 'sine',
        attack: 0.01, decay: 0.05, sustain: 0.3, release: 0.1,
        duration: 0.15, volume: 0.3
      }), 100);
    }
  },

  'sfx-success': {
    description: '成功（谜题解开）',
    generator: (synth) => {
      const notes = [523.25, 659.25, 783.99, 1046.50];  // C5 E5 G5 C6
      notes.forEach((freq, i) => {
        setTimeout(() => synth.playTone({
          frequency: freq, waveform: 'sine',
          attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.2,
          duration: 0.3, volume: 0.4
        }), i * 80);
      });
    }
  },

  'sfx-fail': {
    description: '失败（谜题错误）',
    generator: (synth) => {
      synth.playTone({
        frequency: 200, waveform: 'sawtooth',
        attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.3,
        duration: 0.5, volume: 0.3,
        filter: { type: 'lowpass', frequency: 500 }
      });
    }
  },

  'sfx-error': {
    description: '错误音',
    generator: (synth) => {
      synth.playTone({
        frequency: 100, waveform: 'square',
        attack: 0.005, decay: 0.1, sustain: 0.2, release: 0.1,
        duration: 0.2, volume: 0.4
      });
    }
  }
};
```

#### 角色音效

```javascript
const CHARACTER_SFX = {
  // Ghost
  'sfx-keyboard': {
    description: '键盘敲击',
    generator: (synth) => {
      // 随机频率模拟机械键盘
      const baseFreq = 2000 + Math.random() * 1000;
      synth.playNoise({
        duration: 0.05,
        volume: 0.15,
        filterType: 'bandpass',
        filterFreq: baseFreq
      });
    }
  },

  'sfx-coffee-sip': {
    description: '喝咖啡',
    generator: (synth) => {
      synth.playTone({
        frequency: 200, waveform: 'sine',
        attack: 0.1, decay: 0.1, sustain: 0.3, release: 0.2,
        duration: 0.3, volume: 0.2
      });
    }
  },

  'sfx-coffee-spill': {
    description: '咖啡打翻',
    generator: (synth) => {
      synth.playNoise({
        duration: 0.5,
        volume: 0.4,
        filterType: 'lowpass',
        filterFreq: 800
      });
    }
  },

  // Omega
  'sfx-omega-speak': {
    description: 'Omega 语音提示音',
    generator: (synth) => {
      // 紫光波（带颤音）
      const baseFreq = 440;
      synth.playTone({
        frequency: baseFreq, waveform: 'triangle',
        attack: 0.02, decay: 0.05, sustain: 0.7, release: 0.1,
        duration: 0.15, volume: 0.2
      });
    }
  },

  'sfx-omega-glitch': {
    description: 'Omega 故障音',
    generator: (synth) => {
      // 噪音 + 调制
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          synth.playTone({
            frequency: 100 + Math.random() * 800,
            waveform: 'sawtooth',
            attack: 0.005, decay: 0.02, sustain: 0, release: 0.02,
            duration: 0.05, volume: 0.3
          });
        }, i * 50);
      }
    }
  },

  // Sentinel
  'sfx-sentinel-detect': {
    description: 'Sentinel 检测',
    generator: (synth) => {
      synth.playTone({
        frequency: 80, waveform: 'square',
        attack: 0.001, decay: 0.1, sustain: 0.5, release: 0.3,
        duration: 0.4, volume: 0.3,
        filter: { type: 'lowpass', frequency: 300 }
      });
    }
  }
};
```

#### 环境音

```javascript
const AMBIENT_SFX = {
  'sfx-rain': {
    description: '雨声',
    generator: (synth) => {
      // 持续白噪声（需在场景中循环）
      const startNoise = () => {
        synth.playNoise({
          duration: 5,  // 5 秒循环
          volume: 0.15,
          filterType: 'lowpass',
          filterFreq: 3000
        });
        if (this.#rainActive) {
          setTimeout(startNoise, 4900);
        }
      };
      startNoise();
    }
  },

  'sfx-electric-hum': {
    description: '电流嗡鸣',
    generator: (synth) => {
      synth.playTone({
        frequency: 60, waveform: 'sine',
        attack: 1, decay: 0, sustain: 1, release: 1,
        duration: 30, volume: 0.05
      });
    }
  },

  'sfx-data-stream': {
    description: '数据流动',
    generator: (synth) => {
      // 高频粒子音
      const playOne = () => {
        synth.playTone({
          frequency: 2000 + Math.random() * 3000,
          waveform: 'sine',
          attack: 0.001, decay: 0.02, sustain: 0, release: 0.02,
          duration: 0.05, volume: 0.05
        });
      };
      const interval = setInterval(playOne, 100);
      setTimeout(() => clearInterval(interval), 5000);
    }
  },

  'sfx-heartbeat': {
    description: '心跳（紧张时）',
    generator: (synth) => {
      const beat = () => {
        synth.playTone({
          frequency: 60, waveform: 'sine',
          attack: 0.05, decay: 0.1, sustain: 0.3, release: 0.2,
          duration: 0.3, volume: 0.5
        });
        setTimeout(() => {
          synth.playTone({
            frequency: 50, waveform: 'sine',
            attack: 0.05, decay: 0.1, sustain: 0.3, release: 0.2,
            duration: 0.3, volume: 0.4
          });
        }, 200);
      };
      const interval = setInterval(beat, 1000);
      setTimeout(() => clearInterval(interval), 10000);
    }
  }
};
```

#### 谜题音效

```javascript
const PUZZLE_SFX = {
  'sfx-caesar-shift': {
    description: '凯撒密码调整 shift',
    generator: (synth) => {
      synth.playTone({
        frequency: 800, waveform: 'triangle',
        attack: 0.001, decay: 0.05, sustain: 0, release: 0.05,
        duration: 0.05, volume: 0.2
      });
    }
  },

  'sfx-hex-rotate': {
    description: '六边形旋转',
    generator: (synth) => {
      synth.playTone({
        frequency: 600, waveform: 'square',
        attack: 0.001, decay: 0.03, sustain: 0, release: 0.05,
        duration: 0.05, volume: 0.2
      });
    }
  },

  'sfx-hex-match': {
    description: '六边形匹配',
    generator: (synth) => {
      synth.playTone({
        frequency: 1200, waveform: 'sine',
        attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.2,
        duration: 0.2, volume: 0.3
      });
    }
  },

  'sfx-circuit-on': {
    description: '电路连通',
    generator: (synth) => {
      synth.playTone({
        frequency: 1000, waveform: 'sawtooth',
        attack: 0.001, decay: 0.1, sustain: 0, release: 0.1,
        duration: 0.15, volume: 0.25,
        filter: { type: 'highpass', frequency: 500 }
      });
    }
  }
};
```

---

### SFX 库管理器

```javascript
/**
 * 音效库
 * @class
 */
export class SFXLibrary {
  /** @type {SynthEngine} */
  #synth;

  /** @type {Map<string, Function>} */
  #library = new Map();

  /** @type {Map<string, any>} */
  #loopingSounds = new Map();

  /** @type {number} */
  #sfxVolume = 0.7;

  constructor(synth) {
    this.#synth = synth;
    this.#registerAll();
  }

  #registerAll() {
    Object.entries(UI_SFX).forEach(([id, def]) => {
      this.#library.set(id, def.generator);
    });
    Object.entries(CHARACTER_SFX).forEach(([id, def]) => {
      this.#library.set(id, def.generator);
    });
    Object.entries(AMBIENT_SFX).forEach(([id, def]) => {
      this.#library.set(id, def.generator);
    });
    Object.entries(PUZZLE_SFX).forEach(([id, def]) => {
      this.#library.set(id, def.generator);
    });
  }

  /**
   * 播放音效
   * @param {string} id
   */
  play(id) {
    const generator = this.#library.get(id);
    if (!generator) {
      console.warn(`Unknown SFX: ${id}`);
      return;
    }
    try {
      generator(this.#synth);
    } catch (err) {
      console.error(`SFX play error [${id}]:`, err);
    }
  }

  /**
   * 循环播放（用于环境音）
   * @param {string} id
   * @returns {Function} 停止函数
   */
  loop(id) {
    if (this.#loopingSounds.has(id)) {
      return this.#loopingSounds.get(id).stop;
    }

    const generator = this.#library.get(id);
    let active = true;

    const playLoop = () => {
      if (!active) return;
      generator(this.#synth);
      setTimeout(playLoop, 100);  // 短暂间隔后重播
    };

    playLoop();

    const stop = () => {
      active = false;
      this.#loopingSounds.delete(id);
    };

    this.#loopingSounds.set(id, { stop });
    return stop;
  }

  /**
   * 停止所有循环音
   */
  stopAllLoops() {
    this.#loopingSounds.forEach(sound => sound.stop());
    this.#loopingSounds.clear();
  }

  setSFXVolume(v) {
    this.#sfxVolume = v;
  }
}
```

---

## 🎤 4. AudioManager（主管理器）

```javascript
/**
 * 音频管理器（统一入口）
 * @class
 */
export class AudioManager {
  /** @type {SynthEngine} */
  #synth;

  /** @type {MusicManager} */
  #music;

  /** @type {SFXLibrary} */
  #sfx;

  /** @type {EventBus} */
  #eventBus;

  /** @type {Object} */
  #settings = {
    musicVolume: 0.5,
    sfxVolume: 0.7,
    muted: false
  };

  constructor(eventBus) {
    this.#eventBus = eventBus;
    this.#synth = new SynthEngine();
    this.#music = new MusicManager(this.#synth);
    this.#sfx = new SFXLibrary(this.#synth);

    this.#setupListeners();
  }

  /**
   * 设置事件监听
   * @private
   */
  #setupListeners() {
    this.#eventBus.on('audio:music:change', ({ mood }) => {
      this.changeMusic(mood);
    });

    this.#eventBus.on('audio:sfx:play', ({ id }) => {
      this.playSFX(id);
    });

    this.#eventBus.on('audio:ambient:start', ({ id }) => {
      this.startAmbient(id);
    });

    this.#eventBus.on('audio:ambient:stop', ({ id }) => {
      this.stopAmbient(id);
    });

    this.#eventBus.on('audio:volume:set', ({ music, sfx }) => {
      if (music !== undefined) this.setMusicVolume(music);
      if (sfx !== undefined) this.setSFXVolume(sfx);
    });
  }

  /**
   * 切换音乐
   * @param {string} mood
   */
  async changeMusic(mood) {
    if (this.#settings.muted) return;
    await this.#synth.resume();
    await this.#music.changeMood(mood);
  }

  /**
   * 播放音效
   * @param {string} id
   */
  playSFX(id) {
    if (this.#settings.muted) return;
    this.#synth.resume();
    this.#sfx.play(id);
  }

  /**
   * 开始环境音
   * @param {string} id
   */
  startAmbient(id) {
    if (this.#settings.muted) return;
    return this.#sfx.loop(id);
  }

  /**
   * 停止环境音
   * @param {string} id
   */
  stopAmbient(id) {
    this.#sfx.stopAllLoops();  // 简化：停止所有
  }

  /**
   * 设置音乐音量
   * @param {number} volume 0-1
   */
  setMusicVolume(volume) {
    this.#settings.musicVolume = volume;
    this.#music.setMusicVolume(volume);
  }

  /**
   * 设置音效音量
   * @param {number} volume 0-1
   */
  setSFXVolume(volume) {
    this.#settings.sfxVolume = volume;
    this.#sfx.setSFXVolume(volume);
  }

  /**
   * 静音切换
   */
  toggleMute() {
    this.#settings.muted = !this.#settings.muted;
    if (this.#settings.muted) {
      this.#music.stop();
      this.#sfx.stopAllLoops();
    }
    return this.#settings.muted;
  }

  /**
   * 初始化（用户首次交互后）
   */
  async init() {
    await this.#synth.resume();
  }

  // === 设置持久化 ===

  applySettings(settings) {
    this.#settings = { ...this.#settings, ...settings };
    this.setMusicVolume(this.#settings.musicVolume);
    this.setSFXVolume(this.#settings.sfxVolume);
  }

  getSettings() {
    return { ...this.#settings };
  }
}
```

---

## 🎬 5. 场景音乐映射

### 场景 → 情绪 映射表

```javascript
// src/game/audio/SceneMoodMap.js
export const SCENE_MOOD_MAP = {
  'boot':           { music: 'menu',        ambient: 'sfx-electric-hum' },
  'menu':           { music: 'menu',        ambient: null },
  'chapter-01':     { music: 'explore',     ambient: 'sfx-rain' },
  'chapter-02':     { music: 'dialogue',    ambient: 'sfx-electric-hum' },
  'chapter-03':     { music: 'puzzle',      ambient: 'sfx-data-stream' },
  'chapter-04':     { music: 'reveal',      ambient: null },
  'chapter-05':     { music: 'reveal',      ambient: 'sfx-data-stream' },
  'chapter-06':     { music: 'chase',       ambient: 'sfx-electric-hum' },
  'chapter-07':     { music: 'puzzle',      ambient: null },
  'chapter-08':     { music: 'puzzle',      ambient: null },
  'chapter-09':     { music: 'explore',     ambient: null },
  'chapter-10':     { music: 'reveal',      ambient: null },
  'chapter-11':     { music: 'reveal',      ambient: null },
  'chapter-12':     { music: 'chase',       ambient: 'sfx-heartbeat' },
  'chapter-13':     { music: 'chase',       ambient: 'sfx-rain' },
  'chapter-14':     { music: 'dialogue',    ambient: null },
  'chapter-15':     { music: 'reveal',      ambient: null },
  'chapter-16':     { music: 'chase',       ambient: null },
  'chapter-17':     { music: 'reveal',      ambient: null },
  'chapter-18':     { music: 'reveal',      ambient: null },
  'chapter-19':     { music: 'chase',       ambient: null },
  'chapter-20-A':   { music: 'ending-A',    ambient: null },
  'chapter-20-B':   { music: 'ending-B',    ambient: null },
  'chapter-20-C':   { music: 'ending-C',    ambient: null },
  'chapter-hidden': { music: 'ending-D',    ambient: null }
};
```

### 切换实现

```javascript
// 在 GameScene 中
async onEnter() {
  const moodConfig = SCENE_MOOD_MAP[this.levelId];
  if (moodConfig) {
    if (moodConfig.music) {
      this.game.eventBus.emit('audio:music:change', { mood: moodConfig.music });
    }
    if (moodConfig.ambient) {
      this.ambientStopper = this.game.audioManager.startAmbient(moodConfig.ambient);
    }
  }
}

onExit() {
  if (this.ambientStopper) {
    this.ambientStopper();
  }
}
```

---

## 🔧 6. 性能优化

### 音频池

```javascript
/**
 * 音频节点池（复用节点，减少 GC）
 * @class
 */
class AudioNodePool {
  /** @type {Map<string, OscillatorNode[]>} */
  #pool = new Map();

  /**
   * 获取 Oscillator
   * @param {AudioContext} ctx
   * @returns {OscillatorNode}
   */
  acquire(ctx) {
    const key = 'oscillator';
    if (!this.#pool.has(key)) this.#pool.set(key, []);

    const pool = this.#pool.get(key);
    const osc = pool.pop();
    if (osc) return osc;

    return ctx.createOscillator();
  }

  /**
   * 归还 Oscillator
   * @param {OscillatorNode} osc
   */
  release(osc) {
    osc.disconnect();
    this.#pool.get('oscillator').push(osc);
  }
}
```

### 节流播放

```javascript
// 防止同一音效短时间内重复播放（如连续打字）
class ThrottledSFX {
  #lastPlayTime = 0;
  #minInterval = 50;  // 最小间隔 ms

  play(id) {
    const now = Date.now();
    if (now - this.#lastPlayTime < this.#minInterval) return;
    this.#lastPlayTime = now;
    sfxLibrary.play(id);
  }
}
```

---

## 📊 7. 测试

### 音频测试

```javascript
describe('SynthEngine', () => {
  test('plays a tone', () => { });
  test('respects ADSR envelope', () => { });
  test('plays noise correctly', () => { });
});

describe('MusicManager', () => {
  test('changes mood smoothly', async () => { });
  test('plays chord progression', async () => { });
});

describe('SFXLibrary', () => {
  test('plays registered SFX', () => { });
  test('handles unknown SFX gracefully', () => { });
  test('loops ambient sounds', () => { });
});
```

### 性能基准

- 同时播放音调 < 20 个（超过会卡顿）
- CPU 占用 < 10%
- 音频延迟 < 50ms

---

## 📝 8. 最佳实践

### 1. 用户交互初始化
Web Audio API 要求用户交互后才能播放：

```javascript
// 在主菜单首次点击时初始化
document.addEventListener('click', async () => {
  await audioManager.init();
}, { once: true });
```

### 2. 资源释放
切场景时停止不需要的音：

```javascript
onExit() {
  this.ambientStopper?.();
}
```

### 3. 音量平衡
- 音乐：0.5
- 音效：0.7
- 环境音：0.15-0.3（不抢戏）

### 4. 浏览器兼容
```javascript
const AudioCtx = window.AudioContext || window.webkitAudioContext;
if (!AudioCtx) {
  console.warn('Web Audio API not supported');
  // 提供静默回退
}
```

---

## 📋 音效清单总览

### UI（10 个）
- sfx-click, sfx-hover, sfx-notification, sfx-success
- sfx-fail, sfx-error, sfx-open-menu, sfx-close-menu
- sfx-tab-switch, sfx-page-turn

### 角色（15 个）
- sfx-keyboard, sfx-coffee-sip, sfx-coffee-spill
- sfx-omega-speak, sfx-omega-glitch, sfx-omega-appear
- sfx-sentinel-detect, sfx-sentinel-attack
- sfx-echo-warning, sfx-cipher-appear
- sfx-ghost-sigh, sfx-ghost-curious, sfx-ghost-shock
- sfx-nova-laugh, sfx-nova-glitch

### 环境（8 个）
- sfx-rain, sfx-electric-hum, sfx-data-stream
- sfx-heartbeat, sfx-wind, sfx-cyberspace-ambient
- sfx-graveyard-ambient, sfx-emergency-alarm

### 谜题（12 个）
- sfx-caesar-shift, sfx-hex-rotate, sfx-hex-match
- sfx-circuit-on, sfx-circuit-off
- sfx-sequence-correct, sfx-sequence-wrong
- sfx-puzzle-start, sfx-puzzle-solve
- sfx-timeline-place, sfx-timeline-complete
- sfx-code-log-read

### 剧情（5 个）
- sfx-revelation（真相揭示）
- sfx-choices-made（重大选择）
- sfx-ending-A, sfx-ending-B, sfx-ending-C

### **总计：50+ 个音效**

---

## 🎼 音乐情绪切换时机

| 触发事件 | 切换情绪 |
|----------|----------|
| 进入主菜单 | menu |
| 进入关卡 | 根据关卡映射 |
| 开始谜题 | puzzle |
| 触发追逐场景 | chase |
| 与 Omega/角色对话 | dialogue |
| 真相揭示 | reveal |
| 结局动画 | ending-X |
| 暂停 | （暂停当前） |
| 死亡/失败 | （短暂静默） |

---

> 🎵 音频是游戏的灵魂。
> 每个音调都应承载情感。
> © 2026 OMEGA PROTOCOL Project
