// 상황에 따라 바뀌는 대사. 화면과 상관없는 계산.
import { readNumber } from './numbers.js';

export const IDLE_LINE = '스피커를 누르면 다시 들을 수 있어.';

const COUNTERS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];

/** 세는 말: countPhrase(8, '마리') → '여덟 마리' */
export const countPhrase = (n, unit) => `${COUNTERS[n]} ${unit}`;

const SNACK_SUBJECTS = Object.freeze({
  cookie: '쿠키가', donut: '도넛이', cupcake: '컵케이크가', lollipop: '사탕이',
});
export const SHARE_SNACKS = Object.freeze(Object.keys(SNACK_SUBJECTS));

/** 나눠주기: ask 처음 부탁(total 간식 수, friends 친구 수), question 다 나눈 뒤의 질문 */
export function shareLines({ snack, total, friends, hasRemainder }) {
  const ask = `${SNACK_SUBJECTS[snack]} ${countPhrase(total, '개')} 있어. `
    + `${countPhrase(friends, '명')}의 친구들에게 각각 몇 개씩 나눠 주면 될까?`;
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
