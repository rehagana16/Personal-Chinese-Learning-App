# Pinned curriculum sources

The Make Me a Hanzi, CC-CEDICT, and cnchar snapshots are vendored for reproducible curriculum generation.
The official HSK syllabus PDF is referenced by URL and hash; only the derived ordered character list is stored here.
The hashes below were checked on 2026-09-26; the cnchar row was checked on 2026-10-18.
The source loader verifies all five vendored upstream file hashes and the derived HSK list hash.
The [HSK 3.0 course coverage baseline](../docs/curriculum/2026-11-18-hsk-3-0-coverage.md) pins the newer syllabus PDF used for authored lessons and records its exact recognition-list match to this seed.

| File | Source and pin | SHA-256 | Notice |
| --- | --- | --- | --- |
| External PDF (not vendored) | [Chinese Test Service examination syllabus](https://www.chinesetest.cn/syllabus), PDF linked as `新版HSK考试大纲1219.pdf` | `ec74ce0439e837bbb15154be13e747ae798903b2fd3a331629df6c3b45504941` | Copyright and reuse terms were not stated on the download page or PDF. |
| `vendor/dictionary.txt` | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi/tree/bddc96d41bef78427ed0e034e9f7e31d71fd1b92), commit `bddc96d41bef78427ed0e034e9f7e31d71fd1b92` | `744bb05d5b0742e9ee35c37791f94d56a173349b3367569e7ca11e510364d203` | LGPL version 3 or later; see `vendor/MAKEME_A_HANZI_COPYING` and `vendor/LGPL`. |
| `vendor/graphics.txt` | Same Make Me a Hanzi commit | `a28c478b5178e98f67f510b2d52fde08a69dc664654ef43498253b9b764d46ee` | Arphic Public License; see `vendor/MAKEME_A_HANZI_COPYING` and `vendor/ARPHICPL.TXT`. |
| `vendor/cedict.zip` | [CC-CEDICT official editor export](https://cc-cedict.org/editor/editor_export_cedict.php?c=zip), ZIP member `cedict_ts.u8` | `4f605f38a3d0c5fcdd2b980d3c799e37eee0150e7846d0cf09a8c412f1dcbd73` | CC BY-SA 4.0; the ZIP includes the attribution and license URL in its header. |
| `vendor/cnchar-stroke-order-jian.json`, `vendor/cnchar-stroke-table.json` | [cnchar](https://github.com/theajack/cnchar/tree/b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550), commit `b8397db3e08e88ebbf8acf92b5cbab1a7e4c1550`, `src/cnchar/plugin/order/dict/` | `412e3beb587aa5e8b423655226b956eaef0496e8c06e486d7584b2f3e1dbcdcc`, `3d8faaf8feb76e4e13c3a335a6a3b370a5b1ce0b817c548442852f2090642e4f` | MIT; see `vendor/CNCHAR_LICENSE`. |

`data/stroke-name-overrides.tsv` and `data/gloss-overrides.tsv` are reviewed project data; each row states its reason. They are not source provenance: their effect is captured by the graph digest.

`data/hsk-1-3-characters.txt` is a derived UTF-8 list, not a replacement for the syllabus PDF.
It copies the numbered HSK 1, 2, and 3 recognition-character lists on PDF pages 356-360 (printed pages 353-357) in their published order.
Each LF-terminated line is `level<TAB>character`; there are 246, 125, and 284 entries respectively, 655 unique characters in all.
Its SHA-256 is `9c9a4492ede75b6a23ed9fc580cd4a715aba7a6a36cbe95526880fb27ee163e8`.

The vendored notices are copied unchanged from the pinned Make Me a Hanzi commit.
The CC-CEDICT ZIP is a dated snapshot identified by its content hash because the export URL itself is mutable.
