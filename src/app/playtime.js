// 하루 놀이 시간: 계산(화면과 상관없음) + 1초마다 재는 시계. (한글 앱과 같은 방식)
// 시간이 다 되면 쉬는 화면으로 가고, 부모님이 1초 눌러 풀 수 있다.
import { pickOne } from '@공통/games/logic.js';

export const MINUTE = 60_000;
export const DEFAULT_LIMIT_MIN = 15;
export const TEST_LIMIT_MIN = 1; // 부모 메뉴 "1분 (시험용)"
export const LIMIT_CHOICES = Object.freeze([DEFAULT_LIMIT_MIN, TEST_LIMIT_MIN]); // 부모 메뉴에서 고르는 시간(분)
export const MORE_MINUTES = 5; // 한 번에 늘려 주는 시간(분)
export const WARN_BEFORE_MS = MINUTE; // 끝나기 1분 전에 알림
const TICK_MS = 1000;
const MAX_GAP_MS = 5000; // 기기가 잠들었다 깨어난 틈은 이만큼만 센다
const SAVE_EVERY_TICKS = 5;

export const WARN_TEXT = '1분 남았어! 이번 놀이까지만 하자.';
export const LOCK_TEXT = '코끼리가 졸려요. 내일 또 놀자!';
export const UNLOCK_TEXT = '다시 놀자!';

// 쉬는 화면의 화면 밖 미션 (집에서 동물 흉내 내기)
export const MISSIONS = Object.freeze([
  '집에서 동물 인형을 찾아볼까?',
  '기린처럼 목을 길게 쭉 늘려 볼까?',
  '사자처럼 어흥 해 볼까?',
  '코끼리처럼 코를 흔들어 볼까?',
  '하마처럼 입을 크게 아 해 볼까?',
  '낙타처럼 느릿느릿 걸어 볼까?',
]);
export const pickMission = (rnd = Math.random) => pickOne(MISSIONS, rnd);

export const localDay = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const limitMs = (p) => p.limitMin * MINUTE + p.bonusMs;
export const remainingMs = (p) => Math.max(0, limitMs(p) - p.usedMs);

/** 'ok' | 'warn'(1분 이하 남음) | 'over'(다 씀) */
export function timeState(p) {
  const left = limitMs(p) - p.usedMs;
  if (left <= 0) return 'over';
  if (left <= WARN_BEFORE_MS) return 'warn';
  return 'ok';
}

/** 시간이 흐른 만큼의 변경. 날짜가 바뀌었으면 오늘 시간을 처음부터 잰다. */
export function tickChange(p, ms, today) {
  if (p.day !== today) return { day: today, usedMs: ms, bonusMs: 0 };
  return { usedMs: p.usedMs + ms };
}

export const DAILY_MAX_MIN = 30; // 하루에 놀 수 있는 시간의 맨 위 (늘려도 이만큼까지만)
/** 하루 최대 시간(DAILY_MAX_MIN분)까지 다 열어 줬는가 */
export const capReached = (p) => limitMs(p) >= DAILY_MAX_MIN * MINUTE;
/** 주소 끝에 ?test=1 을 붙였을 때만 시험용 버튼이 보인다 */
export const testMode = () => typeof location !== 'undefined' && /[?&]test=1/.test(location.search);
/**
 * 지금부터 minutes분 더 놀 수 있게 한다 (이미 넘긴 시간은 메워 준다).
 * 단, 하루에 놀 수 있는 시간은 합쳐서 DAILY_MAX_MIN분까지. 더 줄 수 없으면 변경 없음({}).
 */
export const moreTimeChange = (p, minutes) => {
  const newLimit = Math.min(Math.max(p.usedMs, limitMs(p)) + minutes * MINUTE, DAILY_MAX_MIN * MINUTE);
  if (newLimit <= p.usedMs) return {};
  return { bonusMs: newLimit - p.limitMin * MINUTE };
};
/** 잠금 해제: 지금부터 MORE_MINUTES분만큼 (하루 최대 시간 안에서) */
export const unlockChange = (p) => moreTimeChange(p, MORE_MINUTES);
/** 부모 메뉴 "1분 (시험용)": 오늘 시간을 처음부터 1분만 */
export const testLimitChange = () => ({ limitMin: TEST_LIMIT_MIN, usedMs: 0, bonusMs: 0 });

/**
 * 1초마다 시간을 잰다.
 * update(change, { save }): save 가 true 일 때만 저장소에 쓴다
 */
export function createClock({ getProgress, update, today = localDay, isPaused, onWarn, onOver, now = Date.now }) {
  let timer = null;
  let ticks = 0;
  let warned = false;
  let last = now();

  function tick() {
    const t = now();
    const elapsed = Math.min(Math.max(t - last, 0), MAX_GAP_MS); // 실제로 흐른 시간. 멈춘 동안은 세지 않는다
    last = t;
    if (isPaused()) return;
    ticks += 1;
    update(tickChange(getProgress(), elapsed, today()), { save: ticks % SAVE_EVERY_TICKS === 0 });
    const state = timeState(getProgress());
    if (state === 'ok') warned = false; // 시간을 더 받으면 다시 알릴 수 있게
    if (state === 'warn' && !warned) {
      warned = true;
      onWarn();
    }
    if (state === 'over') onOver();
  }

  return {
    start() {
      clearInterval(timer);
      last = now();
      timer = setInterval(tick, TICK_MS);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
}
