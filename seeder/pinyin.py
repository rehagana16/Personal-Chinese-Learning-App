"""Finite Mandarin spelling rules and attested pinyin prerequisite graphs.

Graph finals describe phonetic families; voice tokens follow Piper's orthographic
splitter (https://github.com/OHF-Voice/piper1-gpl/blob/main/src/piper/phonemize_chinese.py).
The audio stage must check these tokens against its pinned model inventory.
"""

from dataclasses import dataclass
import re
import unicodedata

from seeder.models import SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph, SourceData
from seeder.romanize import numbered_pinyin


INITIALS = tuple('b p m f d t n l g k h j q x zh ch sh r z c s'.split())
# Legal displayed finals by phonetic initial, not a Cartesian product.
SPELLINGS = {
    'b': 'a o ai ei ao an en ang eng i ie iao ian in ing u',
    'p': 'a o ai ei ao ou an en ang eng i ie iao ian in ing u',
    'm': 'a o e ai ei ao ou an en ang eng i ie iao iu ian in ing u',
    'f': 'a o ei ou an en ang eng u',
    'd': 'a e ai ei ao ou an en ang eng ong i ia ie iao iu ian ing u uo ui uan un',
    't': 'a e ai ei ao ou an ang eng ong i ie iao ian ing u uo ui uan un',
    'n': 'a e ai ei ao ou an en ang eng ong i ie iao iu ian in iang ing u uo uan un v ve',
    'l': 'a o e ai ei ao ou an ang eng ong i ia ie iao iu ian in iang ing u uo uan un v ve',
    'g': 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang',
    'k': 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang',
    'h': 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang',
    'j': 'i ia ie iao iu ian in iang ing iong u ue uan un',
    'q': 'i ia ie iao iu ian in iang ing iong u ue uan un',
    'x': 'i ia ie iao iu ian in iang ing iong u ue uan un',
    'zh': 'a e ai ei ao ou an en ang eng ong i u ua uo uai ui uan un uang',
    'ch': 'a e ai ao ou an en ang eng ong i u ua uo uai ui uan un uang',
    'sh': 'a e ai ei ao ou an en ang eng i u ua uo uai ui uan un uang',
    'r': 'e ao ou an en ang eng ong i u uo ui uan un',
    'z': 'a e ai ei ao ou an en ang eng ong i u uo ui uan un',
    'c': 'a e ai ao ou an en ang eng ong i u uo ui uan un',
    's': 'a e ai ao ou an en ang eng ong i u uo ui uan un',
}
ZERO_FINALS = {s: s for s in 'a o e ai ei ao ou an en ang eng er'.split()}
# Attested interjection yo has an exceptional io final; Piper voices y + o.
ZERO_FINALS['yo'] = 'io'
ZERO_FINALS.update(dict(zip(
    'yi ya ye yao you yan yin yang ying yong yu yue yuan yun wu wa wo wai wei wan wen wang weng'.split(),
    'i ia ie iao iu ian in iang ing iong v ve van vn u ua uo uai ui uan un uang ueng'.split(),
)))
UMLAUT_FINALS = {'u': 'v', 'ue': 've', 'uan': 'van', 'un': 'vn'}


@dataclass(frozen=True)
class PinyinParts:
    initial: str
    final: str
    tone: str
    voice_initial: str
    voice_final: str

    @property
    def voice_tokens(self) -> tuple[str, str, str]:
        return self.voice_initial, self.voice_final, self.tone


def split_pinyin(numbered: str) -> PinyinParts:
    """Split one standard ASCII numbered spelling; reject unsupported syllables."""
    match = re.fullmatch(r'([a-z]+)([1-5])', numbered)
    if match is None:
        raise ValueError(f'Malformed numbered pinyin: {numbered!r}')
    base, tone = match.groups()
    if base in ZERO_FINALS:
        voice_initial = base[0] if base[0] in 'yw' else 'Ø'
        voice_final = base[1:] if voice_initial != 'Ø' else base
        return PinyinParts('zero', ZERO_FINALS[base], tone, voice_initial, voice_final)
    if base in ('m', 'n', 'ng'):
        raise ValueError(f'Unsupported syllabic nasal {numbered!r}: no supported final')
    initial = next((i for i in sorted(INITIALS, key=len, reverse=True) if base.startswith(i)), '')
    final = base[len(initial):]
    if not initial or final not in SPELLINGS[initial].split():
        raise ValueError(f'Nonstandard pinyin combination: {numbered!r}')
    graph_final = UMLAUT_FINALS.get(final, final) if initial in ('j', 'q', 'x') else final
    return PinyinParts(initial, graph_final, tone, initial, final)


def render_tone(numbered: str) -> str:
    """Render standard tone placement, including contracted iu/ui and umlauts."""
    parts = split_pinyin(numbered)
    base = numbered[:-1].replace('v', 'ü')
    if parts.tone == '5':
        return base
    if 'a' in base:
        index = base.index('a')
    elif 'e' in base:
        index = base.index('e')
    elif 'ou' in base:
        index = base.index('o')
    else:
        index = max(i for i, letter in enumerate(base) if letter in 'iouü')
    mark = ('\u0304', '\u0301', '\u030c', '\u0300')[int(parts.tone) - 1]
    return unicodedata.normalize('NFC', base[:index + 1] + mark + base[index + 1:])


def build_pinyin(source: SourceData, used: frozenset[str] | None = None) -> SeedGraph:
    """Emit only attested tone variants, with stable IDs and source diagnostics."""
    finals = set(ZERO_FINALS.values())
    for initial, spellings in SPELLINGS.items():
        finals.update(UMLAUT_FINALS.get(f, f) if initial in ('j', 'q', 'x') else f for f in spellings.split())
    atoms = [SeedAtom(f'initial:{i}', 'initial', 'pinyin', 'Ø' if i == 'zero' else i,
                      'Zero initial' if i == 'zero' else i) for i in (*INITIALS, 'zero')]
    atoms.extend(SeedAtom(f'final:{f}', 'final', 'pinyin', f.replace('v', 'ü'), f.replace('v', 'ü')) for f in sorted(finals))
    atoms.extend(SeedAtom(f'tone:{t}', 'tone', 'pinyin', str(t), 'Neutral tone' if t == 5 else f'Tone {t}') for t in range(1, 6))
    readings: dict[str, PinyinParts] = {}
    diagnostics: list[str] = []
    structured: list[SeedDiagnostic] = []
    for character, record in sorted(source.dictionary.items()):
        for reading in sorted(set(record.pinyin)):
            try:
                numbered = numbered_pinyin(reading)
                parts = split_pinyin(numbered)
                normalized = unicodedata.normalize('NFC', reading.lower().replace('u:', 'ü'))
                if render_tone(numbered) != normalized:
                    raise ValueError(f'Nonstandard tone marks in {reading!r}; expected {render_tone(numbered)!r}')
                readings[numbered] = parts
            except ValueError as error:
                message = f'Pinyin for {character!r}, reading {reading!r}: {error}'
                diagnostics.append(message)
                structured.append(SeedDiagnostic('unsupported-pinyin', (), character, message))
    if used is not None:
        for numbered in sorted(used - set(readings)):
            try:
                readings[numbered] = split_pinyin(numbered)
            except ValueError as error:
                raise SeedContentError(f'Unsupported character reading {numbered}: {error}') from error
        readings = {numbered: parts for numbered, parts in readings.items() if numbered in used}
        roots = {f'{kind}:{value}' for parts in readings.values()
                 for kind, value in (('initial', parts.initial), ('final', parts.final), ('tone', parts.tone))}
        atoms = [atom for atom in atoms if atom.id in roots]
    edges: list[SeedEdge] = []
    for numbered, parts in sorted(readings.items()):
        atom_id = f'syllable:{numbered}'
        form = render_tone(numbered)
        atoms.append(SeedAtom(atom_id, 'syllable', 'pinyin', form, form, pinyin=numbered))
        for slot, (kind, value) in enumerate((('initial', parts.initial), ('final', parts.final), ('tone', parts.tone))):
            edges.append(SeedEdge(atom_id, f'{kind}:{value}', slot, kind, ('hear',)))
    return SeedGraph(tuple(atoms), tuple(edges), tuple(diagnostics), tuple(structured))
