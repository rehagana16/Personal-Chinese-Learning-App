"""Fetch the pinned Piper files into a persistent, verified cache."""

import hashlib
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from seeder.audio import CONFIG_SHA256, VOICE_SHA256


_BASE = ('https://huggingface.co/rhasspy/piper-voices/resolve/'
         'c10ece1aade47bb51c153c893d14e5bf8e5b7117/'
         'zh/zh_CN/chaowen/medium/')
_NAME = 'zh_CN-chaowen-medium.onnx'


def _valid(path: Path, expected: str) -> bool:
    if not path.is_file():
        return False
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest() == expected


def _ensure_file(path: Path, expected: str) -> None:
    if _valid(path, expected):
        return
    with NamedTemporaryFile(dir=path.parent, prefix='.voice-', delete=False) as temporary:
        temp_path = Path(temporary.name)
    try:
        with temp_path.open('wb') as temporary:
            with urlopen(_BASE + path.name, timeout=120) as source:
                while chunk := source.read(1024 * 1024):
                    temporary.write(chunk)
            temporary.flush()
            os.fsync(temporary.fileno())
        if not _valid(temp_path, expected):
            raise ValueError(f'Pinned voice SHA-256 mismatch: {path.name}')
        os.replace(temp_path, path)
    finally:
        temp_path.unlink(missing_ok=True)


def ensure_voice(directory: Path) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    voice_path = directory / _NAME
    _ensure_file(voice_path, VOICE_SHA256)
    _ensure_file(directory / f'{_NAME}.json', CONFIG_SHA256)
    return voice_path
