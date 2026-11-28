"""Render the local HSK dialogue clips from pinned Kokoro assets."""

import argparse
import json
from hashlib import file_digest
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from kokoro_onnx import Kokoro
from misaki.zh import ZHG2P
from scipy.io.wavfile import write

RECORDINGS = Path(__file__).resolve().parents[1] / 'apps/api/src/media/recordings'


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path)
    parser.add_argument('voices', type=Path)
    parser.add_argument('output', type=Path)
    scripts = json.loads((RECORDINGS / 'dialogue.json').read_text(encoding='utf-8'))
    parser.add_argument('--chapter', choices=tuple(scripts), default='introductions')
    parser.add_argument('--vocabulary', action='store_true', help='Render just the isolated words for this chapter')
    args = parser.parse_args()
    for path, expected in (
        (args.model, '11751c087b4bbeed031e2b687b11dda698bd27ba0509472f960b57f835a999f7'),
        (args.voices, '14cb6186c99e4f6016871405f62046c5df863ae27465cbdc4ee08be7dd703acd'),
    ):
        with path.open('rb') as source:
            if file_digest(source, 'sha256').hexdigest() != expected:
                parser.error(f'Unexpected model checksum: {path}')
    voice = Kokoro(str(args.model), str(args.voices))
    phonemize = ZHG2P(version='1.1')
    args.output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as directory:
        wav = Path(directory) / 'clip.wav'
        script_lines = scripts[args.chapter]
        clips = [(index, speaker, script) for index, (speaker, script) in enumerate(script_lines, 1)]
        if args.vocabulary:
            manifest = RECORDINGS / 'vocabulary.json'
            words = json.loads(manifest.read_text(encoding='utf-8'))[args.chapter]
            clips = [(int(word['id']), 'zf_001', word['text']) for word in words]
        for index, speaker, script in clips:
            phonemes, _ = phonemize(script)
            if not phonemes or '❓' in phonemes:
                raise ValueError(f'Unresolved Mandarin phonemes on line {index}')
            samples, rate = voice.create(phonemes, voice=speaker, lang='cmn', is_phonemes=True)
            write(wav, rate, samples)
            subprocess.run([
                'ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', str(wav), '-map_metadata', '-1',
                '-ar', '22050', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k',
                str(args.output / f'{args.chapter}-{index:02}.mp3'),
            ], check=True)


if __name__ == '__main__':
    main()
