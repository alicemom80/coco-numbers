// 쉬는 화면: 놀이 시간이 다 되면. 잠든 코끼리 + 화면 밖 미션. 부모님이 1초 누르면 다시 논다. (한글 앱과 같은 모양)
import { h, art } from '@공통/widgets/dom.js';
import { holdable, PARENT_HOLD_MS } from '../widgets/hold.js';
import { pickMission, unlockChange, capReached, LOCK_TEXT, UNLOCK_TEXT } from '../app/playtime.js';
import { stopVoice } from '../audio/voice.js';

export const lockScreen = {
  showBar: false,
  background: 'night-base',
  render(root, app) {
    const mission = pickMission();
    const hold = h('button', { class: 'hold', 'aria-label': '부모님: 1초 동안 누르면 다시 놀 수 있어요' }, '🔒 부모님: 1초 동안 누르기');
    holdable(hold, PARENT_HOLD_MS, () => {
      app.update((p) => unlockChange(p));
      app.sfx.yes();
      app.go('menu');
      app.say(UNLOCK_TEXT);
    });

    root.append(
      h('div', { class: 'zzz', 'aria-hidden': 'true' }, 'Z z z'),
      art('character', 'koko-sleepy', { class: 'sleepy', alt: '잠든 코끼리' }),
      h('p', {}, LOCK_TEXT),
      h('p', { class: 'mission' }, mission),
      ...(capReached(app.progress) ? [] : [hold]), // 하루 최대 시간을 다 쓰면 풀기 버튼이 없다
    );
    app.say(`${LOCK_TEXT} ${mission}`);
  },
  leave: stopVoice,
};
