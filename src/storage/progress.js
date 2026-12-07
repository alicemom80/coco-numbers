// 진행 기록: 브라우저 저장소(localStorage)에만 저장한다. 서버로 보내지 않는다.
import { stickerOf } from '../logic/collection.js';
import { DEFAULT_LIMIT_MIN, LIMIT_CHOICES, localDay } from '../app/playtime.js';

export const STORAGE_KEY = 'coco-number-playground';
const ROOM_VERSION = 2; // 코끼리 방 배경이 바뀌면 올린다: 놓은 스티커가 쟁반으로 돌아온다

const empty = () => ({
  items: [], done: {}, limitMin: DEFAULT_LIMIT_MIN, day: '', usedMs: 0, bonusMs: 0, room: ROOM_VERSION,
});
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const position = (v) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : null);
const amount = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

/** 저장된 값을 칸별로 검사한다. 모양이 틀린 것은 버린다(화면이 멈추지 않게) */
export function sanitize(saved) {
  if (!isObject(saved)) return empty();
  const items = Array.isArray(saved.items) ? saved.items : [];
  const sameRoom = saved.room === ROOM_VERSION;
  return {
    items: items
      .filter((i) => isObject(i) && Number.isInteger(i.id) && stickerOf(i.key))
      .map((i) => ({
        id: i.id, key: i.key, x: sameRoom ? position(i.x) : null, y: sameRoom ? position(i.y) : null,
      })),
    done: isObject(saved.done)
      ? Object.fromEntries(Object.entries(saved.done).filter(([, v]) => v === true))
      : {},
    limitMin: LIMIT_CHOICES.includes(saved.limitMin) ? saved.limitMin : DEFAULT_LIMIT_MIN,
    day: typeof saved.day === 'string' ? saved.day : '',
    usedMs: amount(saved.usedMs),
    bonusMs: amount(saved.bonusMs),
    room: ROOM_VERSION,
  };
}

export function createProgressStore(storage = globalThis.localStorage) {
  return {
    /** 날짜가 바뀌었으면 오늘 쓴 시간만 새로 시작한다 */
    load(today = localDay()) {
      let progress = empty();
      try {
        progress = sanitize(JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'));
      } catch (error) {
        console.warn('[progress] 저장된 기록을 읽지 못해 새로 시작합니다.', error);
      }
      return progress.day === today ? progress : { ...progress, day: today, usedMs: 0, bonusMs: 0 };
    },
    save(progress) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(progress));
        return true;
      } catch (error) {
        console.warn('[progress] 기록을 저장하지 못했습니다.', error);
        return false;
      }
    },
  };
}
