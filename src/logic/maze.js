// 미로 만들기와 숫자 모으기 규칙. 화면과 상관없는 계산.
// 길을 파는 방식은 동물영어놀이의 미로(깊이 우선)를 참고해 새로 썼다.
import { shuffle } from '@공통/games/logic.js';

// 방향 0 위, 1 오른쪽, 2 아래, 3 왼쪽
export const STEPS = Object.freeze([[0, -1], [1, 0], [0, 1], [-1, 0]]);
const MAX_TRIES = 500;
const CANDIDATES = 12; // 조건에 맞는 판을 이만큼 모아 가장 덜 걷는 판을 쓴다 (너무 길지 않게)
const SHORT_SEQUENCE = 5;

const neighbor = (size, cell, d) => {
  const x = (cell % size) + STEPS[d][0];
  const y = Math.floor(cell / size) + STEPS[d][1];
  return x >= 0 && y >= 0 && x < size && y < size ? y * size + x : null;
};

/** 칸마다 [위, 오른쪽, 아래, 왼쪽] 으로 뚫려 있는지 */
function carve(size, rnd) {
  const open = Array.from({ length: size * size }, () => [false, false, false, false]);
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const dir = shuffle([0, 1, 2, 3], rnd).find((d) => {
      const n = neighbor(size, cur, d);
      return n != null && !seen.has(n);
    });
    if (dir == null) {
      stack.pop();
      continue;
    }
    const next = neighbor(size, cur, dir);
    open[cur][dir] = true;
    open[next][(dir + 2) % 4] = true;
    seen.add(next);
    stack.push(next);
  }
  return open;
}

/** 갈 수 있으면 옆 칸 번호, 벽이면 null */
export const canMove = (level, cell, d) => (level.open[cell][d] ? neighbor(level.size, cell, d) : null);

/** from 에서 갈 수 있는 모든 칸의 바로 앞 칸. order 의 마지막이 가장 먼 칸 */
function explore(open, size, from) {
  const prev = new Map([[from, null]]);
  const order = [from];
  for (let i = 0; i < order.length; i += 1) {
    const cur = order[i];
    for (let d = 0; d < 4; d += 1) {
      const n = open[cur][d] ? neighbor(size, cur, d) : null;
      if (n != null && !prev.has(n)) {
        prev.set(n, cur);
        order.push(n);
      }
    }
  }
  return { prev, order };
}

function pathBetween(open, size, from, to) {
  const { prev } = explore(open, size, from);
  const path = [];
  for (let c = to; c != null; c = prev.get(c)) path.unshift(c);
  return path;
}

/** 차례대로 들러 가며 걸을 때: 걸음 수와, 방금 온 칸으로 되돌아선 횟수 */
function measure(open, size, stops) {
  const walk = stops.slice(1).reduce(
    (all, to, i) => [...all, ...pathBetween(open, size, stops[i], to).slice(1)],
    [stops[0]],
  );
  return { steps: walk.length - 1, turns: walk.filter((c, i) => i > 1 && c === walk[i - 2]).length };
}

/** 숫자 놓을 칸: 막다른 길 끝을 먼저, 모자라면 다른 칸. 순서는 무작위로 섞는다 */
function scatter(open, cells, count, rnd) {
  const isDeadEnd = (c) => open[c].filter(Boolean).length === 1;
  const ends = shuffle(cells.filter(isDeadEnd), rnd);
  const others = shuffle(cells.filter((c) => !isDeadEnd(c)), rnd);
  return shuffle([...ends, ...others].slice(0, count), rnd);
}

function tryLevel(size, sequence, rnd) {
  const open = carve(size, rnd);
  const start = 0;
  const exit = explore(open, size, start).order.at(-1);
  const free = Array.from({ length: size * size }, (_, c) => c).filter((c) => c !== start && c !== exit);
  const cells = scatter(open, free, sequence.length, rnd);
  const direct = pathBetween(open, size, start, exit).filter((c) => cells.includes(c));
  const solvedOnTheWay = direct.length === cells.length && direct.every((c, i) => c === cells[i]);
  const { steps, turns } = measure(open, size, [start, ...cells, exit]);
  const needed = sequence.length > SHORT_SEQUENCE ? 4 : 2;
  if (turns < needed || solvedOnTheWay) return null;
  const numbers = sequence.map((value, i) => ({ value, cell: cells[i] }));
  return { level: { size, open, sequence, numbers, start, exit }, steps };
}

/**
 * 미로 한 판. 필요한 숫자만 갈림길 여기저기에 섞어 놓아, 순서대로 모으려면 왔던 길을 되돌아가야 한다.
 */
export function makeLevel(size, sequence, rnd = Math.random) {
  let best = null;
  let found = 0;
  for (let tries = 0; tries < MAX_TRIES && found < CANDIDATES; tries += 1) {
    const made = tryLevel(size, sequence, rnd);
    if (!made) continue;
    found += 1;
    if (!best || made.steps < best.steps) best = made;
  }
  if (!best) throw new Error(`[maze] ${size}칸 미로를 만들지 못했어요`);
  return best.level;
}

/**
 * 한 칸 들어섰을 때. state: { got: 모은 개수, taken: 비워진 칸 }
 * event: 'move' | 'collect' | 'wrong' | 'locked' | 'exit'
 */
export function mazeStep(level, state, cell) {
  if (cell === level.exit) {
    return { event: state.got >= level.sequence.length ? 'exit' : 'locked', state };
  }
  const here = level.numbers.find((n) => n.cell === cell);
  if (!here || state.taken.includes(cell)) return { event: 'move', state };
  if (here.value !== level.sequence[state.got]) return { event: 'wrong', state };
  return { event: 'collect', state: { got: state.got + 1, taken: [...state.taken, cell] } };
}
