// 음성 안내: 녹음 없이 기기의 TTS(글자를 읽어 주는 기능)를 쓴다.
// say()는 말이 끝나거나 멈추면 풀리는 Promise를 돌려준다. 음성이 없거나 끝 알림이 오지 않는 기기에서도
// 놀이가 멈추지 않게, 글자 수에 맞춘 시간이 지나면 스스로 풀린다.

const SPEAK_DELAY_MS = 80; // 안드로이드 크롬은 cancel() 바로 뒤의 speak()를 버린다
const BASE_WAIT_MS = 1500;
const PER_LETTER_MS = 230;
const SILENT_PER_LETTER_MS = 110;
const NORMAL_RATE = 0.92;

let cachedVoice = null;
let token = 0; // 새 말이 시작되거나 멈추면 늘어난다
let speaking = null; // 읽는 중인 문장 (끝날 때까지 붙잡아 둔다)
let finish = null;
let guard = null;

function pickKoreanVoice() {
  try {
    cachedVoice = globalThis.speechSynthesis?.getVoices().find((v) => /^ko/i.test(v.lang)) ?? null;
  } catch (error) {
    console.warn('[voice] 목소리 목록을 읽을 수 없습니다.', error);
    cachedVoice = null;
  }
}
if (globalThis.speechSynthesis) {
  pickKoreanVoice();
  globalThis.speechSynthesis.addEventListener?.('voiceschanged', pickKoreanVoice);
}

function done() {
  clearTimeout(guard);
  const resolve = finish;
  finish = null;
  speaking = null;
  resolve?.();
}

/** 지금 말하는 중인지 */
export const isSpeaking = () => finish !== null;

export function stopVoice() {
  token += 1;
  done();
  try {
    globalThis.speechSynthesis?.cancel();
  } catch (error) {
    console.warn('[voice] 음성을 멈출 수 없습니다.', error);
  }
}

/** rate: 말 빠르기 (작을수록 천천히) */
export function say(text, { rate = NORMAL_RATE } = {}) {
  stopVoice();
  const slower = NORMAL_RATE / rate;
  const mine = token;
  return new Promise((resolve) => {
    finish = resolve;
    const synth = globalThis.speechSynthesis;
    if (!synth || !globalThis.SpeechSynthesisUtterance) {
      guard = setTimeout(done, text.length * SILENT_PER_LETTER_MS * slower);
      return;
    }
    guard = setTimeout(done, BASE_WAIT_MS + text.length * PER_LETTER_MS * slower);
    setTimeout(() => {
      if (mine !== token) return;
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ko-KR';
        utterance.rate = rate;
        utterance.pitch = 1.15;
        if (!cachedVoice) pickKoreanVoice();
        if (cachedVoice) utterance.voice = cachedVoice;
        const release = () => mine === token && done();
        utterance.onend = release;
        utterance.onerror = release;
        speaking = utterance;
        synth.resume?.();
        synth.speak(utterance);
      } catch (error) {
        console.warn('[voice] 음성을 읽을 수 없습니다.', error);
        done();
      }
    }, SPEAK_DELAY_MS);
  });
}
