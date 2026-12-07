// 보상 화면: 게임을 끝내면 스티커 한 장. ▶ 를 누르면 코끼리 방에 놓으러 간다.
import { h, art, roundButton } from '@공통/widgets/dom.js';
import { stickerOf } from '../logic/collection.js';
import { stopVoice } from '../audio/voice.js';

export const rewardScreen = {
  showBar: false,
  background: 'playground',
  render(root, app, { key }) {
    const sticker = stickerOf(key);
    const line = `${sticker.name} 스티커를 받았어! 코끼리 방에 놓아 보자.`;
    root.append(
      h('div', { class: 'glowbg', 'aria-hidden': 'true' }),
      art('character', 'koko-cheer', { class: 'rw-koko' }),
      art('sticker', key, { class: 'rw-sticker', alt: sticker.name }),
      h('p', { class: 'rw-text' }, `${sticker.name} 스티커!`),
      roundButton('play', '코끼리 방으로', () => { app.sfx.pop(); app.go('room', { back: 'menu' }); }),
    );
    app.sfx.yes();
    app.say(line);
  },
  leave: stopVoice,
};
