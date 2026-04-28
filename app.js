const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.8;
masterGain.connect(audioCtx.destination);

const inputAnalyser = audioCtx.createAnalyser();
const outputAnalyser = audioCtx.createAnalyser();
inputAnalyser.fftSize = 2048;
outputAnalyser.fftSize = 2048;
inputAnalyser.smoothingTimeConstant = 0.8;
outputAnalyser.smoothingTimeConstant = 0.8;

const outputMeterFill = document.getElementById("outputMeterFill");
const clipGuardHint = document.getElementById("clipGuardHint");
const langToggleBtn = document.getElementById("langToggleBtn");
const effectLibrary = document.getElementById("effectLibrary");
const chainList = document.getElementById("chainList");
const paramsTitle = document.getElementById("paramsTitle");
const paramsBody = document.getElementById("paramsBody");
const selectedBadge = document.getElementById("selectedBadge");
const presetSelect = document.getElementById("presetSelect");
const exportPresetBtn = document.getElementById("exportPresetBtn");
const exportAudioBtn = document.getElementById("exportAudioBtn");
const pauseBtn = document.getElementById("pauseBtn");
const downloadSnapshotBtn = document.getElementById("downloadSnapshotBtn");
const importSnapshotInput = document.getElementById("importSnapshotInput");
const presetExportOutput = document.getElementById("presetExportOutput");
const toneDataNameInput = document.getElementById("toneDataName");
const sourceInfoBody = document.getElementById("sourceInfoBody");
const clearSourceBtn = document.getElementById("clearSourceBtn");
const chainCables = document.getElementById("chainCables");
const demoFileInput = document.getElementById("demoFileInput");
const loadHint = document.getElementById("loadHint");
let draggedEffectId = null;
let lastClipGuardState = "";

const effectCounts = {};
const effectTypes = [
  "cleanboost",
  "eq",
  "compressor",
  "overdrive",
  "distortion",
  "chorus",
  "delay",
  "reverb",
  "tremolo",
  "wah",
  "phaser",
  "flanger",
];
const defaultChainTypes = ["overdrive", "delay", "reverb"];
const effects = defaultChainTypes.map((type) => createEffectInstance(type));

const presets = {
  custom: null,
  blues: {
    order: ["compressor", "overdrive", "eq", "reverb", "cleanboost"],
    enabled: { compressor: true, overdrive: true, eq: true, reverb: true, cleanboost: true },
    params: {
      compressor: { threshold: -30, ratio: 2.8, attack: 0.01, release: 0.24 },
      overdrive: { drive: 0.36, tone: 0.55, level: 0.84 },
      eq: { low: 1, mid: 2, high: -1, level: 0.5 },
      reverb: { mix: 0.2, size: 1.6 },
      cleanboost: { gainDb: 1.5 },
    },
  },
  rock: {
    order: ["compressor", "distortion", "eq", "delay", "cleanboost"],
    enabled: { compressor: true, distortion: true, eq: true, delay: true, cleanboost: true },
    params: {
      compressor: { threshold: -22, ratio: 4.5, attack: 0.005, release: 0.18 },
      distortion: { gain: 0.72, tone: 0.58, mix: 0.68 },
      eq: { low: 2, mid: 3, high: -2, level: 0.5 },
      delay: { time: 0.2, feedback: 0.18, mix: 0.14 },
      cleanboost: { gainDb: 2.5 },
    },
  },
  ambient: {
    order: ["compressor", "chorus", "delay", "reverb", "eq", "cleanboost"],
    enabled: { compressor: true, chorus: true, delay: true, reverb: true, eq: true, cleanboost: true },
    params: {
      compressor: { threshold: -34, ratio: 2.2, attack: 0.03, release: 0.38 },
      chorus: { rate: 0.55, depth: 0.6, mix: 0.45 },
      delay: { time: 0.58, feedback: 0.44, mix: 0.4 },
      reverb: { mix: 0.56, size: 2.8 },
      eq: { low: -1, mid: -2, high: 2, level: 0.5 },
      cleanboost: { gainDb: 2 },
    },
  },
  shoegaze: {
    order: ["compressor", "distortion", "chorus", "delay", "reverb", "eq", "cleanboost"],
    enabled: { compressor: true, distortion: true, chorus: true, delay: true, reverb: true, eq: true, cleanboost: true },
    params: {
      compressor: { threshold: -34, ratio: 3.5, attack: 0.012, release: 0.4 },
      distortion: { gain: 0.66, tone: 0.42, mix: 0.6 },
      chorus: { rate: 0.9, depth: 0.7, mix: 0.5 },
      delay: { time: 0.44, feedback: 0.46, mix: 0.3 },
      reverb: { mix: 0.6, size: 2.9 },
      eq: { low: 1, mid: -2, high: 2, level: 0.5 },
      cleanboost: { gainDb: 2.2 },
    },
  },
  funk: {
    order: ["compressor", "wah", "eq", "cleanboost"],
    enabled: { compressor: true, wah: true, eq: true, cleanboost: true },
    params: {
      compressor: { threshold: -24, ratio: 4, attack: 0.006, release: 0.2 },
      wah: { rate: 2, base: 560, depth: 0.82, Q: 10, mix: 0.86 },
      eq: { low: -2, mid: 2, high: 3, level: 0.5 },
      cleanboost: { gainDb: 1.5 },
    },
  },
  surf: {
    order: ["eq", "tremolo", "reverb", "delay", "cleanboost"],
    enabled: { eq: true, tremolo: true, reverb: true, delay: true, cleanboost: true },
    params: {
      eq: { low: 1.5, mid: -1, high: 2.5, level: 0.5 },
      tremolo: { rate: 5, depth: 0.72 },
      reverb: { mix: 0.46, size: 2.1 },
      delay: { time: 0.16, feedback: 0.12, mix: 0.1 },
      cleanboost: { gainDb: 1.2 },
    },
  },
  space: {
    order: ["phaser", "chorus", "delay", "reverb", "eq", "cleanboost"],
    enabled: { phaser: true, chorus: true, delay: true, reverb: true, eq: true, cleanboost: true },
    params: {
      phaser: { rate: 0.5, depth: 0.76, feedback: 0.4, mix: 0.62 },
      chorus: { rate: 0.65, depth: 0.5, mix: 0.4 },
      delay: { time: 0.5, feedback: 0.4, mix: 0.34 },
      reverb: { mix: 0.5, size: 2.7 },
      eq: { low: -1, mid: -1, high: 2, level: 0.5 },
      cleanboost: { gainDb: 1.6 },
    },
  },
  jet: {
    order: ["flanger", "distortion", "eq", "delay", "cleanboost"],
    enabled: { flanger: true, distortion: true, eq: true, delay: true, cleanboost: true },
    params: {
      flanger: { rate: 0.18, depth: 0.72, feedback: 0.52, mix: 0.6 },
      distortion: { gain: 0.7, tone: 0.56, mix: 0.68 },
      eq: { low: 1, mid: 2, high: -1, level: 0.5 },
      delay: { time: 0.24, feedback: 0.2, mix: 0.14 },
      cleanboost: { gainDb: 2.2 },
    },
  },
};

let selectedEffectId = effects[0].id;
let loadedBuffer = null;
let sourceNode = null;
let loadedBufferLabel = "内置合成 riff";
let loadedSourceOrigin = "builtin";
let playbackState = "待机";
let selectedLibraryType = effectTypes[0];
const MAX_UPLOAD_SIZE_MB = 25;
let currentLang = localStorage.getItem("uiLang") || "zh";

const uiI18n = {
  zh: {
    langBtn: "EN",
    heroTitle: "Pedal Pusher  吉他效果器",
    toneManageTitle: "音色管理",
    presetGroupTitle: "预设",
    presetSelectLabel: "音色预设",
    toneDataGroupTitle: "音色数据",
    toneDataNameLabel: "音色名称",
    toneDataNamePlaceholder: "例如：Warm Clean Solo",
    exportToneData: "生成音色数据",
    downloadToneData: "下载音色数据",
    importToneData: "导入音色数据",
    toneDataTextareaPlaceholder: "点击“生成音色数据”查看当前链路 JSON",
    playExportTitle: "播放与导出",
    play: "播放",
    pause: "暂停",
    resume: "继续",
    replay: "重播",
    stop: "停止",
    replaceSource: "替换音源",
    exportAsset: "导出素材",
    sourceInfoTitle: "当前音源信息",
    sourceInfoName: "名称",
    sourceInfoOrigin: "来源",
    sourceInfoDuration: "时长",
    sourceInfoSampleRate: "采样率",
    sourceInfoChannels: "声道",
    sourceInfoPlayback: "播放状态",
    sourceInfoNoSource: "未加载音源",
    sourceInfoUnknownOrigin: "未知来源",
    sourceOriginManual: "用户替换音源",
    sourceOriginAutoDemo: "自动加载 Demo",
    sourceOriginBuiltin: "内置合成 riff",
    playbackIdle: "待机",
    playbackPaused: "已暂停",
    playbackPlayingLoop: "播放中（循环）",
    playbackReplay: "重播中",
    playbackStopped: "已停止",
    clearSource: "清除音源并恢复内置 riff",
    pedalboardSub: "每张效果器卡片内直接调参，拖拽改变横向连接顺序。",
    effectLibraryTitle: "效果器库",
    vizTitle: "输入/输出可视化",
    masterGainLabel: "主音量",
    outputMeterLabel: "输出电平",
    waveInTitle: "输入波形",
    waveOutTitle: "输出波形",
    specInTitle: "输入频谱",
    specOutTitle: "输出频谱",
    waveCompareTitle: "前后波形叠加对比",
    demoHintText: "默认尝试加载 /demo-guitar.wav。如果文件不存在，会自动使用内置合成 riff。",
  },
  en: {
    langBtn: "中文",
    heroTitle: "Pedal Pusher  Guitar FX",
    toneManageTitle: "Tone Management",
    presetGroupTitle: "Presets",
    presetSelectLabel: "Tone Preset",
    toneDataGroupTitle: "Tone Data",
    toneDataNameLabel: "Tone Name",
    toneDataNamePlaceholder: "e.g. Warm Clean Solo",
    exportToneData: "Generate Tone Data",
    downloadToneData: "Download Tone Data",
    importToneData: "Import Tone Data",
    toneDataTextareaPlaceholder: "Click \"Generate Tone Data\" to view chain JSON",
    playExportTitle: "Playback & Export",
    play: "Play",
    pause: "Pause",
    resume: "Resume",
    replay: "Replay",
    stop: "Stop",
    replaceSource: "Replace Source",
    exportAsset: "Export",
    sourceInfoTitle: "Current Source Info",
    sourceInfoName: "Name",
    sourceInfoOrigin: "Origin",
    sourceInfoDuration: "Duration",
    sourceInfoSampleRate: "Sample Rate",
    sourceInfoChannels: "Channels",
    sourceInfoPlayback: "Playback",
    sourceInfoNoSource: "No source loaded",
    sourceInfoUnknownOrigin: "Unknown",
    sourceOriginManual: "User Replaced Source",
    sourceOriginAutoDemo: "Auto-loaded Demo",
    sourceOriginBuiltin: "Built-in Synth Riff",
    playbackIdle: "Idle",
    playbackPaused: "Paused",
    playbackPlayingLoop: "Playing (Loop)",
    playbackReplay: "Replaying",
    playbackStopped: "Stopped",
    clearSource: "Clear Source & Use Built-in Riff",
    pedalboardSub: "Adjust parameters on each pedal and drag to reorder the chain.",
    effectLibraryTitle: "Effect Library",
    vizTitle: "Input / Output Visualization",
    masterGainLabel: "Master Volume",
    outputMeterLabel: "Output Level",
    waveInTitle: "Input Waveform",
    waveOutTitle: "Output Waveform",
    specInTitle: "Input Spectrum",
    specOutTitle: "Output Spectrum",
    waveCompareTitle: "Input/Output Overlay",
    demoHintText: "Try loading /demo-guitar.wav by default. If unavailable, built-in riff is used.",
  },
};

outputAnalyser.connect(masterGain);
rebuildAudioGraph();
effects.forEach((effect) => {
  effect.params.forEach((param) => effect.apply(param.name, param.value));
  syncBypass(effect);
});

startVisualizer();
renderLibrary();
renderChain();
renderParams();
updateLoadHint();
updateStatus("状态：等待播放");
updateSourceInfo();
applyUiLanguage(currentLang);
window.addEventListener("resize", drawChainCables);
chainList.parentElement.addEventListener("scroll", drawChainCables);

document.getElementById("masterGain").addEventListener("input", (event) => {
  masterGain.gain.value = Number(event.target.value);
});

presetSelect.addEventListener("change", (event) => {
  const presetName = event.target.value;
  applyPreset(presetName);
  if (toneDataNameInput && presetName !== "custom") {
    toneDataNameInput.value = presetLabel(presetName);
  }
});

langToggleBtn?.addEventListener("click", () => {
  const next = currentLang === "zh" ? "en" : "zh";
  applyUiLanguage(next);
});

exportPresetBtn.addEventListener("click", async () => {
  const snapshot = exportCurrentSnapshot();
  const json = JSON.stringify(snapshot, null, 2);
  presetExportOutput.value = json;
  try {
    await navigator.clipboard.writeText(json);
    updateStatus(`状态：已生成音色数据（${snapshot.toneName}），并复制到剪贴板`);
  } catch (_error) {
    updateStatus(`状态：已生成音色数据（${snapshot.toneName}）`);
  }
});

exportAudioBtn.addEventListener("click", async () => {
  await exportProcessedAudio();
});

downloadSnapshotBtn.addEventListener("click", () => {
  const snapshot = exportCurrentSnapshot();
  const json = JSON.stringify(snapshot, null, 2);
  presetExportOutput.value = json;
  const baseName = sanitizeFileName(snapshot.toneName || "untitled-tone");
  const blob = new Blob([json], { type: "application/json" });
  triggerBlobDownload(blob, `${baseName}.json`);
  updateStatus(`状态：已下载音色数据（${snapshot.toneName}）`);
});

importSnapshotInput.addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;
  try {
    const text = await file.text();
    const snapshot = JSON.parse(text);
    const summary = buildSnapshotSummary(snapshot);
    const confirmed = window.confirm(`即将导入以下音色数据：\n\n${summary}\n\n是否覆盖当前链路？`);
    if (!confirmed) {
      updateStatus("状态：已取消导入");
      return;
    }
    applySnapshot(snapshot);
    if (toneDataNameInput) {
      const importedName = typeof snapshot.toneName === "string" ? snapshot.toneName.trim() : "";
      toneDataNameInput.value = importedName || stripJsonExtension(file.name);
    }
    presetExportOutput.value = JSON.stringify(exportCurrentSnapshot(), null, 2);
    const displayName = typeof snapshot.toneName === "string" && snapshot.toneName.trim()
      ? snapshot.toneName.trim()
      : stripJsonExtension(file.name);
    updateStatus(`状态：已导入音色数据「${displayName}」`);
  } catch (error) {
    updateStatus(`状态：导入失败（${error.message}）`);
  } finally {
    event.target.value = "";
  }
});

effectLibrary.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add-effect]");
  if (!button) return;
  addEffect(button.dataset.addEffect);
});

demoFileInput.addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;
  await audioCtx.resume();
  await loadBufferFromFile(file);
});

clearSourceBtn.addEventListener("click", async () => {
  await resetToBuiltinRiff();
});

document.getElementById("playBtn").addEventListener("click", async () => {
  await audioCtx.resume();
  startPlayback(true);
});

document.getElementById("stopBtn").addEventListener("click", () => {
  stopPlayback();
  updateStatus("状态：已停止");
});

pauseBtn.addEventListener("click", async () => {
  if (!sourceNode) {
    updateStatus("状态：当前没有正在播放的音源");
    return;
  }
  if (audioCtx.state === "running") {
    await audioCtx.suspend();
    playbackState = "已暂停";
    updateSourceInfo();
    pauseBtn.querySelector(".btn-txt").textContent = "继续";
    updateStatus("状态：已暂停");
  } else if (audioCtx.state === "suspended") {
    await audioCtx.resume();
    playbackState = sourceNode.loop ? "播放中（循环）" : "重播中";
    updateSourceInfo();
    pauseBtn.querySelector(".btn-txt").textContent = "暂停";
    updateStatus("状态：已继续播放");
  }
});

document.getElementById("replayBtn").addEventListener("click", async () => {
  await audioCtx.resume();
  pauseBtn.querySelector(".btn-txt").textContent = "暂停";
  startPlayback(false);
});

function slider(name, min, max, step, value, display) {
  return { name, min, max, step, value, display: display || ((v) => v.toFixed(3)) };
}

function createEffectInstance(type) {
  effectCounts[type] = (effectCounts[type] || 0) + 1;
  const effect = createEffectByType(type, audioCtx);
  effect.type = type;
  effect.id = `${type}-${effectCounts[type]}`;
  return effect;
}

function createEffectByType(type, ctx) {
  const factories = {
    cleanboost: createCleanBoostEffect,
    eq: createEqEffect,
    compressor: createCompressorEffect,
    overdrive: createOverdriveEffect,
    distortion: createDistortionEffect,
    chorus: createChorusEffect,
    delay: createDelayEffect,
    reverb: createReverbEffect,
    tremolo: createTremoloEffect,
    wah: createWahEffect,
    phaser: createPhaserEffect,
    flanger: createFlangerEffect,
  };
  return factories[type](ctx);
}

function dbToGain(db) {
  return 10 ** (db / 20);
}

function createBaseEffect(id, name, subtitle, ctx = audioCtx) {
  return {
    id,
    name,
    subtitle,
    color: pedalColor(id),
    enabled: true,
    input: ctx.createGain(),
    output: ctx.createGain(),
    dry: ctx.createGain(),
    wet: ctx.createGain(),
    params: [],
    setWetDry(enabled) {
      this.dry.gain.value = enabled ? 0 : 1;
      this.wet.gain.value = enabled ? 1 : 0;
    },
  };
}

function createCompressorEffect(ctx = audioCtx) {
  const effect = createBaseEffect("compressor", "Compressor", "动态控制", ctx);
  const node = ctx.createDynamicsCompressor();
  effect.node = node;
  effect.params = [
    slider("threshold", -60, 0, 1, -24, (v) => `${v.toFixed(0)} dB`),
    slider("ratio", 1, 20, 0.1, 4, (v) => `${v.toFixed(1)} : 1`),
    slider("attack", 0, 1, 0.001, 0.003, (v) => `${(v * 1000).toFixed(0)} ms`),
    slider("release", 0.01, 1, 0.01, 0.25, (v) => `${(v * 1000).toFixed(0)} ms`),
  ];
  effect.apply = (name, value) => {
    node[name].value = value;
  };
  effect.input.connect(effect.dry);
  effect.input.connect(node);
  node.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createCleanBoostEffect(ctx = audioCtx) {
  const effect = createBaseEffect("cleanboost", "Clean Boost", "干净增益补偿", ctx);
  const boost = ctx.createGain();
  effect.params = [
    slider("gainDb", -6, 24, 0.5, 6, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`),
  ];
  effect.apply = (name, value) => {
    if (name === "gainDb") {
      boost.gain.value = dbToGain(value);
    }
  };
  effect.input.connect(effect.dry);
  effect.input.connect(boost);
  boost.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createEqEffect(ctx = audioCtx) {
  const effect = createBaseEffect("eq", "EQ", "三段均衡与输出电平", ctx);
  const lowShelf = ctx.createBiquadFilter();
  const midPeak = ctx.createBiquadFilter();
  const highShelf = ctx.createBiquadFilter();
  const level = ctx.createGain();

  lowShelf.type = "lowshelf";
  lowShelf.frequency.value = 200;
  midPeak.type = "peaking";
  midPeak.frequency.value = 950;
  midPeak.Q.value = 0.95;
  highShelf.type = "highshelf";
  highShelf.frequency.value = 3200;

  effect.params = [
    slider("low", -15, 15, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`),
    slider("mid", -15, 15, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`),
    slider("high", -15, 15, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`),
    slider("level", -12, 12, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`),
  ];

  effect.apply = (name, value) => {
    if (name === "low") {
      lowShelf.gain.value = value;
    } else if (name === "mid") {
      midPeak.gain.value = value;
    } else if (name === "high") {
      highShelf.gain.value = value;
    } else if (name === "level") {
      level.gain.value = dbToGain(value);
    }
  };

  effect.input.connect(effect.dry);
  effect.input.connect(lowShelf);
  lowShelf.connect(midPeak);
  midPeak.connect(highShelf);
  highShelf.connect(level);
  level.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createOverdriveEffect(ctx = audioCtx) {
  const effect = createBaseEffect("overdrive", "Overdrive", "软削波暖音色", ctx);
  const inputGain = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  const tone = ctx.createBiquadFilter();
  const level = ctx.createGain();
  tone.type = "lowpass";
  shaper.oversample = "4x";

  effect.params = [
    slider("drive", 0, 1, 0.01, 0.6, percentLabel),
    slider("tone", 0, 1, 0.01, 0.5, percentLabel),
    slider("level", 0, 1, 0.01, 0.8, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "drive") {
      inputGain.gain.value = 1 + value * 4;
      shaper.curve = makeSoftClipCurve(value);
    } else if (name === "tone") {
      tone.frequency.value = 600 + value * 6000;
    } else if (name === "level") {
      level.gain.value = value;
    }
  };

  effect.input.connect(effect.dry);
  effect.input.connect(inputGain);
  inputGain.connect(shaper);
  shaper.connect(tone);
  tone.connect(level);
  level.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createDistortionEffect(ctx = audioCtx) {
  const effect = createBaseEffect("distortion", "Distortion", "硬削波更激进", ctx);
  const preGain = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  const tone = ctx.createBiquadFilter();
  const postLevel = ctx.createGain();
  tone.type = "highshelf";
  tone.frequency.value = 1800;
  shaper.oversample = "4x";

  effect.params = [
    slider("gain", 0, 1, 0.01, 0.7, percentLabel),
    slider("tone", 0, 1, 0.01, 0.55, percentLabel),
    slider("mix", 0, 1, 0.01, 0.65, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "gain") {
      preGain.gain.value = 1 + value * 10;
      shaper.curve = makeHardClipCurve(value);
      postLevel.gain.value = 0.75 - value * 0.25;
    } else if (name === "tone") {
      tone.gain.value = -8 + value * 20;
    } else if (name === "mix") {
      effect.wet.gain.value = effect.enabled ? value : 0;
      effect.dry.gain.value = effect.enabled ? 1 - value : 1;
      return;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    effect.dry.gain.value = enabled ? 1 - mix : 1;
    effect.wet.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(effect.dry);
  effect.input.connect(preGain);
  preGain.connect(shaper);
  shaper.connect(tone);
  tone.connect(postLevel);
  postLevel.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createChorusEffect(ctx = audioCtx) {
  const effect = createBaseEffect("chorus", "Chorus", "延时调制增厚", ctx);
  const delay = ctx.createDelay(0.05);
  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  const wetLevel = ctx.createGain();
  const dryLevel = ctx.createGain();

  lfo.type = "sine";
  lfoDepth.gain.value = 0.003;
  delay.delayTime.value = 0.015;
  wetLevel.gain.value = 0.35;
  dryLevel.gain.value = 0.65;
  lfo.connect(lfoDepth);
  lfoDepth.connect(delay.delayTime);
  lfo.start();

  effect.params = [
    slider("rate", 0.1, 5, 0.01, 1.5, (v) => `${v.toFixed(2)} Hz`),
    slider("depth", 0, 1, 0.01, 0.45, percentLabel),
    slider("mix", 0, 1, 0.01, 0.35, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "rate") {
      lfo.frequency.value = value;
    } else if (name === "depth") {
      lfoDepth.gain.value = 0.0005 + value * 0.006;
    } else if (name === "mix") {
      wetLevel.gain.value = value;
      dryLevel.gain.value = 1 - value;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    dryLevel.gain.value = enabled ? 1 - mix : 1;
    wetLevel.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(dryLevel);
  effect.input.connect(delay);
  delay.connect(wetLevel);
  dryLevel.connect(effect.output);
  wetLevel.connect(effect.output);
  return effect;
}

function createDelayEffect(ctx = audioCtx) {
  const effect = createBaseEffect("delay", "Delay", "回声重复", ctx);
  const delay = ctx.createDelay(2);
  const feedback = ctx.createGain();
  const wetLevel = ctx.createGain();
  const dryLevel = ctx.createGain();

  effect.params = [
    slider("time", 0.05, 1.2, 0.01, 0.35, (v) => `${v.toFixed(2)} s`),
    slider("feedback", 0, 0.9, 0.01, 0.4, percentLabel),
    slider("mix", 0, 1, 0.01, 0.3, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "time") {
      delay.delayTime.value = value;
    } else if (name === "feedback") {
      feedback.gain.value = value;
    } else if (name === "mix") {
      wetLevel.gain.value = value;
      dryLevel.gain.value = 1 - value;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    dryLevel.gain.value = enabled ? 1 - mix : 1;
    wetLevel.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(dryLevel);
  effect.input.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetLevel);
  dryLevel.connect(effect.output);
  wetLevel.connect(effect.output);
  return effect;
}

function createReverbEffect(ctx = audioCtx) {
  const effect = createBaseEffect("reverb", "Reverb", "空间尾音", ctx);
  const convolver = ctx.createConvolver();
  const wetLevel = ctx.createGain();
  const dryLevel = ctx.createGain();
  convolver.buffer = createImpulseResponse(ctx, 2.0, 2.2);

  effect.params = [
    slider("mix", 0, 1, 0.01, 0.25, percentLabel),
    slider("size", 0.5, 3, 0.1, 2.0, (v) => `${v.toFixed(1)} s`),
  ];

  effect.apply = (name, value) => {
    if (name === "mix") {
      wetLevel.gain.value = value;
      dryLevel.gain.value = 1 - value;
    } else if (name === "size") {
      convolver.buffer = createImpulseResponse(ctx, value, 2.2);
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    dryLevel.gain.value = enabled ? 1 - mix : 1;
    wetLevel.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(dryLevel);
  effect.input.connect(convolver);
  convolver.connect(wetLevel);
  dryLevel.connect(effect.output);
  wetLevel.connect(effect.output);
  return effect;
}

function createTremoloEffect(ctx = audioCtx) {
  const effect = createBaseEffect("tremolo", "Tremolo", "音量周期调制", ctx);
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const bias = ctx.createConstantSource ? ctx.createConstantSource() : null;
  const biasGain = ctx.createGain();

  lfo.type = "sine";
  lfo.frequency.value = 4;
  lfoGain.gain.value = 0.45;
  biasGain.gain.value = 0.55;

  // gain(t) = bias + depth * sin()
  lfo.connect(lfoGain);
  lfoGain.connect(amp.gain);
  if (bias) {
    bias.offset.value = 1;
    bias.connect(biasGain);
    biasGain.connect(amp.gain);
    bias.start();
  } else {
    // Fallback: keep a minimum gain via initial value
    amp.gain.value = 0.55;
  }
  lfo.start();

  effect.params = [
    slider("rate", 0.1, 12, 0.01, 4, (v) => `${v.toFixed(2)} Hz`),
    slider("depth", 0, 1, 0.01, 0.65, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "rate") {
      lfo.frequency.value = value;
    } else if (name === "depth") {
      lfoGain.gain.value = value * 0.5;
      biasGain.gain.value = 1 - lfoGain.gain.value;
    }
  };

  effect.input.connect(effect.dry);
  effect.input.connect(amp);
  amp.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createWahEffect(ctx = audioCtx) {
  const effect = createBaseEffect("wah", "Wah", "带通扫频（Auto-Wah）", ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 6;
  filter.frequency.value = 650;

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 1.2;
  lfoGain.gain.value = 900;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  effect.params = [
    slider("rate", 0.1, 6, 0.01, 1.2, (v) => `${v.toFixed(2)} Hz`),
    slider("base", 200, 1200, 1, 650, (v) => `${v.toFixed(0)} Hz`),
    slider("depth", 0, 1, 0.01, 0.75, percentLabel),
    slider("Q", 0.5, 18, 0.1, 6, (v) => v.toFixed(1)),
    slider("mix", 0, 1, 0.01, 0.8, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "rate") {
      lfo.frequency.value = value;
    } else if (name === "base") {
      filter.frequency.value = value;
    } else if (name === "depth") {
      const base = getParamValue(effect, "base");
      lfoGain.gain.value = base * 1.4 * value;
    } else if (name === "Q") {
      filter.Q.value = value;
    } else if (name === "mix") {
      effect.setWetDry(effect.enabled);
      return;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    effect.dry.gain.value = enabled ? 1 - mix : 1;
    effect.wet.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(effect.dry);
  effect.input.connect(filter);
  filter.connect(effect.wet);
  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createPhaserEffect(ctx = audioCtx) {
  const effect = createBaseEffect("phaser", "Phaser", "移相陷波扫动", ctx);
  const stages = Array.from({ length: 4 }, () => {
    const ap = ctx.createBiquadFilter();
    ap.type = "allpass";
    ap.frequency.value = 900;
    return ap;
  });
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.8;
  lfoGain.gain.value = 650;
  lfo.connect(lfoGain);
  stages.forEach((ap) => lfoGain.connect(ap.frequency));
  lfo.start();

  effect.params = [
    slider("rate", 0.1, 5, 0.01, 0.8, (v) => `${v.toFixed(2)} Hz`),
    slider("depth", 0, 1, 0.01, 0.7, percentLabel),
    slider("feedback", 0, 0.9, 0.01, 0.35, percentLabel),
    slider("mix", 0, 1, 0.01, 0.65, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "rate") {
      lfo.frequency.value = value;
    } else if (name === "depth") {
      lfoGain.gain.value = 120 + value * 1200;
    } else if (name === "feedback") {
      feedback.gain.value = value;
    } else if (name === "mix") {
      effect.setWetDry(effect.enabled);
      return;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    effect.dry.gain.value = enabled ? 1 - mix : 1;
    effect.wet.gain.value = enabled ? mix : 0;
  };

  // routing: in -> stage1 -> ... -> stageN -> wet
  effect.input.connect(effect.dry);
  effect.input.connect(stages[0]);
  for (let i = 0; i < stages.length - 1; i += 1) {
    stages[i].connect(stages[i + 1]);
  }
  stages[stages.length - 1].connect(effect.wet);
  stages[stages.length - 1].connect(feedback);
  feedback.connect(stages[0]);

  effect.dry.connect(effect.output);
  effect.wet.connect(effect.output);
  return effect;
}

function createFlangerEffect(ctx = audioCtx) {
  const effect = createBaseEffect("flanger", "Flanger", "短延时梳状扫频", ctx);
  const delay = ctx.createDelay(0.05);
  delay.delayTime.value = 0.006;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.35;
  const wetLevel = ctx.createGain();
  const dryLevel = ctx.createGain();
  wetLevel.gain.value = 0.55;
  dryLevel.gain.value = 0.45;

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.25;
  lfoGain.gain.value = 0.0025;
  lfo.connect(lfoGain);
  lfoGain.connect(delay.delayTime);
  lfo.start();

  effect.params = [
    slider("rate", 0.05, 2.5, 0.01, 0.25, (v) => `${v.toFixed(2)} Hz`),
    slider("depth", 0, 1, 0.01, 0.6, percentLabel),
    slider("feedback", 0, 0.9, 0.01, 0.35, percentLabel),
    slider("mix", 0, 1, 0.01, 0.55, percentLabel),
  ];

  effect.apply = (name, value) => {
    if (name === "rate") {
      lfo.frequency.value = value;
    } else if (name === "depth") {
      lfoGain.gain.value = 0.0004 + value * 0.004;
    } else if (name === "feedback") {
      feedback.gain.value = value;
    } else if (name === "mix") {
      wetLevel.gain.value = value;
      dryLevel.gain.value = 1 - value;
    }
  };

  effect.setWetDry = (enabled) => {
    const mix = getParamValue(effect, "mix");
    dryLevel.gain.value = enabled ? 1 - mix : 1;
    wetLevel.gain.value = enabled ? mix : 0;
  };

  effect.input.connect(dryLevel);
  effect.input.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetLevel);
  dryLevel.connect(effect.output);
  wetLevel.connect(effect.output);
  return effect;
}

async function startPlayback(loop) {
  stopPlayback();
  if (!loadedBuffer) loadedBuffer = await loadDemoBuffer();
  sourceNode = audioCtx.createBufferSource();
  sourceNode.buffer = loadedBuffer;
  sourceNode.loop = loop;
  connectSourceToChain();
  sourceNode.start();
  playbackState = loop ? "播放中（循环）" : "重播中";
  pauseBtn.querySelector(".btn-txt").textContent = "暂停";
  updateSourceInfo();
  sourceNode.onended = () => {
    if (!loop) {
      sourceNode = null;
      playbackState = "待机";
      updateSourceInfo();
      updateStatus("状态：重播结束");
    }
  };
  updateStatus(`${loop ? "状态：播放中（循环）" : "状态：重播中"} - ${loadedBufferLabel}`);
}

function stopPlayback() {
  if (sourceNode) {
    sourceNode.onended = null;
    sourceNode.stop();
    sourceNode.disconnect();
    sourceNode = null;
  }
  playbackState = "已停止";
  if (pauseBtn) {
    pauseBtn.querySelector(".btn-txt").textContent = "暂停";
  }
  updateSourceInfo();
}

async function loadDemoBuffer() {
  if (location.protocol === "file:") {
    updateStatus("状态：当前是 file:// 打开，自动读取本地 wav 可能被浏览器拦截，已使用内置 riff");
    updateLoadHint("检测到 file:// 打开页面。若要自动加载同目录 demo 文件，请使用本地静态服务器，或点击“选择 Demo”。");
    loadedBufferLabel = "内置合成 riff";
    loadedSourceOrigin = "builtin";
    const buffer = createSyntheticDemoBuffer(audioCtx, 6.0);
    loadedBuffer = buffer;
    updateSourceInfo();
    return buffer;
  }

  try {
    const res = await fetch(`./demo-guitar.wav?ts=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error("未找到 demo-guitar.wav");
    const arr = await res.arrayBuffer();
    loadedBufferLabel = "demo-guitar.wav";
    loadedSourceOrigin = "auto-demo";
    updateLoadHint("已从当前目录自动加载 `demo-guitar.wav`。");
    updateStatus("状态：已加载 demo-guitar.wav");
    const buffer = await audioCtx.decodeAudioData(arr);
    loadedBuffer = buffer;
    updateSourceInfo();
    return buffer;
  } catch (error) {
    loadedBufferLabel = "内置合成 riff";
    loadedSourceOrigin = "builtin";
    updateLoadHint("未能自动读取 `demo-guitar.wav`。请确认文件在与 `index.html` 同目录，或点击“选择 Demo”。");
    updateStatus(`状态：自动加载失败，使用内置 riff（${error.message}）`);
    const buffer = createSyntheticDemoBuffer(audioCtx, 6.0);
    loadedBuffer = buffer;
    updateSourceInfo();
    return buffer;
  }
}

function createSyntheticDemoBuffer(ctx, seconds) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const notes = [82.41, 110, 146.83, 164.81, 196, 220];

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const note = notes[Math.floor(t * 2) % notes.length];
    const localT = (t * 2) % 1;
    const env = Math.exp(-6 * localT);
    const base = Math.sin(2 * Math.PI * note * t);
    const harm = 0.4 * Math.sin(2 * Math.PI * note * 2 * t);
    data[i] = (base + harm) * env * 0.5;
  }
  return buffer;
}

function createImpulseResponse(ctx, duration, decay) {
  const rate = ctx.sampleRate;
  const length = rate * duration;
  const impulse = ctx.createBuffer(2, length, rate);
  for (let c = 0; c < 2; c++) {
    const channel = impulse.getChannelData(c);
    for (let i = 0; i < length; i++) {
      const n = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      channel[i] = n;
    }
  }
  return impulse;
}

function makeSoftClipCurve(amount) {
  const k = 1 + amount * 40;
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

function makeHardClipCurve(amount) {
  const intensity = 0.15 + amount * 0.8;
  const samples = 1024;
  const curve = new Float32Array(samples);
  for (let index = 0; index < samples; index += 1) {
    const x = (index * 2) / samples - 1;
    curve[index] = Math.max(-intensity, Math.min(intensity, x)) / intensity;
  }
  return curve;
}

function renderChain() {
  chainList.innerHTML = "";
  effects.forEach((effect, index) => {
    const pedal = document.createElement("article");
    pedal.className = "chain-item" + (selectedEffectId === effect.id ? " active" : "");
    pedal.draggable = true;
    pedal.style.setProperty("--pedal-color", effect.color);
    pedal.dataset.effectId = effect.id;
    pedal.dataset.effectType = effect.type;
    pedal.addEventListener("click", () => {
      selectedEffectId = effect.id;
      renderChain();
      renderParams();
    });
    pedal.addEventListener("dragstart", () => {
      draggedEffectId = effect.id;
      pedal.classList.add("dragging");
    });
    pedal.addEventListener("dragend", () => {
      draggedEffectId = null;
      renderChain();
    });
    pedal.addEventListener("dragover", (event) => {
      event.preventDefault();
      pedal.classList.add("drag-over");
    });
    pedal.addEventListener("dragleave", () => {
      pedal.classList.remove("drag-over");
    });
    pedal.addEventListener("drop", (event) => {
      event.preventDefault();
      pedal.classList.remove("drag-over");
      moveEffect(draggedEffectId, effect.id);
    });

    const top = document.createElement("div");
    top.className = "pedal-top";

    const order = document.createElement("div");
    order.className = "chain-index";
    order.innerHTML = `<div class="drag-handle"><span></span><span></span><span></span></div>${index + 1}`;

    const meta = document.createElement("div");
    meta.className = "chain-meta";
    meta.innerHTML = `<strong>${effect.name}</strong><span>${effect.subtitle}</span>`;

    const led = document.createElement("div");
    led.className = "led" + (effect.enabled ? " on" : "");

    top.appendChild(order);
    top.appendChild(meta);
    top.appendChild(led);

    const jacks = document.createElement("div");
    jacks.className = "pedal-jacks";
    const inputJack = document.createElement("div");
    inputJack.className = "jack-dot";
    inputJack.dataset.jack = "input";
    const outputJack = document.createElement("div");
    outputJack.className = "jack-dot";
    outputJack.dataset.jack = "output";
    jacks.appendChild(inputJack);
    jacks.appendChild(outputJack);

    const controls = document.createElement("div");
    controls.className = "pedal-controls";
    effect.params.forEach((param) => {
      controls.appendChild(createKnobCard(effect, param));
    });

    const preview = document.createElement("div");
    preview.className = "pedal-preview";
    preview.innerHTML = `<div class="preview-label"><span>Signal Preview</span><span>${effect.enabled ? "ON" : "BYP"}</span></div>`;
    const previewCanvas = document.createElement("canvas");
    previewCanvas.className = "preview-canvas";
    previewCanvas.width = 228;
    previewCanvas.height = 70;
    previewCanvas.dataset.effectPreview = effect.id;
    preview.appendChild(previewCanvas);

    const bypass = document.createElement("button");
    bypass.className = "bypass-btn" + (effect.enabled ? "" : " off");
    bypass.textContent = effect.enabled ? "Active" : "Bypass";
    bypass.addEventListener("click", (event) => {
      event.stopPropagation();
      effect.enabled = !effect.enabled;
      syncBypass(effect);
      renderChain();
      renderParams();
    });

    const footer = document.createElement("div");
    footer.className = "pedal-footer";
    footer.appendChild(jacks);
    const footswitch = document.createElement("div");
    footswitch.className = "footswitch";
    footer.appendChild(footswitch);
    const actions = document.createElement("div");
    actions.className = "pedal-actions";
    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "×";
    removeBtn.title = "移除模块";
    removeBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      removeEffect(effect.id);
    });
    actions.appendChild(removeBtn);
    actions.appendChild(bypass);
    footer.appendChild(actions);

    pedal.appendChild(top);
    pedal.appendChild(controls);
    pedal.appendChild(preview);
    pedal.appendChild(footer);
    chainList.appendChild(pedal);
  });
  drawChainCables();
  drawAllPedalPreviews();
}

function renderParams() {
  if (!paramsTitle || !selectedBadge || !paramsBody) return;
  const effect = effects.find((item) => item.id === selectedEffectId);
  paramsTitle.textContent = `${effect.name} 说明`;
  selectedBadge.textContent = effect.enabled ? "Pedal Engaged" : "Pedal Bypassed";
  paramsBody.innerHTML = "";
  paramsBody.style.setProperty("--pedal-color", effect.color);

  const summary = document.createElement("div");
  summary.className = "detail-card";
  summary.innerHTML = `<strong>${effect.subtitle}</strong><div class="detail-grid"><span>${effectDescription(effect.type)}</span></div>`;

  const order = document.createElement("div");
  order.className = "detail-card";
  order.innerHTML = `<strong>当前链路位置</strong><div class="detail-grid"><span>第 ${effects.findIndex((item) => item.id === effect.id) + 1} 块踏板</span><span>${effect.enabled ? "当前启用中，可直接在卡片上调旋钮。" : "当前为旁路状态，信号会直接通过。"}</span></div>`;

  const params = document.createElement("div");
  params.className = "detail-card";
  params.innerHTML = `<strong>当前参数</strong><div class="detail-grid">${effect.params.map((param) => `<span>${param.name}: ${formatDisplay(param, param.value)}</span>`).join("")}</div>`;

  paramsBody.appendChild(summary);
  paramsBody.appendChild(order);
  paramsBody.appendChild(params);
}

function startVisualizer() {
  const waveIn = document.getElementById("waveIn");
  const waveOut = document.getElementById("waveOut");
  const specIn = document.getElementById("specIn");
  const specOut = document.getElementById("specOut");
  const waveCompare = document.getElementById("waveCompare");
  const waveInCtx = waveIn.getContext("2d");
  const waveOutCtx = waveOut.getContext("2d");
  const specInCtx = specIn.getContext("2d");
  const specOutCtx = specOut.getContext("2d");
  const waveCompareCtx = waveCompare.getContext("2d");

  const waveInData = new Uint8Array(inputAnalyser.fftSize);
  const waveOutData = new Uint8Array(outputAnalyser.fftSize);
  const specInData = new Uint8Array(inputAnalyser.frequencyBinCount);
  const specOutData = new Uint8Array(outputAnalyser.frequencyBinCount);

  const draw = () => {
    inputAnalyser.getByteTimeDomainData(waveInData);
    outputAnalyser.getByteTimeDomainData(waveOutData);
    inputAnalyser.getByteFrequencyData(specInData);
    outputAnalyser.getByteFrequencyData(specOutData);

    drawWave(waveInCtx, waveIn, waveInData, "#6ea8fe");
    drawWave(waveOutCtx, waveOut, waveOutData, "#4cd18a");
    drawWaveCompare(waveCompareCtx, waveCompare, waveInData, waveOutData);
    drawSpectrum(specInCtx, specIn, specInData, "#ffc857");
    drawSpectrum(specOutCtx, specOut, specOutData, "#ff7f7f");
    updateMeter(specOutData);

    requestAnimationFrame(draw);
  };
  draw();
}

function drawWave(ctx, canvas, data, color) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const slice = canvas.width / data.length;
  for (let i = 0; i < data.length; i++) {
    const v = data[i] / 128.0;
    const y = (v * canvas.height) / 2;
    const x = i * slice;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawSpectrum(ctx, canvas, data, color) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const barWidth = canvas.width / data.length;
  ctx.fillStyle = color;
  for (let i = 0; i < data.length; i++) {
    const h = (data[i] / 255) * canvas.height;
    ctx.fillRect(i * barWidth, canvas.height - h, barWidth, h);
  }
}

function drawWaveCompare(ctx, canvas, inputData, outputData) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  for (let i = 1; i < 4; i += 1) {
    const y = (canvas.height / 4) * i;
    ctx.fillRect(0, y, canvas.width, 1);
  }
  drawWaveLine(ctx, canvas, inputData, "#6ea8fe", 1.2);
  drawWaveLine(ctx, canvas, outputData, "#4cd18a", 1.6);
}

function drawWaveLine(ctx, canvas, data, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  const slice = canvas.width / data.length;
  for (let index = 0; index < data.length; index += 1) {
    const v = data[index] / 128.0;
    const y = (v * canvas.height) / 2;
    const x = index * slice;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function updateStatus(text) {
  document.getElementById("status").textContent = text;
}

function setTextById(id, text) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
}

function applyUiLanguage(lang) {
  const dict = uiI18n[lang] || uiI18n.zh;
  currentLang = lang;
  localStorage.setItem("uiLang", lang);
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  setTextById("langToggleBtn", dict.langBtn);
  setTextById("heroTitle", dict.heroTitle);
  setTextById("toneManageTitle", dict.toneManageTitle);
  setTextById("presetGroupTitle", dict.presetGroupTitle);
  setTextById("presetSelectLabel", dict.presetSelectLabel);
  setTextById("toneDataGroupTitle", dict.toneDataGroupTitle);
  setTextById("toneDataNameLabel", dict.toneDataNameLabel);
  setTextById("exportPresetBtn", dict.exportToneData);
  setTextById("downloadSnapshotBtn", dict.downloadToneData);
  setTextById("importToneDataText", dict.importToneData);
  setTextById("playExportTitle", dict.playExportTitle);
  setTextById("playBtnText", dict.play);
  setTextById("replayBtnText", dict.replay);
  setTextById("stopBtnText", dict.stop);
  setTextById("replaceSourceBtnText", dict.replaceSource);
  setTextById("exportAudioBtnText", dict.exportAsset);
  setTextById("sourceInfoTitle", dict.sourceInfoTitle);
  setTextById("clearSourceBtn", dict.clearSource);
  setTextById("pedalboardSub", dict.pedalboardSub);
  setTextById("effectLibraryTitle", dict.effectLibraryTitle);
  setTextById("vizTitle", dict.vizTitle);
  setTextById("masterGainLabel", dict.masterGainLabel);
  setTextById("outputMeterLabel", dict.outputMeterLabel);
  setTextById("waveInTitle", dict.waveInTitle);
  setTextById("waveOutTitle", dict.waveOutTitle);
  setTextById("specInTitle", dict.specInTitle);
  setTextById("specOutTitle", dict.specOutTitle);
  setTextById("waveCompareTitle", dict.waveCompareTitle);
  setTextById("demoHintText", dict.demoHintText);

  const toneDataName = document.getElementById("toneDataName");
  if (toneDataName) toneDataName.placeholder = dict.toneDataNamePlaceholder;
  if (presetExportOutput) presetExportOutput.placeholder = dict.toneDataTextareaPlaceholder;

  const pauseText = document.getElementById("pauseBtnText");
  if (pauseText) {
    const isResumed = pauseText.textContent === uiI18n.zh.resume || pauseText.textContent === uiI18n.en.resume;
    pauseText.textContent = isResumed ? dict.resume : dict.pause;
  }
  updateSourceInfo();
  renderLibrary();
  renderParams();
}

function updateSourceInfo() {
  if (!sourceInfoBody) return;
  const dict = uiI18n[currentLang] || uiI18n.zh;
  const sourceTypeMap = {
    "manual-file": dict.sourceOriginManual,
    "auto-demo": dict.sourceOriginAutoDemo,
    builtin: dict.sourceOriginBuiltin,
  };
  const sourceType = sourceTypeMap[loadedSourceOrigin] || dict.sourceInfoUnknownOrigin;
  const durationText = loadedBuffer ? `${loadedBuffer.duration.toFixed(2)} s` : "—";
  const sampleRateText = loadedBuffer ? `${loadedBuffer.sampleRate} Hz` : "—";
  const channelsText = loadedBuffer ? `${loadedBuffer.numberOfChannels}` : "—";
  const playbackMap = {
    "待机": dict.playbackIdle,
    "已暂停": dict.playbackPaused,
    "播放中（循环）": dict.playbackPlayingLoop,
    "重播中": dict.playbackReplay,
    "已停止": dict.playbackStopped,
  };
  const playbackText = playbackMap[playbackState] || playbackState;
  sourceInfoBody.textContent = [
    `${dict.sourceInfoName}：${loadedBufferLabel || dict.sourceInfoNoSource}`,
    `${dict.sourceInfoOrigin}：${sourceType}`,
    `${dict.sourceInfoDuration}：${durationText}`,
    `${dict.sourceInfoSampleRate}：${sampleRateText}`,
    `${dict.sourceInfoChannels}：${channelsText}`,
    `${dict.sourceInfoPlayback}：${playbackText}`,
  ].join("\n");
}

async function loadBufferFromFile(file) {
  try {
    const allowedMimeTypes = [
      "audio/wav",
      "audio/x-wav",
      "audio/wave",
      "audio/vnd.wave",
      "audio/mpeg",
      "audio/mp3",
      "audio/mp4",
      "audio/x-m4a",
      "audio/aac",
      "audio/ogg",
    ];
    const isAllowedType = allowedMimeTypes.includes(file.type);
    const isAllowedExt = /\.(wav|mp3|m4a|ogg)$/i.test(file.name);
    if (!isAllowedType && !isAllowedExt) {
      updateStatus("状态：仅支持 WAV / MP3 / M4A / OGG 音频文件");
      return;
    }
    const maxBytes = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
    if (file.size > maxBytes) {
      updateStatus(`状态：文件过大，限制为 ${MAX_UPLOAD_SIZE_MB} MB 以内`);
      return;
    }
    const arrayBuffer = await file.arrayBuffer();
    loadedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    loadedBufferLabel = file.name;
    loadedSourceOrigin = "manual-file";
    updateLoadHint(`已手动加载文件 \`${file.name}\`。`);
    updateStatus(`状态：已手动加载 ${file.name}`);
    updateSourceInfo();
    if (sourceNode) {
      await startPlayback(true);
    }
  } catch (_error) {
    updateStatus("状态：手动加载失败，请确认文件是可解码的 wav");
  }
}

async function resetToBuiltinRiff() {
  stopPlayback();
  loadedBuffer = createSyntheticDemoBuffer(audioCtx, 6.0);
  loadedBufferLabel = "内置合成 riff";
  loadedSourceOrigin = "builtin";
  playbackState = "待机";
  updateLoadHint("已切换为内置合成 riff。若要使用外部音源，可点击“替换音源”。");
  updateSourceInfo();
  updateStatus("状态：已清除外部音源，当前使用内置 riff");
  if (demoFileInput) {
    demoFileInput.value = "";
  }
}

function createKnobCard(effect, param) {
  const card = document.createElement("div");
  card.className = "knob-card";
  card.style.setProperty("--pedal-color", effect.color);

  const label = document.createElement("div");
  label.className = "knob-label";
  label.textContent = param.name;

  const knob = document.createElement("div");
  knob.className = "knob";

  const indicator = document.createElement("div");
  indicator.className = "knob-indicator";
  knob.appendChild(indicator);

  const value = document.createElement("div");
  value.className = "knob-value";

  const scale = document.createElement("div");
  scale.className = "knob-scale";
  scale.innerHTML = `<span>${formatDisplay(param, param.min)}</span><span>${formatDisplay(param, param.max)}</span>`;

  const updateVisual = () => {
    const ratio = valueToRatio(param.value, param.min, param.max);
    const angle = -135 + ratio * 270;
    indicator.style.transform = `rotate(${angle}deg)`;
    value.textContent = formatDisplay(param, param.value);
  };

  const commit = (nextValue) => {
    param.value = clamp(roundToStep(nextValue, param.step), param.min, param.max);
    effect.apply(param.name, param.value);
    syncBypass(effect);
    updatePedalPreview(effect.id);
    if (selectedEffectId === effect.id) {
      renderParams();
    }
    updateVisual();
  };

  knob.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    knob.setPointerCapture(event.pointerId);
    const startY = event.clientY;
    const startValue = param.value;

    const onMove = (moveEvent) => {
      const delta = (startY - moveEvent.clientY) * (param.max - param.min) / 180;
      commit(startValue + delta);
    };

    const onEnd = () => {
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onEnd);
      knob.removeEventListener("pointercancel", onEnd);
    };

    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onEnd);
    knob.addEventListener("pointercancel", onEnd);
  });

  card.appendChild(label);
  card.appendChild(knob);
  card.appendChild(value);
  card.appendChild(scale);
  updateVisual();
  return card;
}

function syncBypass(effect) {
  effect.setWetDry(effect.enabled);
}

function getParamValue(effect, name) {
  return effect.params.find((param) => param.name === name).value;
}

function formatDisplay(param, value) {
  return param.display(value);
}

function valueToRatio(value, min, max) {
  return (value - min) / (max - min);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundToStep(value, step) {
  return Math.round(value / step) * step;
}

function percentLabel(value) {
  return `${Math.round(value * 100)}%`;
}

function updateMeter(specData) {
  let peak = 0;
  for (let index = 0; index < specData.length; index += 1) {
    peak = Math.max(peak, specData[index]);
  }
  outputMeterFill.style.width = `${(peak / 255) * 100}%`;
  updateClipGuard(peak);
}

function collectGainRiskDb() {
  let gainDb = 0;
  effects.forEach((effect) => {
    if (!effect.enabled) return;
    if (effect.type === "cleanboost") {
      gainDb += getParamValue(effect, "gainDb");
    } else if (effect.type === "eq") {
      gainDb += getParamValue(effect, "level");
    }
  });
  const masterDb = 20 * Math.log10(Math.max(0.0001, masterGain.gain.value));
  return gainDb + masterDb;
}

function updateClipGuard(peak) {
  if (!clipGuardHint) return;
  const riskDb = collectGainRiskDb();
  let level = "safe";
  let text = "Clip Guard：正常（留有动态余量）";

  if (peak >= 245 || riskDb >= 10) {
    level = "danger";
    text = "Clip Guard：高风险（接近削波）- 建议降低 Clean Boost / EQ Level / 主音量";
  } else if (peak >= 220 || riskDb >= 6) {
    level = "warn";
    text = "Clip Guard：注意（电平偏高）- 可适当回调增益以避免爆音";
  }

  const stateKey = `${level}|${text}`;
  if (stateKey === lastClipGuardState) return;
  lastClipGuardState = stateKey;
  clipGuardHint.textContent = text;
  clipGuardHint.dataset.level = level;
}

function rebuildAudioGraph() {
  effects.forEach((effect) => {
    effect.output.disconnect();
  });
  for (let index = 0; index < effects.length - 1; index += 1) {
    effects[index].output.connect(effects[index + 1].input);
  }
  effects[effects.length - 1].output.connect(outputAnalyser);
  if (sourceNode) {
    connectSourceToChain();
  }
}

function connectSourceToChain() {
  sourceNode.disconnect();
  sourceNode.connect(inputAnalyser);
  sourceNode.connect(effects[0].input);
}

function moveEffect(fromId, toId) {
  if (!fromId || fromId === toId) return;
  const fromIndex = effects.findIndex((effect) => effect.id === fromId);
  const toIndex = effects.findIndex((effect) => effect.id === toId);
  if (fromIndex < 0 || toIndex < 0) return;
  const [moved] = effects.splice(fromIndex, 1);
  effects.splice(toIndex, 0, moved);
  rebuildAudioGraph();
  renderChain();
  presetSelect.value = "custom";
  updateStatus(`状态：已调整链路顺序，当前首个踏板为 ${effects[0].name}`);
}

function addEffect(type) {
  selectedLibraryType = type;
  const effect = createEffectInstance(type);
  effect.params.forEach((param) => effect.apply(param.name, param.value));
  syncBypass(effect);
  effects.push(effect);
  selectedEffectId = effect.id;
  rebuildAudioGraph();
  renderLibrary();
  renderChain();
  renderParams();
  presetSelect.value = "custom";
  updateStatus(`状态：已添加 ${effect.name} 模块`);
}

function removeEffect(effectId) {
  if (effects.length === 1) {
    updateStatus("状态：至少保留一个效果器模块");
    return;
  }
  const index = effects.findIndex((effect) => effect.id === effectId);
  if (index < 0) return;
  const [removed] = effects.splice(index, 1);
  removed.input.disconnect();
  removed.output.disconnect();
  if (selectedEffectId === effectId) {
    selectedEffectId = effects[Math.max(0, index - 1)].id;
  }
  rebuildAudioGraph();
  renderChain();
  renderParams();
  presetSelect.value = "custom";
  updateStatus(`状态：已移除 ${removed.name} 模块`);
}

function pedalColor(id) {
  const colors = {
    cleanboost: "#eab308",
    eq: "#14b8a6",
    compressor: "#38bdf8",
    overdrive: "#f59e0b",
    distortion: "#ef4444",
    chorus: "#8b5cf6",
    delay: "#22c55e",
    reverb: "#06b6d4",
    tremolo: "#f472b6",
    wah: "#facc15",
    phaser: "#a3e635",
    flanger: "#fb7185",
  };
  return colors[id] || "#6ea8fe";
}

function renderLibrary() {
  effectLibrary.innerHTML = "";
  effectTypes.forEach((type) => {
    const button = document.createElement("button");
    button.className = "library-btn" + (selectedLibraryType === type ? " active" : "");
    button.dataset.addEffect = type;
    button.innerHTML = `<strong class="lib-name">${effectLabel(type)}</strong><span class="lib-desc">${effectDescription(type)}</span><span class="lib-icon ${type}">${effectIcon(type)}</span>`;
    effectLibrary.appendChild(button);
  });
}

function applyPreset(name) {
  if (name === "custom" || !presets[name]) {
    updateStatus("状态：已切换到自定义链路");
    return;
  }

  const preset = presets[name];
  resetEffectsToOrder(preset.order);

  effects.forEach((effect) => {
    effect.enabled = preset.enabled[effect.type] ?? effect.enabled;
    const config = preset.params[effect.type];
    if (config) {
      Object.entries(config).forEach(([paramName, value]) => {
        const param = effect.params.find((item) => item.name === paramName);
        if (!param) return;
        param.value = value;
        effect.apply(param.name, param.value);
      });
    }
    syncBypass(effect);
  });

  renderChain();
  renderParams();
  updateStatus(`状态：已加载预设 ${presetLabel(name)}`);
}

function reorderEffects(order) {
  const ordered = order
    .map((id) => effects.find((effect) => effect.id === id))
    .filter(Boolean);

  effects.splice(0, effects.length, ...ordered);
  rebuildAudioGraph();
}

function resetEffectsToOrder(order) {
  effects.splice(0, effects.length, ...order.map((type) => createEffectInstance(type)));
  effects.forEach((effect) => {
    effect.params.forEach((param) => effect.apply(param.name, param.value));
    syncBypass(effect);
  });
  selectedEffectId = effects[0].id;
  rebuildAudioGraph();
}

function presetLabel(name) {
  const labels = {
    blues: "Blues Drive",
    rock: "Rock Stack",
    ambient: "Ambient Wash",
    shoegaze: "Shoegaze Wall",
    funk: "Funk Wah",
    surf: "Surf Trem",
    space: "Space Phaser",
    jet: "Jet Flange",
  };
  return labels[name] || "Custom";
}

function updateLoadHint(text) {
  if (typeof text === "string") {
    loadHint.textContent = text;
    return;
  }

  loadHint.textContent = location.protocol === "file:"
    ? "当前直接打开的是本地 HTML 文件。浏览器通常不会允许页面自动 fetch 同目录音频，请优先点击“选择 Demo”，或启动本地静态服务器。"
    : "如果自动加载失败，请确认 `demo-guitar.wav` 与 `index.html` 在同一目录。";
}

function drawChainCables() {
  const board = chainCables.parentElement;
  const boardRect = board.getBoundingClientRect();
  const width = Math.max(chainList.scrollWidth + 24, boardRect.width);
  const height = boardRect.height;
  chainCables.setAttribute("viewBox", `0 0 ${width} ${height}`);
  chainCables.style.width = `${width}px`;
  chainCables.style.height = `${height}px`;
  chainCables.innerHTML = "";
  const scrollLeft = board.scrollLeft;

  const rows = [...chainList.querySelectorAll(".chain-item")];
  for (let index = 0; index < rows.length - 1; index += 1) {
    const currentOut = rows[index].querySelector('[data-jack="output"]').getBoundingClientRect();
    const nextIn = rows[index + 1].querySelector('[data-jack="input"]').getBoundingClientRect();
    const x1 = currentOut.left + currentOut.width / 2 - boardRect.left + scrollLeft;
    const y1 = currentOut.top + currentOut.height / 2 - boardRect.top;
    const x2 = nextIn.left + nextIn.width / 2 - boardRect.left + scrollLeft;
    const y2 = nextIn.top + nextIn.height / 2 - boardRect.top;
    const cx1 = x1 + 42;
    const cy1 = y1;
    const cx2 = x2 - 42;
    const cy2 = y2;

    const shadow = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shadow.setAttribute("d", `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`);
    shadow.setAttribute("fill", "none");
    shadow.setAttribute("stroke", "rgba(0, 0, 0, 0.35)");
    shadow.setAttribute("stroke-width", "8");
    shadow.setAttribute("stroke-linecap", "round");
    chainCables.appendChild(shadow);

    const cable = document.createElementNS("http://www.w3.org/2000/svg", "path");
    cable.setAttribute("d", `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`);
    cable.setAttribute("fill", "none");
    cable.setAttribute("stroke", "#9ab4ff");
    cable.setAttribute("stroke-width", "4");
    cable.setAttribute("stroke-linecap", "round");
    cable.setAttribute("opacity", "0.92");
    chainCables.appendChild(cable);
  }
}

function exportCurrentSnapshot() {
  const toneName = getToneDataName();
  return {
    toneName,
    source: loadedBufferLabel,
    order: effects.map((effect) => effect.id),
    types: effects.map((effect) => effect.type),
    enabled: Object.fromEntries(effects.map((effect) => [effect.id, effect.enabled])),
    params: Object.fromEntries(
      effects.map((effect) => [
        effect.id,
        Object.fromEntries(effect.params.map((param) => [param.name, param.value])),
      ]),
    ),
  };
}

function getToneDataName() {
  if (!toneDataNameInput) return "未命名音色";
  const value = toneDataNameInput.value.trim();
  return value || "未命名音色";
}

function sanitizeFileName(name) {
  return String(name)
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "untitled-tone";
}

function stripJsonExtension(name) {
  return String(name).replace(/\.json$/i, "").trim();
}

function applySnapshot(snapshot) {
  const types = normalizeSnapshotTypes(snapshot);
  if (!types.length) {
    throw new Error("快照中没有可用的效果器类型");
  }

  effects.splice(0, effects.length, ...types.map((type) => createEffectInstance(type)));
  effects.forEach((effect) => {
    effect.params.forEach((param) => effect.apply(param.name, param.value));
    syncBypass(effect);
  });

  const legacyOrder = Array.isArray(snapshot.order) ? snapshot.order : [];
  const enabledMap = snapshot.enabled || {};
  const paramsMap = snapshot.params || {};

  effects.forEach((effect, index) => {
    const legacyKey = typeof legacyOrder[index] === "string" ? legacyOrder[index] : null;
    const enabled = pickByKeys(enabledMap, [legacyKey, effect.id, effect.type]);
    if (typeof enabled === "boolean") {
      effect.enabled = enabled;
    }

    const params = pickByKeys(paramsMap, [legacyKey, effect.id, effect.type]);
    if (params && typeof params === "object") {
      Object.entries(params).forEach(([name, value]) => {
        const param = effect.params.find((item) => item.name === name);
        if (!param || typeof value !== "number") return;
        param.value = value;
        effect.apply(param.name, param.value);
      });
    }
    syncBypass(effect);
  });

  selectedEffectId = effects[0].id;
  rebuildAudioGraph();
  renderChain();
  renderParams();
  presetSelect.value = "custom";
}

function normalizeSnapshotTypes(snapshot) {
  if (Array.isArray(snapshot.types)) {
    return snapshot.types.filter((type) => effectTypes.includes(type));
  }
  if (Array.isArray(snapshot.order)) {
    return snapshot.order
      .map((item) => {
        if (typeof item !== "string") return null;
        if (effectTypes.includes(item)) return item;
        const [prefix] = item.split("-");
        return effectTypes.includes(prefix) ? prefix : null;
      })
      .filter(Boolean);
  }
  return [];
}

function pickByKeys(map, keys) {
  for (const key of keys) {
    if (!key) continue;
    if (Object.prototype.hasOwnProperty.call(map, key)) {
      return map[key];
    }
  }
  return undefined;
}

function buildSnapshotSummary(snapshot) {
  const types = normalizeSnapshotTypes(snapshot);
  const counts = {};
  types.forEach((type) => {
    counts[type] = (counts[type] || 0) + 1;
  });

  const chainText = types.length
    ? types.map((type) => effectLabel(type)).join(" -> ")
    : "无可识别模块";
  const countText = Object.entries(counts)
    .map(([type, count]) => `${effectLabel(type)} x${count}`)
    .join("，");

  const enabledCount = snapshot.enabled && typeof snapshot.enabled === "object"
    ? Object.values(snapshot.enabled).filter((value) => value === true).length
    : 0;
  const toneName = typeof snapshot.toneName === "string" && snapshot.toneName.trim()
    ? snapshot.toneName.trim()
    : "未命名音色";

  return [
    `音色名称：${toneName}`,
    `模块总数：${types.length}`,
    `模块分布：${countText || "无"}`,
    `链路顺序：${chainText}`,
    `启用模块数（音色数据记录）：${enabledCount}`,
  ].join("\n");
}

function drawAllPedalPreviews() {
  effects.forEach((effect) => updatePedalPreview(effect.id));
}

function updatePedalPreview(effectId) {
  const canvas = chainList.querySelector(`[data-effect-preview="${effectId}"]`);
  const effect = effects.find((item) => item.id === effectId);
  if (!canvas || !effect) return;
  const ctx = canvas.getContext("2d");
  drawPedalPreview(ctx, canvas, effect);
}

function drawPedalPreview(ctx, canvas, effect) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let i = 1; i < 4; i += 1) {
    ctx.fillRect(0, (canvas.height / 4) * i, canvas.width, 1);
  }

  drawInputReference(ctx, canvas);

  if (!effect.enabled) {
    drawPreviewLine(ctx, canvas, effect.color, 0.4, 1);
    return;
  }

  if (effect.type === "cleanboost") {
    drawPreviewLine(ctx, canvas, effect.color, 0.8, 1.25);
  } else if (effect.type === "eq") {
    drawEqPreview(
      ctx,
      canvas,
      effect.color,
      getParamValue(effect, "low"),
      getParamValue(effect, "mid"),
      getParamValue(effect, "high"),
    );
  } else if (effect.type === "compressor") {
    drawPreviewLine(ctx, canvas, effect.color, 0.55, 0.65);
  } else if (effect.type === "overdrive") {
    drawClippedPreview(ctx, canvas, effect.color, getParamValue(effect, "drive"), false);
  } else if (effect.type === "distortion") {
    drawClippedPreview(ctx, canvas, effect.color, getParamValue(effect, "gain"), true);
  } else if (effect.type === "chorus") {
    drawChorusPreview(ctx, canvas, effect.color, getParamValue(effect, "depth"));
  } else if (effect.type === "delay") {
    drawDelayPreview(ctx, canvas, effect.color, getParamValue(effect, "feedback"));
  } else if (effect.type === "reverb") {
    drawReverbPreview(ctx, canvas, effect.color, getParamValue(effect, "mix"));
  } else if (effect.type === "tremolo") {
    drawTremoloPreview(ctx, canvas, effect.color, getParamValue(effect, "depth"));
  } else if (effect.type === "wah") {
    drawWahPreview(ctx, canvas, effect.color, getParamValue(effect, "depth"));
  } else if (effect.type === "phaser") {
    drawPhaserPreview(ctx, canvas, effect.color, getParamValue(effect, "depth"));
  } else if (effect.type === "flanger") {
    drawFlangerPreview(ctx, canvas, effect.color, getParamValue(effect, "depth"));
  }
}

function drawEqPreview(ctx, canvas, color, low, mid, high) {
  const lowNorm = clamp(low / 15, -1, 1);
  const midNorm = clamp(mid / 15, -1, 1);
  const highNorm = clamp(high / 15, -1, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const lowShape = Math.exp(-((t - 0.18) ** 2) / 0.045);
    const midShape = Math.exp(-((t - 0.5) ** 2) / 0.024);
    const highShape = Math.exp(-((t - 0.82) ** 2) / 0.045);
    const gainShape = lowShape * lowNorm * 10 + midShape * midNorm * 12 + highShape * highNorm * 10;
    const y = canvas.height / 2 - gainShape;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawTremoloPreview(ctx, canvas, color, depth) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const amp = 0.35 + depth * 0.55 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2));
    const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * 16 * amp;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawWahPreview(ctx, canvas, color, depth) {
  // Show a sweeping "resonant peak" as moving arc.
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const sweep = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2));
    const y = canvas.height * (0.25 + (1 - depth) * 0.1) + sweep * canvas.height * 0.45;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawPhaserPreview(ctx, canvas, color, depth) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const notch = Math.sin(t * Math.PI * 2) * depth * 0.5;
    const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * 10 + notch * 10;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawFlangerPreview(ctx, canvas, color, depth) {
  // Similar to delay preview but tighter spacing to imply comb filtering.
  for (let i = 0; i < 5; i += 1) {
    const alpha = 0.8 - i * 0.12;
    ctx.strokeStyle = hexToRgba(color, Math.max(0.2, alpha));
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 1) {
      const t = (x - i * (10 + depth * 6)) / canvas.width;
      const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * 10 * Math.max(0.35, alpha);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawInputReference(ctx, canvas) {
  ctx.strokeStyle = "rgba(195, 208, 235, 0.42)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * 12;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawPreviewLine(ctx, canvas, color, amplitude, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * amplitude * 18;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawClippedPreview(ctx, canvas, color, amount, hard) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const clip = hard ? 10 + amount * 2 : 13 - amount * 4;
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const raw = Math.sin(t * Math.PI * 4) * 18;
    const y = canvas.height / 2 + Math.max(-clip, Math.min(clip, raw));
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawChorusPreview(ctx, canvas, color, depth) {
  drawPreviewLine(ctx, canvas, "rgba(255,255,255,0.28)", 0.35, 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const mod = Math.sin(t * Math.PI * 2) * depth * 8;
    const y = canvas.height / 2 + Math.sin(t * Math.PI * 4 + mod * 0.08) * 14;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawDelayPreview(ctx, canvas, color, feedback) {
  for (let i = 0; i < 4; i += 1) {
    const alpha = 0.95 - i * (0.18 + (1 - feedback) * 0.12);
    ctx.strokeStyle = hexToRgba(color, Math.max(alpha, 0.18));
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 1) {
      const t = (x - i * 24) / canvas.width;
      const y = canvas.height / 2 + Math.sin(t * Math.PI * 4) * 12 * Math.max(0.3, alpha);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawReverbPreview(ctx, canvas, color, mix) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 1) {
    const t = x / canvas.width;
    const decay = Math.exp(-t * (3.5 - mix * 2));
    const noise = Math.sin(t * 40) * 3 + Math.sin(t * 90) * 1.5;
    const y = canvas.height / 2 + noise * decay * (0.8 + mix);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function hexToRgba(hex, alpha) {
  const normalized = hex.replace("#", "");
  const value = normalized.length === 3
    ? normalized.split("").map((char) => char + char).join("")
    : normalized;
  const int = Number.parseInt(value, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function effectDescription(id) {
  const descriptionsByLang = {
    zh: {
      cleanboost: "Clean Boost 以纯增益提升电平，尽量不改色，适合放在链路末端补偿音量损失。",
      eq: "EQ 通过低/中/高三段增益塑形频谱，并用输出电平做整体补偿。",
      compressor: "压缩器会收紧动态范围，让弱音更明显、延音更稳定，适合作为信号链前端打底。",
      overdrive: "过载通过软削波增加谐波，保留更多拨弦细节，适合蓝调和经典摇滚的暖音色。",
      distortion: "失真使用更强烈的削波与更高增益，让波形更接近方形，声音更厚更激进。",
      chorus: "合唱会复制一份略微延迟并调制的信号，让单音听起来更宽更漂浮。",
      delay: "延迟将原始信号按时间重复回放，适合制造节奏感和空间层次。",
      reverb: "混响模拟空间反射，能给声音增加空气感、尾音和氛围。",
      tremolo: "颤音通过音量周期性起伏制造律动感，时域包络变化最直观。",
      wah: "哇音（自动哇）通过带通中心频率扫动突出不同频段，频谱峰会移动。",
      phaser: "移相用全通滤波叠加产生移动陷波，听感像“刷”过一样。",
      flanger: "镶边是更短延时+反馈的调制效果，产生强烈的梳状扫频。",
    },
    en: {
      cleanboost: "Clean Boost raises level with minimal coloration, ideal for end-of-chain loudness compensation.",
      eq: "EQ shapes tone with low/mid/high bands and includes output level compensation.",
      compressor: "Compressor tightens dynamic range, brings up softer notes, and smooths sustain at the chain front.",
      overdrive: "Overdrive adds harmonics via soft clipping while preserving picking detail for warm blues/rock tones.",
      distortion: "Distortion applies stronger clipping and gain for thicker, more aggressive square-like waveforms.",
      chorus: "Chorus blends a lightly delayed and modulated copy to make single notes wider and more spacious.",
      delay: "Delay repeats the original signal over time to create rhythmic echoes and spatial depth.",
      reverb: "Reverb simulates room reflections, adding air, tail, and ambience to the sound.",
      tremolo: "Tremolo modulates volume periodically to create pulsing rhythm and obvious envelope movement.",
      wah: "Auto-Wah sweeps a band-pass center frequency to emphasize moving frequency bands.",
      phaser: "Phaser combines all-pass stages to create moving notches with a sweeping character.",
      flanger: "Flanger uses very short modulated delay plus feedback to produce strong comb-filter sweeps.",
    },
  };
  const lang = currentLang === "en" ? "en" : "zh";
  return descriptionsByLang[lang][id] || (lang === "en"
    ? "This effect changes waveform and spectrum characteristics."
    : "该效果器会改变原始波形与频谱特征。");
}

function effectLabel(type) {
  const labels = {
    cleanboost: "Clean Boost",
    eq: "EQ",
    compressor: "Compressor",
    overdrive: "Overdrive",
    distortion: "Distortion",
    chorus: "Chorus",
    delay: "Delay",
    reverb: "Reverb",
    tremolo: "Tremolo",
    wah: "Wah",
    phaser: "Phaser",
    flanger: "Flanger",
  };
  return labels[type] || type;
}

function effectIcon(type) {
  const icons = {
    cleanboost: "BST",
    eq: "EQ",
    compressor: "CMP",
    overdrive: "DRV",
    distortion: "DST",
    chorus: "CHR",
    delay: "DLY",
    reverb: "RVB",
    tremolo: "TRM",
    wah: "WAH",
    phaser: "PHZ",
    flanger: "FLG",
  };
  return icons[type] || "FX";
}

async function exportProcessedAudio() {
  try {
    exportAudioBtn.disabled = true;
    updateStatus("状态：正在离线渲染导出音频...");
    if (!loadedBuffer) {
      loadedBuffer = await loadDemoBuffer();
    }

    const channels = Math.max(1, loadedBuffer.numberOfChannels || 1);
    const sampleRate = loadedBuffer.sampleRate || audioCtx.sampleRate;
    const length = loadedBuffer.length;
    const offlineCtx = new OfflineAudioContext(channels, length, sampleRate);

    const offlineEffects = effects.map((liveEffect) => {
      const effect = createEffectByType(liveEffect.type, offlineCtx);
      effect.type = liveEffect.type;
      effect.id = liveEffect.id;
      effect.enabled = liveEffect.enabled;
      liveEffect.params.forEach((liveParam) => {
        const param = effect.params.find((item) => item.name === liveParam.name);
        if (!param) return;
        param.value = liveParam.value;
        effect.apply(param.name, param.value);
      });
      syncBypass(effect);
      return effect;
    });

    for (let index = 0; index < offlineEffects.length - 1; index += 1) {
      offlineEffects[index].output.connect(offlineEffects[index + 1].input);
    }
    offlineEffects[offlineEffects.length - 1].output.connect(offlineCtx.destination);

    const source = offlineCtx.createBufferSource();
    source.buffer = loadedBuffer;
    source.connect(offlineEffects[0].input);
    source.start(0);

    const renderedBuffer = await offlineCtx.startRendering();
    const wavBlob = audioBufferToWavBlob(renderedBuffer);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    triggerBlobDownload(wavBlob, `processed-${stamp}.wav`);
    updateStatus("状态：导出完成，已下载 WAV 文件");
  } catch (error) {
    updateStatus(`状态：导出失败（${error.message}）`);
  } finally {
    exportAudioBtn.disabled = false;
  }
}

function audioBufferToWavBlob(buffer) {
  const wavArrayBuffer = encodeWav(buffer);
  return new Blob([wavArrayBuffer], { type: "audio/wav" });
}

function encodeWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numSamples = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const totalSize = 44 + dataSize;

  const arrayBuffer = new ArrayBuffer(totalSize);
  const view = new DataView(arrayBuffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let channel = 0; channel < numChannels; channel += 1) {
    channels.push(buffer.getChannelData(channel));
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    for (let channel = 0; channel < numChannels; channel += 1) {
      const sample = clamp(channels[channel][i], -1, 1);
      const int16 = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, int16, true);
      offset += bytesPerSample;
    }
  }

  return arrayBuffer;
}

function writeAscii(view, offset, text) {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
