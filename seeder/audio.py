"""Render checked Mandarin reference clips with the pinned local Piper voice."""

from array import array
import hashlib
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import wave

from seeder.models import AudioManifest, ContentManifest, SeedContentError
from seeder.pinyin import split_pinyin


VOICE_SHA256 = '820d64ac16048fbcf38dd0823d37fab5f5e0c2bd71b01ca5a50f553fac19e746'
CONFIG_SHA256 = 'a6bb2caafa0645642f13cbf7e2f6fbbb16fded66e51109fc26d622f6472fa16f'


def _check_hash(path: Path, expected: str) -> None:
    try:
        with path.open('rb') as stream:
            actual = hashlib.file_digest(stream, 'sha256').hexdigest()
    except FileNotFoundError as error:
        raise ValueError(f'Missing pinned voice file: {path}') from error
    if actual != expected:
        raise ValueError(f'Pinned voice SHA-256 mismatch: {path}')


def _load_voice(voice_path: Path):
    from piper.voice import PiperVoice

    return PiperVoice.load(voice_path, config_path=voice_path.with_suffix('.onnx.json'),
                           download_dir=voice_path.parent)


def _write_wav(path: Path, samples, sample_rate: int) -> None:
    pcm = array('h', (int(max(-1.0, min(1.0, float(value))) * 32767)
                      for value in samples))
    if not pcm:
        raise ValueError('Piper returned empty audio')
    if os.sys.byteorder != 'little':
        pcm.byteswap()
    with wave.open(str(path), 'wb') as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(sample_rate)
        output.writeframes(pcm.tobytes())


def _convert_wav_to_mp3(wav_path: Path, mp3_path: Path) -> None:
    subprocess.run(('ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
                    '-i', str(wav_path), '-codec:a', 'libmp3lame', '-q:a', '4',
                    str(mp3_path)), check=True, capture_output=True, timeout=60)


def _valid_mp3(path: Path) -> bool:
    if not path.is_file() or path.stat().st_size < 64:
        return False
    result = subprocess.run(('ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error',
                             '-xerror', '-i', str(path), '-f', 'null', '-'),
                            check=False, capture_output=True, timeout=60)
    return result.returncode == 0


def _syllable_clips(manifest: ContentManifest) -> dict[str, str]:
    readings = {}
    for atom in manifest.atoms:
        if atom.kind != 'syllable':
            continue
        if atom.pinyin is None or atom.id != f'syllable:{atom.pinyin}':
            raise SeedContentError(f'Invalid syllable reading for {atom.id}')
        split_pinyin(atom.pinyin)
        readings[atom.id] = atom.pinyin
    return dict(sorted(readings.items()))


def _audio_basename(reading: str) -> str:
    # split_pinyin already enforces ASCII lower-case spelling and a tone digit.
    split_pinyin(reading)
    # A valid clip from another model must never satisfy this voice's cache hit.
    return f'syllable_{reading}_{VOICE_SHA256}'


def render_audio(manifest: ContentManifest, voice_path: Path,
                 output_dir: Path) -> AudioManifest:
    """Publish MP3s atomically, reusing verified clips of the pinned voice."""

    voice_path = Path(voice_path)
    output_dir = Path(output_dir)
    config_path = voice_path.with_suffix('.onnx.json')
    _check_hash(voice_path, VOICE_SHA256)
    _check_hash(config_path, CONFIG_SHA256)
    voice = _load_voice(voice_path)
    readings = _syllable_clips(manifest)
    inventory = voice.config.phoneme_id_map
    tokens_by_reading = {}
    for reading in readings.values():
        tokens = split_pinyin(reading).voice_tokens
        missing = [token for token in tokens if token not in inventory]
        if missing:
            raise SeedContentError(f'Voice lacks {missing!r} for {reading}')
        tokens_by_reading[reading] = tokens

    # Keep references to one file per distinct reading. Lexical ordering picks
    # a stable attested exemplar for every initial, final, and tone root.
    basenames = {atom_id: _audio_basename(reading)
                 for atom_id, reading in readings.items()}
    for atom in manifest.atoms:
        if atom.kind == 'character' and atom.pinyin is not None:
            syllable_id = f'syllable:{atom.pinyin}'
            if syllable_id not in readings:
                raise SeedContentError(f'No syllable clip for {atom.id}: {atom.pinyin}')
            basenames[atom.id] = basenames[syllable_id]
    roots = {atom.id for atom in manifest.atoms if atom.kind in ('initial', 'final', 'tone')}
    for edge in sorted(manifest.edges, key=lambda item: (item.parent_id, item.slot_index)):
        if edge.parent_id in readings and edge.child_id in roots:
            basenames.setdefault(edge.child_id, basenames[edge.parent_id])
    audio_manifest = AudioManifest(dict(sorted(basenames.items())))

    output_dir.mkdir(parents=True, exist_ok=True)
    for atom_id, reading in readings.items():
        final_path = output_dir / f'{basenames[atom_id]}.mp3'
        if _valid_mp3(final_path):
            continue
        with TemporaryDirectory(prefix='.audio-', dir=output_dir) as temp_dir:
            wav_path = Path(temp_dir) / 'clip.wav'
            mp3_path = Path(temp_dir) / 'clip.mp3'
            ids = voice.phonemes_to_ids(list(tokens_by_reading[reading]))
            samples = voice.phoneme_ids_to_audio(ids)
            _write_wav(wav_path, samples, voice.config.sample_rate)
            _convert_wav_to_mp3(wav_path, mp3_path)
            if not _valid_mp3(mp3_path):
                raise ValueError(f'FFmpeg produced invalid MP3 for {reading}')
            os.replace(mp3_path, final_path)
    return audio_manifest
