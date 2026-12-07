// 한국어 조사 고르기: 앞말의 마지막 글자에 받침이 있는지로 이/가, 과/와를 정함
// 마지막 글자가 한글이 아니면(영문·숫자 등) 읽는 법을 알 수 없으므로 null

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

/** 마지막 글자에 받침이 있으면 true, 없으면 false, 한글이 아니면 null */
export const hasFinalConsonant = (word: string): boolean | null => {
  const last = word.trim().slice(-1);
  if (!last) return null;
  const code = last.charCodeAt(0);
  if (code < HANGUL_START || code > HANGUL_END) return null;
  return (code - HANGUL_START) % 28 !== 0;
};

/** 주격 조사 "이"/"가". 고를 수 없으면 null */
export const subjectParticle = (word: string): string | null => {
  const final = hasFinalConsonant(word);
  return final == null ? null : final ? "이" : "가";
};

/** 접속 조사 "과"/"와". 고를 수 없으면 null */
export const andParticle = (word: string): string | null => {
  const final = hasFinalConsonant(word);
  return final == null ? null : final ? "과" : "와";
};
