# 리뮤아틀리에 브랜드 사이트 (MVP)

아이가 입던 옷으로 담요·가방을 만드는 리뮤아틀리에의 자체 브랜드 사이트입니다.
결제와 리뷰는 네이버 스마트스토어를 그대로 쓰고, 이 사이트는 이야기·체험·예약 안내를 맡습니다.

## 실행

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # 정적 결과물이 out/ 폴더에 생겨요
```

Node 20 이상, Next.js 15 · React 19 · three.js(@react-three/fiber, drei).
TypeScript는 5.x로 고정되어 있어요 (Next 15가 TS 7을 아직 읽지 못함).

## 배포 (GitHub Pages)

`main`에 푸시하면 `.github/workflows/pages.yml`이 정적 사이트를 빌드해 올립니다.
주소: https://poodingcake-hue.github.io/remuatelier/

처음 한 번만 저장소 Settings → Pages → Source를 **GitHub Actions**로 바꿔 주세요.
로컬에서 같은 결과를 보려면 `PAGES_BASE_PATH=/remuatelier npm run build` 후 `out/` 폴더를 확인합니다.

## 페이지

| 경로 | 내용 |
| --- | --- |
| `/` | 모션 랜딩: 바늘이 실을 꿰는 첫 화면 → 스크롤에 따라 옷이 조각이 되고 담요가 되는 장면 → 옷장 편지 → 오픈 카운트다운 |
| `/about` | 브랜드 이야기와 네 가지 가치 |
| `/collection` | 작품 목록 + 옷 개수 계산기 |
| `/stories` | 옷장 편지 (고객 사연 아카이브) |
| `/studio` | 미리 지어 보기: 옷 호수 선택 → 사진 올려 직접 오리기 → 3D 담요(펼쳐/걸쳐 보기) · 3D 가방 |
| `/how` | 맡기는 과정 5단계 + FAQ |
| `/admin` | 사진 관리: 홈페이지 사진 자리마다 바로 올리기·바꾸기·내리기 (GitHub 열쇠 필요, 검색 노출 안 함) |
| `/together` | 자랑방: 고객이 받은 작품 사진·사연을 올리고(작가 승인 뒤 공개), 하트와 댓글 |
| `/admin/community` | 자랑방 관리: 승인·숨기기·지우기, 댓글 숨기기 (Supabase 관리자 계정) |
| `/reserve` | 오픈 알림 신청, 작업 일지 조회(데모 번호 `REMU-0001`), 사연 보내기 |

## 운영하면서 바꿀 곳

- `src/lib/data.ts` — 다음 오픈일(`NEXT_OPEN`), 작품·가격, 사연, FAQ
- `src/components/Logo.tsx` — 실제 로고 파일로 교체
- `src/lib/fabrics.ts` — 사진이 준비되기 전 쓰는 천 무늬. 실제 작업 사진으로 바꿔 주세요
- 사연(`stories`)은 리뷰를 바탕으로 다시 쓴 샘플입니다. 게재 전 고객 동의를 받아 주세요

## 아직 서버가 없는 부분 (TODO)

- 알림 신청 / 사연 보내기: 지금은 화면 확인만. `/api/subscribe`, `/api/letters`를 만들어 DB와 카카오 알림톡에 연결
- 작업 일지: `ReserveForms.tsx`의 `DEMO` 대신 주문별 단계·사진을 DB에서 조회
- 미리 만들기 결과를 주문과 연결해 저장 (현재는 PNG 다운로드)

## 스튜디오 동작

- 사진은 서버로 보내지 않고 브라우저 캔버스에서 처리합니다 (`src/lib/patch.ts`)
- 옷 호수(60~100)별 몸판 너비(`GARMENT_SIZES`)로 오려낸 조각이 실제 몇 cm쯤인지 가늠합니다. 담요 한 칸 크기는 `PATCH_CM`
- 담요 칸 수(작은 3×4, 큰 4×7)는 `BlanketStudio.tsx`의 `KINDS`. 실제 재단 기준에 맞춰 고쳐 주세요
- 3D 담요는 `Blanket3D.tsx`: 칸마다 볼록한 누빔 면을 만들고, 펼친 모습과 봉에 걸친 모습 사이를 부드럽게 오갑니다
- 가방은 drei `Decal`로 누른 자리의 표면 방향에 맞춰 패치를 투영합니다. 크기·기울기 조절, 옮기기, 떼어내기 지원
- 오려낼 모양: 둥근 네모 / 동그라미 / 하트 / 네모. 흰 천 테두리와 바느질 점선을 둘러 와펜처럼 보이게 합니다


## 자랑방 (Supabase)

- 연결 값: `src/lib/community.ts` (Project URL, publishable key — 공개돼도 되는 값)
- 데이터베이스 설정: `supabase/community.sql` 을 Supabase SQL Editor 에서 한 번 실행
- 고객 글은 `pending`으로 들어오고, `/admin/community` 에서 승인해야 공개됩니다
- 댓글은 바로 보이고, 관리자가 숨길 수 있습니다
- 사진은 브라우저에서 1600px JPG로 줄여 `community` 저장소의 `uploads/` 폴더에 올립니다
