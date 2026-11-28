// 상황에 따라 바뀌는 대사. 화면과 상관없는 계산.
import { readNumber } from './numbers.js';

export const IDLE_LINE = '스피커를 누르면 다시 들을 수 있어.';

const COUNTERS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];

/** 세는 말: countPhrase(8, '마리') → '여덟 마리' */
export const countPhrase = (n, unit) => `${COUNTERS[n]} ${unit}`;

const SNACK_OBJECTS = Object.freeze({
  cookie: '쿠키를', donut: '도넛을', cupcake: '컵케이크를', lollipop: '사탕을',
});
export const SHARE_SNACKS = Object.freeze(Object.keys(SNACK_OBJECTS));

/** 나눠주기: ask 처음 부탁, question 다 나눈 뒤의 질문 */
export function shareLines(snack, hasRemainder) {
  const ask = `친구들에게 ${SNACK_OBJECTS[snack]} 똑같이 나눠 줘.`;
  return {
    ask: hasRemainder ? `${ask} 이번엔 남을 거야! 남는 건 바구니에 넣어 줘.` : ask,
    question: '각각 친구들이 몇 개씩 받았지?',
  };
}

/** 미로: 큰 수에서 시작하면 거꾸로 */
export function mazeLine(sequence) {
  const order = sequence[0] > sequence[sequence.length - 1] ? '거꾸로' : '순서대로';
  return `${readNumber(sequence[0])}부터 ${order} 숫자를 모아 봐!`;
}
