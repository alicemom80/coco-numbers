// 숫자카드 줄. onPick(숫자, 카드 요소)
import { h } from '@공통/widgets/dom.js';

const COLORS = 5; // games.css 의 .c0 ~ .c4

export function numberCards(values, onPick, extraClass = '') {
  const row = h('div', { class: `cards ${extraClass}`.trim() });
  row.append(...values.map((v, i) => {
    const card = h('button', { class: `ncard press c${i % COLORS}`, 'data-value': v, onclick: () => onPick(v, card) }, String(v));
    return card;
  }));
  return row;
}
