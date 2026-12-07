# Neural voice files (Piper in the browser)

Used by `games/_tools/voicepack.js` for the launcher's «🧠 Нейроголос».

| File | Source | License |
|---|---|---|
| `ort.wasm.min.js`, `ort-wasm-simd.wasm` | npm `onnxruntime-web@1.18.0` (Microsoft) | MIT |
| `piper_phonemize.js/.wasm/.data` | npm `@diffusionstudio/piper-wasm@1.0.0` (piper-phonemize + espeak-ng, built for WebAssembly) | piper-phonemize MIT, espeak-ng GPL-3.0; sources: https://github.com/rhasspy/piper-phonemize, https://github.com/espeak-ng/espeak-ng |

Voice models are not stored here. They are downloaded once by the streamer's browser from
`https://huggingface.co/rhasspy/piper-voices` (v1.0.0) and kept in the browser cache `ss-piper-v1`.
