"""Choose a learner-facing gloss from CC-CEDICT entries for one reading."""

import re

from seeder.models import CedictEntry


SKIP = re.compile(r'^(?:surname |used in |variant of |old variant of |abbr\. |see |CL:|\(old\)|'
                  r'\(archaic\)|\(dialect\)|Japanese variant|\(Tw\)|\(onom\.\)|\(Cantonese\)|\(slang\))',
                  re.IGNORECASE)
QUALIFIER = re.compile(r'^\((?:bound form|literary|coll\.|formal)\) ')


def _reading(pinyin: str) -> str:
    return pinyin.lower().replace('u:', 'v')


def choose_gloss(entries: tuple[CedictEntry, ...], reading: str | None) -> tuple[str | None, bool]:
    """Return (gloss, weak); weak means every sense matched a skipped pattern."""
    tiers = (
        [entry for entry in entries if reading and _reading(entry.pinyin) == reading and entry.pinyin[:1].islower()],
        [entry for entry in entries if reading and _reading(entry.pinyin) == reading],
        [entry for entry in entries if entry.pinyin[:1].islower()],
        list(entries),
    )
    for tier in tiers:
        for entry in tier:
            for gloss in entry.glosses:
                gloss = QUALIFIER.sub('', gloss)
                if not SKIP.match(gloss):
                    return gloss, False
    first = next((gloss for entry in entries for gloss in entry.glosses), None)
    return first, first is not None


def reading_gloss(entries: tuple[CedictEntry, ...], reading: str) -> str | None:
    """Return the first non-skipped sense of exactly this reading, never another reading's sense."""
    matching = [entry for entry in entries if _reading(entry.pinyin) == reading]
    for tier in ([entry for entry in matching if entry.pinyin[:1].islower()], matching):
        for entry in tier:
            for gloss in entry.glosses:
                gloss = QUALIFIER.sub('', gloss)
                if not SKIP.match(gloss):
                    return gloss
    return None
