-- 인기 서비스 첫 목록(시드). 가격은 각 나라 공식 페이지에서 확인한 매월 요금이고, 확인하지 못한 통화는 NULL
-- 정렬: 서비스는 분류마다 100 단위 블록(streaming 100, music 200, cloud 300, productivity 400, shopping 500, other 600) 안에서 인기 순

-- ===== streaming =====

-- 확인: 2026-12-05 https://help.netflix.com/ko/node/24926/kr
--   https://help.netflix.com/en/node/24926/us
--   https://help.netflix.com/ja/node/24926/jp
--   베이직은 신규 가입이 중단되어 넣지 않음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('netflix', '넷플릭스', 'Netflix', 'Netflix', '넷플릭스,넷플,netflix,ネットフリックス', 'streaming', '#FF3B30', 'play', 100);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('netflix-standard-with-ads', 'netflix', '광고형 스탠다드', 'Standard with ads', '広告つきスタンダード', 7000, 8.99, 990, 0, 10),
  ('netflix-standard', 'netflix', '스탠다드', 'Standard', 'スタンダード', 13500, 19.99, 1790, 1, 20),
  ('netflix-premium', 'netflix', '프리미엄', 'Premium', 'プレミアム', 17000, 26.99, 2590, 0, 30);

-- 확인: 2026-12-05 https://www.youtube.com/premium
--   KRW만 공식 페이지(한국 접속)에서 확인. USD($15.99/$8.99)는 검색 요약에서만 봐서 NULL, JPY도 NULL
--   가족·학생 요금제는 한국 공식 페이지에서 가격을 보지 못해 뺌
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('youtube-premium', '유튜브 프리미엄', 'YouTube Premium', 'YouTube Premium', '유튜브 프리미엄,유튜브프리미엄,유튭 프리미엄,유프,youtube premium,youtube', 'streaming', '#FF3B30', 'play', 110);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('youtube-premium-lite', 'youtube-premium', 'Premium Lite', 'Premium Lite', 'Premium Lite', 8500, NULL, NULL, 0, 10),
  ('youtube-premium-individual', 'youtube-premium', '개인', 'Individual', '個人', 14900, NULL, NULL, 1, 20);

-- 확인: 2026-12-05 https://www.tving.com/membership/tving
--   한국 전용 서비스라 USD/JPY 없음. 더블·번들 상품은 넣지 않음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('tving', '티빙', 'TVING', NULL, '티빙,tving,티빙플러스', 'streaming', '#FF2D55', 'tv', 120);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('tving-standard-with-ads', 'tving', '광고형 스탠다드', 'Standard with ads', NULL, 5500, NULL, NULL, 0, 10),
  ('tving-basic', 'tving', '베이직', 'Basic', NULL, 9500, NULL, NULL, 0, 20),
  ('tving-standard', 'tving', '스탠다드', 'Standard', NULL, 13500, NULL, NULL, 1, 30),
  ('tving-premium', 'tving', '프리미엄', 'Premium', NULL, 17000, NULL, NULL, 0, 40);

-- 확인: 2026-12-05 https://www.wavve.com/voucher
--   한국 전용 서비스라 USD/JPY 없음. 더블(티빙 묶음) 상품은 넣지 않음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('wavve', '웨이브', 'Wavve', NULL, '웨이브,wavve,wave,푹,pooq', 'streaming', '#007AFF', 'tv', 130);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('wavve-standard-with-ads', 'wavve', '광고형 스탠다드', 'Standard with ads', NULL, 5500, NULL, NULL, 0, 10),
  ('wavve-basic', 'wavve', '베이직', 'Basic', NULL, 7900, NULL, NULL, 0, 20),
  ('wavve-standard', 'wavve', '스탠다드', 'Standard', NULL, 10900, NULL, NULL, 1, 30),
  ('wavve-premium', 'wavve', '프리미엄', 'Premium', NULL, 13900, NULL, NULL, 0, 40);

-- 확인: 2026-12-05 https://www.disneyplus.com/ko-kr/welcome/plans
--   https://www.disneyplus.com/en-us/welcome/plans
--   https://help.disneyplus.com/ja/article/disneyplus-ja-jp-price
--   미국 'Disney+ (With Ads)'를 광고형 스탠다드에 맞춤. 미국엔 광고 없는 스탠다드 단독이 없어 USD 없음. 일본엔 광고형이 없어 JPY 없음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('disney-plus', '디즈니+', 'Disney+', 'ディズニープラス', '디즈니플러스,디즈니+,디플,disney+,disney plus,disneyplus', 'streaming', '#5856D6', 'play', 140);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('disney-plus-standard-with-ads', 'disney-plus', '광고형 스탠다드', 'Standard with ads', NULL, 7000, 12.49, NULL, 0, 10),
  ('disney-plus-standard', 'disney-plus', '스탠다드', 'Standard', 'スタンダード', 11500, NULL, 1250, 1, 20),
  ('disney-plus-premium', 'disney-plus', '프리미엄', 'Premium', 'プレミアム', 16500, 21.49, 1670, 0, 30);

-- 확인: 2026-12-05 https://www.coupangplay.com/promotion/sportspass
--   https://www.coupangplay.com/faq
--   쿠팡플레이 스포츠 패스. 와우 회원 가격은 와우 월회비(쿠팡 와우 7,890원)와 따로 결제되는 추가 요금이라
--   쿠팡 와우의 요금제가 아니라 별도 서비스로 둠(구독 이름이 '쿠팡 와우'로 저장되거나 회비가 빠지지 않게)
--   와우 회원은 쿠팡 와우와 이 서비스를 각각 추가함. 요금제 이름에 '와우 월회비 별도'를 적어 둠
--   한국 전용 서비스라 USD/JPY 없음
--   검토 필요: 2026-12-05 재확인 시 coupangplay.com이 자동 요청을 막아(403) 가격은 처음 확인한 값을 그대로 씀
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('coupang-play-sports-pass', '쿠팡플레이 스포츠 패스', 'Coupang Play Sports Pass', NULL, '쿠팡플레이 스포츠 패스,쿠팡플레이 스포츠,쿠플 스포츠,스포츠 패스,스포츠패스,쿠팡플레이,쿠플,coupang play sports pass,coupang play,coupangplay,sports pass', 'streaming', '#34C759', 'tv', 150);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('coupang-play-sports-pass-wow', 'coupang-play-sports-pass', '와우 회원 (와우 월회비 별도)', 'WOW members (WOW fee billed separately)', NULL, 12400, NULL, NULL, 1, 10),
  ('coupang-play-sports-pass-general', 'coupang-play-sports-pass', '일반 회원', 'Non-WOW members', NULL, 19300, NULL, NULL, 0, 20);

-- 왓챠는 넣지 않음: 공식 가격표에서 월 요금을 확인하지 못함(watcha.com 페이지 HTML에는 가격이 없고,
--   help.watcha.com은 자동 요청을 막음). 고객센터 글의 '(예시)' 금액은 공식 가격이 아니라서 쓰지 않음.
--   사용자가 공식 가격을 확인하면 그때 추가

-- 확인: 2026-12-05 https://help.laftel.net/hc/ko/articles/12373459822991
--   웹사이트 결제 가격. 인앱 결제는 더 비쌈(베이직 Google 11,650원·Apple 14,500원)
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('laftel', '라프텔', 'LAFTEL', NULL, '라프텔,laftel', 'streaming', '#5856D6', 'play', 160);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('laftel-basic', 'laftel', '베이직', 'Basic', NULL, 9900, NULL, NULL, 1, 10),
  ('laftel-premium', 'laftel', '프리미엄', 'Premium', NULL, 14900, NULL, NULL, 0, 20);

-- 확인: 2026-12-05 https://www.apple.com/kr/apple-tv/
--   https://www.apple.com/apple-tv/
--   https://www.apple.com/jp/apple-tv/
--   옛 이름 Apple TV+는 aliases에 넣음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('apple-tv', '애플TV', 'Apple TV', 'Apple TV', '애플TV,애플티비,애플TV+,애플티비플러스,apple tv,apple tv+,appletv', 'streaming', '#8E8E93', 'tv', 170);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('apple-tv-monthly', 'apple-tv', '월간', 'Monthly', '月額', 6500, 14.99, 1200, 1, 10);

-- ===== music =====

-- 확인: 2026-12-05 https://www.melon.com/buy/pamphlet/all.htm
--   정기결제 월 요금(부가세 포함). 한국 전용 서비스라 USD/JPY 없음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('melon', '멜론', 'Melon', NULL, '멜론,melon,멜론뮤직,melon music', 'music', '#34C759', 'music', 200);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('melon-mobile-streaming-club', 'melon', '모바일 스트리밍클럽', NULL, NULL, 7590, NULL, NULL, 0, 10),
  ('melon-streaming-club', 'melon', '스트리밍클럽', NULL, NULL, 8690, NULL, NULL, 1, 20),
  ('melon-streaming-plus', 'melon', '스트리밍 플러스', NULL, NULL, 11990, NULL, NULL, 0, 30),
  ('melon-hifi-streaming-club', 'melon', 'Hi-Fi 스트리밍클럽', NULL, NULL, 13200, NULL, NULL, 0, 40);

-- 확인: 2026-12-05 https://www.youtube.com/musicpremium
--   페이지가 접속 지역(한국)에 고정돼 USD/JPY는 공식 페이지에서 확인하지 못해 NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('youtube-music', '유튜브 뮤직', 'YouTube Music Premium', 'YouTube Music Premium', '유튜브뮤직,유튜브 뮤직,유뮤,youtube music,yt music,유튜브 뮤직 프리미엄,youtube music premium', 'music', '#FF3B30', 'music', 210);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('youtube-music-individual', 'youtube-music', '개인', 'Individual', '個人', 11990, NULL, NULL, 1, 10);

-- 확인: 2026-12-05 https://pay.genie.co.kr/buy/recommend
--   프로모션 제외한 표시가. 페이지에 정기결제라고 명시되진 않음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('genie', '지니뮤직', 'genie music', NULL, '지니,지니뮤직,genie,genie music,geniemusic', 'music', '#007AFF', 'music', 220);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('genie-smart-music', 'genie', '스마트 음악감상 (모바일 전용)', NULL, NULL, 8140, NULL, NULL, 0, 10),
  ('genie-music', 'genie', '음악감상', NULL, NULL, 9240, NULL, NULL, 1, 20);

-- 확인: 2026-12-05 https://www.spotify.com/kr-ko/premium/
--   https://www.spotify.com/us/premium/
--   https://www.spotify.com/jp/premium/
--   https://www.spotify.com/kr-en/premium/
--   체험 기간 이후 월 요금. 베이직은 한국 전용(영문 표기는 kr-en 페이지의 'Premium Basic')
--   패밀리는 한국 페이지에 없어 KRW NULL이고, 공식 한국어 표기가 없어 한국어 이름도 영문 공식 표기를 씀
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('spotify', '스포티파이', 'Spotify', 'Spotify', '스포티파이,스포티,spotify,spotify premium,스포티파이 프리미엄', 'music', '#34C759', 'music', 230);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('spotify-student', 'spotify', 'Premium 학생', 'Premium Student', 'Premium Student', 6600, 6.99, 580, 0, 10),
  ('spotify-basic', 'spotify', 'Premium 베이직', 'Premium Basic', NULL, 8690, NULL, NULL, 0, 20),
  ('spotify-individual', 'spotify', 'Premium 개인', 'Premium Individual', 'Premium Standard', 11990, 12.99, 1080, 1, 30),
  ('spotify-duo', 'spotify', 'Premium 듀오', 'Premium Duo', 'Premium Duo', 17985, 18.99, 1480, 0, 40),
  ('spotify-family', 'spotify', 'Premium Family', 'Premium Family', 'Premium Family', NULL, 21.99, 1880, 0, 50);

-- 확인: 2026-12-05 https://www.music-flo.com/purchase/voucher
--   https://www.music-flo.com/api/purchase/v2/product/display/general
--   정기결제 할인(110원) 뺀 실제 결제가, 부가세 포함
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('flo', '플로', 'FLO', NULL, '플로,flo,플로뮤직,flo music', 'music', '#5856D6', 'music', 240);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('flo-mobile-unlimited', 'flo', '모바일 무제한 듣기', NULL, NULL, 7590, NULL, NULL, 0, 10),
  ('flo-unlimited', 'flo', '무제한 듣기', NULL, NULL, 8690, NULL, NULL, 1, 20),
  ('flo-unlimited-offline', 'flo', '무제한 듣기 + 오프라인 재생', NULL, NULL, 11990, NULL, NULL, 0, 30);

-- 네이버 바이브(VIBE)는 넣지 않음: 2026-11-27부터 신규 가입·결제가 중단됐고 2026-12-31에 서비스가 끝남(2026-08-27 네이버 발표)

-- 확인: 2026-12-05 https://www.apple.com/kr/apple-music/
--   https://www.apple.com/apple-music/
--   https://www.apple.com/jp/apple-music/
--   학생은 한국 페이지에 없어 KRW NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('apple-music', '애플 뮤직', 'Apple Music', 'Apple Music', '애플뮤직,애플 뮤직,apple music,applemusic,애플음악', 'music', '#FF2D55', 'music', 260);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('apple-music-student', 'apple-music', '학생', 'Student', '学生', NULL, 6.99, 680, 0, 10),
  ('apple-music-individual', 'apple-music', '개인', 'Individual', '個人', 8900, 11.99, 1180, 1, 20),
  ('apple-music-family', 'apple-music', '가족', 'Family', 'ファミリー', 13500, 19.99, 1980, 0, 30);

-- ===== cloud =====

-- 확인: 2026-12-05 https://support.apple.com/en-us/108047
--   국가별 표의 United States / Japan / Republic of Korea 행
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('icloud-plus', 'iCloud+', 'iCloud+', 'iCloud+', 'icloud,icloud+,icloud plus,아이클라우드,아이클라우드 플러스,애플 클라우드,apple icloud', 'cloud', '#007AFF', 'cloud', 300);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('icloud-plus-50gb', 'icloud-plus', '50GB', '50GB', '50GB', 1100, 0.99, 180, 1, 10),
  ('icloud-plus-200gb', 'icloud-plus', '200GB', '200GB', '200GB', 4400, 2.99, 540, 0, 20),
  ('icloud-plus-2tb', 'icloud-plus', '2TB', '2TB', '2TB', 14000, 9.99, 1800, 0, 30),
  ('icloud-plus-6tb', 'icloud-plus', '6TB', '6TB', '6TB', 44000, 29.99, 5500, 0, 40),
  ('icloud-plus-12tb', 'icloud-plus', '12TB', '12TB', '12TB', 88000, 59.99, 11000, 0, 50);

-- 확인: 2026-12-05 https://one.google.com/about/plans
--   페이지가 접속 위치(한국) 통화만 보여 USD/JPY NULL
--   5TB AI Pro는 생산성의 Google AI(google-ai-pro)와 같은 상품이라 여기서 뺌. 2TB AI Plus는 Google AI의 400GB AI Plus와 다른 상품이라 남김
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('google-one', 'Google One', 'Google One', 'Google One', 'google one,googleone,구글 원,구글원,구글 드라이브,google drive,구글 저장공간', 'cloud', '#007AFF', 'cloud', 310);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('google-one-basic-100gb', 'google-one', '베이직 (100GB)', 'Basic (100 GB)', 'ベーシック (100 GB)', 2400, NULL, NULL, 1, 10),
  ('google-one-ai-plus-2tb', 'google-one', 'AI Plus (2TB)', 'AI Plus (2 TB)', 'AI Plus (2 TB)', 11900, NULL, NULL, 0, 20);

-- 확인: 2026-12-05 https://www.dropbox.com/plans?billing=monthly
--   한국 페이지도 US$로 표시해 KRW NULL, JPY는 확인하지 못해 NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('dropbox', 'Dropbox', 'Dropbox', 'Dropbox', 'dropbox,드롭박스,ドロップボックス', 'cloud', '#007AFF', 'cloud', 320);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('dropbox-plus', 'dropbox', 'Plus', 'Plus', 'Plus', NULL, 11.99, NULL, 1, 10);

-- ===== productivity =====

-- 확인: 2026-12-05 https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus
--   https://openai.com/index/introducing-chatgpt-go
--   https://help.openai.com/en/articles/9793128
--   KRW/JPY는 결제 화면에만 나와 NULL. Go $8은 출시 공지 기준
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('chatgpt', 'ChatGPT', 'ChatGPT', 'ChatGPT', 'chatgpt,챗gpt,챗지피티,지피티,gpt,openai,오픈ai,오픈에이아이', 'productivity', '#34C759', 'chat', 400);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('chatgpt-go', 'chatgpt', 'Go', 'Go', 'Go', NULL, 8, NULL, 0, 10),
  ('chatgpt-plus', 'chatgpt', 'Plus', 'Plus', 'Plus', NULL, 20, NULL, 1, 20),
  ('chatgpt-pro-100', 'chatgpt', 'Pro 100', 'Pro 100', 'Pro 100', NULL, 100, NULL, 0, 30),
  ('chatgpt-pro-200', 'chatgpt', 'Pro 200', 'Pro 200', 'Pro 200', NULL, 200, NULL, 0, 40),
  ('chatgpt-pro-500', 'chatgpt', 'Pro 500', 'Pro 500', 'Pro 500', NULL, 500, NULL, 0, 50);

-- 확인: 2026-12-05 https://gemini.google/kr/subscriptions/?hl=ko
--   https://one.google.com/about/plans?hl=ko&gl=KR
--   https://gemini.google/us/subscriptions/?hl=en
--   https://gemini.google/jp/subscriptions/?hl=ja
--   AI Plus는 400GB 기본 구성 가격(2TB 구성은 클라우드의 Google One에 따로 있음). AI Pro KRW는 one.google.com
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('google-ai', 'Google AI (Gemini)', 'Google AI', 'Google AI', 'gemini,제미나이,제미니,구글ai,구글 ai,google ai,google ai pro,구글 ai 프로', 'productivity', '#007AFF', 'brain', 410);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('google-ai-plus', 'google-ai', 'AI Plus (400GB)', 'AI Plus (400 GB)', 'AI Plus (400 GB)', 7500, 4.99, 725, 0, 10),
  ('google-ai-pro', 'google-ai', 'AI Pro', 'AI Pro', 'AI Pro', 29000, 19.99, 2900, 1, 20),
  ('google-ai-ultra-5x', 'google-ai', 'AI Ultra (5배)', 'AI Ultra 5x', 'AI Ultra 5x', 119000, 99.99, 14500, 0, 30),
  ('google-ai-ultra-20x', 'google-ai', 'AI Ultra (20배)', 'AI Ultra 20x', 'AI Ultra 20x', 300000, 199.99, 32000, 0, 40);

-- 확인: 2026-12-05 https://claude.com/pricing
--   월 결제 가격. ko-kr·ja-jp 페이지도 달러로만 표시해 KRW/JPY NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('claude', 'Claude', 'Claude', 'Claude', 'claude,클로드,anthropic,앤트로픽,claude ai', 'productivity', '#FF9500', 'sparkles', 420);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('claude-pro', 'claude', 'Pro', 'Pro', 'Pro', NULL, 20, NULL, 1, 10),
  ('claude-max', 'claude', 'Max', 'Max', 'Max', NULL, 100, NULL, 0, 20),
  ('claude-ultra', 'claude', 'Ultra', 'Ultra', 'Ultra', NULL, 200, NULL, 0, 30);

-- 확인: 2026-12-05 https://www.notion.com/pricing
--   멤버 1인당 월 결제 가격(화면 기본 표시는 연 결제가). 통화 선택지가 USD·KRW뿐이라 JPY NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('notion', '노션', 'Notion', 'Notion', 'notion,노션,노숀', 'productivity', '#8E8E93', 'book', 430);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('notion-plus', 'notion', '플러스', 'Plus', 'プラス', 16800, 12, NULL, 1, 10),
  ('notion-business', 'notion', '비즈니스', 'Business', 'ビジネス', 36000, 24, NULL, 0, 20);

-- 확인: 2026-12-05 https://www.microsoft.com/ko-kr/microsoft-365/buy/compare-all-microsoft-365-products
--   https://www.microsoft.com/en-us/microsoft-365/buy/compare-all-microsoft-365-products
--   https://www.microsoft.com/ja-jp/microsoft-365/buy/compare-all-microsoft-365-products
--   정가 월 요금(첫 달 할인가 제외)
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('microsoft-365', 'Microsoft 365', 'Microsoft 365', 'Microsoft 365', 'microsoft 365,ms365,m365,ms 오피스,오피스,office,office 365,마이크로소프트,마소,엠에스 오피스', 'productivity', '#FF3B30', 'briefcase', 440);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('microsoft-365-personal', 'microsoft-365', 'Personal', 'Personal', 'Personal', 12500, 9.99, 2130, 1, 10),
  ('microsoft-365-family', 'microsoft-365', 'Family', 'Family', 'Family', 15500, 12.99, 2740, 0, 20),
  ('microsoft-365-premium', 'microsoft-365', 'Premium', 'Premium', 'Premium', 29000, 19.99, 3200, 0, 30);

-- 확인: 2026-12-05 https://github.com/features/copilot/plans
--   달러로만 판매해 KRW/JPY NULL
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('github-copilot', 'GitHub Copilot', 'GitHub Copilot', 'GitHub Copilot', 'github copilot,copilot,깃허브 코파일럿,깃헙 코파일럿,코파일럿,깃허브', 'productivity', '#AF52DE', 'robot', 450);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('github-copilot-pro', 'github-copilot', 'Pro', 'Pro', 'Pro', NULL, 10, NULL, 1, 10),
  ('github-copilot-pro-plus', 'github-copilot', 'Pro+', 'Pro+', 'Pro+', NULL, 39, NULL, 0, 20);

-- ===== shopping =====

-- 확인: 2026-12-05 https://www.coupangplay.com/faq
--   와우 멤버십은 쿠팡플레이와 같은 상품이라 하나로 합침(쿠팡플레이는 aliases로 검색됨)
--   coupang.com은 자동 요청을 막아 쿠팡플레이 FAQ 문구로 확인
--   스포츠 패스는 와우 월회비와 따로 결제되는 추가 요금이라 이 서비스의 요금제가 아니라
--   별도 서비스(coupang-play-sports-pass, streaming)로 둠
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('coupang-wow', '쿠팡 와우', 'Coupang WOW', NULL, '쿠팡,와우,쿠팡와우,와우 멤버십,로켓와우,coupang,coupang wow,wow,rocket wow,쿠팡플레이,쿠플,coupang play,coupangplay', 'shopping', '#007AFF', 'shopping', 500);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('coupang-wow-membership', 'coupang-wow', '와우 멤버십', 'WOW Membership', NULL, 7890, NULL, NULL, 1, 10);

-- 확인: 2026-12-05 https://nid.naver.com/membership/join
--   월간 이용권. 한국 전용이라 USD/JPY 없음
--   2026-12-01부로 '네이버플러스 멤버십'에서 '네이버 멤버십'으로 이름이 바뀜(가격 그대로). 옛 이름은 aliases에 넣음
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('naver-membership', '네이버 멤버십', 'Naver Membership', NULL, '네이버 멤버십,네이버멤버십,네이버플러스,네이버 플러스,네이버플러스 멤버십,네플멤,엔플러스,naver membership,naver plus,naverplus,naver plus membership,n+', 'shopping', '#34C759', 'shopping', 510);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('naver-membership-monthly', 'naver-membership', '월간 이용권', 'Monthly', NULL, 4900, NULL, NULL, 1, 10);

-- ===== other =====

-- 확인: 2026-12-05 https://www.playstation.com/ko-kr/ps-plus/
--   https://www.playstation.com/en-us/ps-plus/
--   https://www.playstation.com/ja-jp/ps-plus/
--   1개월 상품 basePrice. 검토 필요: 한국 페이지 설명에 옛 문구 '매월 7,500원'이 남아 있으나 상품 가격 12,000원을 씀
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('playstation-plus', 'PlayStation Plus', 'PlayStation Plus', 'PlayStation Plus', 'playstation plus,ps plus,psplus,ps+,플레이스테이션 플러스,플스 플러스,플스플,피에스 플러스,プレイステーションプラス', 'other', '#FFD60A', 'gamepad', 600);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('playstation-plus-essential', 'playstation-plus', '에센셜', 'Essential', 'エッセンシャル', 12000, 10.99, 850, 1, 10),
  ('playstation-plus-extra', 'playstation-plus', '스페셜', 'Extra', 'エクストラ', 18000, 16.99, 1300, 0, 20),
  ('playstation-plus-premium', 'playstation-plus', '프리미엄', 'Premium', 'プレミアム', 21000, 19.99, 1550, 0, 30);

-- 확인: 2026-12-05 https://en-americas-support.nintendo.com/app/answers/detail/a_id/41194/~/how-much-does-a-nintendo-switch-online-membership-cost
--   https://www.nintendo.com/jp/nintendo-switch-online/plan/index.html
--   https://ec.nintendo.com/JP/ja/membership
--   한국 공식 페이지에서 1개월 가격을 확인하지 못해 KRW NULL. 추가 팩·패밀리는 12개월만 있어 뺌
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('nintendo-switch-online', '닌텐도 스위치 온라인', 'Nintendo Switch Online', 'Nintendo Switch Online', 'nintendo switch online,nso,닌텐도,닌텐도 온라인,스위치 온라인,닌텐도 스위치 온라인,ニンテンドースイッチオンライン,スイッチオンライン', 'other', '#FF3B30', 'gamepad', 610);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('nintendo-switch-online-individual', 'nintendo-switch-online', '개인 플랜', 'Individual', '個人プラン', NULL, 3.99, 400, 1, 10);

-- 확인: 2026-12-05 https://www.xbox.com/ko-KR/xbox-game-pass
--   https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=CFQ7TTC0KHS0&market=KR&languages=en-US
--   https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=CFQ7TTC0P85B&market=KR&languages=en-US
--   https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=CFQ7TTC0K5DJ&market=KR&languages=en-US
--   https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=CFQ7TTC0KGQ8&market=KR&languages=en-US
--   검토 필요: xbox.com이 쓰는 Microsoft 스토어 카탈로그 API의 1개월 SKU Purchase 가격(market=KR/US/JP)
INSERT INTO services (id, name_ko, name_en, name_ja, aliases, category, color, icon, sort_order) VALUES
  ('xbox-game-pass', 'Xbox 게임 패스', 'Xbox Game Pass', 'Xbox Game Pass', 'xbox game pass,game pass,gamepass,엑스박스,엑박,게임패스,게임 패스,겜패,xbox,pc game pass,ゲームパス', 'other', '#34C759', 'gamepad', 620);
INSERT INTO plans (id, service_id, name_ko, name_en, name_ja, price_krw, price_usd, price_jpy, is_default, sort_order) VALUES
  ('xbox-game-pass-essential', 'xbox-game-pass', '에센셜', 'Essential', 'エッセンシャル', 10800, 9.99, 850, 0, 10),
  ('xbox-game-pass-premium', 'xbox-game-pass', '프리미엄', 'Premium', 'プレミアム', 14900, 14.99, 1300, 0, 20),
  ('xbox-game-pass-pc', 'xbox-game-pass', 'PC Game Pass', 'PC Game Pass', 'PC Game Pass', 15500, 13.99, 1300, 0, 30),
  ('xbox-game-pass-ultimate', 'xbox-game-pass', '얼티밋', 'Ultimate', 'アルティメット', 19000, 22.99, 1550, 1, 40);

UPDATE meta SET value = '2026-12-05.1' WHERE key = 'version';
