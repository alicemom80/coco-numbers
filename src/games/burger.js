// 2. 햄버거 만들기: 동물 친구의 주문표 순서대로 재료를 눌러 쌓는다.
import { h, art } from '@공통/widgets/dom.js';
import { burgerRounds, INGREDIENTS } from '../logic/rounds.js';
import { mouthPoint } from '../logic/mouth.js';
import { defineGame, host, bubble, replay } from './kit.js';

const GUEST_NAMES = {
  giraffe: '기린', lion: '사자', hippo: '하마', squirrel: '다람쥐', rabbit: '토끼', panda: '판다',
  bear: '곰', penguin: '펭귄', monkey: '원숭이', dog: '강아지', cat: '고양이', koala: '코알라',
};
const NAMES = {
  'bun-bottom': '아랫빵', 'bun-top': '윗빵', patty: '고기', cheese: '치즈', tomato: '토마토',
  egg: '계란 후라이', onion: '양파', pickle: '피클', lettuce: '양상추', bacon: '베이컨',
};
/** 쌓을 때 다음 재료가 올라가는 높이 (cqh) */
const THICK = {
  'bun-bottom': 3.6, patty: 3.4, cheese: 1.8, tomato: 2.6, egg: 2.4, onion: 2.2, pickle: 2.2, lettuce: 2.4, bacon: 2.2,
  'bun-top': 0,
};
const FULL_WIDTH_CQH = 30; // 가장 넓은 재료(512px)의 화면 너비
const FULL_WIDTH_PX = 512;
const HINT_AFTER_WRONG = 2;
const EAT_MS = 1100;
const HAPPY_MS = 600;
// 놀이판 좌표(cqh): 손님 그림 칸(.bg-guest)과 햄버거가 쌓이는 자리(.bg-stack)
const GUEST_BOX = Object.freeze({ left: 36, top: 30, size: 38 });
const STACK_AT = Object.freeze([102, 78]);

export const burgerGame = defineGame({
  key: 'burger',
  background: 'kitchen',
  rounds: () => burgerRounds(),
  play(ctx, { guest, order }) {
    let step = 0;
    let wrong = 0;
    let busy = false;

    const ticket = h('ol', { class: 'bg-ticket', 'aria-label': '주문표' }, order.map((key, i) =>
      h('li', {}, h('b', {}, String(i + 1)), art('burger', key, { alt: NAMES[key] }))));
    const customer = art('character', guest, { class: 'bg-guest', alt: GUEST_NAMES[guest] });
    const stack = h('div', { class: 'bg-stack' });
    const tray = h('div', { class: 'bg-tray' }, INGREDIENTS.map((key) =>
      h('button', { class: 'bg-item press', 'data-key': key, 'aria-label': NAMES[key], onclick: (e) => tap(key, e.currentTarget) },
        art('burger', key))));
    const talk = bubble(`${GUEST_NAMES[guest]} 친구 주문이에요!`);
    const label = h('div', { class: 'bg-name', role: 'status', hidden: true });

    /** 재료 그림의 원래 크기 비율을 지켜 놓는다 */
    function layer(key, bottom) {
      const img = art('burger', key, { class: 'bg-layer', style: `bottom:${bottom}cqh` });
      img.addEventListener('load', () => {
        img.style.width = `${(img.naturalWidth / FULL_WIDTH_PX) * FULL_WIDTH_CQH}cqh`;
      });
      return img;
    }

    function tap(key, button) {
      if (busy) return;
      if (key !== order[step]) {
        wrong += 1;
        ctx.sfx.boing();
        replay(button, 'bounce');
        if (wrong >= HINT_AFTER_WRONG) tray.querySelector(`[data-key="${order[step]}"]`)?.classList.add('hint');
        return;
      }
      const bottom = order.slice(0, step).reduce((sum, k) => sum + THICK[k], 0);
      stack.append(layer(key, bottom));
      tray.querySelector('.hint')?.classList.remove('hint');
      ticket.children[step].classList.add('done');
      step += 1;
      wrong = 0;
      ctx.sfx.place(step);
      label.textContent = NAMES[key];
      label.hidden = false;
      replay(label, 'pop');
      if (step === order.length) serve(NAMES[key]);
      else ctx.app.say(NAMES[key]);
    }

    /** 마지막 재료 이름을 말한 뒤, 햄버거가 손님 입으로 날아가 사라진다 */
    async function serve(lastName) {
      busy = true;
      if (!(await ctx.say(lastName))) return;
      label.hidden = true;
      const aspect = customer.naturalWidth / customer.naturalHeight || 1;
      const [x, y] = mouthPoint(guest, aspect, GUEST_BOX);
      stack.classList.add('eat');
      stack.style.translate = `${x - STACK_AT[0]}cqh ${y - STACK_AT[1]}cqh`;
      if (!(await ctx.wait(EAT_MS))) return;
      customer.classList.add('happy');
      if (!(await ctx.wait(HAPPY_MS))) return;
      ctx.solved('냠냠! 정말 맛있어!');
    }

    ctx.field.append(ticket, customer, art('prop', 'plate', { class: 'bg-plate' }), stack,
      host('koko-chef'), talk, label, tray);
    const request = `${GUEST_NAMES[guest]} 친구가 왔어. 그림 순서대로 햄버거를 만들어 줘!`;
    ctx.onReplay(() => {
      if (!busy) ctx.say(request);
    });
    ctx.say(request);
  },
});
