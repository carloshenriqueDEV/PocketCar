import test from 'node:test';
import assert from 'node:assert/strict';
import { GameAudio } from '../src/core/Audio.js';

class FakeContext {
  constructor() {
    this.currentTime = 0;
    this.destination = {};
    this.sources = [];
    this.state = 'suspended';
  }
  createGain() {
    return { gain: { value: 0, setTargetAtTime(value) { this.value = value; } }, connect: () => {} };
  }
  createBufferSource() {
    const source = {
      playbackRate: { setTargetAtTime(value) { this.value = value; } },
      connect: (gain) => gain,
      start() { this.started = true; },
      stop() { this.stopped = true; }
    };
    this.sources.push(source);
    return source;
  }
  decodeAudioData(bytes) { return Promise.resolve(bytes); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
}

test('race audio selects tracks, follows speed, pauses, stops and respects volume', async () => {
  const oldWindow = globalThis.window;
  const oldFetch = globalThis.fetch;
  const requests = [];
  globalThis.window = { AudioContext: FakeContext };
  globalThis.fetch = async (url) => {
    requests.push(url);
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
  };
  try {
    const audio = new GameAudio(0.25);
    await audio.start(0);
    assert.ok(requests.some((url) => url.endsWith('urban.mp3')));
    assert.equal(audio.sources.length, 2);
    assert.ok(audio.sources.every((source) => source.loop && source.started));
    audio.updateEngine(1);
    assert.equal(audio.engine.playbackRate.value, 1.3);
    audio.setVolume(0);
    assert.equal(audio.master.gain.value, 0);
    await audio.pause();
    assert.equal(audio.context.state, 'suspended');
    await audio.resume();
    assert.equal(audio.context.state, 'running');
    const previousSources = [...audio.sources];
    await audio.start(1);
    assert.ok(previousSources.every((source) => source.stopped));
    assert.ok(requests.some((url) => url.endsWith('desert.mp3')));
    await audio.start(2);
    assert.ok(requests.some((url) => url.endsWith('night.mp3')));
    await audio.stop();
    assert.equal(audio.sources.length, 0);
    assert.equal(audio.context.state, 'suspended');
  } finally {
    globalThis.window = oldWindow;
    globalThis.fetch = oldFetch;
  }
});

test('stopping while audio loads prevents old loops from starting', async () => {
  const oldWindow = globalThis.window;
  const oldFetch = globalThis.fetch;
  const pending = [];
  globalThis.window = { AudioContext: FakeContext };
  globalThis.fetch = () => new Promise((resolve) => { pending.push(resolve); });
  try {
    const audio = new GameAudio(0.25);
    const start = audio.start(0);
    await audio.stop();
    for (const resolve of pending) resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
    await start;
    assert.equal(audio.sources.length, 0);
  } finally {
    globalThis.window = oldWindow;
    globalThis.fetch = oldFetch;
  }
});
