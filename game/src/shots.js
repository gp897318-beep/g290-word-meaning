// The screenshot scenes behind ?shot=start|play|play2|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a scripted detective
// (clear the innocent suspect, spell the answer from the rack, submit), so the frame is what
// a short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;

/** Spell the current case's answer from the rack, letter by letter. */
function spellAnswer(world) {
  const current = world.state.current;
  for (const ch of current.answer) {
    const tile = current.rack.find((t) => !t.used && !t.struck && t.letter === ch);
    if (tile) world.pickLetter(tile.id);
  }
}

/** Judge the one suspect whose statement matches the case file. */
function clearInnocent(world) {
  const current = world.state.current;
  const index = current.suspects.findIndex((s) => s.correct);
  if (index >= 0) world.judgeSuspect(index);
}

/** Step the world forward until the case index changes or the run ends. */
function stepUntilCase(world, index, maxSeconds) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, false);
    if (world.state.screen !== 'play') return;
    if (world.state.run.index !== index) return;
  }
}

/** Solve the current case cleanly: clear the innocent, spell, submit. */
function solveCase(world) {
  clearInnocent(world);
  spellAnswer(world);
  world.submitWord();
  stepUntilCase(world, world.state.run.index, 3);
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'play2' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startRun();
  if (name === 'play') {
    // Case 1 solved cleanly; case 2 mid-play: innocent cleared, three letters placed,
    // one letter revealed — the moment banner still up.
    solveCase(world);
    clearInnocent(world);
    const current = world.state.current;
    for (const ch of current.answer.slice(0, 3)) {
      const tile = current.rack.find((t) => !t.used && !t.struck && t.letter === ch);
      if (tile) world.pickLetter(tile.id);
    }
    world.revealLetter();
    for (let i = 0; i < 0.4 / STEP; i += 1) world.step(STEP, false);
    return { screen: SCREEN_PLAY, best: world.state.run.score };
  }
  if (name === 'play2') {
    // Cases 1 and 2 solved; case 3 under pressure: a wrong word submitted first
    // (the moment banner shows the cost), then the true letters going in, clock low.
    solveCase(world);
    solveCase(world);
    const current = world.state.current;
    const decoys = current.rack.filter((t) => t.decoy && !t.struck);
    for (let i = 0; i < current.answer.length && i < decoys.length; i += 1) world.pickLetter(decoys[i].id);
    // Fill any remaining slots with whatever is left, then submit the wrong word.
    while (world.placedWord().length < current.answer.length) {
      const tile = current.rack.find((t) => !t.used && !t.struck);
      if (!tile) break;
      world.pickLetter(tile.id);
    }
    world.submitWord();
    while (world.placedWord().length > 0) world.takeBack();
    for (const ch of current.answer.slice(0, 4)) {
      const tile = current.rack.find((t) => !t.used && !t.struck && t.letter === ch);
      if (tile) world.pickLetter(tile.id);
    }
    current.timeLeft = 14;
    for (let i = 0; i < 0.3 / STEP; i += 1) world.step(STEP, false);
    return { screen: SCREEN_PLAY, best: world.state.run.score };
  }
  // end: play the whole run through to the tally screen.
  for (let guard = 0; guard < 5; guard += 1) {
    if (world.state.screen !== 'play') break;
    solveCase(world);
  }
  for (let i = 0; i < 3 / STEP && world.state.screen === 'play'; i += 1) world.step(STEP, false);
  return { screen: world.state.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.state.run.score };
}
