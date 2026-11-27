// 게임마다의 문제 구성(기획서의 표 그대로). 화면과 상관없는 계산.
import { shuffle, pickOne } from '@공통/games/logic.js';

const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** 0 카드가 나오는 문제는 몇 개만, 첫 문제는 빼고 고른다 */
function cardRounds(total, length, zeroCount, rnd) {
  const zeroAt = new Set(shuffle(range(1, total - 1), rnd).slice(0, zeroCount));
  return Array.from({ length: total }, (_, i) => ({ length, zero: zeroAt.has(i) }));
}

/** 1. 내가 만든 수: 두 자리 8문제(0은 2문제). 세 자리 수 만들기: 6문제(0은 1문제) */
export const numberRounds = (rnd = Math.random) => cardRounds(8, 2, 2, rnd);
export const threeRounds = (rnd = Math.random) => cardRounds(6, 3, 1, rnd);

/** 손님 동물 (그림: characters/<key>.webp, <key>-sad.webp) */
export const GUESTS = Object.freeze([
  'giraffe', 'lion', 'hippo', 'squirrel', 'rabbit', 'panda', 'bear', 'penguin', 'monkey', 'dog', 'cat', 'koala',
]);

/** 2. 햄버거: 속 재료 (빵은 따로) */
export const MIDDLES = Object.freeze(['patty', 'cheese', 'tomato', 'egg', 'onion', 'pickle', 'lettuce', 'bacon']);
export const INGREDIENTS = Object.freeze(['bun-bottom', ...MIDDLES, 'bun-top']);

export function burgerRounds(rnd = Math.random) {
  const guests = shuffle(GUESTS, rnd);
  return range(3, 7).map((count, i) => ({
    guest: guests[i],
    order: ['bun-bottom', ...shuffle(MIDDLES, rnd).slice(0, count), 'bun-top'],
  }));
}

/** 3. 번쩍 세기: 3~5 (2초) → 6~8 (3초) → 9~10 (4초) */
export function fireflyRounds(rnd = Math.random) {
  const group = (counts, showMs) => counts.map((count) => ({ count, showMs }));
  return [
    ...group(shuffle(range(3, 5), rnd), 2000),
    ...group(shuffle(range(6, 8), rnd), 3000),
    ...group(shuffle(range(9, 10), rnd), 4000),
  ];
}

/** 4. 똑같이 나누기: 2명 4문제 → 3명 3문제 → 남는 문제 1개 */
const TWO_TOTALS = [6, 8, 10];
const THREE_TOTALS = [6, 9, 12];
const REMAINDER_TOTALS = [7, 8, 10, 11];

export function shareRounds(rnd = Math.random) {
  const two = shuffle(TWO_TOTALS, rnd);
  const fourth = pickOne(TWO_TOTALS.filter((t) => t !== two[2]), rnd);
  const totals = [...two, fourth, ...shuffle(THREE_TOTALS, rnd), pickOne(REMAINDER_TOTALS, rnd)];
  return totals.map((total, i) => ({
    total,
    friends: shuffle(GUESTS, rnd).slice(0, i < 4 ? 2 : 3),
    hasRemainder: i === 7,
  }));
}

/**
 * 간식을 다 놓은 뒤의 판정. plates: 친구별 개수, basket: 바구니 개수.
 * sad: 아쉬워하는 친구 번호. 적게 받은 친구들, 똑같이 받았는데 모자라면 모두.
 */
export function judgeShare({ total, plates, basket }) {
  const each = Math.floor(total / plates.length);
  const rest = total % plates.length;
  const ok = basket === rest && plates.every((n) => n === each);
  if (ok) return { ok, each, sad: [] };
  const most = Math.max(...plates);
  const fewer = plates.flatMap((n, i) => (n < most ? [i] : []));
  return { ok, each, sad: fewer.length ? fewer : plates.map((_, i) => i) };
}

/** 5. 미로: 1→5 (5칸) → 1→9 (6칸) → 9→1 (7칸) */
export function mazeRounds() {
  const up5 = range(1, 5);
  const up9 = range(1, 9);
  const down9 = [...up9].reverse();
  return [
    ...Array.from({ length: 3 }, () => ({ size: 5, sequence: up5 })),
    ...Array.from({ length: 3 }, () => ({ size: 6, sequence: up9 })),
    ...Array.from({ length: 2 }, () => ({ size: 7, sequence: down9 })),
  ];
}

/** 6. 비밀번호 상자: 두 자리 4개 → 5번부터 세 자리 4개 */
export function treasureRounds(rnd = Math.random) {
  const pick = (lo, hi, count) => shuffle(range(lo, hi), rnd).slice(0, count);
  return [...pick(10, 99, 4), ...pick(100, 999, 4)];
}
