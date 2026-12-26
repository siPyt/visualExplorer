# Running the offline tests

Use `node --test tests/*.test.cjs` with Node 24 and Chrome or Edge. Set `CHROME_PATH`
if needed. Tests use temporary browser profiles and leave learner data alone.

The workshop suite checks each guide route and replays the simulator actions. The
prediction suite exercises both layouts, review, the AI001 guard, the shared
coach and calculator input. It also checks the lesson text, loads all 96 scan
presets and checks worked readings from Chapters 0 and 11.

`lessons.test.cjs` checks all 830 action explanations in the guide and runs each lab
through the shortcut, undo and replay. It checks the nine process waste experiments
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
