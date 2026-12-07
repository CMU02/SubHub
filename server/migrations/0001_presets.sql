-- 인기 서비스 목록(프리셋). 데이터를 고칠 때는 새 마이그레이션 파일을 만들고 meta.version도 함께 올린다
CREATE TABLE services (
  id          TEXT PRIMARY KEY,          -- 'netflix', 'claude' (소문자·하이픈)
  name_ko     TEXT NOT NULL,             -- 화면에 보일 이름. 예: '넷플릭스', 'Claude'
  name_en     TEXT,                      -- 비면 name_ko를 씀. 예: 'Netflix'
  name_ja     TEXT,                      -- 비면 name_en, 그다음 name_ko. 예: 'ネットフリックス'
  aliases     TEXT NOT NULL DEFAULT '',  -- 검색용 다른 이름, 쉼표로 구분. 예: 'netflix,넷플'
  category    TEXT NOT NULL CHECK (category IN ('streaming','music','cloud','productivity','shopping','other')),
  color       TEXT NOT NULL CHECK (upper(color) IN ('#007AFF','#FF3B30','#34C759','#FF9500','#AF52DE','#FF2D55','#5856D6','#00C7BE','#FFD60A','#8E8E93')),
                                         -- 앱 구독 색 10가지(ColorPicker SUBSCRIPTION_COLORS) 중 브랜드 색에 가장 가까운 것
  icon        TEXT NOT NULL,             -- 앱 아이콘 id (components/Icons.tsx의 getIconById)
  sort_order  INTEGER NOT NULL DEFAULT 0,
  active      INTEGER NOT NULL DEFAULT 1 -- 0이면 응답에서 뺌
);

CREATE TABLE plans (
  id          TEXT PRIMARY KEY,          -- 'claude-pro'
  service_id  TEXT NOT NULL REFERENCES services(id),
  name_ko     TEXT NOT NULL,             -- 'Pro', '광고형 스탠다드'
  name_en     TEXT,                      -- 'Standard with ads'
  name_ja     TEXT,                      -- '広告つきスタンダード'
  price_krw   INTEGER,                   -- 원. 없으면 NULL
  price_usd   REAL,                      -- 달러 (소수 둘째 자리)
  price_jpy   INTEGER,                   -- 엔
  is_default  INTEGER NOT NULL DEFAULT 0,-- 확인 시트에서 미리 골라 둘 요금제
  sort_order  INTEGER NOT NULL DEFAULT 0,
  CHECK (price_krw IS NOT NULL OR price_usd IS NOT NULL OR price_jpy IS NOT NULL)
);

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- ('version', '2026-12-05.1'): 데이터를 고칠 때마다 함께 올림

INSERT INTO meta VALUES ('version', '0');
