// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The same layout functions that draw the buttons, rack tiles and suspect cards also
// answer hit tests, so a click lands exactly where the picture says it does.
import { FIELD, FONT, FONT_UI, GRADES, LEADS, PALETTE, RUN } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOP_BAR = 64;
const LEFT = { x: 24, y: 84, w: 336, h: 480 };
const RIGHT = { x: 920, y: 84, w: 336, h: 480 };
const CENTER = { x: 384, w: 512 };
const TILE = 56;
const TILE_GAP = 8;

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, cssW: 0, cssH: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    view.cssW = window.innerWidth;
    view.cssH = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  /** Canvas CSS pixels into playfield coordinates. */
  function toLogical(cx, cy) {
    return { x: (cx * (window.devicePixelRatio || 1) - view.x) / view.scale, y: (cy * (window.devicePixelRatio || 1) - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font || FONT_UI}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT_UI}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h, fill) {
    context.fillStyle = fill || PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function button(x, y, w, h, label, sub, enabled, accent) {
    context.fillStyle = enabled === false ? '#3a3f4a' : accent ? PALETTE.brass : '#2f3a4d';
    context.fillRect(x, y, w, h);
    context.strokeStyle = accent ? PALETTE.brassDim : PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, w - 2, h - 2);
    text(label, x + w / 2, y + 24, 16, enabled === false ? PALETTE.muted : PALETTE.text, 'center');
    if (sub) text(sub, x + w / 2, y + h - 10, 12, PALETTE.muted, 'center');
  }

  function clockText(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // ---- layout: the same rectangles the drawer paints and the hit test reads ----

  function rackTiles(current) {
    const tiles = [];
    const perRow = 6;
    const rowWidth = perRow * TILE + (perRow - 1) * TILE_GAP;
    const x0 = CENTER.x + (CENTER.w - rowWidth) / 2;
    current.rack.forEach((tile, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      tiles.push({ tile, x: x0 + col * (TILE + TILE_GAP), y: 196 + row * (TILE + TILE_GAP), w: TILE, h: TILE });
    });
    return tiles;
  }

  function slotBoxes(current) {
    const n = current.answer.length;
    const w = 56;
    const total = n * w + (n - 1) * 8;
    const x0 = CENTER.x + (CENTER.w - total) / 2;
    const boxes = [];
    for (let i = 0; i < n; i += 1) boxes.push({ x: x0 + i * (w + 8), y: 108, w, h: 64 });
    return boxes;
  }

  function playButtons() {
    const labels = [
      { kind: 'reveal', label: 'REVEAL', sub: 'H · −10 s' },
      { kind: 'strike', label: 'STRIKE DECOY', sub: 'X · −5 s' },
      { kind: 'submit', label: 'SUBMIT WORD', sub: 'ENTER' },
      { kind: 'clear', label: 'UNDO LETTER', sub: 'BACKSPACE' },
    ];
    const w = 122;
    const gap = 8;
    const total = 4 * w + 3 * gap;
    const x0 = CENTER.x + (CENTER.w - total) / 2;
    return labels.map((b, i) => ({ ...b, x: x0 + i * (w + gap), y: 356, w, h: 48 }));
  }

  function suspectCards(current) {
    return current.suspects.map((s, i) => ({
      suspect: s,
      index: i,
      x: RIGHT.x + 12,
      y: RIGHT.y + 44 + i * 148,
      w: RIGHT.w - 24,
      h: 136,
    }));
  }

  function startButton() {
    return { x: 490, y: 470, w: 300, h: 64 };
  }

  function leadCards() {
    return LEADS.map((lead, i) => ({
      lead,
      index: i,
      x: 190 + i * 310,
      y: 470,
      w: 290,
      h: 130,
    }));
  }

  /** What a click at playfield coordinates means on this screen, or null. */
  function locateAction(state, screen, x, y) {
    const inside = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (screen === SCREEN_TITLE) {
      if (inside(startButton())) return { kind: 'start' };
      return null;
    }
    if (screen === SCREEN_OVER) {
      for (const card of leadCards()) if (inside(card)) return { kind: 'lead', index: card.index };
      return null;
    }
    if (screen !== SCREEN_PLAY || !state.current) return null;
    for (const t of rackTiles(state.current)) if (inside(t)) return { kind: 'rack', id: t.tile.id };
    for (const card of suspectCards(state.current)) if (inside(card)) return { kind: 'suspect', index: card.index };
    for (const b of playButtons()) if (inside(b)) return { kind: b.kind };
    return null;
  }

  // ---- screens ----

  function drawBackdrop(state) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint drifting letters behind everything: the title screen's idle motion.
    context.save();
    context.globalAlpha = 0.07;
    const letters = 'MEANINGHUNT';
    for (let i = 0; i < 14; i += 1) {
      const lx = ((i * 173 + state.attract * 12) % 1400) - 60;
      const ly = 60 + ((i * 97) % 640);
      text(letters[i % letters.length], lx, ly, 44, PALETTE.brass, 'left', FONT);
    }
    context.restore();
  }

  function drawTopBar(state, screen, best) {
    context.fillStyle = PALETTE.ink;
    context.fillRect(0, 0, FIELD.width, TOP_BAR);
    context.fillStyle = PALETTE.brass;
    context.fillRect(0, TOP_BAR - 3, FIELD.width, 3);
    text('MEANING HUNT', 24, 40, 26, PALETTE.brass, 'left', FONT);
    text('THE LEXICON BUREAU', 24, 56, 11, PALETTE.muted, 'left');
    const run = state.run;
    if (run && state.current && screen !== SCREEN_OVER) {
      const caseNo = Math.min(run.index + 1, RUN.cases);
      text(`CASE ${caseNo} / ${RUN.cases}`, 640, 30, 18, PALETTE.text, 'center');
      text(state.current.entry.word.length + ' LETTERS · 3 SUSPECTS', 640, 52, 12, PALETTE.muted, 'center');
      const low = state.current.timeLeft <= 15;
      text(clockText(state.current.timeLeft), 1010, 42, 30, low ? PALETTE.red : PALETTE.text, 'center', FONT);
      text('CASE CLOCK', 1010, 58, 10, PALETTE.muted, 'center');
      text(`SCORE ${run.score}`, 1256, 32, 18, PALETTE.brass, 'right');
      text(`EVIDENCE ${run.eliminated} · BEST ${Math.max(best, run.score)}`, 1256, 54, 12, PALETTE.muted, 'right');
    } else if (run && screen === SCREEN_OVER) {
      text('RUN COMPLETE', 640, 30, 18, PALETTE.text, 'center');
      text('THE BUREAU HAS THE TALLY', 640, 52, 12, PALETTE.muted, 'center');
      text(`SCORE ${run.score}`, 1256, 32, 18, PALETTE.brass, 'right');
      text(`EVIDENCE ${run.eliminated} · BEST ${Math.max(best, run.score)}`, 1256, 54, 12, PALETTE.muted, 'right');
    } else {
      text('5 CASES · 18 WORDS · 3 SUSPECTS EACH', 640, 40, 16, PALETTE.text, 'center');
      text(`BEST ${best}`, 1180, 40, 16, PALETTE.brass, 'right');
    }
  }

  function drawCaseFile(state) {
    panel(LEFT.x, LEFT.y, LEFT.w, LEFT.h);
    text('CASE FILE', LEFT.x + 16, LEFT.y + 30, 15, PALETTE.brass, 'left');
    context.fillStyle = PALETTE.brass;
    context.fillRect(LEFT.x + 16, LEFT.y + 40, LEFT.w - 32, 2);
    const current = state.current;
    if (!current) return;
    context.font = `24px ${FONT}`;
    const lines = wrapText(context, `“${current.entry.definition}”`, LEFT.w - 32);
    let y = LEFT.y + 84;
    for (const line of lines) {
      text(line, LEFT.x + 16, y, 24, PALETTE.paper, 'left', FONT);
      y += 30;
    }
    y += 8;
    text('— WITNESS STATEMENT, CASE FILE', LEFT.x + 16, y, 12, PALETTE.muted, 'left');
    y += 36;
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(LEFT.x + 16, y, LEFT.w - 32, 1);
    y += 26;
    text('THE TWIST', LEFT.x + 16, y, 14, PALETTE.brass, 'left');
    y += 22;
    context.font = `14px ${FONT_UI}`;
    const twist = [
      'Three suspects. Only one statement',
      'means the same as the definition.',
      'Clear the innocent (+150) —',
      'condemn the wrong one and the',
      'clock costs you 15 s.',
    ];
    for (const line of twist) {
      text(line, LEFT.x + 16, y, 14, PALETTE.paperDim, 'left');
      y += 20;
    }
    y += 16;
    text('HOW TO PLAY', LEFT.x + 16, y, 14, PALETTE.brass, 'left');
    y += 22;
    const how = [
      'CLICK letters or TYPE to spell',
      'ENTER submits · BACKSPACE undoes',
      'H reveals a letter (−10 s)',
      'X strikes a decoy (−5 s)',
      '1 / 2 / 3 judges a suspect',
    ];
    for (const line of how) {
      text(line, LEFT.x + 16, y, 13, PALETTE.muted, 'left');
      y += 19;
    }
  }

  function drawSuspects(state) {
    panel(RIGHT.x, RIGHT.y, RIGHT.w, RIGHT.h);
    text('SUSPECT BOARD', RIGHT.x + 16, RIGHT.y + 30, 15, PALETTE.brass, 'left');
    context.fillStyle = PALETTE.brass;
    context.fillRect(RIGHT.x + 16, RIGHT.y + 40, RIGHT.w - 32, 2);
    const current = state.current;
    if (!current) return;
    for (const card of suspectCards(current)) {
      const s = card.suspect;
      const cleared = s.status === 'cleared';
      const condemned = s.status === 'condemned';
      context.fillStyle = cleared ? '#2c4636' : condemned ? '#4a2a24' : '#2f3a4d';
      context.fillRect(card.x, card.y, card.w, card.h);
      context.strokeStyle = cleared ? PALETTE.green : condemned ? PALETTE.red : PALETTE.panelEdge;
      context.lineWidth = 2;
      context.strokeRect(card.x + 1, card.y + 1, card.w - 2, card.h - 2);
      text(s.word, card.x + 14, card.y + 32, 22, cleared ? PALETTE.green : condemned ? PALETTE.red : PALETTE.text, 'left', FONT);
      const status = cleared ? '✓ CLEARED — INNOCENT' : condemned ? '✗ CONDEMNED — WRONG CALL' : 'SUSPECT — CLICK TO JUDGE';
      text(status, card.x + card.w - 14, card.y + 30, 11, cleared ? PALETTE.green : condemned ? PALETTE.red : PALETTE.brass, 'right');
      context.font = `13px ${FONT_UI}`;
      const lines = wrapText(context, `“${s.statement}”`, card.w - 28);
      let y = card.y + 62;
      for (const line of lines) {
        text(line, card.x + 14, y, 13, PALETTE.paperDim, 'left');
        y += 18;
      }
      text(s.correct && cleared ? 'Matched the case file exactly.' : 'Press 1 / 2 / 3 to judge', card.x + 14, card.y + card.h - 12, 11, PALETTE.muted, 'left');
    }
  }

  function drawPlay(state) {
    const current = state.current;
    drawCaseFile(state);
    drawSuspects(state);
    if (!current) return;
    // Answer slots.
    text('SPELL THE WORD', CENTER.x + CENTER.w / 2, 96, 13, PALETTE.brass, 'center');
    slotBoxes(current).forEach((box, i) => {
      context.fillStyle = current.slots[i] ? '#2f3a4d' : '#1d2733';
      context.fillRect(box.x, box.y, box.w, box.h);
      context.strokeStyle = current.solved ? PALETTE.green : PALETTE.brassDim;
      context.lineWidth = 2;
      context.strokeRect(box.x + 1, box.y + 1, box.w - 2, box.h - 2);
      if (current.slots[i]) text(current.slots[i], box.x + box.w / 2, box.y + 44, 30, PALETTE.text, 'center', FONT);
    });
    // Letter rack.
    text('THE LETTER RACK — CLICK OR TYPE', CENTER.x + CENTER.w / 2, 188, 12, PALETTE.muted, 'center');
    for (const t of rackTiles(current)) {
      const tile = t.tile;
      context.fillStyle = tile.struck ? '#241d18' : tile.used ? '#2c3542' : '#3a4a61';
      context.fillRect(t.x, t.y, t.w, t.h);
      context.strokeStyle = tile.struck ? '#4a3a2c' : PALETTE.brassDim;
      context.lineWidth = 2;
      context.strokeRect(t.x + 1, t.y + 1, t.w - 2, t.h - 2);
      if (!tile.struck) {
        text(tile.letter, t.x + t.w / 2, t.y + 38, 28, tile.used ? '#5a6474' : PALETTE.text, 'center', FONT);
      } else {
        text('✕', t.x + t.w / 2, t.y + 38, 24, '#6b4a35', 'center');
      }
    }
    // Action buttons.
    for (const b of playButtons()) button(b.x, b.y, b.w, b.h, b.label, b.sub, true, b.kind === 'submit');
    // Message line.
    if (state.messageLeft > 0 && state.message) {
      text(state.message, CENTER.x + CENTER.w / 2, 452, 14, PALETTE.paperDim, 'center');
    }
    // Case progress dots.
    for (let i = 0; i < RUN.cases; i += 1) {
      const done = i < state.run.index || (i === state.run.index && current.solved);
      const failed = i < state.run.index && !state.run.records[i].solved;
      context.fillStyle = failed ? PALETTE.red : done ? PALETTE.green : '#2f3a4d';
      context.beginPath();
      context.arc(CENTER.x + CENTER.w / 2 - 44 + i * 22, 486, 7, 0, Math.PI * 2);
      context.fill();
    }
    text('CASES', CENTER.x + CENTER.w / 2, 510, 11, PALETTE.muted, 'center');
    // Big moment banner.
    if (state.momentLeft > 0 && state.moment) {
      context.save();
      context.globalAlpha = Math.min(1, state.momentLeft / 0.5);
      context.fillStyle = 'rgba(20,16,12,0.82)';
      context.fillRect(340, 540, 600, 64);
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 2;
      context.strokeRect(341, 541, 598, 62);
      text(state.moment, 640, 580, 26, PALETTE.brass, 'center', FONT);
      context.restore();
    }
    if (current.solved) {
      text('CASE SOLVED — next file opening…', CENTER.x + CENTER.w / 2, 580, 16, PALETTE.green, 'center');
    }
    if (current.failed) {
      text('THE WORD ESCAPED — next file opening…', CENTER.x + CENTER.w / 2, 580, 16, PALETTE.red, 'center');
    }
  }

  function drawTitle(state, best, runs) {
    text('MEANING HUNT', 640, 150, 72, PALETTE.brass, 'center', FONT);
    text('5 CASES · 18 WORDS · 3 SUSPECTS EACH — READ THE DEFINITION, SPELL THE WORD, CLEAR THE INNOCENT', 640, 196, 16, PALETTE.text, 'center');
    text('Detective Wren, The Lexicon Bureau — every word is a suspect, every definition a clue.', 640, 222, 14, PALETTE.muted, 'center');
    // Records panel.
    panel(24, 260, 380, 190);
    text('DETECTIVE’S RECORD', 40, 292, 15, PALETTE.brass, 'left');
    context.fillStyle = PALETTE.brass;
    context.fillRect(40, 302, 348, 2);
    text(`BEST SCORE  ${best}`, 40, 340, 18, PALETTE.text, 'left');
    text(`RUNS  ${runs}  ·  CASES SOLVED  ${state.run ? state.run.solved : 0}`, 40, 372, 14, PALETTE.paperDim, 'left');
    text(best > 0 ? 'BEST GRADE  S — MASTER DETECTIVE' : 'BEST GRADE  —  (no run yet)', 40, 400, 14, PALETTE.paperDim, 'left');
    text('The bureau keeps every score.', 40, 428, 12, PALETTE.muted, 'left');
    // How-to panel.
    panel(876, 260, 380, 190);
    text('HOW TO PLAY', 892, 292, 15, PALETTE.brass, 'left');
    context.fillStyle = PALETTE.brass;
    context.fillRect(892, 302, 348, 2);
    const how = [
      '1 · Read the case file’s definition.',
      '2 · Judge the 3 suspects — only one',
      '     statement means the same thing.',
      '3 · Spell the word from the rack.',
      '4 · Hints cost clock: reveal −10 s,',
      '     strike a decoy −5 s.',
    ];
    let y = 330;
    for (const line of how) {
      text(line, 892, y, 14, PALETTE.paperDim, 'left');
      y += 22;
    }
    // Start button.
    const b = startButton();
    button(b.x, b.y, b.w, b.h, 'START RUN', 'SPACE or CLICK', true, true);
    text('A run is 5 cases. The clock never waits.', 640, 566, 13, PALETTE.muted, 'center');
    // Case strip.
    text('TONIGHT’S FILES INCLUDE:  LIBRARY · LANTERN · BRIDGE · COMPASS · HARVEST · WHISPER · MIRROR · THUNDER', 640, 620, 13, PALETTE.paperDim, 'center');
    text('…and ten more words, each with three suspects of its own.', 640, 646, 13, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    const run = state.run;
    if (!run) return;
    text('CASE CLOSED!', 640, 108, 56, PALETTE.brass, 'center', FONT);
    const grade = gradeLabel(run.score);
    text(`GRADE ${grade.grade} — ${grade.label}`, 640, 146, 18, PALETTE.green, 'center');
    // Tally.
    panel(330, 170, 620, 250);
    text('THE TALLY', 350, 202, 15, PALETTE.brass, 'left');
    context.fillStyle = PALETTE.brass;
    context.fillRect(350, 212, 580, 2);
    const rows = [
      ['Words solved', `${run.solved} / ${RUN.cases}`, run.solved * 100],
      ['Suspects cleared', `${run.eliminated}`, run.eliminated * 150],
      ['Time bonus', `+${run.timeBonus}`, run.timeBonus],
      ['Hints used', `${run.hints}`, -run.hints * 10],
      ['Wrong submits', `${run.wrongSubmits}`, -run.wrongSubmits * 5],
    ];
    let y = 240;
    for (const [label, value, points] of rows) {
      text(label, 350, y, 16, PALETTE.text, 'left');
      text(value, 700, y, 16, PALETTE.paperDim, 'center');
      text(points > 0 ? `+${points}` : points < 0 ? `${points}` : '0', 910, y, 16, points > 0 ? PALETTE.green : points < 0 ? PALETTE.red : PALETTE.muted, 'right');
      y += 30;
    }
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(350, y - 4, 580, 1);
    text('TOTAL', 350, y + 22, 20, PALETTE.brass, 'left');
    text(`${run.score}`, 910, y + 22, 24, PALETTE.brass, 'right', FONT);
    text(run.score >= best ? 'NEW BEST!' : `BEST ${best}`, 640, y + 22, 14, run.score >= best ? PALETTE.green : PALETTE.muted, 'center');
    // Case-by-case record.
    const recs = run.records.map((r) => (r.solved ? '✓' : '✗')).join('  ');
    text(`CASES:  ${recs}    ${run.records.map((r) => r.word).join(' · ')}`, 640, 446, 13, PALETTE.paperDim, 'center');
    // Leads for the next run.
    text('CHOOSE A LEAD FOR YOUR NEXT RUN', 640, 500, 15, PALETTE.brass, 'center');
    text('Click a card, or press 1 / 2 / 3 — the run starts at once.', 640, 524, 12, PALETTE.muted, 'center');
    // The lead cards are drawn by drawLeadCards below (kept separate so the hit test shares it).
    drawLeadCards();
  }

  function drawLeadCards() {
    for (const card of leadCards()) {
      context.fillStyle = '#2f3a4d';
      context.fillRect(card.x, card.y, card.w, card.h);
      context.strokeStyle = PALETTE.brassDim;
      context.lineWidth = 2;
      context.strokeRect(card.x + 1, card.y + 1, card.w - 2, card.h - 2);
      text(card.lead.name, card.x + card.w / 2, card.y + 36, 20, PALETTE.brass, 'center', FONT);
      context.font = `13px ${FONT_UI}`;
      const lines = wrapText(context, card.lead.text, card.w - 28);
      let y = card.y + 66;
      for (const line of lines) {
        text(line, card.x + card.w / 2, y, 13, PALETTE.paperDim, 'center');
        y += 18;
      }
      text(`PRESS ${card.index + 1}`, card.x + card.w / 2, card.y + card.h - 12, 11, PALETTE.muted, 'center');
    }
  }

  function drawBottomBar() {
    context.fillStyle = PALETTE.ink;
    context.fillRect(0, 664, FIELD.width, 56);
    context.fillStyle = PALETTE.brass;
    context.fillRect(0, 664, FIELD.width, 2);
    text('CLICK letters · TYPE to spell · ENTER submit · BACKSPACE undo · H reveal (−10 s) · X strike decoy (−5 s) · 1/2/3 judge a suspect · P pause', 640, 700, 14, PALETTE.muted, 'center');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(20,16,12,0.78)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 340, 56, PALETTE.brass, 'center', FONT);
    text('Press P or SPACE to keep detecting.', 640, 386, 16, PALETTE.text, 'center');
  }

  function draw(state, screen, best, runs) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop(state);
    drawTopBar(state, screen, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best, runs);
    else if (screen === SCREEN_PLAY) drawPlay(state);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) {
      drawPlay(state);
      drawPaused();
    }
    if (screen !== SCREEN_TITLE) drawBottomBar();
  }

  return { draw, toLogical, locateAction };
}

/** The grade a final score earns. */
function gradeLabel(score) {
  for (const g of GRADES) if (score >= g.min) return g;
  return GRADES[GRADES.length - 1];
}
