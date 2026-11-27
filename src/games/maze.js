// 5. 미로 탈출: 코코를 끌거나 화살표로 움직여 숫자를 순서대로 모으면 출구가 열린다.
import { h, art } from '@공통/widgets/dom.js';
import { readNumber } from '../logic/numbers.js';
import { mazeRounds } from '../logic/rounds.js';
import { makeLevel, canMove, mazeStep, STEPS } from '../logic/maze.js';
import { defineGame, host, bubble, replay, pointIn } from './kit.js';

const SVG = 'http://www.w3.org/2000/svg';
const FLY_MS = 500;
const ARROWS = [
  { dir: 0, label: '위', mark: '▲' }, { dir: 3, label: '왼쪽', mark: '◀' },
  { dir: 1, label: '오른쪽', mark: '▶' }, { dir: 2, label: '아래', mark: '▼' },
];
const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
const REVERSE_AT = 6; // 7번째 문제부터 거꾸로

/** 길을 둥글고 굵은 선으로 그린다 */
function drawPaths(level) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${level.size * 10} ${level.size * 10}`);
  svg.setAttribute('aria-hidden', 'true');
  const mid = (c) => [(c % level.size) * 10 + 5, Math.floor(c / level.size) * 10 + 5];
  const parts = level.open.map((_, cell) => {
    const [x, y] = mid(cell);
    const lines = [1, 2]
      .map((d) => canMove(level, cell, d))
      .filter((n) => n != null)
      .map((n) => `M${x} ${y}L${mid(n).join(' ')}`);
    return `M${x} ${y}L${x} ${y}${lines.join('')}`;
  });
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', parts.join(''));
  svg.append(path);
  return svg;
}

export const mazeGame = defineGame({
  key: 'maze',
  background: 'forest',
  rounds: () => mazeRounds(),
  play(ctx, { size, sequence }, index) {
    const level = makeLevel(size, sequence);
    let me = level.start;
    let state = { got: 0, taken: [] };
    let over = false;

    const at = (cell) => `left:${((cell % size) * 100) / size}%;top:${(Math.floor(cell / size) * 100) / size}%;width:${100 / size}%;height:${100 / size}%`;
    const items = new Map(level.numbers.map((n) =>
      [n.cell, h('div', { class: 'mz-num', style: at(n.cell) }, h('b', {}, String(n.value)))]));
    const gate = h('div', { class: 'mz-gate', style: at(level.exit) }, art('prop', 'gate', { alt: '출구' }));
    const player = h('div', { class: 'mz-me', style: at(me) }, art('character', 'koko-idle', { alt: '코코' }));
    const board = h('div', { class: 'mz-board' }, drawPaths(level), [...items.values()], gate, player);
    const slots = h('div', { class: 'mz-slots' }, sequence.map(() => h('span', { class: 'slotbox' })));
    const first = readNumber(sequence[0]);
    const ask = `${first}부터 순서대로 숫자를 모아 봐!`;
    const line = index === REVERSE_AT ? `이번엔 거꾸로야! ${ask}` : ask;
    const talk = bubble(line);

    /** 모은 숫자가 아래 칸으로 날아간다 */
    async function fly(cell, order, value) {
      const from = items.get(cell).getBoundingClientRect();
      const slot = slots.children[order];
      const to = slot.getBoundingClientRect();
      const portrait = window.matchMedia('(orientation: portrait)').matches;
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const ghost = items.get(cell);
      ghost.classList.add('fly');
      ghost.style.translate = portrait ? `${dy}px ${-dx}px` : `${dx}px ${dy}px`;
      if (!(await ctx.wait(FLY_MS))) return;
      ghost.remove();
      slot.textContent = String(value);
      slot.classList.add('full');
    }

    async function move(dir) {
      if (over) return false;
      const next = canMove(level, me, dir);
      if (next == null) return false;
      me = next;
      player.style.cssText = at(me);
      const result = mazeStep(level, state, me);
      state = result.state;
      if (result.event === 'collect') {
        ctx.sfx.place(state.got);
        fly(me, state.got - 1, sequence[state.got - 1]);
        if (state.got === sequence.length) {
          gate.classList.add('open');
          gate.replaceChildren(art('prop', 'gate-open', { alt: '열린 출구' }));
          ctx.say('문이 열렸어!');
        } else {
          ctx.app.say(readNumber(sequence[state.got - 1]));
        }
      } else if (result.event === 'wrong') {
        ctx.sfx.boing();
        replay(items.get(me), 'shake');
      } else if (result.event === 'locked') {
        ctx.sfx.boing();
        ctx.say('숫자를 다 모아야 문이 열려');
      } else if (result.event === 'exit') {
        over = true;
        gate.classList.add('gone');
        if (!(await ctx.wait(FLY_MS))) return true;
        ctx.solved('탈출 성공!');
      }
      return true;
    }

    // 손가락으로 끌기: 손가락이 옆 칸에 들어오면 그쪽으로 한 칸
    let dragging = false;
    const follow = (ev) => {
      if (!dragging) return;
      const [fx, fy] = pointIn(board, ev.clientX, ev.clientY);
      const px = Math.floor(fx * size);
      const py = Math.floor(fy * size);
      const dir = STEPS.findIndex(([sx, sy]) => px === (me % size) + sx && py === Math.floor(me / size) + sy);
      if (dir >= 0) move(dir);
    };
    board.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      dragging = true;
      try {
        board.setPointerCapture(ev.pointerId);
      } catch {
        // 지원하지 않는 기기
      }
      follow(ev);
    });
    board.addEventListener('pointermove', follow);
    ['pointerup', 'pointercancel'].forEach((name) => board.addEventListener(name, () => { dragging = false; }));

    const onKey = (ev) => {
      if (!(ev.key in KEYS)) return;
      ev.preventDefault();
      move(KEYS[ev.key]);
    };
    window.addEventListener('keydown', onKey);
    ctx.onLeave(() => window.removeEventListener('keydown', onKey));

    const pad = h('div', { class: 'mz-pad' }, ARROWS.map((a) =>
      h('button', { class: `mz-arrow press d${a.dir}`, 'aria-label': a.label, onclick: () => move(a.dir) }, a.mark)));
    ctx.field.append(board, slots, pad, host(), talk);
    ctx.onReplay(() => {
      if (!over) ctx.say(line);
    });
    ctx.say(line);
  },
});
