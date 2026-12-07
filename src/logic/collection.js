// 보상 스티커와 코끼리 방 배치. 화면과 상관없는 계산.
import { pickOne } from '@공통/games/logic.js';

const make = (zone, list) => list.map(([key, name]) => Object.freeze({ key, name, zone }));

export const STICKERS = Object.freeze([
  ...make('food', [
    ['hamburger', '햄버거'], ['pizza', '피자'], ['hotdog', '핫도그'], ['gimbap', '김밥'], ['cookie', '쿠키'],
    ['donut', '도넛'], ['cupcake', '컵케이크'], ['icecream', '아이스크림'], ['milk', '우유'], ['lollipop', '사탕'],
  ]),
  ...make('toy', [
    ['ball', '공'], ['blocks', '블록'], ['car', '자동차'], ['train', '기차'], ['robot', '로봇'],
    ['airplane', '비행기'], ['dinosaur', '공룡'], ['yoyo', '요요'], ['top', '팽이'], ['rocket', '로켓'],
  ]),
]);
export const stickerOf = (key) => STICKERS.find((s) => s.key === key);

/** 방(화면 전체)에서 놓을 수 있는 범위 (너비·높이에 대한 비율, 스티커 가운데 기준) */
const ROOM = Object.freeze({ minX: 0.05, maxX: 0.95, minY: 0.08, maxY: 0.92 });
/** 버튼 자리: 왼쪽 위(다시 듣기), 오른쪽 아래(뒤로 가기). 여기 놓으면 버튼 바로 아래·위로 비킨다 */
const CORNER = Object.freeze({ x: 0.13, top: 0.22, bottom: 0.76 });

/** 스티커 한 장: 못 모은 것부터, 다 모았으면 아무거나 또. 아직 놓지 않은 상태(x, y = null)로 준다 */
export function grantSticker(items, rnd = Math.random) {
  const have = new Set(items.map((i) => i.key));
  const missing = STICKERS.filter((s) => !have.has(s.key));
  const isNew = missing.length > 0;
  const { key } = pickOne(isNew ? missing : STICKERS, rnd);
  const id = items.reduce((max, i) => Math.max(max, i.id), 0) + 1;
  return { items: [...items, { id, key, x: null, y: null }], key, isNew };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function roomSpot(x, y) {
  const fx = clamp(x, ROOM.minX, ROOM.maxX);
  const fy = clamp(y, ROOM.minY, ROOM.maxY);
  if (fx < CORNER.x && fy < CORNER.top) return { x: fx, y: CORNER.top };
  if (fx > 1 - CORNER.x && fy > CORNER.bottom) return { x: fx, y: CORNER.bottom };
  return { x: fx, y: fy };
}

/** 스티커를 놓는다. 아이가 놓은 곳 그대로, 화면 밖과 버튼 자리만 피한다 */
export function placeItem(items, id, x, y) {
  return items.map((item) => (item.id === id ? { ...item, ...roomSpot(x, y) } : item));
}
