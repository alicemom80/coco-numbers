// 놀이 고르기: 나무 버튼 4칸 × 2줄. 끝낸 놀이는 별 표시.
import { h, art } from '@공통/widgets/dom.js';

export const GAMES = Object.freeze([
  { key: 'sixnine', name: '통통 배 6, 쓰담쓰담 머리 9', icon: 'menu-sixnine' },
  { key: 'number', name: '내가 만든 수', icon: 'menu-number' },
  { key: 'three', name: '세 자리 수 만들기', icon: 'menu-three' },
  { key: 'burger', name: '햄버거 만들기', icon: 'menu-burger' },
  { key: 'firefly', name: '번쩍 세기', icon: 'menu-firefly' },
  { key: 'share', name: '똑같이 나누기', icon: 'menu-share' },
  { key: 'maze', name: '미로 탈출', icon: 'menu-maze' },
  { key: 'treasure', name: '비밀번호 상자', icon: 'menu-treasure' },
]);

export const menuScreen = {
  background: 'playground',
  render(root, app) {
    root.append(h('div', { class: 'menu-grid' }, GAMES.map((g) => h(
      'button',
      { class: 'menu-card press', 'aria-label': g.name, onclick: () => { app.sfx.pop(); app.go(g.key); } },
      art('prop', 'menu-frame', { class: 'menu-frame' }),
      art('menu', g.icon, { class: 'menu-icon' }),
      app.progress.done[g.key] ? art('icon', 'star', { class: 'menu-star' }) : null,
      h('span', { class: 'menu-name' }, g.name),
    ))));
  },
};
