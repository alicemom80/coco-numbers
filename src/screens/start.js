// 시작 화면: 놀이터 배경, 가운데 코끼리, 제목, ▶ → 오프닝 영상 → 놀이 고르기
import { h, art, roundButton } from '@공통/widgets/dom.js';
import { playIntro, preloadIntro } from './intro.js';
import { isInApp, openOutside } from '../openOutside.js';

const GREETING = '코끼리의 숫자놀이터에 온 걸 환영해! 놀이를 골라 봐.';
const GREETING_DELAY_MS = 800;

/** 주소창 없는 전체 화면 (+ 지원하면 가로 고정). 막혀도 앱은 그대로 쓸 수 있다 */
function enterFullscreen() {
  const page = document.documentElement;
  const request = page.requestFullscreen ?? page.webkitRequestFullscreen;
  if (!request || document.fullscreenElement || document.webkitFullscreenElement) return;
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return;
  Promise.resolve(request.call(page, { navigationUI: 'hide' }))
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch((error) => console.info('[start] 전체 화면·가로 고정을 쓸 수 없어요.', error.message));
}

export const startScreen = {
  showBar: false,
  background: 'playground',
  render(root, app) {
    const begin = () => {
      // 앱 안 브라우저(카카오톡 등)에서는 ▶가 폰의 기본 브라우저로 연다
      if (isInApp()) {
        openOutside(app.toast);
        return;
      }
      enterFullscreen();
      app.startSound();
      playIntro(() => {
        // 오늘 놀이 시간을 이미 다 썼으면 바로 쉬는 화면
        if (app.isTimeOver()) {
          app.go('lock');
          return;
        }
        app.go('menu');
        setTimeout(() => app.say(GREETING), GREETING_DELAY_MS);
      });
    };
    root.append(
      h('h1', { class: 'title' }, '코끼리의 숫자놀이터'),
      art('character', 'koko-wave', { class: 'hero', alt: '코끼리' }),
      roundButton('play', '시작', begin),
      h('div', { class: 'copyright', 'aria-hidden': 'true' }, '© 2026 alicemom80. All rights reserved.'),
    );
    preloadIntro();
  },
};
