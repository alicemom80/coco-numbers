// 손님 동물의 입 위치 (그림 너비·높이에 대한 비율). 다 만든 햄버거가 이곳으로 간다.
export const MOUTHS = Object.freeze({
  giraffe: [0.64, 0.34], lion: [0.57, 0.51], hippo: [0.56, 0.5], squirrel: [0.28, 0.46],
  rabbit: [0.52, 0.63], panda: [0.47, 0.53], bear: [0.56, 0.45], penguin: [0.43, 0.41],
  monkey: [0.51, 0.55], dog: [0.49, 0.59], cat: [0.45, 0.59], koala: [0.6, 0.54],
});

/**
 * 정사각형 칸(box: left, top, size)에 아래 맞춤으로 담긴 그림의 입 위치 [x, y].
 * aspect: 그림의 너비 ÷ 높이
 */
export function mouthPoint(guest, aspect, { left, top, size }) {
  const width = aspect < 1 ? size * aspect : size;
  const height = aspect < 1 ? size : size / aspect;
  const [fx, fy] = MOUTHS[guest];
  return [left + (size - width) / 2 + width * fx, top + (size - height) + height * fy];
}
