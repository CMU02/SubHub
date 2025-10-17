# Storage Bucket 설정 가이드

이 문서는 Supabase Storage Bucket을 설정하는 방법을 안내합니다.

## 개요

`subscription_images` 버킷은 사용자가 업로드한 구독 관련 이미지를 저장하는 공간입니다.

### 버킷 설정

- **이름**: `subscription_images`
- **공개 여부**: Public (모든 사용자가 URL로 이미지 조회 가능)
- **파일 크기 제한**: 5MB (5,242,880 bytes)
- **허용 파일 형식**:
  - `image/jpeg`
  - `image/png`
  - `image/webp`

### 보안 정책

1. **업로드**: 인증된 사용자만 자신의 폴더에 업로드 가능
2. **수정**: 사용자는 자신의 파일만 수정 가능
3. **삭제**: 사용자는 자신의 파일만 삭제 가능
4. **조회**: 모든 사용자가 Public URL로 조회 가능

## 설정 방법

### 방법 1: Supabase Dashboard 사용 (권장)

1. [Supabase Dashboard](https://app.supabase.com)에 로그인
2. 프로젝트 선택
3. 좌측 메뉴에서 **Storage** 클릭
4. **New bucket** 버튼 클릭
5. 다음 정보 입력:
   - Name: `subscription_images`
   - Public bucket: ✅ 체크
   - File size limit: `5242880` (5MB)
   - Allowed MIME types: `image/jpeg, image/png, image/webp`
6. **Create bucket** 클릭

#### Storage 정책 설정

1. 생성된 `subscription_images` 버킷 선택
2. **Policies** 탭 클릭
3. **New policy** 버튼 클릭
4. 아래 SQL을 **SQL Editor**에서 실행:

```sql
-- 마이그레이션 파일의 정책 부분 복사하여 실행
-- (20251017000003_create_storage_bucket.sql 참조)
```

### 방법 2: SQL Editor 사용

1. Supabase Dashboard에서 **SQL Editor** 메뉴 선택
2. **New query** 클릭
3. `supabase/migrations/20251017000003_create_storage_bucket.sql` 파일의 내용을 복사하여 붙여넣기
4. **Run** 버튼 클릭

### 방법 3: Supabase CLI 사용 (로컬 개발)

```bash
# Supabase CLI 설치 (아직 설치하지 않은 경우)
npm install -g supabase

# Supabase 프로젝트 연결
supabase link --project-ref your-project-ref

# 마이그레이션 적용
supabase db push
```

## 파일 경로 구조

업로드된 파일은 다음 경로 구조를 따릅니다:

```
subscription_images/
  └─ {user_uuid}/
      └─ {YYYY-MM-DD}_{random_id}/
          └─ {original_filename}
```

### 예시

```
subscription_images/
  └─ abc123-def456-ghi789/
      └─ 2025-10-17_xyz789/
          ├─ netflix_receipt.jpg
          └─ spotify_invoice.png
```

## 검증

버킷이 올바르게 설정되었는지 확인하려면:

1. Supabase Dashboard > Storage > subscription_images
2. 버킷 설정 확인:
   - Public: ✅
   - File size limit: 5 MB
   - Allowed MIME types: image/jpeg, image/png, image/webp
3. Policies 탭에서 4개의 정책이 생성되었는지 확인:
   - Authenticated users can upload images
   - Users can update own images
   - Users can delete own images
   - Public can view images

## 문제 해결

### 버킷 생성 실패

- 이미 같은 이름의 버킷이 존재하는지 확인
- 프로젝트 권한이 있는지 확인

### 정책 적용 실패

- RLS(Row Level Security)가 활성화되어 있는지 확인
- SQL 문법 오류가 없는지 확인
- `storage.foldername()` 함수가 사용 가능한지 확인

### 파일 업로드 실패

- 파일 크기가 5MB 이하인지 확인
- 파일 형식이 허용된 MIME 타입인지 확인
- 사용자가 인증되었는지 확인
- 파일 경로가 `{user_uuid}/...` 형식인지 확인

## 참고 자료

- [Supabase Storage 문서](https://supabase.com/docs/guides/storage)
- [Storage 정책 가이드](https://supabase.com/docs/guides/storage/security/access-control)
- Design Document: `.kiro/specs/supabase-auth-database/design.md`
