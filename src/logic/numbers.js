// 수 읽기와 "내가 만든 수"의 카드 규칙. 화면과 상관없는 계산.

const DIGIT_WORDS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const UNITS = ['', '십', '백'];
const MAX_NUMBER = 999;
export const CARD_COUNT = 5;

/** 0~999 를 한자어로 읽는다: 27 → '이십칠' */
export function readNumber(n) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_NUMBER) throw new Error(`[numbers] 읽을 수 없는 수: ${n}`);
  if (n === 0) return '영';
  const digits = [...String(n)].map(Number);
  return digits
    .map((d, i) => {
      if (d === 0) return '';
      const unit = UNITS[digits.length - 1 - i];
      return `${d === 1 && unit ? '' : DIGIT_WORDS[d]}${unit}`;
    })
    .join('');
}

/** 카드 5장 (1~9, 같은 숫자가 있어도 된다). zero 면 그중 딱 한 장이 0 */
export function drawCards(rnd = Math.random, { zero = false } = {}) {
  const cards = Array.from({ length: CARD_COUNT }, () => 1 + Math.floor(rnd() * 9));
  if (!zero) return cards;
  const spot = Math.floor(rnd() * CARD_COUNT);
  return cards.map((c, i) => (i === spot ? 0 : c));
}

/**
 * 맨 앞과 맨 뒤 숫자를 바꾼 결과 (원본은 그대로).
 * kind: 'same' 바꿔도 똑같음, 'zero' 0이 맨 앞에 와서 바꿀 수 없음, 'swapped' 바뀜
 */
export function swapEnds(digits) {
  const first = digits[0];
  const last = digits[digits.length - 1];
  if (first === last) return { kind: 'same', digits };
  if (last === 0) return { kind: 'zero', digits };
  return { kind: 'swapped', digits: [last, ...digits.slice(1, -1), first] };
}

/** 맨 앞 자리에는 0을 놓을 수 없다 */
export const canPlace = (picked, digit) => picked.length > 0 || digit !== 0;
