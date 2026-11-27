// 1·2. 수 만들기(두 자리 / 세 자리): 카드 5장 중에서 골라 수를 만들고, 읽어 본 뒤 맨 앞과 맨 뒤를 바꿔 본다.
import { h } from '@공통/widgets/dom.js';
import { drawCards, canPlace, readNumber, swapEnds } from '../logic/numbers.js';
import { numberRounds, threeRounds } from '../logic/rounds.js';
import { numberCards } from '../widgets/cards.js';
import { defineGame, host, bubble, replay } from './kit.js';

const READ_SECONDS = 3;
const SHOW_NUMBER_MS = 600;
const SWAP_MS = 800;
const NO_ZERO = '맨 앞에 영은 올 수가 없어';
const WORDS = {
  2: { count: '두', changed: '앞뒤를 바꾸면 다른 숫자가 돼!' },
  3: { count: '세', changed: '맨 앞과 맨 뒤를 바꾸면 다른 숫자가 돼!' },
};
const SAME = '바꿔도 똑같아!';
const ZERO_AFTER_SWAP = '영은 맨 앞에 올 수 없어';

const toNumber = (digits) => digits.reduce((sum, d) => sum * 10 + d, 0);

function play(ctx, { length, zero }, index) {
  const cards = drawCards(Math.random, { zero });
  let picked = [];
  let locked = false;
  const ask = `숫자 카드 ${WORDS[length].count} 장을 골라 봐!`;

  const talk = bubble();
  const timer = h('div', { class: 'nm-timer', 'aria-hidden': 'true' });
  const slots = h('div', { class: 'nm-slots' });
  const row = numberCards(cards, pick, 'nm-cards');
  const speak = (text) => {
    talk.textContent = text;
    return ctx.say(text);
  };

  function drawSlots() {
    slots.replaceChildren(...Array.from({ length }, (_, i) => h(
      'button',
      {
        class: `slotbox ${picked[i] == null ? '' : 'full press'}`.trim(),
        'aria-label': picked[i] == null ? '빈칸' : `${picked[i]} 빼기`,
        onclick: () => remove(i),
      },
      picked[i] == null ? '' : String(picked[i]),
    )));
  }

  function remove(i) {
    if (locked || picked[i] == null) return;
    picked = picked.filter((_, n) => n !== i);
    ctx.sfx.pop();
    drawSlots();
  }

  function pick(digit, card) {
    if (locked || picked.length >= length) return;
    if (!canPlace(picked, digit)) {
      replay(card, 'glow');
      ctx.sfx.boing();
      speak(NO_ZERO);
      return;
    }
    picked = [...picked, digit];
    ctx.sfx.place(picked.length);
    drawSlots();
    if (picked.length === length) readTogether();
  }

  /** 맨 앞 칸과 맨 뒤 칸이 서로 자리를 바꾸는 움직임. 화면이 아직 떠 있으면 true */
  async function moveEnds(digits) {
    const first = slots.firstElementChild;
    const last = slots.lastElementChild;
    const gap = last.offsetLeft - first.offsetLeft;
    slots.classList.remove('say');
    ctx.sfx.place(length + 1);
    first.classList.add('swap', 'over');
    last.classList.add('swap', 'under');
    first.style.translate = `${gap}px 0`;
    last.style.translate = `${-gap}px 0`;
    if (!(await ctx.wait(SWAP_MS))) return false;
    picked = digits;
    drawSlots();
    return true;
  }

  /** 맨 앞과 맨 뒤를 바꾼 수를 보여 주고 한 번 읽는다. 화면이 아직 떠 있으면 true */
  async function showSwap() {
    const { kind, digits } = swapEnds(picked);
    if (kind === 'same') return speak(SAME);
    if (kind === 'zero') return speak(ZERO_AFTER_SWAP);
    if (!(await speak(WORDS[length].changed))) return false;
    if (!(await moveEnds(digits))) return false;
    slots.classList.add('say');
    return speak(readNumber(toNumber(digits)));
  }

  async function readTogether() {
    locked = true;
    talk.textContent = '읽어 볼까?';
    if (!(await ctx.wait(SHOW_NUMBER_MS))) return;
    ctx.app.say('읽어 볼까?');
    for (let left = READ_SECONDS; left > 0; left -= 1) {
      timer.replaceChildren(...Array.from({ length: left }, () => h('i')));
      if (!(await ctx.wait(1000))) return;
    }
    timer.replaceChildren();
    if (!(await speak('같이 말해 볼까?'))) return;
    slots.classList.add('say');
    if (!(await speak(readNumber(toNumber(picked))))) return;
    if (!(await ctx.wait(700))) return;
    if (!(await showSwap())) return;
    if (!(await ctx.wait(700))) return;
    ctx.solved();
  }

  drawSlots();
  ctx.field.append(slots, timer, host(), talk, row);
  // 수를 읽는 중에는 다시 듣기가 순서를 끊지 않게 막는다
  ctx.onReplay(() => {
    if (!locked) speak(ask);
  });
  if (index === 0) speak(ask);
  else talk.textContent = ask;
}

export const numberGame = defineGame({ key: 'number', background: 'playground', rounds: numberRounds, play });
export const threeGame = defineGame({ key: 'three', background: 'playground', rounds: threeRounds, play });
