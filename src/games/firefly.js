// 3. 번쩍 세기: 날아다니는 반딧불을 잠깐 보고, 가려진 뒤 몇 마리였는지 카드를 고른다.
import { h } from '@공통/widgets/dom.js';
import { fireflyRounds } from '../logic/rounds.js';
import { countPhrase } from '../logic/lines.js';
import { pickOne } from '@공통/games/logic.js';
import { createFlies, stepFlies, FLY_BOX } from '../logic/flies.js';
import { numberCards } from '../widgets/cards.js';
import { defineGame, host, bubble, replay, PRAISES } from './kit.js';

const ANSWERS = Array.from({ length: 11 }, (_, i) => i);
const MAX_FRAME_SEC = 0.05; // 화면이 잠깐 멈췄다 돌아와도 한 번에 멀리 가지 않게
const ASK = '반딧불이 몇 마리일까?';

export const fireflyGame = defineGame({
  key: 'firefly',
  background: 'night',
  rounds: () => fireflyRounds(),
  play(ctx, { count, showMs }) {
    let flies = createFlies(count);
    let frame = 0;
    let last = 0;
    let answering = false;

    const dots = flies.map(() => h('i', { class: 'fly' }));
    const box = h('div', { class: 'ff-box' }, dots);
    const row = numberCards(ANSWERS, choose, 'ff-cards');
    const talk = bubble('잘 봐!');

    function place() {
      dots.forEach((dot, i) => {
        dot.style.left = `${(flies[i].x / FLY_BOX.w) * 100}%`;
        dot.style.top = `${(flies[i].y / FLY_BOX.h) * 100}%`;
      });
    }
    function tick(now) {
      const dt = Math.min((now - last) / 1000, MAX_FRAME_SEC);
      last = now;
      flies = stepFlies(flies, dt);
      place();
      frame = requestAnimationFrame(tick);
    }
    function showFlies() {
      stopFlies();
      box.classList.add('on');
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function stopFlies() {
      cancelAnimationFrame(frame);
      box.classList.remove('on');
    }
    const lock = (locked) => {
      answering = !locked;
      row.classList.toggle('locked', locked);
    };

    /** 정한 시간만큼 보여 주고 가린 뒤 답을 기다린다 */
    async function flash() {
      showFlies();
      if (!(await ctx.wait(showMs))) return;
      stopFlies();
      talk.textContent = ASK;
      lock(false);
      ctx.say(ASK);
    }

    async function choose(value, card) {
      if (!answering) return;
      lock(true);
      if (value === count) {
        showFlies();
        talk.textContent = `${count}마리!`;
        ctx.solved(`${countPhrase(count, '마리')}! ${pickOne(PRAISES)}`);
        return;
      }
      ctx.sfx.boing();
      replay(card, 'shake');
      talk.textContent = '다시 보여 줄게';
      if (!(await ctx.say('다시 보여 줄게'))) return;
      flash();
    }

    async function begin() {
      lock(true);
      place();
      if (!(await ctx.say('잘 봐!'))) return;
      flash();
    }

    ctx.onLeave(stopFlies);
    ctx.field.append(box, host(), talk, row);
    // 보여 주는 중에는 순서가 끊기지 않게, 답을 고를 때만 다시 묻는다
    ctx.onReplay(() => {
      if (answering) ctx.say(ASK);
    });
    begin();
  },
});
