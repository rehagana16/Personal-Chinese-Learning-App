"""Verify the HSK course baseline without writing files or connecting to a database."""

import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from typing import NamedTuple

import pymupdf


SYLLABUS_SHA256 = 'd8b6646599bc9a0c9616a4cb06d4b37461f8792f70a3171016d00fcd8eda09ad'
CHARACTER_ROW = re.compile(r'(?<!\d)(\d+)\.\s*([\u3400-\u9fff])(?=\s|$)')
VOCABULARY_LEVEL = re.compile(r'([123])(?:（[\d-]+）)*')
TASK_HEADING = re.compile(r'^[一二三四五六七八九十]+、', re.M)


def page_text(pdf: pymupdf.Document, first: int, last: int) -> str:
    return '\n'.join(pdf[page - 1].get_text() for page in range(first, last + 1))


def numbered_characters(pdf: pymupdf.Document, first: int, last: int, count: int) -> list[str]:
    rows = CHARACTER_ROW.findall(' '.join(page_text(pdf, first, last).split()))
    if [int(number) for number, _ in rows] != list(range(1, count + 1)):
        raise ValueError(f'Unexpected character row sequence on PDF pages {first}-{last}')
    return [character for _, character in rows]


class VocabularyRow(NamedTuple):
    number: int
    page: int
    level: str
    word: str
    pinyin: str


def vocabulary_rows(pdf: pymupdf.Document) -> list[VocabularyRow]:
    rows: list[VocabularyRow] = []
    for page in range(80, 105):
        lines = page_text(pdf, page, page).splitlines()
        if lines[:5] != ['序号', '等级', '词语', '拼音', '词性']:
            raise ValueError(f'Unexpected vocabulary table header on PDF page {page}')
        body = lines[5:lines.index('汉考国际')]
        page_start = len(rows)
        for number, level, word, reading in zip(body, body[1:], body[2:], body[3:]):
            if number == str(len(rows) + 1) and VOCABULARY_LEVEL.fullmatch(level) and re.search(r'[\u3400-\u9fff]', word):
                rows.append(VocabularyRow(int(number), page, level, word, reading))
        if len(rows) - page_start != 40:
            raise ValueError(f'Expected 40 consecutive vocabulary rows on PDF page {page}')
    return rows


def print_level_one_inventory(rows: list[VocabularyRow]) -> None:
    manifest = Path(__file__).resolve().parents[2] / 'apps/api/src/media/recordings/vocabulary.json'
    references: dict[str, list[str]] = defaultdict(list)
    # First Numbers teaches three individual forms outside the contextual word-card manifest.
    for word, audio in [('一', 'yi1'), ('二', 'er4'), ('三', 'san1')]:
        references[word].append('first-numbers/syllable:' + audio)
    for chapter, cards in sorted(json.loads(manifest.read_text(encoding='utf-8')).items()):
        for card in cards:
            references[card['text']].append(f"{chapter}/{card['id']}")

    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(['syllabus_row', 'pdf_page', 'source_level', 'source_form', 'source_pinyin', 'matching_lesson_references'])
    for row in rows:
        if row.level.startswith('1'):
            # Retain the syllabus homograph number in the output and match the written form alone.
            form = re.sub(r'\d+$', '', row.word)
            writer.writerow([row.number, row.page, row.level, row.word, row.pinyin, ' | '.join(references[form])])


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf', type=Path)
    parser.add_argument('--level-one-vocabulary', action='store_true', help='Print the Level 1 written-form inventory as CSV')
    args = parser.parse_args()
    if sha256(args.pdf.read_bytes()).hexdigest() != SYLLABUS_SHA256:
        parser.error('PDF does not match the pinned HSK 3.0 course syllabus')

    with pymupdf.open(args.pdf) as pdf:
        recognition = [
            numbered_characters(pdf, 356, 357, 246),
            numbered_characters(pdf, 358, 358, 125),
            numbered_characters(pdf, 359, 360, 284),
        ]
        expected_seed = [
            f'{level}\t{character}'
            for level, characters in enumerate(recognition, 1)
            for character in characters
        ]
        pinned_seed = Path(__file__).resolve().parents[1] / 'data' / 'hsk-1-3-characters.txt'
        if expected_seed != pinned_seed.read_text(encoding='utf-8').splitlines():
            raise ValueError('Recognition rows differ from the stable character seed')

        shared_writing = numbered_characters(pdf, 377, 377, 100)
        level_three_writing = numbered_characters(pdf, 378, 378, 150)
        writing = set(shared_writing + level_three_writing)
        if len(writing) != 250 or writing.difference(*recognition):
            raise ValueError('Writing lists contain duplicate or unseeded characters')

        rows = vocabulary_rows(pdf)
        vocabulary = Counter(int(row.level[0]) for row in rows)
        tasks = [len(TASK_HEADING.findall(page_text(pdf, first, last)))
                 for first, last in [(5, 8), (9, 13), (14, 20)]]
        if vocabulary != {1: 300, 2: 200, 3: 500} or tasks != [15, 17, 22]:
            raise ValueError('Vocabulary counts or task groups differ from the course baseline')

    if args.level_one_vocabulary:
        print_level_one_inventory(rows)
        return
    print('Level  New vocabulary  Recognition  Task groups')
    for level, characters in enumerate(recognition, 1):
        print(f'{level:5}  {vocabulary[level]:14}  {len(characters):11}  {tasks[level - 1]:11}')
    print('Writing characters: 100 shared by Levels 1-2, 150 additional at Level 3')
    print('All 655 recognition entries match the existing seed in order.')


if __name__ == '__main__':
    main()
