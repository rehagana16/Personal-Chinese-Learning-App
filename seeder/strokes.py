"""Name every terminal stroke from pinned cnchar data, cross-checked by geometry."""

from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import replace
from math import hypot, isfinite

from seeder.hanzi import InvalidIDS, parse_ids
from seeder.models import SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph, SourceData


# cnchar letter -> (stable atom ID suffix, pinned cnchar name, English meaning).
STROKE_ATOMS: dict[str, tuple[str, str, str]] = {
    'j': ('horizontal', '横', 'horizontal'),
    'f': ('vertical', '竖', 'vertical'),
    's': ('left-falling', '撇', 'left-falling'),
    'l': ('right-falling', '捺', 'right-falling'),
    'k': ('dot', '点', 'dot'),
    'd': ('dot-variant', '点2', 'dot (variant)'),
    'i': ('rising', '提', 'rising'),
    'c': ('horizontal-turn', '横折', 'horizontal turn'),
    'e': ('horizontal-left-falling-or-hook', '横撇|横钩', 'horizontal left-falling or horizontal hook'),
    'r': ('horizontal-turn-hook', '横折钩', 'horizontal turn hook'),
    'o': ('horizontal-slant-hook', '横斜钩', 'horizontal slant hook'),
    'p': ('horizontal-turn-rising', '横折提', 'horizontal turn rising'),
    'v': ('horizontal-turn-turn-or-bend', '横折折|横折弯', 'horizontal turn turn or horizontal turn bend'),
    'q': ('horizontal-turn-turn-turn', '横折折折', 'horizontal turn turn turn'),
    'a': ('horizontal-turn-turn-left-falling', '横折折撇', 'horizontal turn turn left-falling'),
    'w': ('horizontal-turn-turn-turn-hook-or-left-falling-bend-hook', '横折折折钩|横撇弯钩',
          'horizontal turn turn turn hook or horizontal left-falling bend hook'),
    'g': ('vertical-hook', '竖钩', 'vertical hook'),
    'h': ('vertical-rising', '竖提', 'vertical rising'),
    'b': ('vertical-bend', '竖弯', 'vertical bend'),
    'u': ('vertical-bend-hook', '竖弯钩', 'vertical bend hook'),
    'x': ('vertical-turn-left-falling-or-turn', '竖折撇|竖折折', 'vertical turn left-falling or vertical turn turn'),
    'z': ('vertical-turn-turn-hook', '竖折折钩', 'vertical turn turn hook'),
    'n': ('left-falling-turn', '撇折', 'left-falling turn'),
    'm': ('left-falling-dot', '撇点', 'left-falling dot'),
    't': ('bend-hook', '弯钩', 'bend hook'),
    'y': ('slant-or-lying-hook', '斜钩|卧钩', 'slant hook or lying hook'),
}
# Letters whose shape has a direct family in classify_stroke; others are never cross-checked.
GEOMETRY_FAMILY = {'j': 'horizontal', 'f': 'vertical', 's': 'left-falling',
                   'l': 'right-falling', 'k': 'dot', 'c': 'horizontal-turn'}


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


def _leaf_paths(node, path=()):
    if node.operator is None:
        yield path, node.expression
    for index, child in enumerate(node.children):
        yield from _leaf_paths(child, (*path, index))


def derived_stroke_letters(source: SourceData) -> dict[str, str]:
    """Name forms cnchar lacks from the matched strokes of host characters; ties stay unresolved."""
    votes: dict[str, Counter] = defaultdict(Counter)
    for _host, record in sorted(source.dictionary.items()):
        letters = source.stroke_orders.get(record.character)
        if letters is None or len(letters) != len(record.matches):
            continue
        try:
            tree = parse_ids(record.decomposition)
        except InvalidIDS:
            continue
        for path, leaf in _leaf_paths(tree):
            if not path or leaf in source.stroke_orders or leaf not in source.graphics:
                continue
            indices = [index for index, match in enumerate(record.matches)
                       if match is not None and match[:len(path)] == path]
            if len(indices) == len(source.graphics[leaf].medians):
                votes[leaf][''.join(letters[index] for index in indices)] += 1
    derived = {}
    for leaf, counter in votes.items():
        ranked = counter.most_common(2)
        if len(ranked) == 1 or ranked[0][1] > ranked[1][1]:
            derived[leaf] = ranked[0][0]
    return derived


def stroke_letters(source: SourceData, form: str, derived: dict[str, str]) -> str:
    letters = source.stroke_overrides.get(form) or source.stroke_orders.get(form) or derived.get(form)
    if letters is None:
        raise SeedContentError(f'{form}: no stroke names; add a stroke-name override')
    return letters


def _stroke_atom(source: SourceData, letter: str) -> SeedAtom:
    if letter not in STROKE_ATOMS:
        raise SeedContentError(f'Unknown cnchar stroke letter {letter!r}')
    suffix, name, meaning = STROKE_ATOMS[letter]
    shape, pinned_name = source.stroke_table.get(letter, ('', ''))
    if pinned_name != name or not shape:
        raise SeedContentError(f'cnchar stroke {letter!r} is {pinned_name!r}, expected {name!r}')
    label = '点 (variant)' if letter == 'd' else name.replace('|', ' / ')
    return SeedAtom(f'stroke:{suffix}', 'stroke', 'hanzi', shape.replace('|', ' / '), label, meaning=meaning)


def attach_strokes(graph: SeedGraph, source: SourceData) -> SeedGraph:
    """Attach geometry, name terminal strokes, and fold one-stroke components into their stroke.

    A component that is a single stroke (such as 丨) is the same thing to learn as the
    stroke itself, so its parents link to the stroke atom and the component is dropped.
    """
    atoms = {atom.id: atom for atom in graph.atoms}
    edges = list(graph.edges)
    parents = {edge.parent_id for edge in edges}
    diagnostics = set(graph.diagnostics)
    structured = set(graph.structured_diagnostics)
    derived = derived_stroke_letters(source)
    alias: dict[str, str] = {}
    fallback_roles: dict[str, set[str]] = {}
    for atom in graph.atoms:
        if atom.track != 'hanzi' or atom.kind == 'stroke':
            continue
        record = source.graphics.get(atom.form)
        if record is not None:
            if not record.strokes or len(record.strokes) != len(record.medians):
                raise SeedContentError(f'{atom.id}: invalid stroke geometry')
            atoms[atom.id] = replace(atom, stroke_paths=record.strokes, stroke_medians=record.medians)
        if atom.id in parents:
            continue
        if record is None:
            raise SeedContentError(f'{atom.id}: neither usable IDS nor graphics')
        letters = stroke_letters(source, atom.form, derived)
        if len(letters) != len(record.medians):
            raise SeedContentError(f'{atom.id}: {len(letters)} stroke names for {len(record.medians)} strokes')
        strokes = [_stroke_atom(source, letter) for letter in letters]
        for stroke in strokes:
            atoms.setdefault(stroke.id, stroke)
        if atom.kind == 'component' and len(strokes) == 1:
            alias[atom.id] = strokes[0].id
            continue
        message = f'{atom.id}: no usable IDS; ordered stroke fallback'
        diagnostics.add(message)
        fallback_roles.setdefault(atom.form, set()).add(atom.id)
        for slot, (letter, stroke, median) in enumerate(zip(letters, strokes, record.medians)):
            edges.append(SeedEdge(atom.id, stroke.id, slot, 'stroke-seq', ('recognize', 'write')))
            geometry = classify_stroke(median)
            if geometry != 'unknown' and letter in GEOMETRY_FAMILY and GEOMETRY_FAMILY[letter] != geometry:
                message = f'{atom.id}: stroke {slot} is {stroke.label} in cnchar but looks {geometry}'
                diagnostics.add(message)
                structured.add(SeedDiagnostic('stroke-name-mismatch', (atom.id, stroke.id), atom.form, message))
    for component_id in alias:
        del atoms[component_id]
    edges = [replace(edge, child_id=alias.get(edge.child_id, edge.child_id)) for edge in edges]
    structured = {replace(item, atom_ids=tuple(sorted({alias.get(atom_id, atom_id) for atom_id in item.atom_ids})))
                  for item in structured}
    for form, roles in fallback_roles.items():
        structured.add(SeedDiagnostic('stroke-fallback', tuple(sorted(roles)), form,
                                      f'{form}: no usable IDS; ordered stroke fallback'))
    return SeedGraph(tuple(atoms[key] for key in sorted(atoms)),
                     tuple(sorted(edges, key=lambda edge: (edge.parent_id, edge.slot_index))),
                     tuple(sorted(diagnostics)),
                     tuple(sorted(structured, key=lambda item: (item.code, item.subject,
                                                                item.atom_ids, item.message))))
