"""Reject curriculum graphs that cannot safely become database rows."""

from collections import deque

from seeder.models import SeedContentError, SeedGraph


KINDS_BY_TRACK = {
    'hanzi': frozenset({'stroke', 'component', 'character'}),
    'pinyin': frozenset({'initial', 'final', 'tone', 'syllable'}),
}
LAYOUTS = frozenset({'left-right', 'top-bottom', 'enclosure', 'stroke-seq',
                     'initial', 'final', 'tone'})
SKILLS = frozenset({'recognize', 'write', 'assemble', 'hear', 'say'})


def validate_graph(graph: SeedGraph) -> None:
    """Check row constraints, track boundaries, and prerequisite acyclicity."""

    atoms = {}
    for atom in graph.atoms:
        if not atom.id:
            raise SeedContentError('Empty atom ID')
        if atom.id in atoms:
            raise SeedContentError(f'Duplicate atom ID: {atom.id}')
        if atom.track not in KINDS_BY_TRACK or atom.kind not in KINDS_BY_TRACK[atom.track]:
            raise SeedContentError(f'Invalid atom kind/track: {atom.id}: {atom.kind}/{atom.track}')
        if not atom.form or not atom.label:
            raise SeedContentError(f'Empty atom form/label: {atom.id}')
        atoms[atom.id] = atom

    slots = set()
    children = {atom_id: [] for atom_id in atoms}
    indegree = {atom_id: 0 for atom_id in atoms}
    for edge in graph.edges:
        if edge.parent_id not in atoms or edge.child_id not in atoms:
            raise SeedContentError(f'Dangling edge: {edge.parent_id} -> {edge.child_id}')
        if type(edge.slot_index) is not int or edge.slot_index < 0:
            raise SeedContentError(f'Invalid edge slot: {edge.parent_id}: {edge.slot_index}')
        slot = (edge.parent_id, edge.slot_index)
        if slot in slots:
            raise SeedContentError(f'Duplicate edge slot: {slot}')
        slots.add(slot)
        if edge.layout not in LAYOUTS:
            raise SeedContentError(f'Invalid edge layout: {edge.layout}')
        if not edge.required_skills or any(skill not in SKILLS for skill in edge.required_skills):
            raise SeedContentError(f'Invalid required skills: {edge.required_skills}')
        if atoms[edge.parent_id].track != atoms[edge.child_id].track:
            raise SeedContentError(f'Cross-track edge: {edge.parent_id} -> {edge.child_id}')
        if edge.parent_id == edge.child_id:
            raise SeedContentError(f'Self-edge: {edge.parent_id}')
        children[edge.parent_id].append(edge.child_id)
        indegree[edge.child_id] += 1

    ready = deque(atom_id for atom_id, degree in indegree.items() if degree == 0)
    visited = 0
    while ready:
        parent_id = ready.popleft()
        visited += 1
        for child_id in children[parent_id]:
            indegree[child_id] -= 1
            if indegree[child_id] == 0:
                ready.append(child_id)
    if visited != len(atoms):
        raise SeedContentError('Cycle in prerequisite graph')
    ranks = [atom.rank for atom in graph.atoms]
    if any(rank is not None for rank in ranks):
        if any(type(rank) is not int for rank in ranks) or sorted(ranks) != list(range(len(ranks))):
            raise SeedContentError('Atom ranks must be unique, dense, and start at 0')
    for atom in graph.atoms:
        if atom.introduced_by is None:
            continue
        introducer = atoms.get(atom.introduced_by)
        if atom.track != 'pinyin' or introducer is None or introducer.kind != 'character':
            raise SeedContentError(f'Invalid introducer for {atom.id}: {atom.introduced_by}')
