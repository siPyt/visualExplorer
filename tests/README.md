# Running the offline tests

Use `node --test tests/*.test.cjs` with Node 24 and Chrome or Edge. Set `CHROME_PATH`
if needed. Tests use temporary browser profiles and leave learner data alone.

The workshop suite checks each guide route and replays the simulator actions. The
prediction suite exercises both layouts, review, the AI001 guard, the shared
coach and calculator input. It also checks the lesson text, loads all 96 scan
presets and checks worked readings from Chapters 0 and 11.

The pH suite compares the model with the three printed traces for the first
61 samples of the mixing-delay exercise. It checks delay, the integral limit
pause, derivative response and slider extremes. The browser suite also changes
all seven pairs at two screen widths. If the model changes, update the SVG
and worked values in §11.8 and inspect the rebuilt PDF.

When editing a lab, quiz or drill, check its chapter assignment, answer
or length in `src/assets/js/study-progress.js` against the corresponding browser test.
