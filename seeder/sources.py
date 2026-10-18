"""Load and validate the pinned HSK, Make Me a Hanzi, and CC-CEDICT sources."""

import hashlib
import json
import math
import re
import zipfile
from pathlib import Path

from seeder.models import CedictEntry, DictionaryRecord, GlossOverride, GraphicsRecord, SourceData


SOURCE_HASHES = {
    'dictionary.txt': '744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203',
    'graphics.txt': 'a28c478b5178e98f67f510b2d52fde08a69dc664654ef43498253b9b764d46ee',
    'cedict.zip': '4f605f38a3d0c5fcdd2b980d3c799e37eee0150e7846d0cf09a8c412f1dcbd73',
    'cnchar-stroke-order-jian.json': '412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc',
    'cnchar-stroke-table.json': '3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f',
}
OVERRIDE_FILES = ('stroke-name-overrides.tsv', 'gloss-overrides.tsv')
HSK_HASH = '9c9a4492ede75b6a23ed9fc580cd4a715aba7a6a36cbe95526880fb27ee163e8'
HSK_COUNTS = {1: 246, 2: 125, 3: 284}
CEDICT_LINE = re.compile(r'^([^ ]+) ([^ ]+) \[([^]]+)\] /(.+)/$')


def _verify_hashes(vendor_dir: Path) -> dict[str, str]:
    verified = {}
    for name, expected in SOURCE_HASHES.items():
        actual = hashlib.sha256((vendor_dir / name).read_bytes()).hexdigest()
        if actual != expected:
            raise ValueError(f'SHA-256 mismatch for {name}: {actual} != {expected}')
        verified[name] = actual
    return verified


def _hsk_rows(path: Path) -> tuple[tuple[str, ...], dict[str, int]]:
    ordered: list[str] = []
    levels: dict[str, int] = {}
    counts = {level: 0 for level in HSK_COUNTS}
    for line_number, line in enumerate(path.read_text(encoding='utf-8-sig').splitlines(), 1):
        parts = line.split('\t')
        if len(parts) != 2 or parts[0] not in ('1', '2', '3') or len(parts[1]) != 1:
            raise ValueError(f'Malformed HSK entry at line {line_number}')
        level, character = int(parts[0]), parts[1]
        if character in levels:
            raise ValueError(f'Duplicate HSK character {character!r} at line {line_number}')
        if ordered and level < levels[ordered[-1]]:
            raise ValueError(f'HSK level order reversed at line {line_number}')
        ordered.append(character)
        levels[character] = level
        counts[level] += 1
    if counts != HSK_COUNTS:
        raise ValueError(f'HSK counts do not match syllabus: {counts}')
    return tuple(ordered), levels


def _json_records(path: Path, kind: str) -> dict[str, DictionaryRecord | GraphicsRecord]:
    records: dict[str, DictionaryRecord | GraphicsRecord] = {}
    with path.open(encoding='utf-8') as source:
        for line_number, line in enumerate(source, 1):
            try:
                item = json.loads(line)
                if not isinstance(item, dict):
                    raise ValueError('record is not an object')
                character = item['character']
                if not isinstance(character, str) or len(character) != 1:
                    raise ValueError('character must be one Unicode code point')
                if character in records:
                    raise ValueError('duplicate character')
                if kind == 'dictionary':
                    decomposition = item['decomposition']
                    pinyin = item['pinyin']
                    matches = item['matches']
                    definition = item.get('definition')
                    radical = item.get('radical')
                    if not isinstance(decomposition, str) or not isinstance(pinyin, list) or not all(isinstance(x, str) for x in pinyin):
                        raise ValueError('invalid dictionary fields')
                    if not isinstance(matches, list) or not all(x is None or (isinstance(x, list) and all(type(i) is int for i in x)) for x in matches):
                        raise ValueError('invalid matches')
                    if definition is not None and not isinstance(definition, str):
                        raise ValueError('invalid definition')
                    if radical is not None and not isinstance(radical, str):
                        raise ValueError('invalid radical')
                    records[character] = DictionaryRecord(character, decomposition, tuple(pinyin), definition, radical, tuple(None if x is None else tuple(x) for x in matches))
                else:
                    strokes = item['strokes']
                    medians = item['medians']
                    if not isinstance(strokes, list) or not strokes or not all(isinstance(x, str) and x for x in strokes):
                        raise ValueError('invalid strokes')
                    if not isinstance(medians, list) or len(medians) != len(strokes):
                        raise ValueError('invalid medians')
                    if not all(isinstance(median, list) and median and all(isinstance(point, list) and len(point) == 2 and all(type(coordinate) in (int, float) and math.isfinite(coordinate) for coordinate in point) for point in median) for median in medians):
                        raise ValueError('invalid median points')
                    records[character] = GraphicsRecord(character, tuple(strokes), tuple(tuple((x, y) for x, y in median) for median in medians))
            except (ValueError, TypeError, KeyError, json.JSONDecodeError) as error:
                raise ValueError(f'Malformed {kind} record at line {line_number}: {error}') from error
    return records


def _definitions(path: Path) -> dict[str, tuple[CedictEntry, ...]]:
    definitions: dict[str, list[CedictEntry]] = {}
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        if names != ['cedict_ts.u8']:
            raise ValueError(f'Malformed CC-CEDICT ZIP members: {names}')
        lines = archive.read(names[0]).decode('utf-8-sig').splitlines()
    for line_number, line in enumerate(lines, 1):
        if not line or line.startswith('#'):
            continue
        match = CEDICT_LINE.fullmatch(line)
        if match is None:
            raise ValueError(f'Malformed CC-CEDICT record at line {line_number}')
        traditional, simplified, pinyin, glosses = match.groups()
        entry = CedictEntry(pinyin, tuple(glosses.split('/')))
        if len(simplified) == 1:
            definitions.setdefault(simplified, []).append(entry)
        if len(traditional) == 1 and traditional != simplified:
            definitions.setdefault(traditional, []).append(entry)
    return {character: tuple(entries) for character, entries in definitions.items()}


def _stroke_table(path: Path) -> dict[str, tuple[str, str]]:
    raw = json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(raw, dict) or not raw:
        raise ValueError('Malformed cnchar stroke table')
    table = {}
    for letter, item in raw.items():
        if (not re.fullmatch(r'[a-z]', letter) or not isinstance(item, dict)
                or not all(isinstance(item.get(key), str) and item[key] for key in ('shape', 'name'))):
            raise ValueError(f'Malformed cnchar stroke table entry {letter!r}')
        table[letter] = (item['shape'], item['name'])
    return table


def _stroke_orders(path: Path, letters: set[str]) -> dict[str, str]:
    raw = json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(raw, dict) or not raw:
        raise ValueError('Malformed cnchar stroke orders')
    for character, sequence in raw.items():
        if (not isinstance(character, str) or len(character) != 1 or not isinstance(sequence, str)
                or not sequence or any(letter not in letters for letter in sequence)):
            raise ValueError(f'Malformed cnchar stroke order for {character!r}')
    return dict(raw)


def _rows(path: Path, columns: int) -> list[list[str]]:
    rows = []
    for line_number, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if not line or line.startswith('#'):
            continue
        parts = line.split('\t')
        if len(parts) != columns or any(not part or part != part.strip() for part in parts):
            raise ValueError(f'Malformed {path.name} row at line {line_number}')
        rows.append(parts)
    return rows


def _stroke_overrides(path: Path, letters: set[str]) -> dict[str, str]:
    overrides: dict[str, str] = {}
    for form, sequence, _reason in _rows(path, 3):
        if len(form) != 1 or form in overrides or any(letter not in letters for letter in sequence):
            raise ValueError(f'Malformed stroke-name override for {form!r}')
        overrides[form] = sequence
    return overrides


def _gloss_overrides(path: Path) -> dict[str, GlossOverride]:
    overrides: dict[str, GlossOverride] = {}
    for character, reading, gloss, reason in _rows(path, 4):
        if (len(character) != 1 or character in overrides
                or (reading != '-' and not re.fullmatch(r'[a-z]+[1-5]', reading))
                or (reading == '-' and gloss == '-')):
            raise ValueError(f'Malformed gloss override for {character!r}')
        overrides[character] = GlossOverride(None if reading == '-' else reading,
                                             None if gloss == '-' else gloss, reason)
    return overrides


def load_sources(vendor_dir: Path, hsk_path: Path) -> SourceData:
    """Return validated source records with syllabus order and levels intact."""

    characters, levels = _hsk_rows(hsk_path)
    actual_hsk_hash = hashlib.sha256(hsk_path.read_bytes()).hexdigest()
    if actual_hsk_hash != HSK_HASH:
        raise ValueError(f'SHA-256 mismatch for HSK character list: {actual_hsk_hash} != {HSK_HASH}')
    source_hashes = _verify_hashes(vendor_dir)
    source_hashes[hsk_path.name] = actual_hsk_hash
    dictionary = _json_records(vendor_dir / 'dictionary.txt', 'dictionary')
    graphics = _json_records(vendor_dir / 'graphics.txt', 'graphics')
    definitions = _definitions(vendor_dir / 'cedict.zip')
    table = _stroke_table(vendor_dir / 'cnchar-stroke-table.json')
    orders = _stroke_orders(vendor_dir / 'cnchar-stroke-order-jian.json', set(table))
    data_dir = hsk_path.parent
    for name in OVERRIDE_FILES:
        source_hashes[name] = hashlib.sha256((data_dir / name).read_bytes()).hexdigest()
    return SourceData(characters, levels, dictionary, graphics, definitions, source_hashes,
                      orders, table, _stroke_overrides(data_dir / 'stroke-name-overrides.tsv', set(table)),
                      _gloss_overrides(data_dir / 'gloss-overrides.tsv'))
