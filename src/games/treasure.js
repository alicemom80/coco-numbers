// 6. 비밀번호 상자: 번호를 듣고 카드로 입력하면 상자가 열리고 간식과 색종이가 터진다. 번호는 보여 주지 않는다.
import { h, art } from '@공통/widgets/dom.js';
import { shuffle } from '@공통/games/logic.js';
import { readNumber } from '../logic/numbers.js';
import { treasureRounds } from '../logic/rounds.js';
import { STICKERS } from '../logic/collection.js';
import { numberCards } from '../widgets/cards.js';
import { defineGame, host, bubble, replay } from './kit.js';

const DIGITS = Array.from({ length: 10 }, (_, i) => i);
const SNACKS = STICKERS.filter((s) => s.zone === 'food').map((s) => s.key);
const SNACK_COUNT = 4;
const PARTY_MS = 2000;
const BEFORE_NUMBER_MS = 900; // 안내 뒤에 한숨 쉬고 번호를 말한다
const BETWEEN_NUMBER_MS = 1200;
const NUMBER_SPEECH = Object.freeze({ rate: 0.65 });
const CONFETTI_COUNT = 60;
const CONFETTI_COLORS = ['#ff7a59', '#ffc83a', '#3fae5e', '#4aa8e8', '#b07ae8', '#ff8fc0'];
const INTRO = '비밀번호를 잘 들어 봐';

const between = (lo, hi) => lo + Math.random() * (hi - lo);

/** 위에서 쏟아지는 색종이. 문제가 바뀌면 놀이판과 함께 사라진다 */
const confetti = () => h('div', { class: 'tr-confetti', 'aria-hidden': 'true' },
  Array.from({ length: CONFETTI_COUNT }, (_, i) => h('i', {
    style: [
      `left:${between(0, 100)}%`,
      `background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]}`,
      `--delay:${between(0, 0.5)}s`,
      `--time:${between(1.2, 2)}s`,
      `--drift:${between(-20, 20)}cqh`,
      `--spin:${between(-720, 720)}deg`,
    ].join(';'),
  })));

export const treasureGame = defineGame({
  key: 'treasure',
  background: 'beach',
  rounds: () => treasureRounds(),
  play(ctx, number) {
    const answer = String(number);
    const spoken = readNumber(number);
    let typed = '';
    let locked = false;
    let telling = 0; // 새로 들려주거나 말이 끊기면 늘어난다

    const slots = h('div', { class: 'tr-slots' });
    const chest = art('prop', 'chest-closed', { class: 'tr-chest', alt: '비밀 상자' });
    const snacks = h('div', { class: 'tr-snacks' });
    const talk = bubble('스피커를 누르면 다시 들려줄게');
    const row = numberCards(DIGITS, press, 'tr-cards');

    /** 안내 → 잠깐 쉬고 → 번호를 천천히 두 번 */
    async function tell(intro) {
      telling += 1;
      const mine = telling;
      const going = (alive) => alive && telling === mine;
      if (!going(await ctx.say(intro))) return;
      if (!going(await ctx.wait(BEFORE_NUMBER_MS))) return;
      if (!going(await ctx.say(spoken, NUMBER_SPEECH))) return;
      if (!going(await ctx.wait(BETWEEN_NUMBER_MS))) return;
      ctx.say(spoken, NUMBER_SPEECH);
    }

    function drawSlots() {
      slots.replaceChildren(...Array.from({ length: answer.length }, (_, i) => h(
        'button',
        {
          class: `slotbox ${typed[i] == null ? '' : 'full press'}`.trim(),
          'aria-label': typed[i] == null ? '빈칸' : `${typed[i]} 빼기`,
          onclick: () => {
            if (locked || typed[i] == null) return;
            typed = typed.slice(0, i) + typed.slice(i + 1);
            drawSlots();
          },
        },
        typed[i] ?? '',
      )));
    }

    async function open() {
      chest.src = chest.src.replace('chest-closed', 'chest-open');
      snacks.replaceChildren(...shuffle(SNACKS).slice(0, SNACK_COUNT)
        .map((key, i) => art('sticker', key, { class: `tr-snack s${i}` })));
      ctx.field.append(confetti());
      ctx.sfx.fanfare();
      if (!(await ctx.wait(PARTY_MS))) return;
      ctx.solved('열렸다! 맛있는 간식이야!');
    }

    async function press(digit) {
      if (locked || typed.length >= answer.length) return;
      typed += String(digit);
      ctx.sfx.place(typed.length);
      drawSlots();
      if (typed.length < answer.length) return;
      locked = true;
      telling += 1;
      if (!(await ctx.wait(400))) return;
      if (typed === answer) {
        open();
        return;
      }
      ctx.sfx.boing();
      replay(chest, 'rattle');
      if (!(await ctx.wait(500))) return;
      typed = '';
      drawSlots();
      locked = false;
      tell('다시 잘 들어 봐');
    }

    drawSlots();
    ctx.field.append(slots, chest, snacks, host('koko-listen'), talk, row);
    ctx.onReplay(() => {
      if (!locked) tell(INTRO);
    });
    tell(INTRO);
  },
});
