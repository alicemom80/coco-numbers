// 부모님 메뉴 (설정 버튼을 1초 누르면 열림): 진행 기록 지우기(두 번 눌러야 지워진다), 만든 사람 인스타그램.
import { h } from '@공통/widgets/dom.js';
import {
  remainingMs, capReached, testMode, DAILY_MAX_MIN, moreTimeChange, testLimitChange, MINUTE, MORE_MINUTES, DEFAULT_LIMIT_MIN, TEST_LIMIT_MIN,
} from '../app/playtime.js';

const INSTAGRAM_URL = 'https://www.instagram.com/alicemom80/';
const NOT_GAME = ['start', 'menu', 'reward', 'room', 'lock']; // 이 밖의 화면은 놀이 중

export function createParentMenu(stage, app) {
  let modal = null;
  let armed = false;

  function close() {
    modal?.remove();
    modal = null;
    armed = false;
  }

  function apply(change, message) {
    app.update(change);
    if (message) app.toast(message);
    render();
  }

  /** 시간 제한 버튼: 지금 고른 시간이면 켜진 모양 */
  const limitButton = (min, label, onclick) => h('button', {
    class: app.progress.limitMin === min ? 'on' : '',
    'aria-pressed': String(app.progress.limitMin === min),
    onclick,
  }, label);

  function leaveGame() {
    close();
    app.go('menu');
  }

  function render() {
    const p = app.progress;
    const inGame = !NOT_GAME.includes(app.current.name);
    const left = Math.ceil(remainingMs(p) / MINUTE);
    const reset = h(
      'button',
      {
        class: armed ? 'danger' : '',
        onclick: () => {
          if (!armed) {
            armed = true;
            render();
            return;
          }
          app.reset();
          close();
          app.go('menu');
          app.toast('진행 기록을 지웠어요');
        },
      },
      armed ? '한 번 더 누르면 지워져요' : '지우기',
    );
    const panel = h(
      'div',
      { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': '부모님 메뉴' },
      h('h3', {}, '부모님 메뉴'),
      h('div', { class: 'left' }, `오늘 남은 놀이 시간: 약 ${left}분 · 모은 스티커 ${p.items.length}장`),
      h('div', { class: 'row' }, h('span', {}, '놀이 시간'),
        h('button', { onclick: () => capReached(app.progress) ? app.toast(`오늘은 최대 ${DAILY_MAX_MIN}분까지 놀 수 있어요`) : apply((q) => moreTimeChange(q, MORE_MINUTES), `${MORE_MINUTES}분 더 놀 수 있어요 (하루 최대 ${DAILY_MAX_MIN}분)`) },
          `${MORE_MINUTES}분 더 놀기`)),
      h('div', { class: 'row' }, h('span', {}, '시간 제한'),
        h('div', { class: 'ctrls' },
          limitButton(DEFAULT_LIMIT_MIN, `${DEFAULT_LIMIT_MIN}분`, () => apply({ limitMin: DEFAULT_LIMIT_MIN })),
          testMode() ? limitButton(TEST_LIMIT_MIN, `${TEST_LIMIT_MIN}분 (시험용)`,
            () => apply(testLimitChange, `${TEST_LIMIT_MIN}분 뒤에 잠겨요 (시험용)`)) : null)),
      inGame ? h('div', { class: 'row' }, h('span', {}, '놀이 그만하고 나가기'),
        h('button', { onclick: leaveGame }, '놀이 고르기로')) : null,
      h('div', { class: 'row' }, h('span', {}, '진행 기록 지우기'), reset),
      h('div', { class: 'row' }, h('span', {}, '만든 사람 소식'),
        h('a', { class: 'ig', href: INSTAGRAM_URL, target: '_blank', rel: 'noopener noreferrer' },
          h('i', { class: 'igicon', 'aria-hidden': 'true' }), ' @alicemom80')),
      h('button', { class: 'close', onclick: close }, '닫기'),
      h('div', { class: 'copyright-note' }, '© 2026 alicemom80. All rights reserved.'),
    );
    const next = h('div', { class: 'modal' }, panel);
    if (modal) modal.replaceWith(next);
    else stage.append(next);
    modal = next;
  }

  return {
    open() {
      app.sfx.ding();
      armed = false;
      render();
    },
    close,
    get isOpen() {
      return modal != null;
    },
  };
}
