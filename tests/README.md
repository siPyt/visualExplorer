# Running the offline tests

Use `node --test tests/*.test.cjs` with Node 24 and Chrome or Edge. Set `CHROME_PATH`
if needed. Tests use temporary browser profiles and leave learner data alone.

The workshop suite checks each guide route and replays the simulator actions. The
prediction suite exercises both layouts, review, the AI001 guard, the shared
coach and calculator input. It also checks the lesson text, loads all 96 scan
presets and checks worked readings from Chapters 0 and 11.

When editing a lab, quiz or drill, check its chapter assignment, answer
or length in `src/assets/js/study-progress.js` against the corresponding browser test.
