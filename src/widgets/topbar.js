// 위쪽 막대: 왼쪽 설정(1초 꾹)과 그 아래 다시 듣기, 가운데 문제 점, 오른쪽 별표(코끼리 방). 뒤로 가기는 오른쪽 아래
import { h, art } from '@공통/widgets/dom.js';
import { holdable, consumeHeld, PARENT_HOLD_MS } from './hold.js';

const TIP = '1초간 꾹 눌러주세요';
const TIP_MS = 2000;

export function createTopbar(el, app) {
  const tip = h('span', { class: 'ptip', role: 'status', hidden: true }, TIP);
  let tipTimer = null;
  const settings = h(
    'button',
    {
      class: 'pbtn',
      'aria-label': '부모님 메뉴, 1초 동안 누르고 있기',
      onclick: () => {
        if (consumeHeld(settings)) return;
        tip.hidden = false;
        clearTimeout(tipTimer);
        tipTimer = setTimeout(() => { tip.hidden = true; }, TIP_MS);
      },
    },
    art('icon', 'settings', { class: 'ico' }),
  );
  holdable(settings, PARENT_HOLD_MS, () => app.openParentMenu());

  let onBack = null;
  const back = h(
    'button',
    { class: 'backbtn press', hidden: true, onclick: () => { app.sfx.pop(); onBack?.(); } },
    art('icon', 'back', { class: 'ico' }),
  );
  let onReplay = null;
  const replay = h(
    'button',
    { class: 'replaybtn press', 'aria-label': '다시 듣기', hidden: true, onclick: () => { app.sfx.pop(); onReplay?.(); } },
    art('icon', 'speaker', { class: 'ico' }),
  );
  const dots = h('div', { class: 'qdots', 'aria-hidden': 'true' });
  const count = h('b', {}, '0');
  const star = h(
    'button',
    { class: 'starbtn press', 'aria-label': '코끼리 방', onclick: () => { app.sfx.pop(); app.openRoom(); } },
    art('icon', 'star', { class: 'ico' }),
    count,
  );
  el.replaceChildren(settings, tip, replay, back, h('div', { class: 'spacer' }), dots, h('div', { class: 'spacer' }), star);

  return {
    update(visible) {
      el.hidden = !visible;
      count.textContent = String(app.progress.items.length);
      this.setDots(0, 0);
      this.setBack(null);
      this.setReplay(null);
    },
    setReplay(handler) {
      onReplay = handler;
      replay.hidden = !handler;
    },
    setDots(doneCount, total) {
      dots.replaceChildren(...Array.from({ length: total }, (_, i) => h('i', { class: i < doneCount ? 'on' : '' })));
    },
    setBack(handler, label = '') {
      onBack = handler;
      back.hidden = !handler;
      back.setAttribute('aria-label', label);
    },
  };
}
