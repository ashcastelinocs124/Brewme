class PCMWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = [];
    this._target = 1600; // ~100ms @16kHz
  }
  process(inputs) {
    const ch = inputs[0]?.[0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      // Decimate 48k -> 16k (drop 2 of every 3 samples). Crude but adequate for voice.
      if (i % 3 !== 0) continue;
      const s = Math.max(-1, Math.min(1, ch[i]));
      this._buffer.push(s < 0 ? s * 0x8000 : s * 0x7fff);
    }
    if (this._buffer.length >= this._target) {
      const out = new Int16Array(this._buffer);
      this.port.postMessage(out.buffer, [out.buffer]);
      this._buffer = [];
    }
    return true;
  }
}
registerProcessor("pcm-worklet", PCMWorklet);
