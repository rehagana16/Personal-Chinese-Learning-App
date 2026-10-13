# Handwriting calibration

Measured on 2026-10-02 with the Task 4 pure domain grader.
This is a bounded geometric tracing validator, not free-form recognition or a measured human accuracy claim.

## Source and samples

The committed fixture is `packages/domain/test/fixtures/writing-calibration.json`.
Medians were extracted unchanged from `seeder/vendor/graphics.txt`, Make Me a Hanzi commit `bddc96d41bef78427ed0e034e9f7e31d71fd1b92`.
The verified SHA-256 is `a28c478b5178e98f67f510b2d52fde08a69dc664654ef43498253b9b764d46ee`.
The geometry license and upstream notices are retained in `seeder/vendor/ARPHICPL.TXT` and `seeder/vendor/MAKEME_A_HANZI_COPYING`.
Owner IDs were checked against a fresh pure `build_manifest(load_sources(...))` result, without database access.
Stroke indices are zero-based and remain in source order.

| Family | Owner ID | Stroke indices | Feature |
| --- | --- | --- | --- |
| Straight | `character:u4e00` | 0 | Long horizontal with natural median variation |
| Curved | `character:u5fc3` | 0 | Short curved descending stroke |
| Hook | `character:u5fc3` | 1 | Curved hook |
| Long hook | `component:u4e59` | 0 | Long compound direction changes and final rising hook |
| Ordered | `character:u6211` | 0, 1 | Two distinct strokes in original order |
| Negative y | `component:u5f66` | 8 | Final median point has y=-80 |

## Final constants and algorithm

No calibration change to the planned thresholds was needed for this matrix.
Remove adjacent duplicate points, reject empty or nonfinite geometry, reject mismatched stroke counts, and reject any stroke shorter than 4 source units.
Resample each stroke to 32 equally spaced arc-length positions, including both endpoints.
Normalize both inputs in the expected whole-glyph coordinate frame using `max(width, height, 128)` as the common scale.
Do not clamp negative coordinates, fit translation or rotation, or independently scale individual strokes.

| Check | Accepted range |
| --- | --- |
| Actual/reference original path length | 0.55 through 1.8 inclusive |
| Each endpoint error | At most 0.16 |
| Mean ordered sample error | At most 0.10 |
| Maximum ordered sample error | At most 0.22 |
| Endpoint direction | Positive dot product when normalized reference endpoint separation exceeds 0.08 |

Near-loops use ordered sample error to distinguish traversal rather than an unstable endpoint direction.
The standalone resampler returns an empty array for zero-length/nonfinite strokes or an invalid count (not a safe integer at least two); the grader separately enforces the 4-unit minimum.

## Recorded classifications and measurements

Every fixture accepts canonical geometry and deterministic jitter of 8 source units on each axis.
For point index i, jitter is x+8 for odd i and x-8 otherwise, with y-8 when i modulo 3 is nonzero and y+8 otherwise.
Every fixture rejects independently reversed stroke traversal, one missing stroke, and an added duplicate stroke.
The ordered fixture rejects swapping its two strokes.
Both hooks reject replacement by their endpoint-to-endpoint straight segment.
An additional synthetic square loop accepts forward traversal and rejects reversed traversal.
Adjacent duplicate points and denser sampling are accepted; excessive retracing, tiny/degenerate geometry, and translated individual strokes are rejected.

Measurements below use the same 32-position arc-length definition, calculated independently in a temporary Node script from the fixture.
For the two-stroke ordered sample, each column is the largest value among its strokes.

| Jitter sample | Length ratio | Endpoint error | Mean error | Maximum error |
| --- | ---: | ---: | ---: | ---: |
| Straight | 1.0181 | 0.0142 | 0.0105 | 0.0184 |
| Curved | 1.0918 | 0.0501 | 0.0303 | 0.0501 |
| Hook | 1.0474 | 0.0237 | 0.0174 | 0.0289 |
| Long hook | 1.0157 | 0.0169 | 0.0160 | 0.0270 |
| Ordered | 1.1279 | 0.0199 | 0.0388 | 0.0658 |
| Negative y | 1.0595 | 0.0321 | 0.0249 | 0.0511 |

The straightened hook has length ratio 0.4738, mean error 0.3586, and maximum error 0.5648.
The straightened long hook has length ratio 0.3933, mean error 0.3467, and maximum error 0.6975.
Both therefore fail independent length and point-error checks, despite identical endpoints.
Reversed fixture strokes have endpoint error at least 0.4855, well beyond 0.16.

## Limitations and verification boundary

Six curated source samples and synthetic adversarial cases do not estimate false acceptance or rejection rates across learners or the full corpus.
Whole-glyph tolerances can be permissive for small strokes within a large character; future human calibration should include those cases without claiming that current tests establish handwriting accuracy.
No browser input, API scheduling, persistence, or learner mastery integration is verified by these pure tests; API integration belongs to Task 5.
Text and speech answers cannot earn verified credit for `write-strokes`; absent server medians also fail closed.
Hearing mappings remain unchanged and `say` remains unscheduled.
