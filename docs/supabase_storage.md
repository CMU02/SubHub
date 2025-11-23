# Supabase Storage 설정 가이드

이 문서는 SubHub 앱에서 구독 영수증 이미지를 업로드하고 저장하기 위한 Supabase Storage 설정 방법을 안내합니다.

## 1. Storage Bucket 생성

### 1.1 Bucket 생성

1. Supabase Dashboard에서 좌측 메뉴의 "Storage"를 클릭합니다
2. "Create a new bucket" 버튼을 클릭합니다
3. 다음 정보를 입력합니다:
   - **Name**: `subscription_images`
   - **Public bucket**: ✅ 체크 (이미지를 공개적으로 접근 가능하게 설정)
4. "Create bucket" 버튼을 클릭합니다

### 1.2 Bucket 설정

1. 생성된 `subscription_images` 버킷을 클릭합니다
2. 우측 상단의 "Settings" 아이콘을 클릭합니다
3. 다음 설정을 적용합니다:
   - **File size limit**: `5242880` (5MB)
   - **Allowed MIME types**: `image/jpeg,image/png,image/webp`
4. "Save" 버튼을 클릭합니다

## 2. Storage 정책 설정

Storage 정책을 설정하여 사용자가 자신의 이미지만 업로드/수정/삭제할 수 있도록 합니다.

### 2.1 SQL Editor에서 정책 생성

Supabase Dashboard의 "SQL Editor"로 이동하여 다음 SQL을 실행합니다:

```sql
-- 인증된 사용자만 자신의 폴더에 이미지 업로드 가능
CREATE POLICY "Authenticated users can upload images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'subscription_images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 사용자는 자신의 이미지만 수정 가능
CREATE POLICY "Users can update own images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'subscription_images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 사용자는 자신의 이미지만 삭제 가능
CREATE POLICY "Users can delete own images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'subscription_images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 모든 사용자가 이미지 조회 가능 (public bucket)
CREATE POLICY "Public can view images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'subscription_images');
```

### 2.2 정책 설명

- **INSERT 정책**: 인증된 사용자만 자신의 UUID 폴더에 이미지를 업로드할 수 있습니다
- **UPDATE 정책**: 사용자는 자신의 폴더에 있는 이미지만 수정할 수 있습니다
- **DELETE 정책**: 사용자는 자신의 폴더에 있는 이미지만 삭제할 수 있습니다
- **SELECT 정책**: 모든 사용자가 이미지를 조회할 수 있습니다 (public bucket)

## 3. 파일 경로 구조

앱에서 이미지를 업로드할 때 다음과 같은 경로 구조를 사용합니다:

```
subscription_images/
└── {user_uuid}/
    └── {timestamp}_{random_id}/
        └── {filename}
```

예시:

```
subscription_images/
└── 550e8400-e29b-41d4-a716-446655440000/
    └── 20251018_abc123/
        └── receipt.jpg
```

이 구조는 다음과 같은 장점이 있습니다:

- 사용자별로 폴더가 분리되어 관리가 용이합니다
- 타임스탬프와 랜덤 ID로 파일명 충돌을 방지합니다
- RLS 정책으로 사용자는 자신의 폴더에만 접근 가능합니다

## 4. 이미지 업로드 제한

### 4.1 파일 크기 제한

- 최대 파일 크기: **5MB**
- 이유: 모바일 네트워크 환경에서 빠른 업로드를 위해

### 4.2 허용 파일 형식

- **JPEG** (`.jpg`, `.jpeg`)
- **PNG** (`.png`)
- **WebP** (`.webp`)

### 4.3 클라이언트 측 검증

앱에서는 업로드 전에 다음을 검증합니다:

```typescript
// services/storageService.ts
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// 파일 크기 검증
if (fileSize > MAX_FILE_SIZE) {
  throw new Error("파일 크기는 5MB 이하여야 합니다");
}

// 파일 형식 검증
if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
  throw new Error("JPEG, PNG, WebP 형식만 업로드 가능합니다");
}
```

## 5. 설정 검증

### 5.1 Bucket 생성 확인

다음 SQL을 실행하여 버킷이 올바르게 생성되었는지 확인합니다:

```sql
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE name = 'subscription_images';
```

예상 결과:

```
id                  | name                 | public | file_size_limit | allowed_mime_types
--------------------|----------------------|--------|-----------------|--------------------
subscription_images | subscription_images  | true   | 5242880         | {image/jpeg,image/png,image/webp}
```

### 5.2 Storage 정책 확인

다음 SQL을 실행하여 정책이 올바르게 설정되었는지 확인합니다:

```sql
SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;
```

예상 결과: 4개의 정책이 표시되어야 합니다

- Authenticated users can upload images (INSERT, authenticated)
- Public can view images (SELECT, public)
- Users can delete own images (DELETE, authenticated)
- Users can update own images (UPDATE, authenticated)

## 6. 이미지 URL 생성

업로드된 이미지의 공개 URL을 생성하는 방법:

```typescript
// 공개 URL 생성
const { data } = supabase.storage
  .from("subscription_images")
  .getPublicUrl(filePath);

const imageUrl = data.publicUrl;
```

예시 URL:

```
https://your-project-ref.supabase.co/storage/v1/object/public/subscription_images/550e8400-e29b-41d4-a716-446655440000/20251018_abc123/receipt.jpg
```

## 문제 해결

### 이미지 업로드 실패

**오류**: `new row violates row-level security policy`

**해결 방법**:

1. 사용자가 인증되었는지 확인하세요
2. 파일 경로가 `{user_uuid}/...` 형식인지 확인하세요
3. Storage 정책이 올바르게 설정되었는지 확인하세요

### 파일 크기 초과

**오류**: `Payload too large`

**해결 방법**:

1. 파일 크기가 5MB 이하인지 확인하세요
2. 이미지를 압축하여 크기를 줄이세요 (앱에서 자동으로 압축됨)

### 허용되지 않은 파일 형식

**오류**: `Invalid mime type`

**해결 방법**:

1. 파일 형식이 JPEG, PNG, WebP 중 하나인지 확인하세요
2. 파일 확장자와 실제 MIME 타입이 일치하는지 확인하세요

### 이미지 조회 실패

**오류**: `404 Not Found`

**해결 방법**:

1. 파일 경로가 올바른지 확인하세요
2. 버킷이 public으로 설정되었는지 확인하세요
3. SELECT 정책이 올바르게 설정되었는지 확인하세요

## 다음 단계

Supabase Storage 설정이 완료되었다면:

1. [개발 가이드](development_guide.md)를 참조하여 앱을 실행하세요
2. 앱에서 이미지 업로드 기능을 테스트하세요
