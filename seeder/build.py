"""Compose and hash a validated, deterministic curriculum manifest."""

from dataclasses import asdict
import hashlib
import json

from seeder.diagnostics import diagnostics_snapshot
from seeder.hanzi import build_hanzi
from seeder.mnemonics import apply_mnemonics
from seeder.models import ContentManifest, SeedGraph, SourceData
from seeder.order import assign_order
from seeder.pinyin import build_pinyin
from seeder.strokes import attach_strokes
from seeder.validate import validate_graph


def graph_digest(graph: SeedGraph) -> str:
    """Hash learning content, excluding diagnostics and mnemonic metadata."""

    validate_graph(graph)
    atoms = []
    for atom in sorted(graph.atoms, key=lambda item: item.id):
        fields = asdict(atom)
        fields.pop('mnemonic')
        fields.pop('mnemonic_reviewed')
        atoms.append(fields)
    edges = [asdict(edge) for edge in sorted(graph.edges, key=lambda item: (item.parent_id, item.slot_index))]
    canonical = json.dumps({'atoms': atoms, 'edges': edges}, ensure_ascii=False,
                           sort_keys=True, separators=(',', ':'), allow_nan=False)
    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()


def build_manifest(source: SourceData, mnemonics: dict[str, str] | None = None) -> ContentManifest:
    """Build all tracks and reject bad content before any external write."""

    hanzi = attach_strokes(build_hanzi(source), source)
    readings = frozenset(atom.pinyin for atom in hanzi.atoms if atom.kind == 'character' and atom.pinyin)
    pinyin = build_pinyin(source, readings)
    atoms = tuple(sorted((*hanzi.atoms, *pinyin.atoms), key=lambda item: item.id))
    graph = assign_order(SeedGraph(
        apply_mnemonics(atoms, mnemonics or {}),
        tuple(sorted((*hanzi.edges, *pinyin.edges), key=lambda item: (item.parent_id, item.slot_index))),
        tuple(sorted((*hanzi.diagnostics, *pinyin.diagnostics))),
        (*hanzi.structured_diagnostics, *pinyin.structured_diagnostics),
    ), source)
    validate_graph(graph)
    manifest = ContentManifest(dict(sorted(source.source_hashes.items())), graph.atoms,
                               graph.edges, graph.diagnostics, graph_digest(graph),
                               graph.structured_diagnostics)
    diagnostics_snapshot(manifest)
    return manifest
