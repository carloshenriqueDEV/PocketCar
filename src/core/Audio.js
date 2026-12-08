const engineUrl = new URL('../assets/audio/engine.wav', import.meta.url).href;
const musicUrls = [
  new URL('../assets/audio/urban.mp3', import.meta.url).href,
  new URL('../assets/audio/desert.mp3', import.meta.url).href,
  new URL('../assets/audio/night.mp3', import.meta.url).href
];

export class GameAudio {
  constructor(volume) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('Áudio não suportado neste navegador.');
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = volume;
    this.master.connect(this.context.destination);
    this.buffers = new Map();
    this.sources = [];
    this.generation = 0;
  }

  setVolume(volume) {
    this.master.gain.setTargetAtTime(volume, this.context.currentTime, 0.05);
  }

  async load(url) {
    if (!this.buffers.has(url)) {
      const request = fetch(url).then((response) => {
        if (!response.ok) throw new Error(`Não foi possível carregar o áudio: ${response.status}`);
        return response.arrayBuffer();
      }).then((bytes) => this.context.decodeAudioData(bytes));
      this.buffers.set(url, request);
      request.catch(() => this.buffers.delete(url));
    }
    return this.buffers.get(url);
  }

  async start(trackIndex) {
    const musicUrl = musicUrls[trackIndex];
    if (!musicUrl) throw new Error('Trilha sonora não encontrada.');
    const generation = ++this.generation;
    this.stopSources();
    const resumed = this.context.resume();
    const [engine, music] = await Promise.all([this.load(engineUrl), this.load(musicUrl), resumed]);
    if (generation !== this.generation) return;
    const addLoop = (buffer, volume) => {
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = volume;
      source.connect(gain).connect(this.master);
      source.start();
      this.sources.push(source);
      return source;
    };
    this.engine = addLoop(engine, 0.08);
    addLoop(music, 0.22);
    this.updateEngine(0);
  }

  updateEngine(speed) {
    if (!this.engine) return;
    const normalized = Math.max(0, Math.min(1, speed));
    this.engine.playbackRate.setTargetAtTime(0.65 + normalized * 0.65, this.context.currentTime, 0.1);
  }

  pause() {
    return this.context.suspend();
  }

  resume() {
    return this.context.resume();
  }

  stopSources() {
    for (const source of this.sources) source.stop();
    this.sources = [];
    this.engine = null;
  }

  stop() {
    this.generation++;
    this.stopSources();
    return this.context.suspend();
  }
}
