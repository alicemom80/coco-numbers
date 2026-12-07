// 앱 시작점: 진행 기록을 읽고, 화면 전환·소리·위쪽 막대를 묶어 첫 화면을 띄운다. (시간 제한 없음)
import '@fontsource/jua';
import './styles/base.css';
import './styles/app.css';
import './styles/games.css';
import './styles/lock.css';
import { createClock, timeState, WARN_TEXT } from './app/playtime.js';
import { lockScreen } from './screens/lock.js';
import { art, setArtLookup } from '@공통/widgets/dom.js';
import { createProgressStore } from './storage/progress.js';
import { grantSticker } from './logic/collection.js';
import { createRouter, blockBackButton } from './app/router.js';
import { registerOffline } from './app/offline.js';
import { watchTextScale } from './app/textScale.js';
import { sfx } from './audio/sfx.js';
import { audioContext } from './audio/context.js';
import { say } from './audio/voice.js';
import { artUrl } from './art/registry.js';
import { createToast } from './widgets/toast.js';
import { createTopbar } from './widgets/topbar.js';
import { createParentMenu } from './widgets/parentMenu.js';
import { startScreen } from './screens/start.js';
import { menuScreen } from './screens/menu.js';
import { rewardScreen } from './screens/reward.js';
import { roomScreen } from './screens/room.js';
import { numberGame, threeGame } from './games/number.js';
import { burgerGame } from './games/burger.js';
import { fireflyGame } from './games/firefly.js';
import { shareGame } from './games/share.js';
import { mazeGame } from './games/maze.js';
import { treasureGame } from './games/treasure.js';
import { sixNineGame } from './games/sixnine.js';

setArtLookup(artUrl);
watchTextScale();

const $ = (id) => document.getElementById(id);
const SCREENS = {
  start: startScreen, menu: menuScreen, reward: rewardScreen, room: roomScreen, lock: lockScreen,
  number: numberGame, three: threeGame, burger: burgerGame,firefly: fireflyGame, share: shareGame, maze: mazeGame, treasure: treasureGame, sixnine: sixNineGame,
};

const store = createProgressStore();
let progress = Object.freeze(store.load());

let background = '';
function setBackground(name) {
  if (background === name) return;
  background = name;
  $('bg').replaceChildren(art('background', name));
}

const app = {
  get progress() {
    return progress;
  },
  /** 기록 바꾸기: 새 객체를 만든다. change 는 객체 또는 (기록) => 객체 */
  update(change, { save = true } = {}) {
    const patch = typeof change === 'function' ? change(progress) : change;
    progress = Object.freeze({ ...progress, ...patch });
    if (save) store.save(progress);
  },
  /** 기록 지우기: 스티커와 별만. 놀이 시간과 시간 제한은 그대로 */
  reset: () => app.update({ items: [], done: {} }),
  get current() {
    return router.current;
  },
  isTimeOver: () => timeState(progress) === 'over',
  go: (name, params) => router.go(name, params),
  /** 게임을 끝냈다: 스티커 한 장을 주고 보상 화면으로 */
  finish(gameKey) {
    const reward = grantSticker(progress.items);
    app.update({ items: reward.items, done: { ...progress.done, [gameKey]: true } });
    router.go('reward', { key: reward.key });
  },
  openRoom: () => router.go('room', { back: router.current.name }),
  openParentMenu: () => parentMenu.open(),
  startSound: () => audioContext(),
  say,
  sfx,
  toast: createToast($('toast')),
};

const topbar = createTopbar($('bar'), app);
app.bar = {
  setDots: (done, total) => topbar.setDots(done, total),
  setBack: (fn, label) => topbar.setBack(fn, label),
  setReplay: (fn) => topbar.setReplay(fn),
};
const parentMenu = createParentMenu($('stage'), app);

let leaving = null;
const router = createRouter({
  screens: SCREENS,
  onChange: ({ name, params }) => {
    leaving?.(); // 앞 화면 정리 (타이머·반복 그리기·말 멈추기)
    parentMenu.close();
    const screen = SCREENS[name];
    leaving = screen.leave ? () => screen.leave() : null;
    const root = $('screen');
    root.replaceChildren();
    root.className = `screen ${name}`;
    setBackground(screen.background);
    topbar.update(screen.showBar !== false);
    screen.render(root, app, params);
  },
});

// 놀이 시간: 1초마다 재고, 1분 전에 알리고, 다 되면 하던 놀이를 마친 뒤(놀이 고르기·코끼리 방) 쉬는 화면으로
const LOCK_NOW = ['menu', 'room'];
const CLOCK_PAUSED = ['start', 'lock'];
const clock = createClock({
  getProgress: () => progress,
  update: (change, options) => app.update(change, options),
  isPaused: () => document.hidden || CLOCK_PAUSED.includes(router.current?.name),
  onWarn: () => say(WARN_TEXT),
  onOver: () => {
    if (!parentMenu.isOpen && LOCK_NOW.includes(router.current.name)) router.go('lock');
  },
});
// 화면이 꺼질 때(다른 앱으로 갈 때) 쓴 시간을 바로 저장
document.addEventListener('visibilitychange', () => {
  if (document.hidden) store.save(progress);
});

blockBackButton();
router.go('start');
clock.start();
registerOffline({ canReload: () => router.current?.name === 'start' });
