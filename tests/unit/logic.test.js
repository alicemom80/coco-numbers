import { describe, test, expect } from 'vitest';
import { readNumber, drawCards, canPlace, swapEnds } from '../../src/logic/numbers.js';
import {
  numberRounds, threeRounds,burgerRounds, MIDDLES, GUESTS, fireflyRounds, shareRounds, judgeShare, mazeRounds, treasureRounds,
} from '../../src/logic/rounds.js';
import { makeLevel, canMove, mazeStep } from '../../src/logic/maze.js';
import { sixNineRounds, traceProgress } from '../../src/logic/sixnine.js';
import { createFlies,stepFlies, minGap, FLY_BOX } from '../../src/logic/flies.js';
import { STICKERS, grantSticker, placeItem } from '../../src/logic/collection.js';
import { createProgressStore, sanitize } from '../../src/storage/progress.js';
import { isInApp, outsideUrl } from '../../src/openOutside.js';

/** 매번 같은 순서의 난수 */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7 + 1);

describe('수 읽기', () => {
  test.each([
    [0, '영'], [7, '칠'], [10, '십'], [11, '십일'], [27, '이십칠'], [90, '구십'],
    [100, '백'], [110, '백십'], [111, '백십일'], [205, '이백오'], [999, '구백구십구'],
  ])('%i 은 %s', (n, text) => expect(readNumber(n)).toBe(text));

  test('범위를 벗어나면 오류', () => {
    expect(() => readNumber(1000)).toThrow();
    expect(() => readNumber(-1)).toThrow();
  });
});

describe('내가 만든 수', () => {
  test('카드 5장: 보통은 0 없이, 0 문제에는 0이 딱 한 장', () => {
    SEEDS.forEach((s) => {
      const plain = drawCards(seeded(s));
      expect(plain).toHaveLength(5);
      expect(plain.every((c) => c >= 1 && c <= 9)).toBe(true);
      const withZero = drawCards(seeded(s), { zero: true });
      expect(withZero).toHaveLength(5);
      expect(withZero.filter((c) => c === 0)).toHaveLength(1);
      expect(withZero.every((c) => c >= 0 && c <= 9)).toBe(true);
    });
  });

  test('0 문제는 두 자리 2개, 세 자리 1개이고 첫 문제에는 없다', () => {
    SEEDS.forEach((s) => {
      const two = numberRounds(seeded(s)).map((r) => r.zero);
      const three = threeRounds(seeded(s)).map((r) => r.zero);
      expect(two.filter(Boolean)).toHaveLength(2);
      expect(three.filter(Boolean)).toHaveLength(1);
      expect([two[0], three[0]]).toEqual([false, false]);
    });
  });

  test('맨 앞에는 0을 놓을 수 없다', () => {
    expect(canPlace([], 0)).toBe(false);
    expect(canPlace([], 3)).toBe(true);
    expect(canPlace([3], 0)).toBe(true);
  });

  test('두 자리 8문제, 세 자리 6문제', () => {
    expect(numberRounds().map((r) => r.length)).toEqual(Array(8).fill(2));
    expect(threeRounds().map((r) => r.length)).toEqual(Array(6).fill(3));
  });

  test('맨 앞과 맨 뒤를 바꾼다', () => {
    const picked = [2, 7];
    expect(swapEnds(picked)).toEqual({ kind: 'swapped', digits: [7, 2] });
    expect(picked).toEqual([2, 7]);
    expect(swapEnds([1, 0, 5])).toEqual({ kind: 'swapped', digits: [5, 0, 1] });
  });

  test('앞뒤가 같으면 똑같고, 0이 앞에 오면 바꾸지 않는다', () => {
    expect(swapEnds([3, 3]).kind).toBe('same');
    expect(swapEnds([1, 2, 1]).kind).toBe('same');
    expect(swapEnds([2, 0])).toEqual({ kind: 'zero', digits: [2, 0] });
    expect(swapEnds([1, 2, 0]).kind).toBe('zero');
  });
});

describe('햄버거', () => {
  test('5문제, 속 재료 3~7개, 빵은 위아래, 속 재료와 손님은 겹치지 않음', () => {
    SEEDS.forEach((s) => {
      const rounds = burgerRounds(seeded(s));
      expect(rounds.map((r) => r.order.length - 2)).toEqual([3, 4, 5, 6, 7]);
      rounds.forEach(({ order }) => {
        expect(order[0]).toBe('bun-bottom');
        expect(order.at(-1)).toBe('bun-top');
        const middle = order.slice(1, -1);
        expect(new Set(middle).size).toBe(middle.length);
        expect(middle.every((m) => MIDDLES.includes(m))).toBe(true);
      });
      expect(new Set(rounds.map((r) => r.guest)).size).toBe(5);
    });
    expect(MIDDLES).toHaveLength(8);
    expect(GUESTS).toHaveLength(12);
  });
});

describe('번쩍 세기', () => {
  test('1~3번 3~5마리 2초, 4~6번 6~8마리 3초, 7~8번 9~10마리 4초', () => {
    const counts = (list) => list.map((q) => q.count).sort((a, b) => a - b);
    SEEDS.forEach((s) => {
      const r = fireflyRounds(seeded(s));
      expect(r.map((q) => q.showMs)).toEqual([2000, 2000, 2000, 3000, 3000, 3000, 4000, 4000]);
      expect(counts(r.slice(0, 3))).toEqual([3, 4, 5]);
      expect(counts(r.slice(3, 6))).toEqual([6, 7, 8]);
      expect(counts(r.slice(6))).toEqual([9, 10]);
    });
  });

  test('반딧불은 칸 안에 머물고 서로 겹치지 않는다', () => {
    [1, 5, 10].forEach((n) => {
      let flies = createFlies(n, seeded(n));
      expect(flies).toHaveLength(n);
      for (let i = 0; i < 600; i += 1) {
        flies = stepFlies(flies, 0.016);
        flies.forEach((f) => {
          expect(f.x).toBeGreaterThanOrEqual(FLY_BOX.r - 0.001);
          expect(f.x).toBeLessThanOrEqual(FLY_BOX.w - FLY_BOX.r + 0.001);
          expect(f.y).toBeGreaterThanOrEqual(FLY_BOX.r - 0.001);
          expect(f.y).toBeLessThanOrEqual(FLY_BOX.h - FLY_BOX.r + 0.001);
        });
        expect(minGap(flies)).toBeGreaterThan(FLY_BOX.r * 1.8);
      }
    });
  });
});

describe('똑같이 나누기', () => {
  test('문제 구성', () => {
    SEEDS.forEach((s) => {
      const r = shareRounds(seeded(s));
      expect(r).toHaveLength(8);
      r.slice(0, 4).forEach((q) => {
        expect(q.friends).toHaveLength(2);
        expect([6, 8, 10]).toContain(q.total);
      });
      r.slice(4, 7).forEach((q) => {
        expect(q.friends).toHaveLength(3);
        expect([6, 9, 12]).toContain(q.total);
      });
      expect(r[7].friends).toHaveLength(3);
      expect(r[7].total).toBeLessThanOrEqual(12);
      expect(r[7].total % 3).toBeGreaterThan(0);
      r.forEach((q) => expect(new Set(q.friends).size).toBe(q.friends.length));
    });
  });

  test('똑같이 받으면 맞음', () => {
    expect(judgeShare({ total: 8, plates: [4, 4], basket: 0 })).toEqual({ ok: true, each: 4, sad: [] });
    expect(judgeShare({ total: 11, plates: [3, 3, 3], basket: 2 })).toEqual({ ok: true, each: 3, sad: [] });
  });

  test('적게 받은 친구가 아쉬워한다', () => {
    expect(judgeShare({ total: 9, plates: [4, 2, 3], basket: 0 }).sad).toEqual([1, 2]);
    expect(judgeShare({ total: 9, plates: [5, 2, 2], basket: 0 }).sad).toEqual([1, 2]);
  });

  test('똑같지만 바구니에 너무 많이 남기면 모두 아쉬워한다', () => {
    expect(judgeShare({ total: 11, plates: [2, 2, 2], basket: 5 })).toEqual({ ok: false, each: 3, sad: [0, 1, 2] });
  });
});

describe('미로', () => {
  test('문제 구성: 크기와 숫자 순서', () => {
    const r = mazeRounds();
    expect(r.map((q) => q.size)).toEqual([5, 5, 5, 6, 6, 6, 7, 7]);
    expect(r[0].sequence).toEqual([1, 2, 3, 4, 5]);
    expect(r[3].sequence).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(r[6].sequence).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  /** 출발에서 도착까지의 길 (칸 번호 목록) */
  function route(level) {
    const prev = new Map([[level.start, null]]);
    const queue = [level.start];
    while (queue.length) {
      const cur = queue.shift();
      [0, 1, 2, 3].forEach((d) => {
        const next = canMove(level, cur, d);
        if (next != null && !prev.has(next)) {
          prev.set(next, cur);
          queue.push(next);
        }
      });
    }
    const path = [];
    for (let c = level.exit; c != null; c = prev.get(c)) path.unshift(c);
    return path;
  }

  test('필요한 숫자만 있고, 순서대로 모으려면 왔던 길을 여러 번 되돌아가야 한다', () => {
    mazeRounds().forEach((q) => {
      SEEDS.slice(0, 15).forEach((s) => {
        const level = makeLevel(q.size, q.sequence, seeded(s));
        expect(level.numbers.map((n) => n.value)).toEqual(q.sequence);
        const cells = level.numbers.map((n) => n.cell);
        expect(new Set(cells).size).toBe(cells.length);
        expect(cells).not.toContain(level.start);
        expect(cells).not.toContain(level.exit);

        // 출발 → 숫자 순서 → 출구로 걸을 때, 방금 온 칸으로 되돌아선 횟수
        const stops = [level.start, ...cells, level.exit];
        const walk = stops.slice(1).reduce(
          (all, to, i) => [...all, ...route({ ...level, start: stops[i], exit: to }).slice(1)],
          [level.start],
        );
        const turns = walk.filter((c, i) => i > 1 && c === walk[i - 2]).length;
        expect(turns).toBeGreaterThanOrEqual(q.sequence.length > 5 ? 4 : 2);

        // 출발에서 출구로 곧장 가는 길만으로는 순서대로 모을 수 없다
        const met = route(level).map((c) => level.numbers.find((n) => n.cell === c)?.value).filter((v) => v != null);
        expect(met).not.toEqual(q.sequence);
      });
    });
  });

  test('맞는 숫자는 모으고, 틀린 숫자는 띠용, 다 모아야 출구가 열린다', () => {
    const level = { sequence: [1, 2], exit: 9, numbers: [{ cell: 1, value: 1 }, { cell: 2, value: 2 }] };
    const state = { got: 0, taken: [] };
    expect(mazeStep(level, state, 2).event).toBe('wrong');
    const first = mazeStep(level, state, 1);
    expect(first).toEqual({ event: 'collect', state: { got: 1, taken: [1] } });
    expect(state.got).toBe(0);
    expect(mazeStep(level, first.state, 1).event).toBe('move');
    expect(mazeStep(level, first.state, 9).event).toBe('locked');
    expect(mazeStep(level, { got: 2, taken: [1, 2] }, 9).event).toBe('exit');
  });
});

describe('비밀번호 상자', () => {
  test('두 자리 4개, 5번부터 세 자리 4개', () => {
    SEEDS.forEach((s) => {
      const r = treasureRounds(seeded(s));
      expect(r.map((n) => String(n).length)).toEqual([2, 2, 2, 2, 3, 3, 3, 3]);
      expect(new Set(r).size).toBe(8);
    });
  });
});

describe('6·9 놀이', () => {
  test('8문제: 6 쓰기·담기 → 9 쓰기·붙이기 → 나누기 둘 → 세기 → 찾기', () => {
    SEEDS.forEach((s) => {
      const r = sixNineRounds(seeded(s));
      expect(r.map((q) => q.kind)).toEqual(['trace', 'put', 'trace', 'put', 'sort', 'sort', 'count', 'find']);
      expect(r.slice(0, 4).map((q) => q.digit)).toEqual([6, 6, 9, 9]);
      [r[4], r[5]].forEach((q, i) => {
        expect(q.balloons).toHaveLength(i ? 6 : 4);
        expect(q.balloons.filter((d) => d === 6)).toHaveLength(q.balloons.length / 2);
        expect(q.balloons.every((d) => d === 6 || d === 9)).toBe(true);
      });
      expect([6, 9]).toContain(r[6].digit);
      expect([6, 9]).toContain(r[7].digit);
      expect(r[7].balloons).toHaveLength(8);
      expect(r[7].balloons.filter((d) => d === r[7].digit)).toHaveLength(4);
    });
  });

  test('따라 쓰기는 가까운 다음 점만 차례대로 인정한다', () => {
    const points = Array.from({ length: 10 }, (_, i) => [i * 10, 0]);
    expect(traceProgress(points, 0, [0, 3], 6)).toBe(1);
    expect(traceProgress(points, 1, [20, 0], 6)).toBe(3);
    expect(traceProgress(points, 1, [80, 0], 6)).toBe(1); // 멀리 건너뛰기는 안 됨
    expect(traceProgress(points, 1, [10, 30], 6)).toBe(1);
    expect(traceProgress(points, 10, [90, 0], 6)).toBe(10);
  });
});

describe('보상 스티커', () => {
  test('20종: 음식 10, 장난감 10', () => {
    expect(STICKERS).toHaveLength(20);
    expect(STICKERS.filter((s) => s.zone === 'food')).toHaveLength(10);
  });

  test('못 모은 것부터 주고, 다 모으면 같은 것을 또 준다', () => {
    let items = [];
    const rnd = seeded(3);
    for (let i = 0; i < 20; i += 1) items = grantSticker(items, rnd).items;
    expect(new Set(items.map((i) => i.key)).size).toBe(20);
    const again = grantSticker(items, rnd);
    expect(again.isNew).toBe(false);
    expect(again.items).toHaveLength(21);
    expect(new Set(again.items.map((i) => i.id)).size).toBe(21);
  });

  test('음식과 장난감 모두 원하는 곳에 놓인다', () => {
    const items = [{ id: 1, key: 'pizza', x: null, y: null }, { id: 2, key: 'ball', x: null, y: null }];
    expect(placeItem(items, 1, 0.9, 0.5)[0]).toMatchObject({ x: 0.9, y: 0.5 });
    expect(placeItem(items, 2, 0.1, 0.3)[1]).toMatchObject({ x: 0.1, y: 0.3 });
    expect(items[0].x).toBeNull();
  });

  test('화면 밖과 버튼 자리(왼쪽 위·오른쪽 아래)는 피한다', () => {
    const items = [{ id: 1, key: 'pizza', x: null, y: null }];
    expect(placeItem(items, 1, -1, 2)[0]).toMatchObject({ x: 0.05, y: 0.92 });
    expect(placeItem(items, 1, 0.02, 0.01)[0].y).toBeGreaterThanOrEqual(0.22);
    expect(placeItem(items, 1, 0.98, 0.99)[0].y).toBeLessThanOrEqual(0.76);
  });
});

describe('저장 기록', () => {
  const memory = (initial) => {
    const data = new Map(initial ? [['coco-number-playground', initial]] : []);
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  };

  test('저장하고 다시 읽는다', () => {
    const store = createProgressStore(memory());
    const progress = {
      items: [{ id: 1, key: 'ball', x: 0.7, y: 0.5 }], done: { number: true },
      limitMin: 20, day: '2026-11-28', usedMs: 1000, bonusMs: 0, room: 2,
    };
    expect(store.save(progress)).toBe(true);
    expect(store.load('2026-11-28')).toEqual(progress);
    expect(store.load('2026-11-29')).toEqual({ ...progress, day: '2026-11-29', usedMs: 0 });
  });

  test('깨진 값은 기본값', () => {
    expect(createProgressStore(memory('{{{')).load()).toMatchObject({ items: [], done: {}, limitMin: 15, usedMs: 0 });
    expect(sanitize({ items: [{ id: 'x', key: 'nope' }, { id: 2, key: 'ball' }], done: 3 }))
      .toMatchObject({ items: [{ id: 2, key: 'ball', x: null, y: null }], done: {} });
  });
});

describe('앱 안 브라우저에서 기본 브라우저로 열기', () => {
  const KAKAO = 'Mozilla/5.0 (Linux; Android 14) KAKAOTALK 11.0';
  const INSTA = 'Mozilla/5.0 (Linux; Android 14) Instagram 300.0';
  const IPHONE_INSTA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Instagram 300.0';
  const CHROME = 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36';
  const page = { href: 'https://example.test/app/?a=1', host: 'example.test', pathname: '/app/', search: '?a=1' };

  test('앱 안 브라우저만 골라낸다', () => {
    expect(isInApp(KAKAO)).toBe(true);
    expect(isInApp(INSTA)).toBe(true);
    expect(isInApp(CHROME)).toBe(false);
  });

  test('카카오톡은 전용 주소, 다른 안드로이드 앱은 intent, 아이폰의 다른 앱은 주소 복사', () => {
    expect(outsideUrl(KAKAO, page)).toBe(`kakaotalk://web/openExternal?url=${encodeURIComponent(page.href)}`);
    expect(outsideUrl(INSTA, page)).toBe('intent://example.test/app/?a=1#Intent;scheme=https;end');
    expect(outsideUrl(IPHONE_INSTA, page)).toBeNull();
  });
});
