"""Typed, I/O-free records shared by the curriculum seed pipeline."""

from dataclasses import dataclass, field
from pathlib import PurePath, PureWindowsPath
import re


class SeedContentError(ValueError):
    """Required curriculum content cannot be represented safely."""


@dataclass(frozen=True)
class DictionaryRecord:
    character: str
    decomposition: str
    pinyin: tuple[str, ...]
    definition: str | None
    radical: str | None
    matches: tuple[tuple[int, ...] | None, ...]


@dataclass(frozen=True)
class GraphicsRecord:
    character: str
    strokes: tuple[str, ...]
    medians: tuple[tuple[tuple[int | float, int | float], ...], ...]


@dataclass(frozen=True)
class CedictEntry:
    pinyin: str
    glosses: tuple[str, ...]


@dataclass(frozen=True)
class GlossOverride:
    reading: str | None
    gloss: str | None
    reason: str


@dataclass(frozen=True)
class SourceData:
    hsk_characters: tuple[str, ...]
    hsk_levels: dict[str, int]
    dictionary: dict[str, DictionaryRecord]
    graphics: dict[str, GraphicsRecord]
    definitions: dict[str, tuple[CedictEntry, ...]]
    source_hashes: dict[str, str] = field(default_factory=dict)
    stroke_orders: dict[str, str] = field(default_factory=dict)
    stroke_table: dict[str, tuple[str, str]] = field(default_factory=dict)
    stroke_overrides: dict[str, str] = field(default_factory=dict)
    gloss_overrides: dict[str, GlossOverride] = field(default_factory=dict)


@dataclass(frozen=True)
class SeedAtom:
    id: str
    kind: str
    track: str
    form: str
    label: str
    meaning: str | None = None
    pinyin: str | None = None
    mnemonic: str | None = None
    stroke_paths: tuple[str, ...] | None = None
    stroke_medians: tuple[tuple[tuple[int | float, int | float], ...], ...] | None = None
    mnemonic_reviewed: bool = False
    rank: int | None = None
    introduced_by: str | None = None
    # (numbered, marked, meaning) for a character's non-main dictionary readings.
    other_readings: tuple[tuple[str, str, str], ...] | None = None


@dataclass(frozen=True)
class SeedEdge:
    parent_id: str
    child_id: str
    slot_index: int
    layout: str
    required_skills: tuple[str, ...]


@dataclass(frozen=True)
class SeedDiagnostic:
    code: str
    atom_ids: tuple[str, ...]
    subject: str
    message: str


@dataclass(frozen=True)
class SeedGraph:
    atoms: tuple[SeedAtom, ...]
    edges: tuple[SeedEdge, ...]
    diagnostics: tuple[str, ...] = ()
    structured_diagnostics: tuple[SeedDiagnostic, ...] = ()


@dataclass(frozen=True)
class ContentManifest:
    source_hashes: dict[str, str]
    atoms: tuple[SeedAtom, ...]
    edges: tuple[SeedEdge, ...]
    diagnostics: tuple[str, ...]
    digest: str
    structured_diagnostics: tuple[SeedDiagnostic, ...] = ()

    @property
    def atom_count(self) -> int:
        return len(self.atoms)

    @property
    def edge_count(self) -> int:
        return len(self.edges)


@dataclass(frozen=True)
class WritingReference:
    atom_id: str
    owner_atom_id: str
    stroke_indices: tuple[int, ...]
    decomposition_path: tuple[int, ...]
    content_digest: str
    source_hashes: dict[str, str]
    derivation_version: int
    reference_fingerprint: str


@dataclass(frozen=True)
class AudioManifest:
    """Map atom IDs to basenames only, never paths or arbitrary filenames."""

    basenames: dict[str, str] = field(default_factory=dict)

    def __post_init__(self) -> None:
        for atom_id, basename in self.basenames.items():
            if not atom_id or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*', basename):
                raise ValueError(f'Unsafe audio basename for {atom_id!r}: {basename!r}')
            if PurePath(basename).name != basename:
                raise ValueError(f'Unsafe audio basename: {basename!r}')
            if PureWindowsPath(f'{basename}.mp3').is_reserved():
                raise ValueError(f'Unsafe audio basename: {basename!r}')
