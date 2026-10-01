"""Normalize marked source readings to ASCII pinyin with tone numbers."""

import unicodedata


TONE_MARKS = {'\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4'}


def numbered_pinyin(marked: str) -> str:
    """Convert one marked syllable, using 5 for an unmarked neutral tone."""

    tone = '5'
    letters: list[str] = []
    for character in unicodedata.normalize('NFD', marked.lower().replace('u:', 'ü')):
        if character in TONE_MARKS:
            tone = TONE_MARKS[character]
        elif character == '\u0308':
            if not letters or letters[-1] != 'u':
                raise ValueError(f'Invalid pinyin reading: {marked!r}')
            letters[-1] = 'v'
        elif 'a' <= character <= 'z':
            letters.append(character)
        elif character.isspace():
            raise ValueError(f'Expected one pinyin syllable: {marked!r}')
        else:
            raise ValueError(f'Invalid pinyin reading: {marked!r}')
    if not letters:
        raise ValueError('Empty pinyin reading')
    return ''.join(letters) + tone
