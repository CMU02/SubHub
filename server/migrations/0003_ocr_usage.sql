-- OCR 하루 사용량(UTC 날짜별 합계). 사진·읽은 글자·결과 내용·IP는 저장하지 않는다
CREATE TABLE ocr_usage (
  day             TEXT PRIMARY KEY,           -- 'YYYY-MM-DD' (UTC)
  requests        INTEGER NOT NULL DEFAULT 0, -- 하루 상한 비교용 요청 수 (AI 호출 전에 올림, 대체 모델 호출은 세지 않음)
  ok              INTEGER NOT NULL DEFAULT 0, -- 읽기 성공 수
  unreadable      INTEGER NOT NULL DEFAULT 0, -- 못 읽음(422) 수
  upstream_errors INTEGER NOT NULL DEFAULT 0, -- 모델 호출 실패(502) 수
  fallback_used   INTEGER NOT NULL DEFAULT 0, -- 대체 모델까지 시도한 요청 수
  input_tokens    INTEGER NOT NULL DEFAULT 0, -- 시도 전체의 입력 토큰 합
  cached_tokens   INTEGER NOT NULL DEFAULT 0, -- 그중 프롬프트 캐시에서 읽은 토큰 합
  output_tokens   INTEGER NOT NULL DEFAULT 0, -- 출력 토큰 합
  neurons         REAL NOT NULL DEFAULT 0     -- Workers AI 뉴런 합
);
