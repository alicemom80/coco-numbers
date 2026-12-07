// 8. 통통 배 6, 쓰담쓰담 머리 9: 설명 장면 → 따라 쓰기·담기 → 바구니 나누기 → 세어 고르기 → 모두 찾기
import { h, art } from '@공통/widgets/dom.js';
import { pickOne } from '@공통/games/logic.js';
import { sixNineRounds, traceProgress } from '../logic/sixnine.js';
import { numberCards } from '../widgets/cards.js';
import { defineGame, host, bubble, replay, enableDrag, elementAt, pointIn } from './kit.js';
import { FACTS, DIGIT_BOX, svgNode, digitArt, hint, intro } from './sixnine-digit.js';

const SEEN = 'sixnineIntro'; // 설명 장면을 한 번 본 기록
const COUNT_WORDS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const SNACKS = ['cookie', 'donut', 'cupcake', 'lollipop'];
const EXTRA_SNACKS = 3; // 목표보다 많이 놓아 두어 세면서 멈추게 한다
const TRACE_POINTS = 40;
const TRACE_RADIUS = 15; // 숫자 그림(100×140) 기준
const PARTY_MS = 1200;
const FLY_AWAY_MS = 1000;

/** 말풍선·코끼리를 놓고, 다시 듣기를 건다. 끝난(lock) 뒤에는 다시 듣기를 막는다 */
function stage(ctx, line, pieces) {
  let locked = false;
  const talk = bubble(line);
  ctx.field.append(...pieces, host(), talk);
  ctx.onReplay(() => {
    if (!locked) ctx.say(line);
  });
  ctx.say(line);
  return {
    isLocked: () => locked,
    lock: () => { locked = true; },
    show: (text) => { talk.textContent = text; },
  };
}

/** 숫자의 말(여섯, 육)과 기억 말을 들려주고 다음 문제로 */
async function praise(ctx, digit, view) {
  const { word, sino, chant } = FACTS[digit];
  const text = `${word}, ${sino}! ${chant}`;
  view.show(text);
  if (!(await ctx.say(text))) return;
  ctx.solved();
}

function trace(ctx, { digit }) {
  const svg = digitArt(digit, { className: 'sn-trace' });
  const filled = svgNode('path', { d: FACTS[digit].path, class: 'filled' });
  const dot = svgNode('circle', { r: 7, class: 'next' });
  svg.append(svgNode('path', { d: FACTS[digit].path, class: 'dots' }), filled, dot);
  const toy = art('prop', FACTS[digit].toy, { class: 'sn-reward-toy', alt: '' });
  const view = stage(ctx, `점선을 따라 그려 봐. ${FACTS[digit].write}`, [svg, toy]);

  const length = filled.getTotalLength();
  const points = Array.from({ length: TRACE_POINTS }, (_, i) => {
    const p = filled.getPointAtLength((length * i) / (TRACE_POINTS - 1));
    return [p.x, p.y];
  });
  let done = 0;
  let pressing = false;
  function draw() {
    filled.style.strokeDasharray = `${done > 1 ? (length * (done - 1)) / (TRACE_POINTS - 1) : 0} ${length}`;
    const at = points[Math.min(done, TRACE_POINTS - 1)];
    dot.setAttribute('cx', at[0]);
    dot.setAttribute('cy', at[1]);
  }
  async function finish() {
    view.lock();
    dot.remove();
    filled.style.strokeDasharray = 'none';
    toy.classList.add('show');
    ctx.sfx.ding();
    if (!(await ctx.wait(PARTY_MS))) return;
    praise(ctx, digit, view);
  }
  function follow(ev) {
    if (!pressing || view.isLocked()) return;
    const [fx, fy] = pointIn(svg, ev.clientX, ev.clientY);
    const next = traceProgress(points, done, [fx * DIGIT_BOX.w, fy * DIGIT_BOX.h], TRACE_RADIUS);
    if (next === done) return;
    done = next;
    draw();
    if (done >= TRACE_POINTS) finish();
  }
  svg.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    pressing = true;
    try {
      svg.setPointerCapture(ev.pointerId);
    } catch {
      // 지원하지 않는 기기
    }
    follow(ev);
  });
  svg.addEventListener('pointermove', follow);
  ['pointerup', 'pointercancel'].forEach((name) => svg.addEventListener(name, () => { pressing = false; }));
  draw();
}

/** 끌어다 놓기를 걸고, 문제를 떠날 때 떼어 낸다 */
function drag(ctx, view, selector, onDrop) {
  ctx.onLeave(enableDrag(ctx.field, {
    selector,
    onStart: () => view.isLocked(),
    onDrop: (el, x, y) => {
      const target = elementAt(x, y, '.sn-target');
      if (target && !view.isLocked()) onDrop(el, target);
    },
  }));
}

/** 6은 간식을 바구니에, 9는 간식을 풍선 가게 판에: 세면서 목표 개수만큼 */
function put(ctx, { digit }) {
  const snack = pickOne(SNACKS);
  const pool = h('div', { class: 'sn-pool' }, Array.from({ length: digit + EXTRA_SNACKS },
    () => h('div', { class: 'sn-snack' }, art('sticker', snack))));
  const inside = h('div', { class: 'sn-inside' });
  const target = h('div', { class: `sn-target sn-box d${digit}` }, digit === 6 ? wicker() : null, inside);
  const side = h('div', { class: 'sn-side' },
    art('prop', FACTS[digit].toy, { class: 'sn-side-toy', alt: '' }), digitArt(digit));
  const what = digit === 6 ? '바구니에 담아' : '접시에 올려';
  const view = stage(ctx, `간식 ${FACTS[digit].word} 개를 ${what} 줘!`, [pool, target, side]);

  drag(ctx, view, '.sn-pool .sn-snack', (el) => {
    inside.append(el);
    const count = inside.children.length;
    ctx.sfx.place(count);
    view.show(COUNT_WORDS[count]);
    if (count < digit) {
      ctx.app.say(COUNT_WORDS[count]);
      return;
    }
    view.lock();
    side.classList.add('party');
    praise(ctx, digit, view);
  });
}

const BALLOON_COLORS = 4; // 그림: props/balloon-0 ~ 3
const balloon = (digit, i, tag = 'div') => h(tag,
  { class: 'sn-balloon', 'data-digit': digit, 'aria-label': String(digit) },
  art('prop', `balloon-${i % BALLOON_COLORS}`, { class: 'sn-balloon-art', alt: '' }),
  digitArt(digit));

/** 담은 것이 가려지지 않게 테두리 위쪽에 놓이는 등나무 바구니 */
const wicker = () => art('prop', 'wide-basket', { class: 'sn-wicker', alt: '' });

function sort(ctx, { balloons }) {
  const pool = h('div', { class: 'sn-sky' }, balloons.map((d, i) => balloon(d, i)));
  const baskets = [6, 9].map((digit) => h('div', { class: `sn-target sn-basket b${digit}`, 'data-digit': digit },
    wicker(),
    h('div', { class: 'sn-tag' }, art('prop', FACTS[digit].toy, { class: 'sn-label-toy', alt: '' }), digitArt(digit)),
    h('div', { class: 'sn-inside' })));
  const view = stage(ctx, '풍선을 같은 숫자 바구니에 담아 줘!', [pool, ...baskets]);

  drag(ctx, view, '.sn-sky .sn-balloon', (el, target) => {
    const digit = Number(el.dataset.digit);
    if (digit !== Number(target.dataset.digit)) {
      ctx.sfx.boing();
      hint(ctx, digit);
      return;
    }
    target.querySelector('.sn-inside').append(el);
    ctx.sfx.place(pool.children.length + 1);
    if (pool.children.length > 0) {
      ctx.app.say(FACTS[digit].sino);
      return;
    }
    view.lock();
    ctx.solved();
  });
}

function count(ctx, { digit }) {
  const snack = pickOne(SNACKS);
  let counted = 0;
  const area = h('div', { class: 'sn-countarea' }, Array.from({ length: digit }, () => {
    const item = h('button', { class: 'sn-countitem press', 'aria-label': '세기' }, art('sticker', snack), h('b', {}));
    item.addEventListener('click', () => {
      if (view.isLocked() || item.classList.contains('counted')) return;
      counted += 1;
      item.classList.add('counted');
      item.lastElementChild.textContent = String(counted);
      ctx.sfx.place(counted);
      ctx.app.say(COUNT_WORDS[counted]);
    });
    return item;
  }));
  const cards = numberCards([6, 9], (value, card) => {
    if (view.isLocked()) return;
    if (value !== digit) {
      ctx.sfx.boing();
      replay(card, 'shake');
      hint(ctx, digit);
      return;
    }
    view.lock();
    area.classList.add('party');
    praise(ctx, digit, view);
  }, 'sn-cards');
  const view = stage(ctx, '간식은 몇 개일까? 눌러서 세어 봐!', [area, cards]);
}

function find(ctx, { digit, balloons }) {
  let left = balloons.filter((d) => d === digit).length;
  const sky = h('div', { class: 'sn-float' }, balloons.map((d, i) => {
    const el = balloon(d, i, 'button');
    el.addEventListener('click', async () => {
      if (view.isLocked() || el.classList.contains('popped')) return;
      if (d !== digit) {
        ctx.sfx.boing();
        replay(el, 'shake');
        hint(ctx, digit);
        return;
      }
      el.classList.add('popped');
      left -= 1;
      ctx.sfx.ding();
      if (left > 0) {
        ctx.app.say(FACTS[digit].sino);
        return;
      }
      view.lock();
      sky.classList.add('away');
      if (!(await ctx.wait(FLY_AWAY_MS))) return;
      praise(ctx, digit, view);
    });
    return el;
  }));
  const view = stage(ctx, `${FACTS[digit].object} 모두 찾아서 눌러 줘!`, [sky]);
}

const PLAY = { trace, put, sort, count, find };

export const sixNineGame = defineGame({
  key: 'sixnine',
  background: 'balloon-shop',
  rounds: () => sixNineRounds(),
  intro: (ctx, begin) => intro(ctx, {
    skippable: ctx.app.progress.done[SEEN] === true,
    done: () => {
      ctx.app.update((p) => ({ done: { ...p.done, [SEEN]: true } }));
      begin();
    },
  }),
  play: (ctx, round) => PLAY[round.kind](ctx, round),
});
