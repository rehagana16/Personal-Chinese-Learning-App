"""Derive source-backed writing exemplars without changing curriculum identity."""

from dataclasses import asdict, replace
import hashlib
import json
from math import isfinite
import re

from seeder.hanzi import IDSNode, InvalidIDS, nested_id, parse_ids
from seeder.models import ContentManifest, SeedAtom, SeedContentError, SourceData, WritingReference


def _fingerprint(reference: WritingReference) -> str:
    fields = asdict(reference)
    fields.pop('reference_fingerprint')
    canonical = json.dumps(fields, ensure_ascii=False, sort_keys=True,
                           separators=(',', ':'), allow_nan=False)
    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()


_SVG_TOKEN = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?')
_ARITIES = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'Q': 4, 'T': 2, 'A': 7}


def _valid_path(path: str) -> bool:
    if not isinstance(path, str) or not path.strip():
        return False
    tokens = _SVG_TOKEN.findall(path)
    if _SVG_TOKEN.sub('', path).strip(' ,\t\r\n') or not tokens or tokens[0] not in ('M', 'm'):
        return False
    index = 0
    drew = False
    while index < len(tokens):
        command = tokens[index].upper()
        index += 1
        if command == 'Z':
            continue
        if command not in _ARITIES:
            return False
        values = []
        while index < len(tokens) and tokens[index] not in 'MmLlHhVvCcSsQqTtAaZz':
            values.append(float(tokens[index]))
            index += 1
        arity = _ARITIES[command]
        if not values or len(values) % arity or not all(isfinite(value) for value in values):
            return False
        if command == 'A' and any(values[i] < 0 or values[i + 1] < 0 or
                                  values[i + 3] not in (0, 1) or values[i + 4] not in (0, 1)
                                  for i in range(0, len(values), 7)):
            return False
        drew |= command != 'M' or len(values) > 2
    return drew


def _validate_geometry(atom: SeedAtom) -> None:
    paths, medians = atom.stroke_paths, atom.stroke_medians
    if paths is None and medians is None:
        return
    if not paths or not medians or len(paths) != len(medians):
        raise SeedContentError(f'{atom.id}: mismatched writing geometry')
    for path, median in zip(paths, medians):
        if not _valid_path(path) or len(median) < 2 or any(
                len(point) != 2 or any(type(value) not in (int, float) or not isfinite(value)
                                       for value in point) for point in median):
            raise SeedContentError(f'{atom.id}: invalid writing geometry')


def _required(manifest: ContentManifest) -> set[str]:
    return {atom.id for atom in manifest.atoms if atom.track == 'hanzi' and atom.stroke_paths is None}


def _walk(node: IDSNode, path: tuple[int, ...] = ()):
    yield path, node
    for index, child in enumerate(node.children):
        yield from _walk(child, (*path, index))


def build_writing_references(manifest: ContentManifest, source: SourceData) -> tuple[WritingReference, ...]:
    """Choose the first complete authentic occurrence for each geometryless atom."""
    if source.source_hashes != manifest.source_hashes:
        raise SeedContentError('Writing source hashes do not match the manifest')
    atoms = {atom.id: atom for atom in manifest.atoms}
    for atom in manifest.atoms:
        _validate_geometry(atom)
    required = _required(manifest)
    candidates: dict[str, list[tuple]] = {atom_id: [] for atom_id in required}
    for owner in manifest.atoms:
        if owner.stroke_paths is None or owner.track != 'hanzi':
            continue
        record = source.dictionary.get(owner.form)
        if record is None:
            continue
        try:
            tree = parse_ids(record.decomposition)
        except InvalidIDS:
            # Unsupported IDS uses existing stroke-sequence fallback, not group references.
            continue
        nodes = dict(_walk(tree))
        groups = [(path, nested_id(node.expression)) for path, node in nodes.items()
                  if path and node.children and nested_id(node.expression) in required]
        if not groups:
            continue
        if len(record.matches) != len(owner.stroke_paths):
            raise SeedContentError(f'{owner.id}: match/geometry count mismatch')
        for match in record.matches:
            if match is not None and (not isinstance(match, tuple) or
                    any(type(index) is not int or index < 0 for index in match) or
                    match not in nodes or nodes[match].children):
                raise SeedContentError(f'{owner.id}: invalid decomposition match {match}')
        for path, target_id in groups:
            indices = tuple(index for index, match in enumerate(record.matches)
                            if match is not None and match[:len(path)] == path)
            leaves = {leaf for leaf, node in nodes.items()
                      if not node.children and leaf[:len(path)] == path}
            if not indices or not leaves.issubset({record.matches[index] for index in indices}):
                continue
            candidates[target_id].append((owner.form, owner.id, path, indices))
    for edge in manifest.edges:
        if edge.layout != 'stroke-seq' or edge.child_id not in required:
            continue
        owner = atoms.get(edge.parent_id)
        if owner is None or not owner.stroke_paths or type(edge.slot_index) is not int or not 0 <= edge.slot_index < len(owner.stroke_paths):
            raise SeedContentError(f'{edge.parent_id}: invalid stroke reference owner/slot')
        if atoms[edge.child_id].kind == 'stroke':
            candidates[edge.child_id].append((owner.form, owner.id, (), (edge.slot_index,)))
    result = []
    for target_id in sorted(required):
        if not candidates[target_id]:
            raise SeedContentError(f'{target_id}: no complete writing reference')
        _, owner_id, path, indices = min(candidates[target_id])
        reference = WritingReference(target_id, owner_id, indices, path, manifest.digest,
                                     dict(manifest.source_hashes), 1, '')
        result.append(replace(reference, reference_fingerprint=_fingerprint(reference)))
    references = tuple(result)
    validate_writing_references(manifest, references)
    return references


def validate_writing_references(manifest: ContentManifest, references: tuple[WritingReference, ...]) -> None:
    """Independently check geometry, provenance, coverage, and reference integrity."""
    atoms = {atom.id: atom for atom in manifest.atoms}
    if len(atoms) != len(manifest.atoms):
        raise SeedContentError('Duplicate writing atom IDs')
    for atom in manifest.atoms:
        _validate_geometry(atom)
    required = _required(manifest)
    seen = set()
    structural_children = {(edge.parent_id, edge.slot_index): edge.child_id
                           for edge in manifest.edges if edge.layout != 'stroke-seq'}
    for reference in references:
        if reference.atom_id not in required or reference.atom_id in seen:
            raise SeedContentError(f'{reference.atom_id}: unexpected or duplicate writing reference')
        seen.add(reference.atom_id)
        owner = atoms.get(reference.owner_atom_id)
        if owner is None or owner.track != 'hanzi' or not owner.stroke_paths:
            raise SeedContentError(f'{reference.atom_id}: missing writing owner geometry')
        indices = reference.stroke_indices
        if not isinstance(indices, tuple) or not indices or any(type(index) is not int or not 0 <= index < len(owner.stroke_paths) for index in indices) or tuple(sorted(set(indices))) != indices:
            raise SeedContentError(f'{reference.atom_id}: invalid stroke indices')
        path = reference.decomposition_path
        if not isinstance(path, tuple) or any(type(index) is not int or index < 0 for index in path):
            raise SeedContentError(f'{reference.atom_id}: invalid decomposition path')
        target = atoms[reference.atom_id]
        if target.kind == 'stroke':
            if path or len(indices) != 1 or not any(edge.parent_id == owner.id and edge.child_id == target.id and edge.layout == 'stroke-seq' and edge.slot_index == indices[0] for edge in manifest.edges):
                raise SeedContentError(f'{reference.atom_id}: invalid stroke exemplar')
        elif not path or not target.id.startswith('component:ids:'):
            raise SeedContentError(f'{reference.atom_id}: invalid group exemplar')
        else:
            descendant = owner.id
            for slot in path:
                descendant = structural_children.get((descendant, slot))
                if descendant is None:
                    raise SeedContentError(f'{reference.atom_id}: nonexistent group path')
            if descendant != target.id:
                raise SeedContentError(f'{reference.atom_id}: group path targets another atom')
        if reference.content_digest != manifest.digest or reference.source_hashes != manifest.source_hashes or type(reference.derivation_version) is not int or reference.derivation_version != 1:
            raise SeedContentError(f'{reference.atom_id}: writing provenance mismatch')
        if reference.reference_fingerprint != _fingerprint(reference):
            raise SeedContentError(f'{reference.atom_id}: writing fingerprint mismatch')
    if seen != required:
        raise SeedContentError('Missing required writing references')
