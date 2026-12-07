import { describe, test, expect } from 'vitest';
import { countPhrase, shareLines, mazeLine } from '../../src/logic/lines.js';
import { MOUTHS, mouthPoint } from '../../src/logic/mouth.js';
import { createIdleWatch } from '../../src/logic/idle.js';
import { GUESTS, mazeRounds } from '../../src/logic/rounds.js';
import {
  MINUTE, LIMIT_CHOICES, timeState, tickChange, moreTimeChange, unlockChange, remainingMs, testLimitChange, limitMs, capReached, MORE_MINUTES,
} from '../../src/app/playtime.js';
import { sanitize } from '../../src/storage/progress.js';

describe('대사', () => {
  test('세는 말', () => {
    expect(countPhrase(3, '마리')).toBe('세 마리');
    expect(countPhrase(8, '마리')).toBe('여덟 마리');
    expect(countPhrase(1, '개')).toBe('한 개');
    expect(countPhrase(10, '마리')).toBe('열 마리');
  });

  test('나눠주기는 간식 이름·개수·친구 수를 말한다', () => {
    const line = (snack, total, friends, rest = false) => shareLines({ snack, total, friends, hasRemainder: rest });
    expect(line('lollipop', 10, 2).ask)
      .toBe('사탕이 열 개 있어. 두 명의 친구들에게 각각 몇 개씩 나눠 주면 될까?');
    expect(line('cupcake', 12, 3).ask)
      .toBe('컵케이크가 열두 개 있어. 세 명의 친구들에게 각각 몇 개씩 나눠 주면 될까?');
    expect(line('donut', 11, 3, true).ask).toContain('도넛이 열한 개 있어.');
    expect(line('cookie', 7, 3, true).ask).toContain('남는 건 바구니에');
    expect(line('lollipop', 10, 2).question).toBe('각각 친구들이 몇 개씩 받았지?');
  });

  test('거꾸로 미로의 안내', () => {
    const lines = mazeRounds().map((r) => mazeLine(r.sequence));
    expect(lines[0]).toBe('일부터 순서대로 숫자를 모아 봐!');
    expect(lines[4]).toBe('구부터 거꾸로 숫자를 모아 봐!');
  });
});

describe('햄버거가 가는 입', () => {
  test('모든 손님의 입 위치가 있다', () => {
    GUESTS.forEach((guest) => expect(MOUTHS[guest]).toHaveLength(2));
  });

  test('그림 비율에 맞춰 칸 안의 위치를 구한다 (아래 맞춤)', () => {
    const box = { left: 36, top: 30, size: 38 };
    const [fx, fy] = MOUTHS.lion;
    expect(mouthPoint('lion', 1, box)).toEqual([36 + 38 * fx, 30 + 38 * fy]);
    // 세로로 긴 그림은 가로가 좁고 가운데에 놓인다
    expect(mouthPoint('lion', 0.5, box)).toEqual([36 + 9.5 + 19 * fx, 30 + 38 * fy]);
    // 가로로 긴 그림은 아래에 붙는다
    expect(mouthPoint('lion', 2, box)).toEqual([36 + 38 * fx, 30 + 19 + 19 * fy]);
  });
});

describe('반응이 없을 때 알림', () => {
  test('15초 조용하면 알리고, 한 문제에 두 번까지', () => {
    let t = 0;
    const watch = createIdleWatch({ now: () => t });
    t = 14999;
    expect(watch.due(false)).toBe(false);
    t = 15000;
    expect(watch.due(false)).toBe(true);
    t = 30000;
    expect(watch.due(false)).toBe(true);
    t = 60000;
    expect(watch.due(false)).toBe(false);
    watch.reset();
    t = 75000;
    expect(watch.due(false)).toBe(true);
  });

  test('말하는 중이거나 방금 눌렀으면 다시 센다', () => {
    let t = 0;
    const watch = createIdleWatch({ now: () => t });
    t = 20000;
    expect(watch.due(true)).toBe(false);
    t = 30000;
    expect(watch.due(false)).toBe(false);
    watch.touch();
    t = 44999;
    expect(watch.due(false)).toBe(false);
  });
});

describe('놀이 시간 제한', () => {
  const base = { limitMin: 15, day: '2026-11-28', usedMs: 0, bonusMs: 0 };

  test('고를 수 있는 시간과 기본값', () => {
    expect(LIMIT_CHOICES).toEqual([15, 1]);
    expect(sanitize({}).limitMin).toBe(15);
    expect(sanitize({ limitMin: 1 }).limitMin).toBe(1);
    expect(sanitize({ limitMin: 20 }).limitMin).toBe(15); // 예전에 고른 20·30분은 기본값으로
    expect(sanitize({ limitMin: 999 }).limitMin).toBe(15);
  });

  test('1분 시험용은 처음부터 다시 잰다', () => {
    const p = { ...base, usedMs: 10 * MINUTE, bonusMs: MINUTE };
    expect(remainingMs({ ...p, ...testLimitChange() })).toBe(MINUTE);
  });

  test('1분 전 알림, 다 쓰면 끝', () => {
    expect(timeState(base)).toBe('ok');
    expect(timeState({ ...base, usedMs: 14 * MINUTE })).toBe('warn');
    expect(timeState({ ...base, usedMs: 15 * MINUTE })).toBe('over');
  });

  test('날짜가 바뀌면 처음부터', () => {
    const p = { ...base, usedMs: 10 * MINUTE, bonusMs: MINUTE };
    expect(tickChange(p, 1000, '2026-11-28')).toEqual({ usedMs: 10 * MINUTE + 1000 });
    expect(tickChange(p, 1000, '2026-11-29')).toEqual({ day: '2026-11-29', usedMs: 1000, bonusMs: 0 });
  });

  test('더 놀기와 잠금 해제는 5분씩, 하루 30분까지만', () => {
    const over = { ...base, usedMs: 17 * MINUTE };
    expect(remainingMs({ ...over, ...moreTimeChange(over, MORE_MINUTES) })).toBe(5 * MINUTE);
    const over20 = { ...base, limitMin: 20, usedMs: 22 * MINUTE }; // 잠금은 시간을 다 쓴 뒤에만 풀린다
    expect(remainingMs({ ...over20, ...unlockChange(over20) })).toBe(5 * MINUTE);
    let p = { ...base };
    for (let i = 0; i < 10; i += 1) { p = { ...p, usedMs: limitMs(p) }; p = { ...p, ...unlockChange(p) }; }
    expect(limitMs(p)).toBe(30 * MINUTE);
    expect(capReached(p)).toBe(true);
    expect(unlockChange({ ...p, usedMs: 30 * MINUTE })).toEqual({});
  });
});

describe('코끼리 방 새 배경', () => {
  const items = [{ id: 1, key: 'ball', x: 0.5, y: 0.5 }];

  test('예전 배경에서 놓은 스티커는 한 번만 쟁반으로 돌아온다', () => {
    const moved = sanitize({ items, done: {} });
    expect(moved.items).toEqual([{ id: 1, key: 'ball', x: null, y: null }]);
    expect(sanitize({ ...moved, items }).items).toEqual(items);
  });
});
