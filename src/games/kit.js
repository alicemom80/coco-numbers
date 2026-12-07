// 게임 공통 틀: 16:10 놀이판, 화면을 떠나면 멈추는 타이머·말·반복 그리기, 문제 순서, 끌어다 놓기.
import { h, art } from '@공통/widgets/dom.js';
import { pickOne } from '@공통/games/logic.js';
import { stopVoice, isSpeaking } from '../audio/voice.js';
import { createIdleWatch } from '../logic/idle.js';
import { IDLE_LINE } from '../logic/lines.js';

export const PRAISES = Object.freeze(['좋아!', '최고야!', '잘했어!', '멋져!', '딩동댕!']);
const NEXT_WAIT_MS = 500;
const IDLE_CHECK_MS = 1000;

/** 한동안 아무것도 안 하면 다시 듣기를 알려 준다. paused(): 알리면 안 되는 때. 돌려주는 stop()으로 끈다 */
function watchIdle(app, paused) {
  const watch = createIdleWatch();
  const listeners = new AbortController();
  const touch = (ev) => {
    if (ev.type !== 'pointermove' || ev.buttons) watch.touch(); // 마우스만 지나가는 것은 빼고
  };
  ['pointerdown', 'pointermove', 'keydown'].forEach((type) =>
    window.addEventListener(type, touch, { signal: listeners.signal, capture: true }));
  const timer = setInterval(() => {
    const busy = isSpeaking() || document.hidden || document.querySelector('.modal') || paused();
    if (watch.due(Boolean(busy))) app.say(IDLE_LINE);
  }, IDLE_CHECK_MS);
  return {
    reset: () => watch.reset(),
    stop: () => {
      clearInterval(timer);
      listeners.abort();
    },
  };
}

/**
 * rounds(): 문제 목록, play(ctx, 문제, 번호): 한 문제를 그리고, 맞히면 ctx.solved()를 부른다.
 * ctx 의 wait/say 는 화면(그 문제)이 아직 떠 있으면 true → `if (!(await ctx.say(...))) return;`
 */
export function defineGame({ key, background, rounds, play, intro = null }) {
  let stop = null;
  return {
    background,
    render(root, app) {
      stop?.();
      let alive = true;
      let turn = 0; // 문제를 다시 시작하면 늘어난다
      const timers = new Set();
      const cleanups = [];
      const field = h('div', { class: `field game-${key}` });
      root.append(field);
      const list = rounds();
      let index = 0;
      let explaining = Boolean(intro); // 첫 문제 전의 설명 장면: intro(ctx, 시작하기)
      let cleared = false; // 맞힌 뒤 다음 문제로 넘어가는 동안
      const idle = watchIdle(app, () => cleared);

      function flush() {
        timers.forEach((r) => {
          clearTimeout(r.id);
          r.resolve(false);
        });
        timers.clear();
        cleanups.splice(0).forEach((fn) => fn());
      }

      function makeContext(myTurn) {
        const current = () => alive && turn === myTurn;
        let solving = false; // 맞힌 뒤에는 다시 듣기가 칭찬을 끊지 않게
        const ctx = {
          field,
          app,
          sfx: app.sfx,
          alive: current,
          wait: (ms) => new Promise((resolve) => {
            const rec = { resolve };
            rec.id = setTimeout(() => {
              timers.delete(rec);
              resolve(current());
            }, ms);
            timers.add(rec);
          }),
          say: (text, options) => app.say(text, options).then(current),
          /** 스피커 버튼을 눌렀을 때 할 일 */
          onReplay: (fn) => app.bar.setReplay(() => {
            if (current() && !solving) fn();
          }),
          /** 문제를 떠날 때 할 일 */
          onLeave: (fn) => cleanups.push(fn),
          /** 맞혔다: 짧게 칭찬하고 다음 문제로. 마지막이면 보상 */
          async solved(praise = pickOne(PRAISES)) {
            solving = true;
            cleared = true;
            app.sfx.yes();
            app.bar.setDots(index + 1, list.length);
            if (!(await ctx.say(praise))) return;
            if (!(await ctx.wait(NEXT_WAIT_MS))) return;
            index += 1;
            if (index >= list.length) app.finish(key);
            else start();
          },
          /** 같은 문제를 처음부터 */
          restart: () => start(),
        };
        return ctx;
      }

      function start() {
        if (!alive) return;
        turn += 1;
        cleared = false;
        idle.reset();
        flush();
        field.replaceChildren();
        app.bar.setDots(index, list.length);
        if (explaining) {
          intro(makeContext(turn), () => {
            explaining = false;
            start();
          });
          return;
        }
        play(makeContext(turn), list[index], index);
      }

      stop = () => {
        alive = false;
        idle.stop();
        flush();
      };
      app.bar.setBack(() => app.go('menu'), '놀이 고르기');
      start();
    },
    leave() {
      stop?.();
      stop = null;
      stopVoice();
    },
  };
}

/** 왼쪽 아래의 코끼리 */
export const host = (name = 'koko-idle') => h('div', { class: 'host' }, art('character', name, { alt: '코끼리' }));

export const bubble = (text = '') => h('div', { class: 'bubble', role: 'status' }, text);

/** 흔들기처럼 한 번 도는 움직임을 다시 튼다 */
export function replay(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

const isPortrait = () => window.matchMedia('(orientation: portrait)').matches;

/** 세로로 든 화면은 90도 눕혀 보여 주므로, 손가락 이동(화면 기준)을 눕힌 화면 기준으로 바꾼다 */
const toLocal = (dx, dy) => (isPortrait() ? [dy, -dx] : [dx, dy]);

/** 화면 좌표를 요소 안의 비율(0~1)로. 눕힌 화면이면 축을 바꾼다 */
export function pointIn(el, x, y, portrait = isPortrait()) {
  const r = el.getBoundingClientRect();
  return portrait
    ? [(y - r.top) / r.height, (r.right - x) / r.width]
    : [(x - r.left) / r.width, (y - r.top) / r.height];
}

/** 끌어다 놓기. selector 에 맞는 것을 끌고, 놓으면 onDrop(요소, x, y) */
export function enableDrag(container, { selector, onStart, onDrop }) {
  let drag = null;
  const listeners = new AbortController();
  const listen = (type, fn) => container.addEventListener(type, fn, { signal: listeners.signal });
  listen('pointerdown', (ev) => {
    const piece = ev.target.closest(selector);
    if (!piece || drag || onStart?.(piece) === true) return;
    ev.preventDefault();
    try {
      piece.setPointerCapture(ev.pointerId);
    } catch {
      // 지원하지 않는 기기
    }
    drag = { piece, x: ev.clientX, y: ev.clientY, id: ev.pointerId, base: piece.style.translate };
    piece.classList.add('drag');
  });
  listen('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const [dx, dy] = toLocal(ev.clientX - drag.x, ev.clientY - drag.y);
    drag.piece.style.translate = `${dx}px ${dy}px`;
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const { piece, base } = drag;
    drag = null;
    piece.classList.remove('drag');
    piece.style.translate = base;
    if (ev.type === 'pointerup') onDrop(piece, ev.clientX, ev.clientY);
  };
  listen('pointerup', end);
  listen('pointercancel', end);
  /** 같은 판에 다시 걸기 전에 떼어 낸다 */
  return () => listeners.abort();
}

/** 화면 좌표(x, y)에 겹친 요소 중 selector 에 맞는 첫 번째 */
export const elementAt = (x, y, selector) => document.elementsFromPoint(x, y).find((e) => e.matches?.(selector)) ?? null;
