# Running the offline tests

Use `node --test tests/*.test.cjs` with Node 24 and Chrome or Edge. Set `CHROME_PATH`
if needed. Tests use temporary browser profiles and leave learner data alone.

`em-build.test.cjs` evaluates all 81 combinations across three equipment modules,
checks the reference expressions, and compares the 23 selected scans against
the corresponding simulator calculations. The extra Bad valve feedback sample
uses the written quality test. It exercises repair, fresh examples, learner-designed
tests, navigation, storage failure and independent progress at 390 and 1366 pixels.

The workshop suite checks each guide route and replays the simulator actions. The
prediction suite exercises both layouts, review, the AI001 guard, the shared
coach and calculator input. It also checks the lesson text, loads all 96 scan
presets and checks worked readings from Chapters 0 and 11.

`lessons.test.cjs` compares the introductory block examples with the output table,
checks searches for composite blocks and trim close, and verifies the 585 kg
cutoff in Lab 0A4. It follows the Inspector links, changes the target and scan
time, and checks that the pump diagram and Inspector agree with first-out
recording on and off. It checks all 830 action explanations in the guide and runs
each lab through the shortcut, undo and replay. It checks the nine process waste experiments
at 390 and 1366 pixels including wrong choices, retry, switching stages and isolation
from workshop scores. Use `node --test --test-concurrency=1 tests/*.test.cjs` to
avoid competing headless browsers on a busy PC.

`waste-practice.test.cjs` checks all 27 cases and 81 alternative snapshots
against the simulator, including exact boundary values. It exercises the
Chapter 11 link, phone and desktop layouts, hints, retry, worked answers,
resume, disabled storage, spaced review and isolation from lab credit.

If an action changes, update its observation in `src/assets/js/lab-lessons.js`.
The question is first, followed by one observation per action in order. Run
`.\build-pdf.ps1 -GuideOnly` with Node 24 and Chrome or Edge. Check the first and last
lab bookmarks, the Chapter 11 map, the numbered steps and nearby page references.

For a page-by-page PDF check, use a local Python environment with PyMuPDF.
The reader and simulator still run offline without Python. From the project root run
`python -X utf8 scripts/review-guide.py`. Add `--report pages.csv` for one row per
sheet. The check compares the printed references with actual PDF destinations,
checks each sheet's page number, margins, internal links and local exercise files,
and looks for each lab question and observation on the page of its bookmark.
It also checks that the 13 advanced pH lessons each fit on one sheet.

If pagination changed, run `python -X utf8 scripts/review-guide.py --refresh-pages`
to update the HTML page references from the PDF you just built. Rebuild the PDF
and rerun the check. Update the page references in README.md and WHERE_WE_ARE.txt.
Inspect the diagrams and the new page breaks visually.

The pH suite compares the model with the three printed traces for the first
61 samples of the mixing-delay exercise. It checks delay, the integral limit
pause, derivative response and slider extremes. The browser suite also changes
all seven pairs at two screen widths. If the model changes, update the SVG
and worked values in §11.8 and inspect the rebuilt PDF.

The §11.9 engineering tests verify the charge balance, capacity derivative,
identification, SIMC coefficients, limit behavior and numerical robustness
examples. A separate sinusoidal simulation checks the frequency calculation.
The browser tests complete the identification forms and all five diagnoses.
Use `node tests/ph-figures.cjs --write` to refresh the three §11.9 SVG figures
after changing the model. Check the nearby numerical explanations and PDF.

The shift practice tests cover all 72 exercise variants, dates, review intervals,
fresh retries and six packaging cases. They check that browser storage excludes
the draft handover. Both browser suites use `tests/browser.cjs`. After editing
practice content, print the first mixed round in a fresh browser profile and
the full batch casebook. Check the two-page and six-page PDFs respectively.

The pharmaceutical automation tests exercise 63 choices across 21 checks at
two widths. They verify topic links, review order, outcome flags, numerical
answers and the worked explanations in the print layout. After content changes,
print `pharma-study.html` to `Pharma_Automation.pdf` with the CSS Letter size
and browser headers and footers disabled. Verify seven lesson sheets, the
two-page Line 3 case and three pages of solutions.

When editing a lab, quiz or drill, check its chapter assignment, answer
or length in `src/assets/js/study-progress.js` against the corresponding browser test.
