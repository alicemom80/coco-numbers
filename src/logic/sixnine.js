// "통통 배 6, 톡톡 머리 9"의 문제 구성과 따라 쓰기 판정. 화면과 상관없는 계산.
import { shuffle, pickOne } from '@공통/games/logic.js';

const PAIR = [6, 9];
const LOOKAHEAD = 3; // 손가락이 빨라 점을 건너뛰어도 이만큼까지는 이어 준다

/** 6과 9를 같은 개수씩 섞은 풍선 */
const half = (count, rnd) => shuffle([...Array(count / 2).fill(6), ...Array(count / 2).fill(9)], rnd);

export function sixNineRounds(rnd = Math.random) {
  return [
    { kind: 'trace', digit: 6 },
    { kind: 'put', digit: 6 },
    { kind: 'trace', digit: 9 },
    { kind: 'put', digit: 9 },
    { kind: 'sort', balloons: half(4, rnd) },
    { kind: 'sort', balloons: half(6, rnd) },
    { kind: 'count', digit: pickOne(PAIR, rnd) },
    { kind: 'find', digit: pickOne(PAIR, rnd), balloons: half(8, rnd) },
  ];
}

/** 따라 쓰기: 지금까지 지난 점 개수 done 에서, 손가락 위치 at 을 반영한 새 개수 */
export function traceProgress(points, done, at, radius) {
  const near = points
    .slice(done, done + LOOKAHEAD)
    .map(([x, y]) => Math.hypot(x - at[0], y - at[1]) <= radius)
    .lastIndexOf(true);
  return near < 0 ? done : done + near + 1;
}
