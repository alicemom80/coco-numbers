// 코코 방: 왼쪽은 음식 자리, 오른쪽은 장난감 자리. 새 스티커는 아래 쟁반에서 끌어다 놓고, 놓은 것도 다시 옮길 수 있다.
import { h, art } from '@공통/widgets/dom.js';
import { stickerOf, placeItem } from '../logic/collection.js';
import { enableDrag, pointIn } from '../games/kit.js';
import { stopVoice } from '../audio/voice.js';

export const roomScreen = {
  showBar: false,
  background: 'koko-room',
  render(root, app, { back = 'menu' } = {}) {
    const field = h('div', { class: 'field room' });
    const placed = h('div', { class: 'room-items' });
    const tray = h('div', { class: 'room-tray' });

    const piece = (item) => {
      const sticker = stickerOf(item.key);
      const style = item.x == null || item.y == null ? '' : `left:${item.x * 100}%;top:${item.y * 100}%`;
      return h('div', { class: 'room-sticker', 'data-id': item.id, style },
        art('sticker', item.key, { alt: sticker.name }));
    };
    const isPlaced = (item) => item.x != null && item.y != null;

    function draw() {
      const { items } = app.progress;
      placed.replaceChildren(...items.filter(isPlaced).map(piece));
      const waiting = items.filter((i) => !isPlaced(i));
      tray.replaceChildren(...waiting.map(piece));
      tray.hidden = waiting.length === 0;
    }

    enableDrag(field, {
      selector: '.room-sticker',
      onStart: (el) => {
        const item = app.progress.items.find((i) => i.id === Number(el.dataset.id));
        if (item) app.say(stickerOf(item.key).name);
        return false;
      },
      onDrop: (el, x, y) => {
        const [fx, fy] = pointIn(field, x, y);
        app.update((p) => ({ items: placeItem(p.items, Number(el.dataset.id), fx, fy) }));
        app.sfx.place(1);
        draw();
      },
    });

    field.append(placed, tray);
    // 놀이 화면의 뒤로 가기와 같은 모양·같은 자리(오른쪽 아래)
    root.append(
      field,
      h('button', { class: 'backbtn press', 'aria-label': '뒤로 가기', onclick: () => { app.sfx.pop(); app.go(back); } },
        art('icon', 'back', { class: 'ico' })),
    );
    draw();
    if (app.progress.items.length === 0) app.say('놀이를 끝내면 스티커를 받을 수 있어.');
  },
  leave: stopVoice,
};
