"""Rank atoms in teaching order: HSK level, then the fewest new pieces, smallest pieces first."""

from dataclasses import replace

from seeder.models import SeedContentError, SeedGraph, SourceData


def assign_order(graph: SeedGraph, source: SourceData) -> SeedGraph:
    """Give every atom a dense rank and every sound the character that introduces it."""
    atoms = {atom.id: atom for atom in graph.atoms}
    children: dict[str, list[str]] = {}
    for edge in sorted(graph.edges, key=lambda item: (item.parent_id, item.slot_index)):
        children.setdefault(edge.parent_id, []).append(edge.child_id)
    closures: dict[str, frozenset[str]] = {}

    def closure(atom_id: str) -> frozenset[str]:
        if atom_id not in closures:
            found = {atom_id}
            for child in children.get(atom_id, ()):
                found |= closure(child)
            closures[atom_id] = frozenset(found)
        return closures[atom_id]

    rank: dict[str, int] = {}
    introduced_by: dict[str, str] = {}

    def place(atom_id: str) -> None:
        if atom_id in rank:
            return
        for child in children.get(atom_id, ()):
            place(child)
        rank[atom_id] = len(rank)
        if atoms[atom_id].kind != 'character':
            return
        # A character introduces its sound the first time it is ranked, even as a part of another character.
        syllable_id = f'syllable:{atoms[atom_id].pinyin}'
        if syllable_id in atoms and syllable_id not in rank:
            for sound_id in (*children.get(syllable_id, ()), syllable_id):
                if sound_id not in rank:
                    rank[sound_id] = len(rank)
                    introduced_by[sound_id] = atom_id

    by_form = {atom.form: atom.id for atom in graph.atoms if atom.kind == 'character'}
    for level in sorted(set(source.hsk_levels.values())):
        pending = [form for form in source.hsk_characters if source.hsk_levels[form] == level and form in by_form]
        position = {form: index for index, form in enumerate(pending)}

        def cost(form: str) -> tuple[int, int, int]:
            atom_id = by_form[form]
            unranked = sum(1 for item in closure(atom_id) if item not in rank)
            return unranked, len(atoms[atom_id].stroke_medians or ()), position[form]

        while pending:
            best = min(pending, key=cost)
            pending.remove(best)
            place(by_form[best])
    missing = sorted(set(atoms) - set(rank))
    if missing:
        raise SeedContentError(f'Atoms unreachable from HSK characters: {missing[:5]} ({len(missing)} total)')
    return replace(graph, atoms=tuple(replace(atom, rank=rank[atom.id], introduced_by=introduced_by.get(atom.id))
                                      for atom in graph.atoms))
