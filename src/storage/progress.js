// 진행 기록: 브라우저 저장소(localStorage)에만 저장한다. 서버로 보내지 않는다.
import { stickerOf } from '../logic/collection.js';

export const STORAGE_KEY = 'coco-number-playground';

const empty = () => ({ items: [], done: {} });
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const position = (v) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : null);

/** 저장된 값을 칸별로 검사한다. 모양이 틀린 것은 버린다(화면이 멈추지 않게) */
export function sanitize(saved) {
  if (!isObject(saved)) return empty();
  const items = Array.isArray(saved.items) ? saved.items : [];
  return {
    items: items
      .filter((i) => isObject(i) && Number.isInteger(i.id) && stickerOf(i.key))
      .map((i) => ({ id: i.id, key: i.key, x: position(i.x), y: position(i.y) })),
    done: isObject(saved.done)
      ? Object.fromEntries(Object.entries(saved.done).filter(([, v]) => v === true))
      : {},
  };
}

export function createProgressStore(storage = globalThis.localStorage) {
  return {
    load() {
      try {
        return sanitize(JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'));
      } catch (error) {
        console.warn('[progress] 저장된 기록을 읽지 못해 새로 시작합니다.', error);
        return empty();
      }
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
