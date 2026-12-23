// 개수가 1일 때 단수형 문구 키(…One)를 고름. 영어만 모양이 다르지만 키는 세 언어에 모두 둠
export const countKey = (key: string, count: number): string => (count === 1 ? `${key}One` : key);
