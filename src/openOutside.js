// 카카오톡 같은 앱 안 브라우저에서는 ▶를 누르면 폰·태블릿의 기본 브라우저로 연다.
// 자동으로 안 열리면(아이폰 등) 주소를 복사하고, 브라우저에 붙여 넣어 열도록 알려 준다.
const INAPP_UA = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp/i; // 앱 안 브라우저임을 알려 주는 사용자 글자(UA)
const KAKAO_UA = /KAKAOTALK/i;
const OPEN_WAIT_MS = 1500; // 바깥으로 열라고 한 뒤에도 이 화면이 그대로면 주소 복사로 바꾼다
const TOAST_MS = 6000; // 어른이 읽을 시간
const COPIED_TEXT = '주소를 복사했어요. 사파리나 크롬을 열고 주소창에 붙여 넣어 주세요.';
const COPY_FAIL_TEXT = '주소창을 길게 눌러 주소를 복사한 뒤, 사파리나 크롬에서 열어 주세요.';

export const isInApp = (ua = navigator.userAgent) => INAPP_UA.test(ua);

/** 기본 브라우저를 여는 주소. 자동으로 열 방법이 없으면 null */
export function outsideUrl(ua, page) {
  if (KAKAO_UA.test(ua)) return `kakaotalk://web/openExternal?url=${encodeURIComponent(page.href)}`;
  if (/android/i.test(ua)) return `intent://${page.host}${page.pathname}${page.search}#Intent;scheme=https;end`;
  return null;
}

// 클립보드 API를 못 쓰면 임시 글상자에 주소를 넣고 복사 명령을 쓴다
function copyByTextarea(text) {
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(box);
  box.select();
  box.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (error) {
    console.warn('[openOutside] 주소를 복사할 수 없습니다.', error);
  }
  box.remove();
  return ok;
}

function copyAddress(toast) {
  const url = location.href;
  const done = (ok) => toast(ok ? COPIED_TEXT : COPY_FAIL_TEXT, TOAST_MS);
  if (!navigator.clipboard?.writeText) {
    done(copyByTextarea(url));
    return;
  }
  navigator.clipboard.writeText(url).then(() => done(true), () => done(copyByTextarea(url)));
}

export function openOutside(toast) {
  const target = outsideUrl(navigator.userAgent, location);
  if (!target) {
    copyAddress(toast);
    return;
  }
  location.href = target;
  setTimeout(() => {
    if (!document.hidden) copyAddress(toast);
  }, OPEN_WAIT_MS);
}
