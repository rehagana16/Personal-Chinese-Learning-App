"""Build the transitive hanzi prerequisite graph from prefix IDS records."""

from dataclasses import dataclass
import hashlib

from seeder.glosses import choose_gloss, reading_gloss
from seeder.models import CedictEntry, SeedAtom, SeedContentError, SeedDiagnostic, SeedEdge, SeedGraph, SourceData
from seeder.pinyin import render_tone, split_pinyin
from seeder.romanize import numbered_pinyin


OPERATORS = {
    '⿰': (2, 'left-right'), '⿲': (3, 'left-right'),
    '⿱': (2, 'top-bottom'), '⿳': (3, 'top-bottom'),
    '⿴': (2, 'enclosure'), '⿵': (2, 'enclosure'),
    '⿶': (2, 'enclosure'), '⿷': (2, 'enclosure'),
    '⿸': (2, 'enclosure'), '⿹': (2, 'enclosure'),
    '⿺': (2, 'enclosure'),
}


class InvalidIDS(ValueError):
    pass


@dataclass(frozen=True)
class IDSNode:
    expression: str
    operator: str | None = None
    children: tuple['IDSNode', ...] = ()


def parse_ids(expression: str) -> IDSNode:
    if not expression:
        raise InvalidIDS('empty IDS')

    def parse(index: int) -> tuple[IDSNode, int]:
        if index >= len(expression):
            raise InvalidIDS('incomplete IDS')
        character = expression[index]
        if character in ('？', '?'):
            raise InvalidIDS('unknown IDS child')
        if character == '⿻':
            raise InvalidIDS('unsupported overlay IDS')
        if character in OPERATORS:
            arity, _ = OPERATORS[character]
            children = []
            cursor = index + 1
            for _ in range(arity):
                child, cursor = parse(cursor)
                children.append(child)
            return IDSNode(expression[index:cursor], character, tuple(children)), cursor
        if '\u2ff0' <= character <= '\u2fff':
            raise InvalidIDS(f'unsupported IDS operator {character}')
        return IDSNode(character), index + 1

    node, end = parse(0)
    if end != len(expression):
        raise InvalidIDS('trailing IDS content')
    return node


def _codepoint_id(prefix: str, character: str) -> str:
    return f'{prefix}:u{ord(character):04x}'


def nested_id(expression: str) -> str:
    digest = hashlib.sha256(expression.encode('utf-8')).hexdigest()[:20]
    return f'component:ids:{digest}'


def _leaves(node: IDSNode, layout: str | None = None):
    """Leaf pieces in reading order, each with the layout of its own IDS operator."""
    if node.operator is None:
        yield node.expression, layout
        return
    own = OPERATORS[node.operator][1]
    for child in node.children:
        yield from _leaves(child, own)


MAX_OTHER_READINGS = 6


def other_readings(entries: tuple[CedictEntry, ...],
                   main: str | None) -> tuple[tuple[str, str, str], ...] | None:
    """Non-main lowercase dictionary readings that have a usable sense of their own."""
    items = []
    for reading in sorted({entry.pinyin.lower().replace('u:', 'v') for entry in entries
                           if entry.pinyin[:1].islower()} - {main}):
        try:
            split_pinyin(reading)
        except ValueError:
            continue
        meaning = reading_gloss(entries, reading)
        if meaning:
            items.append((reading, render_tone(reading), meaning))
    return tuple(items[:MAX_OTHER_READINGS]) or None


def build_hanzi(source: SourceData) -> SeedGraph:
    """Select HSK targets and every reachable character component."""

    targets = set(source.hsk_characters)
    atoms: dict[str, SeedAtom] = {}
    edges: dict[tuple[str, int], SeedEdge] = {}
    diagnostics: set[str] = set()
    warning_sources: set[tuple[str, str, str]] = set()
    visited: set[str] = set()
    active: set[str] = set()
    decompositions: dict[str, IDSNode] = {}

    def add_character(character: str) -> str:
        kind = 'character' if character in targets else 'component'
        atom_id = _codepoint_id(kind, character)
        if atom_id in atoms:
            return atom_id
        record = source.dictionary.get(character)
        readings = record.pinyin if record else ()
        if len(readings) > 1:
            message = f'{character}: multiple pinyin readings; selected first'
            diagnostics.add(message)
            warning_sources.add(('multiple-readings', character, message))
        override = source.gloss_overrides.get(character)
        pinyin = numbered_pinyin(readings[0]) if readings else None
        if override and override.reading:
            try:
                split_pinyin(override.reading)
            except ValueError as error:
                raise SeedContentError(f'{character}: unsupported override reading {override.reading}') from error
            pinyin = override.reading
        entries = source.definitions.get(character, ())
        if override and override.gloss:
            meaning, weak = override.gloss, False
        else:
            meaning, weak = choose_gloss(entries, pinyin)
            if meaning is None and record:
                meaning = record.definition
        if weak:
            message = f'{character}: only a weak dictionary sense is available; add a gloss override'
            diagnostics.add(message)
            warning_sources.add(('weak-gloss', character, message))
        atoms[atom_id] = SeedAtom(
            id=atom_id,
            kind=kind,
            track='hanzi', form=character, label=character,
            meaning=meaning,
            pinyin=pinyin,
            other_readings=other_readings(entries, pinyin) if kind == 'character' else None,
        )
        return atom_id

    def leaf_characters(node: IDSNode) -> set[str]:
        if node.operator is None:
            return {node.expression}
        result: set[str] = set()
        for child in node.children:
            result.update(leaf_characters(child))
        return result

    def visit(character: str) -> None:
        add_character(character)
        if character in visited:
            return
        visited.add(character)
        active.add(character)
        record = source.dictionary.get(character)
        if record and record.decomposition and record.decomposition != character:
            try:
                tree = parse_ids(record.decomposition)
                if tree.operator is None:
                    raise InvalidIDS('non-structural IDS')
                leaves = leaf_characters(tree)
                if character in leaves or any(child in active for child in leaves):
                    raise InvalidIDS('cycle in IDS')
                for child in sorted(leaves):
                    visit(child)
                decompositions[character] = tree
            except InvalidIDS as error:
                message = f'{character}: {error}; stroke fallback required'
                diagnostics.add(message)
                warning_sources.add(('ids-fallback', character, message))
        active.remove(character)

    for target in sorted(targets):
        visit(target)
    for character in sorted(decompositions):
        parent_id = _codepoint_id('character' if character in targets else 'component', character)
        for slot, (leaf, layout) in enumerate(_leaves(decompositions[character])):
            edges[(parent_id, slot)] = SeedEdge(parent_id, add_character(leaf), slot, layout,
                                                ('recognize', 'write'))
    # Resolve affected roles after traversal: a component may be emitted later.
    role_ids: dict[str, list[str]] = {}
    for atom in atoms.values():
        if atom.kind in ('character', 'component') and len(atom.form) == 1:
            role_ids.setdefault(atom.form, []).append(atom.id)
    structured = tuple(SeedDiagnostic(code, tuple(sorted(role_ids.get(character, ()))),
                                      character, message)
                       for code, character, message in sorted(warning_sources))
    return SeedGraph(
        tuple(atoms[key] for key in sorted(atoms)),
        tuple(edges[key] for key in sorted(edges)),
        tuple(sorted(diagnostics)),
        structured,
    )
