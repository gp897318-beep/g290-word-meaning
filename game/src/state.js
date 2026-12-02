// The world: one run of MEANING HUNT — five cases, each a definition to rebuild from a
// rack of letters while three suspects are cleared or eliminated. No drawing here; the
// renderer reads this state. Every move goes through a named function so the screenshot
// autopilot and the keyboard/mouse input play by the same rules.
import { DECOYS_PER_CASE, MOMENT_SECONDS, RUN, SCORE } from './config.js';
import { CASES, DECOY_LETTERS } from './words.js';
import { shuffled } from './random.js';

export const EVENT_SOLVED = 1;
export const EVENT_FAILED = 2;
export const EVENT_RUN_OVER = 4;

/** A case that is over, for the run tally: what happened and what it was worth. */
function caseRecord(entry, solved, points) {
  return { word: entry.word, solved, points };
}

export function createWorld(random) {
  const state = {
    screen: 'title',
    run: null,
    current: null,
    moment: '',
    momentLeft: 0,
    message: '',
    messageLeft: 0,
    attract: 0,
    lead: null,
    best: 0,
  };

  /** Deal one case: pick its word, shuffle its suspects, build its letter rack. */
  function dealCase(entry) {
    const answer = entry.word;
    const decoys = [];
    const pool = shuffled(DECOY_LETTERS.filter((ch) => !answer.includes(ch)), random);
    for (let i = 0; i < DECOYS_PER_CASE; i += 1) decoys.push(pool[i]);
    const rack = shuffled(
      answer.split('').concat(decoys).map((ch, i) => ({
        letter: ch,
        used: false,
        decoy: i >= answer.length,
        struck: false,
        id: i,
      })),
      random,
    );
    const suspects = shuffled(entry.suspects, random).map((s) => ({
      word: s.word,
      statement: s.statement,
      correct: s.word === answer,
      status: 'suspect',
    }));
    // The Informant lead clears one wrong suspect before the case begins.
    if (state.lead === 'INFORMANT') {
      const wrong = suspects.find((s) => !s.correct);
      if (wrong) wrong.status = 'cleared';
    }
    return {
      entry,
      answer,
      suspects,
      rack,
      slots: new Array(answer.length).fill(''),
      timeLeft: RUN.caseSeconds + (state.lead === 'EXTRA TIME' ? 15 : 0),
      solved: false,
      failed: false,
      between: 0,
    };
  }

  function startCase(index) {
    state.current = dealCase(state.run.order[index]);
    state.moment = '';
    state.momentLeft = 0;
    state.message = `CASE ${index + 1}: read the file, clear the innocent, spell the word.`;
    state.messageLeft = 3;
  }

  function showMoment(text) {
    state.moment = text;
    state.momentLeft = MOMENT_SECONDS;
  }

  function showMessage(text, seconds) {
    state.message = text;
    state.messageLeft = seconds || 2;
  }

  /** Begin a fresh run: five cases drawn from the case files, in seeded order. */
  function startRun() {
    state.run = {
      order: shuffled(CASES, random).slice(0, RUN.cases),
      index: 0,
      score: 0,
      solved: 0,
      eliminated: 0,
      hints: 0,
      wrongSubmits: 0,
      timeBonus: 0,
      records: [],
    };
    state.screen = 'play';
    startCase(0);
  }

  function endRun() {
    state.screen = 'over';
    return EVENT_RUN_OVER;
  }

  function nextCase() {
    const run = state.run;
    run.index += 1;
    if (run.index >= RUN.cases) return endRun();
    startCase(run.index);
    return 0;
  }

  /** The letters the player has placed so far, as one word. */
  function placedWord() {
    return state.current.slots.join('');
  }

  /** Put a rack letter into the first empty slot; returns false when the rack letter is spent. */
  function pickLetter(id) {
    const current = state.current;
    if (!current || current.solved || current.failed) return false;
    const tile = current.rack.find((t) => t.id === id);
    if (!tile || tile.used || tile.struck) return false;
    const slot = current.slots.indexOf('');
    if (slot === -1) return false;
    current.slots[slot] = tile.letter;
    tile.used = true;
    return true;
  }

  /** Take back the last placed letter. */
  function takeBack() {
    const current = state.current;
    if (!current || current.solved || current.failed) return false;
    for (let i = current.slots.length - 1; i >= 0; i -= 1) {
      if (current.slots[i] !== '') {
        const letter = current.slots[i];
        current.slots[i] = '';
        const tile = current.rack.find((t) => t.used && t.letter === letter);
        if (tile) tile.used = false;
        return true;
      }
    }
    return false;
  }

  /** Type a letter from the keyboard: the first unused matching rack tile. */
  function typeLetter(ch) {
    const current = state.current;
    if (!current || current.solved || current.failed) return false;
    const tile = current.rack.find((t) => !t.used && !t.struck && t.letter === ch);
    return tile ? pickLetter(tile.id) : false;
  }

  /** Check the placed word against the answer. */
  function submitWord() {
    const current = state.current;
    if (!current || current.solved || current.failed) return 0;
    if (placedWord().length < current.answer.length) {
      showMessage('The word is not finished yet — fill every slot.', 2);
      return 0;
    }
    if (placedWord() === current.answer) {
      const points = SCORE.solveBase + SCORE.solvePerSecondLeft * Math.ceil(current.timeLeft);
      state.run.score += points;
      state.run.solved += 1;
      state.run.timeBonus += SCORE.solvePerSecondLeft * Math.ceil(current.timeLeft);
      state.run.records.push(caseRecord(current.entry, true, points));
      current.solved = true;
      current.between = 1.6;
      showMoment(`CASE SOLVED! +${points}`);
      return EVENT_SOLVED;
    }
    state.run.wrongSubmits += 1;
    current.timeLeft = Math.max(0, current.timeLeft - SCORE.wrongSubmitSeconds);
    showMoment(`WRONG WORD −${SCORE.wrongSubmitSeconds}s`);
    return 0;
  }

  /** Clear or condemn a suspect: right clears for evidence, wrong costs case time. */
  function judgeSuspect(index) {
    const current = state.current;
    if (!current || current.solved || current.failed) return 0;
    const suspect = current.suspects[index];
    if (!suspect || suspect.status !== 'suspect') return 0;
    if (suspect.correct) {
      suspect.status = 'cleared';
      state.run.score += SCORE.eliminateCorrect;
      state.run.eliminated += 1;
      showMoment(`INNOCENT CLEARED! +${SCORE.eliminateCorrect}`);
    } else {
      suspect.status = 'condemned';
      current.timeLeft = Math.max(0, current.timeLeft - SCORE.wrongEliminateSeconds);
      showMoment(`WRONG SUSPECT! −${SCORE.wrongEliminateSeconds}s`);
    }
    return 0;
  }

  /** Reveal the next unfilled letter of the answer, at the cost of case time. */
  function revealLetter() {
    const current = state.current;
    if (!current || current.solved || current.failed) return false;
    const cost = state.lead === 'MAGNIFIER' ? 5 : SCORE.revealSeconds;
    const slot = current.slots.findIndex((s) => s === '');
    if (slot === -1) return false;
    const letter = current.answer[slot];
    const tile = current.rack.find((t) => !t.used && !t.struck && t.letter === letter);
    if (tile) {
      tile.used = true;
      current.slots[slot] = letter;
    } else {
      current.slots[slot] = letter;
    }
    current.timeLeft = Math.max(0, current.timeLeft - cost);
    state.run.hints += 1;
    showMessage(`Revealed “${letter}” — the clock cost ${cost} s.`, 2);
    return true;
  }

  /** Strike one decoy letter off the rack, at the cost of case time. */
  function strikeDecoy() {
    const current = state.current;
    if (!current || current.solved || current.failed) return false;
    const tile = current.rack.find((t) => t.decoy && !t.used && !t.struck);
    if (!tile) {
      showMessage('No decoy left to strike.', 2);
      return false;
    }
    tile.struck = true;
    current.timeLeft = Math.max(0, current.timeLeft - SCORE.strikeSeconds);
    state.run.hints += 1;
    showMessage(`Struck decoy “${tile.letter}” — the clock cost ${SCORE.strikeSeconds} s.`, 2);
    return true;
  }

  /** Choose one of the three leads for the next run, then start it. */
  function chooseLead(index) {
    state.lead = ['MAGNIFIER', 'INFORMANT', 'EXTRA TIME'][index] || null;
    startRun();
  }

  /** Advance the world one fixed step. `attract` runs the title screen's idle drift. */
  function step(dt, attract) {
    state.attract += dt;
    if (state.momentLeft > 0) state.momentLeft -= dt;
    if (state.messageLeft > 0) state.messageLeft -= dt;
    const current = state.current;
    if (!current || state.screen !== 'play') return 0;
    if (current.solved) {
      current.between -= dt;
      if (current.between <= 0) return nextCase();
      return 0;
    }
    if (current.failed) {
      current.between -= dt;
      if (current.between <= 0) return nextCase();
      return 0;
    }
    current.timeLeft -= dt;
    if (current.timeLeft <= 0) {
      current.timeLeft = 0;
      current.failed = true;
      current.between = 1.6;
      state.run.records.push(caseRecord(current.entry, false, 0));
      showMoment('TIME UP — THE SUSPECT SLIPPED AWAY');
      return EVENT_FAILED;
    }
    return 0;
  }

  function reset() {
    state.run = null;
    state.current = null;
    state.screen = 'title';
    state.moment = '';
    state.message = '';
    state.lead = null;
  }

  return {
    state,
    reset,
    startRun,
    step,
    pickLetter,
    takeBack,
    typeLetter,
    submitWord,
    judgeSuspect,
    revealLetter,
    strikeDecoy,
    chooseLead,
    placedWord,
  };
}
