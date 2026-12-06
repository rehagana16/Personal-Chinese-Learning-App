# First Numbers recordings

Wei Gao and Nicolas Vion are credited by the Shtooka Project for these recordings from a Beijing speaker.
The recordings are licensed [Creative Commons Attribution 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/).
The application uses local MP3 conversions of the source Ogg recordings at 22,050 Hz mono and 64 kbps.
The browser plays the lesson recordings at 0.65x with pitch preservation.

| Local MP3 | Word | Source |
| --- | --- | --- |
| `yi1.mp3` | 一 / yī | [Zh-yī.ogg](https://commons.wikimedia.org/wiki/File:Zh-y%C4%AB.ogg) |
| `er4.mp3` | 二 / èr | [Zh-èr.ogg](https://commons.wikimedia.org/wiki/File:Zh-%C3%A8r.ogg) |
| `san1.mp3` | 三 / sān | [Zh-sān.ogg](https://commons.wikimedia.org/wiki/File:Zh-s%C4%81n.ogg) |

## Introductions preview

`introductions-01.mp3` through `introductions-06.mp3` are synthesized from original scripts with [Kokoro 1.1 Mandarin](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) and the pinned [ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1).
The files support the local preview and await Mandarin-speaker review before course release.
Reproduce them with `uv run --with kokoro-onnx==0.6.1 --with "misaki[zh]==0.9.4" --with scipy python art/render-introductions.py model.onnx voices.bin apps/api/src/media/recordings`.
The renderer checks the input hashes before generating audio.
Pass `--chapter notice-board` to generate the six Notice Board MP3s with the same pinned assets and runtime.
Use `--chapter calendar-time` for the calendar-and-minutes exchange and four daily schedule recordings, and add `--vocabulary` for the twenty isolated words.

The [dialogue scripts](dialogue.json) also include the six Supply Stall order recordings.
Use `--chapter supply-stall` for those clips.
Use `--chapter weather-pavilion` for the six forecasts.
Use `--chapter weather-rain` for the rain-and-snow exchange and four precipitation forecasts, and add `--vocabulary` for the nine isolated words.
Use `--chapter village-gate` for the gate exchange and four location reports.
Use `--chapter gate-places` for the place-description exchange and four preference reports, and add `--vocabulary` for the twelve isolated words.
Use `--chapter home-directions` for the home-directions exchange and four spatial-location recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter welcome-pavilion` for the visitor and host exchange and four visitor prompts.
Use `--chapter welcome-requests` for the polite-request exchange and four guest voice prompts, and add `--vocabulary` for the twelve isolated words.
Use `--chapter social-calls` for the phone-calls exchange and four household-update recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter tea-house` for the host and guest exchange and four spoken food and drink preferences.
Use `--chapter tea-meals` for the cooking exchange and four daily meal plans, and add `--vocabulary` for the fourteen isolated words.
Use `--chapter garden` for the family preference exchange and four listening prompts, and add `--vocabulary` for the twelve isolated chunks.
Use `--chapter garden-plans` for the Sunday invitation exchange and four weekend-plan recordings, and add `--vocabulary` for the sixteen isolated words.
Use `--chapter classroom` for the question, reply and four spoken study plans, and add `--vocabulary` for the eleven isolated chunks.
Use `--chapter class-studies` for the school-identity exchange and four spoken skill profiles, and add `--vocabulary` for the sixteen isolated words.
Use `--chapter study-senses` for the comprehension-and-rest exchange and four qualifier-action recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter school-yard` for the exchange and four after-class plans, and add `--vocabulary` for the thirteen isolated chunks.
Use `--chapter yard-campus` for the campus-room exchange and four daily-routine recordings, and add `--vocabulary` for the eighteen isolated words.
Use `--chapter workshop` for the doctor exchange and four family workplace recordings, and add `--vocabulary` for the fourteen isolated words.
Use `--chapter work-jobs` for the occupation-and-schedule exchange and four daily work-schedule recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter festival-kitchen` for the guest exchange and four family food preferences, and add `--vocabulary` for the fifteen isolated words.
Use `--chapter kitchen-feast` for the family festival-dining exchange and four yearly festival-habit recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter hsk1-mock` for the unseen HSK 1 integrated mock briefing and four multi-domain scenarios, and add `--vocabulary` for the twenty review warm-up words.
Use `--chapter hsk2-transit` for the HSK 2 Cloud Harbor transit exchange and four city-direction recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-travel` for the HSK 2 Cloud Harbor flights-and-hotel exchange and four spatial-position recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-cafe` for the HSK 2 Harbor Teahouse & Cafe exchange and four drink-pairing recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-shop` for the HSK 2 Harbor Boutique colors-and-shopping exchange and four color-item recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-sports` for the HSK 2 Harbor Sports Park exchange and four weather-sport recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-hobby` for the HSK 2 Harbor Arts Stage exchange and four hobby-cue recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-health` for the HSK 2 Harbor Pharmacy & Home exchange and four symptom-remedy recordings, and add `--vocabulary` for the twenty isolated HSK 2 words.
Use `--chapter hsk2-family` for the HSK 2 Harbor Family Courtyard exchange and four celebration-visit recordings, and add `--vocabulary` for the eighteen isolated HSK 2 words.
Use `--chapter hsk2-school` for the HSK 2 Harbor High School & Hall exchange and four classroom-direction recordings, and add `--vocabulary` for the eighteen isolated HSK 2 words.
Use `--chapter hsk2-online` for the HSK 2 Harbor Study Lounge exchange and four online-study recordings, and add `--vocabulary` for the eighteen isolated HSK 2 words.
Use `--chapter hsk2-mock` for the unseen HSK 2 integrated mock briefing and four cross-harbor scenarios, and add `--vocabulary` for the twenty review warm-up words.
Use `--chapter hsk3-errands` for the HSK 3 Jade Citadel office-errands exchange and four floor-service recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-profiles` for the HSK 3 Citadel Registry profiles-and-documents exchange and four resident-request recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-office` for the HSK 3 Citadel Office Tower meetings-and-decisions exchange and four office-action recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-career` for the HSK 3 Citadel Office workflow-and-email exchange and four office-channel recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-reports` for the HSK 3 Citadel Office career-growth-and-vacation exchange and four report-plan recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-dining` for the HSK 3 Citadel Dining Hall menu-and-hosting exchange and four dining-order recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-wardrobe` for the HSK 3 Citadel Market produce-clothes-and-banking exchange and four payment-purchase recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-gifts` for the HSK 3 Citadel Market gift-sizing-and-comparison exchange and four gift-tag recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-rail` for the HSK 3 Citadel High-Speed Rail departures-and-pickup exchange and four station-mode recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-compass` for the HSK 3 Citadel Rail compass-directions-and-maps exchange and four direction-stop recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-clinic` for the HSK 3 Citadel Wellness Clinic checkup-and-hygiene exchange and four wellness-routine recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-home` for the HSK 3 Citadel Residence home-appliances-and-chores exchange and four appliance-cue recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-seasons` for the HSK 3 Emerald Peaks seasons-and-landscapes exchange and four sky-scene recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-zoo` for the HSK 3 Emerald Peaks wildlife-and-parks exchange and four reserve-sight recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-arena` for the HSK 3 Emerald Peaks stadium-matches-and-games exchange and four arena-event recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-arts` for the HSK 3 Emerald Peaks music-photography-and-culture exchange and four arts-feature recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-campus` for the HSK 3 Emerald Peaks campus-and-library exchange and four study-resource recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-study` for the HSK 3 Emerald Peaks languages-dictionaries-and-math exchange and four study-method recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-usage` for the HSK 3 Emerald Peaks common-usage-and-advice exchange and four usage-cue recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-feelings` for the HSK 3 Emerald Peaks emotions-and-worries exchange and four mood-cue recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-fellowship` for the HSK 3 Emerald Peaks fellowship-and-holiday exchange and four gathering-cue recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-time` for the HSK 3 Emerald Peaks timeline-and-duration exchange and four time-span recordings, and add `--vocabulary` for the twenty isolated HSK 3 words.
Use `--chapter hsk3-sequence` for the HSK 3 Emerald Peaks sequence-and-boundaries exchange and four ordering recordings, and add `--vocabulary` for the eighteen isolated HSK 3 words.
Use `--chapter hsk3-logic` for the HSK 3 Emerald Peaks conditions-and-purpose exchange and four connector recordings, and add `--vocabulary` for the sixteen isolated HSK 3 words.
Use `--chapter hsk3-discourse` for the HSK 3 Emerald Peaks impressions-and-transformations exchange and four viewpoint recordings, and add `--vocabulary` for the sixteen isolated HSK 3 words.
Use `--chapter hsk3-mock` for the unseen HSK 3 integrated mock briefing and four cross-world scenarios, and add `--vocabulary` for the twenty review warm-up words.
Use `--chapter clinic` for the illness exchange and four wishes, and add `--vocabulary` for the ten isolated chunks.
Use `--chapter clinic-care` for the visit-and-reassurance exchange and four medical-advice recordings, and add `--vocabulary` for the sixteen isolated words.
Use `--chapter market` for the shopper exchange and four recordings in which the seller quotes two prices.
Add `--vocabulary` for the ten isolated words.
Use `--chapter market-shopping` for the stock-and-value exchange and four shopping-intent recordings, and add `--vocabulary` for the sixteen isolated words.
Use `--chapter shop-pets` for the shop-demonstratives exchange and four pet-and-clothing recordings, and add `--vocabulary` for the twenty isolated words.
Use `--chapter village-station` for the departure-time exchange and four two-leg travel plans.
Use `--chapter station-trips` for the route-and-companion exchange and four destination reports, and add `--vocabulary` for the fourteen isolated words.
Add `--vocabulary` with any chapter to render its isolated words from the [vocabulary manifest](vocabulary.json).
The lesson catalog reads the same manifest to associate each written form, reading, meaning, and MP3.
