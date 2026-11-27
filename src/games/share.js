// 4. 똑같이 나누기: 간식을 끌어 친구 접시에 나눠 주고, 한 친구가 몇 개 받았는지 카드를 고른다.
import { h, art } from '@공통/widgets/dom.js';
import { pickOne } from '@공통/games/logic.js';
import { shareRounds, judgeShare } from '../logic/rounds.js';
import { numberCards } from '../widgets/cards.js';
import { defineGame, host, bubble, replay, enableDrag, elementAt } from './kit.js';

const SNACKS = ['cookie', 'donut', 'cupcake', 'lollipop'];
const ANSWERS = Array.from({ length: 9 }, (_, i) => i + 1);
const SAD_MS = 2000;
const HINT = '이번엔 간식이 남을 거야! 똑같이 나누고 남는 건 바구니에 넣어 줘';
const ASK = '친구들에게 똑같이 나눠 줘!';
const QUESTION = '한 친구가 몇 개 받았지?';

export const shareGame = defineGame({
  key: 'share',
  background: 'picnic',
  rounds: () => shareRounds(),
  play(ctx, { total, friends, hasRemainder }) {
    const snack = pickOne(SNACKS);
    let done = false;
    let answering = false;

    const piece = () => h('div', { class: 'sh-snack' }, art('sticker', snack));
    const pictures = friends.map((key) => art('character', key, { class: 'sh-friend' }));
    const plates = friends.map(() => h('div', { class: 'sh-plate' }));
    const seats = h('div', { class: 'sh-seats' }, friends.map((_, i) =>
      h('div', { class: 'sh-target sh-seat' }, pictures[i], plates[i])));
    const beside = hasRemainder ? ' with-basket' : '';
    const pool = h('div', { class: `sh-pool${beside}` }, Array.from({ length: total }, piece));
    const basket = hasRemainder
      ? h('div', { class: 'sh-target sh-basket' }, art('prop', 'basket'), h('div', { class: 'sh-rest' }))
      : null;
    const talk = bubble(hasRemainder ? HINT : ASK);
    const speak = (text) => {
      talk.textContent = text;
      return ctx.say(text);
    };

    async function check() {
      done = true;
      const result = judgeShare({
        total,
        plates: plates.map((p) => p.children.length),
        basket: basket ? basket.querySelector('.sh-rest').children.length : 0,
      });
      if (!result.ok) {
        result.sad.forEach((i) => {
          pictures[i].src = pictures[i].src.replace(`${friends[i]}.webp`, `${friends[i]}-sad.webp`);
        });
        ctx.sfx.boing();
        if (!(await speak('똑같지 않아. 처음부터 다시 해 보자'))) return;
        if (!(await ctx.wait(SAD_MS))) return;
        ctx.restart();
        return;
      }
      ctx.sfx.ding();
      if (!(await ctx.wait(500))) return;
      pool.replaceWith(numberCards(ANSWERS, (value, card) => {
        if (!answering) return;
        if (value === result.each) {
          answering = false;
          ctx.solved();
          return;
        }
        ctx.sfx.boing();
        replay(card, 'shake');
      }, `sh-cards${beside}`));
      answering = true;
      speak(QUESTION);
    }

    const stopDrag = enableDrag(ctx.field, {
      selector: '.sh-snack',
      onStart: () => done,
      onDrop: (el, x, y) => {
        const target = elementAt(x, y, '.sh-target');
        if (!target) return;
        const into = target.querySelector('.sh-plate, .sh-rest');
        if (into === el.parentElement) return;
        into.append(el);
        ctx.sfx.place(into.children.length);
        if (pool.children.length === 0) check();
      },
    });
    ctx.onLeave(stopDrag);

    ctx.field.append(...[seats, pool, basket, host(), talk].filter(Boolean));
    ctx.onReplay(() => {
      if (answering) speak(QUESTION);
      else if (!done) speak(hasRemainder ? HINT : ASK);
    });
    ctx.say(hasRemainder ? HINT : ASK);
  },
});
