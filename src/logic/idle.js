// 한동안 반응이 없는지 재기. 화면과 상관없는 계산.
export const IDLE_MS = 15000;
export const IDLE_MAX = 2; // 한 문제에서 알려 주는 횟수

export function createIdleWatch({ ms = IDLE_MS, max = IDLE_MAX, now = Date.now } = {}) {
  let last = now();
  let told = 0;
  return {
    /** 아이가 눌렀다: 처음부터 다시 센다 */
    touch() {
      last = now();
    },
    /** 새 문제 */
    reset() {
      last = now();
      told = 0;
    },
    /** busy: 말하는 중처럼 기다리면 안 되는 때. 지금 알려야 하면 true */
    due(busy) {
      if (busy) {
        last = now();
        return false;
      }
      if (told >= max || now() - last < ms) return false;
      told += 1;
      last = now();
      return true;
    },
  };
}
