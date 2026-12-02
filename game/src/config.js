// Every tuning number and colour for MEANING HUNT in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. Detective-agency palette: deep ink navy, brass gold, paper cream.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many cases make one run, and how long the case clock runs. */
export const RUN = { cases: 5, caseSeconds: 90 };

/** Scoring: what each move is worth, and what each hint costs in case-clock seconds. */
export const SCORE = {
  solveBase: 100,
  solvePerSecondLeft: 5,
  eliminateCorrect: 150,
  wrongSubmitSeconds: 5,
  wrongEliminateSeconds: 15,
  revealSeconds: 10,
  strikeSeconds: 5,
};

/** Letters added to the rack that are not in the answer, per case. */
export const DECOYS_PER_CASE = 4;

/** How long a big moment banner ("SUSPECT ELIMINATED!") stays on screen, in seconds. */
export const MOMENT_SECONDS = 2.2;

/** Grades by final score, best first. */
export const GRADES = [
  { min: 1400, grade: 'S', label: 'MASTER DETECTIVE' },
  { min: 1000, grade: 'A', label: 'SHARP SLEUTH' },
  { min: 650, grade: 'B', label: 'STEADY INVESTIGATOR' },
  { min: 350, grade: 'C', label: 'ROOKIE ON THE BEAT' },
  { min: 0, grade: 'D', label: 'CASE GONE COLD' },
];

/** The three leads offered at the end of a run, for the next run. */
export const LEADS = [
  { name: 'MAGNIFIER', text: 'Reveal a letter costs 5 s, not 10 s.' },
  { name: 'INFORMANT', text: 'One suspect is cleared before each case.' },
  { name: 'EXTRA TIME', text: '+15 s on every case clock.' },
];

export const PALETTE = {
  backdrop: '#14100c',
  ink: '#1d2733',
  panel: '#232c3a',
  panelEdge: '#3a4a61',
  paper: '#f2e8d5',
  paperDim: '#d8cbb0',
  brass: '#d9a441',
  brassDim: '#a87c2e',
  red: '#d95f4b',
  green: '#7fb069',
  text: '#f2e8d5',
  muted: '#9aa5b5',
  dark: '#14100c',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'meaning-hunt.best';
export const RUNS_KEY = 'meaning-hunt.runs';
