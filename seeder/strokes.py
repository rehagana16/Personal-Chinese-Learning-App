"""Conservative stroke recognition and ordered, geometry-preserving fallback."""

from collections.abc import Mapping, Sequence
from dataclasses import replace
from math import hypot, isfinite

from seeder.models import GraphicsRecord, SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph


def classify_stroke(median: Sequence[Sequence[int | float]]) -> str:
    """Recognize only strong geometric evidence in canonical 1024-unit, y-up space.

    Short diagonal marks are dots; hooks, curves, and ambiguous compound strokes
    remain unnamed. These rules intentionally do not claim a complete taxonomy.
    """
    if len(median) < 2 or any(len(p) != 2 or any(not isfinite(v) for v in p) for p in median):
        return 'unknown'
    x0, y0 = median[0]
    dx, dy = median[-1][0] - x0, median[-1][1] - y0
    distance = hypot(dx, dy)
    length = sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(median, median[1:]))
    if distance < 1 or length < 1:
        return 'unknown'
    deviation = max(abs(dx * (p[1] - y0) - dy * (p[0] - x0)) / distance for p in median)
    if length <= distance * 1.08 and deviation <= distance * 0.08:
        if dx > 0 and abs(dy) <= dx * 0.15:
            return 'horizontal'
        if dy < 0 and abs(dx) <= -dy * 0.15:
            return 'vertical'
        if dy < 0 and 0.3 <= abs(dx / dy) <= 1.5:
            if dx > 0 and length <= 180:
                return 'dot'
            if dx > 0 and length < 400:
                return 'unknown'
            return 'left-falling' if dx < 0 else 'right-falling'
    # A turn requires two independently straight, directionally clear legs.
    for split in range(1, len(median) - 1):
        first, second = median[:split + 1], median[split:]
        if (hypot(first[-1][0] - x0, first[-1][1] - y0) >= 100
                and hypot(second[-1][0] - second[0][0], second[-1][1] - second[0][1]) >= 100
                and _straight_direction(first) == 'horizontal'
                and _straight_direction(second) == 'vertical'):
            return 'horizontal-turn'
    return 'unknown'


def _straight_direction(points: Sequence[Sequence[int | float]]) -> str:
    dx, dy = points[-1][0] - points[0][0], points[-1][1] - points[0][1]
    distance = hypot(dx, dy)
    length = sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(points, points[1:]))
    if not distance or length > distance * 1.03:
        return 'unknown'
    if dx > 0 and abs(dy) <= dx * 0.1:
        return 'horizontal'
    if dy < 0 and abs(dx) <= -dy * 0.1:
        return 'vertical'
    return 'unknown'


def attach_strokes(graph: SeedGraph, graphics: Mapping[str, GraphicsRecord]) -> SeedGraph:
    """Keep IDS composition and fill terminal hanzi with ordered stroke roots.

    Unknown occurrences share one unnamed root to avoid adding a new learning
    prerequisite for every uncertain shape. Parent geometry retains every slot.
    Input graphs come from build_hanzi, which rejects cyclic/unsupported IDS.
    """
    atoms = {atom.id: atom for atom in graph.atoms}
    edges = list(graph.edges)
    parents = {edge.parent_id for edge in edges}
    diagnostics = set(graph.diagnostics)
    structured = set(graph.structured_diagnostics)
    fallback_roles: dict[str, set[str]] = {}
    unknown_roles: dict[tuple[str, int], set[str]] = {}
    for atom in graph.atoms:
        if atom.track != 'hanzi' or atom.kind == 'stroke':
            continue
        record = graphics.get(atom.form)
        if record is not None:
            if not record.strokes or len(record.strokes) != len(record.medians):
                raise SeedContentError(f'{atom.id}: invalid stroke geometry')
            atoms[atom.id] = replace(atom, stroke_paths=record.strokes, stroke_medians=record.medians)
        if atom.id in parents:
            continue
        if record is None:
            raise SeedContentError(f'{atom.id}: neither usable IDS nor graphics')
        message = f'{atom.id}: no usable IDS; ordered stroke fallback'
        diagnostics.add(message)
        fallback_roles.setdefault(atom.form, set()).add(atom.id)
        for slot, median in enumerate(record.medians):
            name = classify_stroke(median)
            stroke_id = f'stroke:{name}'
            atoms.setdefault(stroke_id, SeedAtom(stroke_id, 'stroke', 'hanzi', name,
                                               'Unnamed stroke' if name == 'unknown' else name))
            edges.append(SeedEdge(atom.id, stroke_id, slot, 'stroke-seq', ('recognize', 'write')))
            if name == 'unknown':
                message = f'{atom.id}: unknown stroke at slot {slot}; canonical geometry retained'
                diagnostics.add(message)
                unknown_roles.setdefault((atom.form, slot), set()).add(atom.id)
    for form, roles in fallback_roles.items():
        structured.add(SeedDiagnostic('stroke-fallback', tuple(sorted(roles)), form,
                                      f'{form}: no usable IDS; ordered stroke fallback'))
    for (form, slot), roles in unknown_roles.items():
        structured.add(SeedDiagnostic('unknown-stroke', (*sorted(roles), 'stroke:unknown'), form,
                                      f'{form}: unknown stroke at slot {slot}; canonical geometry retained'))
    return SeedGraph(tuple(atoms[key] for key in sorted(atoms)),
                     tuple(sorted(edges, key=lambda edge: (edge.parent_id, edge.slot_index))),
                     tuple(sorted(diagnostics)),
                     tuple(sorted(structured, key=lambda item: (item.code, item.subject,
                                                                item.atom_ids, item.message))))
