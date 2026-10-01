"""Import optional mnemonic drafts and run an explicitly requested local generator."""

from dataclasses import replace
import json
from pathlib import Path
import subprocess
from typing import Sequence

from seeder.models import SeedAtom, SeedContentError


def _unique_pairs(pairs: list[tuple[str, object]]) -> dict[str, object]:
    result = {}
    for key, value in pairs:
        if key in result:
            raise SeedContentError(f'Duplicate mnemonic atom ID: {key}')
        result[key] = value
    return result


def _parse_mnemonics(text: str, atoms: tuple[SeedAtom, ...]) -> dict[str, str]:
    try:
        data = json.loads(text, object_pairs_hook=_unique_pairs)
    except (ValueError, TypeError) as error:
        raise SeedContentError(f'Invalid mnemonic JSON: {error}') from error
    if not isinstance(data, dict):
        raise SeedContentError('Mnemonic JSON must map atom IDs to text')
    return validate_mnemonics(data, atoms)


def validate_mnemonics(data: dict[str, object], atoms: tuple[SeedAtom, ...]) -> dict[str, str]:
    """Reject IDs outside the built graph and text unsafe for content storage."""

    atom_ids = {atom.id for atom in atoms}
    for atom_id, value in data.items():
        if atom_id not in atom_ids:
            raise SeedContentError(f'Unknown mnemonic atom ID: {atom_id}')
        if (not isinstance(value, str) or not value.strip() or
                any(ord(char) < 32 and char not in '\n\t' for char in value)):
            raise SeedContentError(f'Invalid mnemonic text for {atom_id}')
        try:
            value.encode('utf-8')
        except UnicodeEncodeError as error:
            raise SeedContentError(f'Invalid mnemonic text for {atom_id}') from error
    return dict(sorted(data.items()))


def load_mnemonics(path: Path | None, atoms: tuple[SeedAtom, ...]) -> dict[str, str]:
    """Read an optional UTF-8 JSON object; no review status is accepted from input."""

    if path is None:
        return {}
    return _parse_mnemonics(path.read_text(encoding='utf-8'), atoms)


def apply_mnemonics(atoms: tuple[SeedAtom, ...], mnemonics: dict[str, str]) -> tuple[SeedAtom, ...]:
    checked = validate_mnemonics(mnemonics, atoms)
    return tuple(replace(atom, mnemonic=checked[atom.id], mnemonic_reviewed=False)
                 if atom.id in checked else atom for atom in atoms)


def export_mnemonic_prompt(atoms: tuple[SeedAtom, ...]) -> str:
    """Export context for a local command, independent of any model runtime."""

    records = ({'id': atom.id, 'form': atom.form, 'label': atom.label,
                'meaning': atom.meaning, 'pinyin': atom.pinyin} for atom in atoms)
    return json.dumps({'atoms': list(records)}, ensure_ascii=False, sort_keys=True) + '\n'


def generate_mnemonic_draft(atoms: tuple[SeedAtom, ...], command: Sequence[str],
                            output: Path) -> None:
    """Run a supplied local command and save validated JSON for human review."""

    if not command:
        raise SeedContentError('A local generation command is required')
    if output.exists():
        raise FileExistsError(f'Mnemonic draft already exists: {output}')
    result = subprocess.run(command, input=export_mnemonic_prompt(atoms), text=True,
                            encoding='utf-8',
                            capture_output=True, check=True, timeout=120)
    mnemonics = _parse_mnemonics(result.stdout, atoms)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('x', encoding='utf-8') as draft:
        json.dump(mnemonics, draft, ensure_ascii=False, indent=2)
        draft.write('\n')
