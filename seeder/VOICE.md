# Pinned Mandarin reference voice

The seeder uses `piper-tts[zh]==1.8.0` and the single-speaker `zh_CN-chaowen-medium` voice at [Piper voices commit `c10ece1aade47bb51c153c893d14e5bf8e5b7117`](https://huggingface.co/rhasspy/piper-voices/tree/c10ece1aade47bb51c153c893d14e5bf8e5b7117/zh/zh_CN/chaowen/medium).
Download the [ONNX model](https://huggingface.co/rhasspy/piper-voices/resolve/c10ece1aade47bb51c153c893d14e5bf8e5b7117/zh/zh_CN/chaowen/medium/zh_CN-chaowen-medium.onnx) and [JSON config](https://huggingface.co/rhasspy/piper-voices/resolve/c10ece1aade47bb51c153c893d14e5bf8e5b7117/zh/zh_CN/chaowen/medium/zh_CN-chaowen-medium.onnx.json) together; the first Compose download belongs in the persistent `voice-cache` volume.
`render_audio` verifies both files before loading the model or publishing audio.

| File | SHA-256 |
| --- | --- |
| `zh_CN-chaowen-medium.onnx` | `820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746` |
| `zh_CN-chaowen-medium.onnx.json` | `a6bb2caafa0645642f13cbf7e2f6fbbb16fded66e51109fc26d622f6472fa16f` |

The [Chaowen model card](https://huggingface.co/rhasspy/piper-voices/resolve/c10ece1aade47bb51c153c893d14e5bf8e5b7117/zh/zh_CN/chaowen/medium/MODEL_CARD) states 22,050 Hz medium quality, a [CC0 Chaowen voice dataset](https://github.com/OHF-Voice/voice-datasets), and fine-tuning from the Xiao Ya medium voice.
The [Xiao Ya model card](https://huggingface.co/rhasspy/piper-voices/commit/1f265c6bbb3612a8581fc384c91b23fe0b5a0297) identifies its BZNSYP training data as non-commercial-use.
Chaowen's CC0 dataset label does not remove this inherited fine-tuning provenance or grant unrestricted rights to the resulting weights or MP3s.
The current Piper runtime is [GPL-3.0-or-later](https://github.com/OHF-Voice/piper1-gpl/blob/main/setup.py).
Keep model weights and generated clips out of Git and review their use before redistribution.

For the pinned corpus, render numbered syllables through Piper's pinyin phoneme-ID API using explicit initial, final, and tone tokens; ordinary text synthesis of `xiang3` or `xiǎng` does not enforce the desired reading.
Do not call Piper's Chinese text phonemizer from the seeder: it tries to fetch an additional unpinned `g2pW` model at runtime; the phoneme-ID path needs no such download.
Character clips reuse the selected syllable reading, and initial/final/tone roots reuse the lexically first attested syllable that contains them.
Published clip basenames include the full pinned ONNX SHA-256, so a decodable file from another voice cannot be reused as this model's clip.
MP3s are published only after FFmpeg conversion and decode verification.
For the First Numbers readings `yi1`, `er4`, and `san1`, the API serves [sourced native recordings](../apps/api/src/media/recordings/README.md) for the matching Chaowen basenames.
The original identifiers and database audio mappings also serve existing sessions.

Local representative checks on 2026-09-27 produced six decodable 22,050 Hz mono MP3s for `ma1` through `ma5` and selected `le5` for polyphonic `了`.
They lasted about 0.5-0.6 seconds each; an autocorrelation probe found `ma1` roughly level, `ma3` lower, and `ma4` falling.
The probe found `ma2` mostly flat-to-falling, so automated metadata and F0 checks do not establish that every tone is a good teaching exemplar; a Mandarin-speaking reviewer should listen before relying on bulk audio for pronunciation feedback.
Further raw-model probes confirmed the exact Piper IDs `[1, 6, 27, 65, 0, 2]` for `m`/`a`/`2`, matching Piper's Chinese phoneme-ID path.
Three fresh `ma2` outputs without punctuation fell by roughly 14-36 Hz; appending a full stop or space made `ma2` mostly flat, while `ni2` still usually fell and `xiang2` sometimes rose.
Lower synthesis noise, zero noise, and faster or slower speech did not reliably make `ma2` rise.
For this plan, the representative clip was accepted as a playable reference with this measured caveat, and the full 1,235-clip corpus was rendered on 2026-09-27.
All files decoded successfully, but individual tone contours across the corpus have not been validated.
