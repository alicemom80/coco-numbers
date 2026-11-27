// 반딧불의 움직임: 칸 안에서 천천히 날고, 벽에서 튕기고, 서로 겹치지 않는다. 화면과 상관없는 계산.

/** 날아다니는 칸 (가로 w × 세로 h, 반딧불 반지름 r) — 화면의 cqh 와 같은 단위 */
export const FLY_BOX = Object.freeze({ w: 110, h: 52, r: 5 });
const SPEED = 6; // 1초에 움직이는 거리
const SEPARATE_PASSES = 6;
const COLUMNS = 5;
const ROWS = 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** 처음에는 서로 다른 구역에서 시작한다 */
export function createFlies(count, rnd = Math.random) {
  const spots = Array.from({ length: COLUMNS * ROWS }, (_, i) => i)
    .map((i) => ({ i, order: rnd() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count);
  const cw = FLY_BOX.w / COLUMNS;
  const ch = FLY_BOX.h / ROWS;
  return spots.map(({ i }) => {
    const angle = rnd() * Math.PI * 2;
    return {
      x: (i % COLUMNS + 0.5) * cw + (rnd() - 0.5) * (cw - FLY_BOX.r * 2),
      y: (Math.floor(i / COLUMNS) + 0.5) * ch + (rnd() - 0.5) * (ch - FLY_BOX.r * 2),
      vx: Math.cos(angle) * SPEED,
      vy: Math.sin(angle) * SPEED,
    };
  });
}

/** 가장 가까운 두 마리 사이 거리 */
export function minGap(flies) {
  let gap = Infinity;
  flies.forEach((a, i) => flies.slice(i + 1).forEach((b) => {
    gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y));
  }));
  return gap;
}

function inside(fly) {
  const { w, h, r } = FLY_BOX;
  const x = clamp(fly.x, r, w - r);
  const y = clamp(fly.y, r, h - r);
  return { x, y, vx: x !== fly.x ? -fly.vx : fly.vx, vy: y !== fly.y ? -fly.vy : fly.vy };
}

/** dt초 지난 뒤의 새 위치 목록 */
export function stepFlies(flies, dt) {
  // 이 함수 안에서 만든 복사본만 고친다
  const next = flies.map((f) => inside({ ...f, x: f.x + f.vx * dt, y: f.y + f.vy * dt }));
  const min = FLY_BOX.r * 2;
  for (let pass = 0; pass < SEPARATE_PASSES; pass += 1) {
    for (let i = 0; i < next.length; i += 1) {
      for (let j = i + 1; j < next.length; j += 1) {
        const a = next[i];
        const b = next[j];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist >= min) continue;
        const nx = dist ? (b.x - a.x) / dist : 1;
        const ny = dist ? (b.y - a.y) / dist : 0;
        const push = (min - dist) / 2;
        // 다가가는 중이면 서로의 속도를 주고받는다
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        const swap = closing > 0 ? closing : 0;
        next[i] = inside({ x: a.x - nx * push, y: a.y - ny * push, vx: a.vx - swap * nx, vy: a.vy - swap * ny });
        next[j] = inside({ x: b.x + nx * push, y: b.y + ny * push, vx: b.vx + swap * nx, vy: b.vy + swap * ny });
      }
    }
  }
  return next;
}
