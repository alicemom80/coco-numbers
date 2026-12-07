// 6·9 놀이의 숫자 모양(직접 그린 선), 틀렸을 때의 도움 그림, 맨 처음 설명 장면.
import { h, art, roundButton } from '@공통/widgets/dom.js';
import { host, bubble, replay } from './kit.js';

const SVG = 'http://www.w3.org/2000/svg';
export const DIGIT_BOX = Object.freeze({ w: 100, h: 140 });

export const FACTS = Object.freeze({
  6: Object.freeze({
    word: '여섯', sino: '육', object: '육을', toy: 'kid-belly', pose: 'koko-belly',
    chant: '통통 배 육!', where: '배가 어디 있나?', write: '쭉 내려와서 아래에 동글!',
    // 쓰는 차례대로 그린 선, round: 동그란 부분의 가운데
    path: 'M70 14 C40 30 24 62 24 92 C24 114 38 126 52 126 C68 126 78 114 78 98 C78 82 68 72 53 72 C38 72 26 82 24 94',
    round: [51, 99],
  }),
  9: Object.freeze({
    word: '아홉', sino: '구', object: '구를', toy: 'kid-head', pose: 'koko-head',
    chant: '쓰담쓰담 머리 구!',where: '머리가 어디 있나?', write: '위에 동글하고 아래로 쭉!',
    path: 'M76 42 C74 25 63 14 50 14 C35 14 23 26 23 43 C23 59 34 70 49 70 C64 70 76 58 76 42 C78 78 66 108 36 126',
    round: [49, 42],
  }),
});

export function svgNode(tag, attrs) {
  const node = document.createElementNS(SVG, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

/** 바닥선 위의 큰 숫자. ring 이면 동그란 부분을 반짝이는 원으로 표시한다 */
export function digitArt(digit, { ring = false, className = '' } = {}) {
  const { path, round } = FACTS[digit];
  const svg = svgNode('svg', {
    viewBox: `0 0 ${DIGIT_BOX.w} ${DIGIT_BOX.h}`, class: `sn-digit d${digit} ${className}`.trim(),
    role: 'img', 'aria-label': String(digit),
  });
  svg.append(
    svgNode('line', { x1: 12, y1: 137, x2: 88, y2: 137, class: 'base' }),
    svgNode('path', { d: path, class: 'edge' }),
    svgNode('path', { d: path, class: 'ink' }),
  );
  if (ring) svg.append(svgNode('circle', { cx: round[0], cy: round[1], r: 38, class: 'ring' }));
  return svg;
}

const HINT_MS = 2400;

/** 틀렸을 때: 코끼리의 질문과 함께 숫자의 동그란 부분이 반짝이고 아이 그림이 겹쳐 보인다 */
export async function hint(ctx, digit) {
  ctx.field.querySelector('.sn-hint')?.remove();
  const card = h('div', { class: `sn-hint d${digit}` },
    art('prop', FACTS[digit].toy, { class: 'sn-hint-toy', alt: '' }),
    digitArt(digit, { ring: true }));
  ctx.field.append(card);
  ctx.app.say(FACTS[digit].where);
  if (await ctx.wait(HINT_MS)) card.remove();
}

const SPIN_MS = 1300;
const BETWEEN_MS = 600;
const SCENES = [
  [6, '동그란 배가 아래에 있어. 배를 통통!'],
  [9, '동그란 머리가 위에 있어. 머리를 쓰담쓰담!'],
];

/** 맨 처음 설명 장면. skippable 이면 ▶ 가 처음부터 보인다. done() 은 ▶ 를 눌렀을 때 */
export function intro(ctx, { skippable, done }) {
  const talk = bubble();
  talk.classList.add('sn-talk');
  const koko = host(); // 설명 장면에서는 몸동작이 잘 보이게 크게
  koko.classList.add('sn-koko');
  const panel = (digit) => h('div', { class: `sn-panel p${digit}` },
    art('prop', FACTS[digit].toy, { class: 'sn-toy', alt: '' }), digitArt(digit));
  const panels = { 6: panel(6), 9: panel(9) };
  const go = roundButton('play', '놀이 시작', () => { ctx.sfx.pop(); done(); });
  go.classList.add('sn-go');
  go.hidden = !skippable;

  const speak = (text) => {
    talk.textContent = text;
    return ctx.say(text);
  };
  const pose = (name) => {
    koko.firstElementChild.src = art('character', name).src;
    replay(koko, 'tap');
  };

  async function run() {
    if (!(await speak('육이랑 구는 닮았지?'))) return;
    panels[9].classList.add('spin');
    if (!(await speak('뒤집으면 똑같아서 헷갈려.'))) return;
    if (!(await ctx.wait(SPIN_MS))) return;
    for (const [digit, where] of SCENES) {
      panels[digit].classList.add('show');
      pose(FACTS[digit].pose);
      if (!(await speak(`${FACTS[digit].chant} ${where}`))) return;
      if (!(await ctx.wait(BETWEEN_MS))) return;
    }
    go.hidden = false;
    speak('이제 놀아 볼까?');
  }

  ctx.field.append(panels[6], panels[9], koko, talk, go);
  ctx.onReplay(() => ctx.restart());
  run();
}
