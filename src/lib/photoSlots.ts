// 홈페이지 사진 자리 목록. 관리자 페이지(/admin)가 이 목록을 보고 칸을 그립니다.
// 이름은 public/photos/ 아래 경로 (확장자 제외). src/lib/photos.ts 가 빌드할 때 찾아 씁니다.

export type Slot = { name: string; label: string };
export type SlotGroup = { id: string; title: string; hint: string; ratio: string; slots: Slot[] };

const two = (n: number) => String(n).padStart(2, '0');
const SCENE_TAGS: Record<number, string> = { 1: '처음 집에 오던 날', 4: '백일', 8: '뒤집기 성공한 날', 11: '첫 걸음마' };

export const SLOT_GROUPS: SlotGroup[] = [
  {
    id: 'brand', title: '로고', ratio: '1',
    hint: '로고는 상단 메뉴 왼쪽에 높이 40px로 들어가요 (가로로 긴 로고 OK). 탭 아이콘은 정사각형이 좋아요.',
    slots: [{ name: 'brand/logo', label: '상단 로고' }, { name: 'brand/icon', label: '브라우저 탭 아이콘' }],
  },
  {
    id: 'hero', title: '첫 화면 · 떠다니는 천 조각', ratio: '1',
    hint: '천 조각이나 담요 클로즈업. 정사각형으로 잘려 보여요.',
    slots: Array.from({ length: 10 }, (_, i) => ({ name: `hero/${two(i + 1)}`, label: `조각 ${i + 1}` })),
  },
  {
    id: 'scene', title: '스크롤 장면 · 옷 → 조각 → 담요', ratio: '1',
    hint: '아기옷 무늬 클로즈업. 1~6은 위 빨랫줄, 7~12는 아래 빨랫줄이에요.',
    slots: Array.from({ length: 12 }, (_, i) => ({ name: `scene/${two(i + 1)}`, label: SCENE_TAGS[i + 1] ? `${i + 1} · ${SCENE_TAGS[i + 1]}` : `옷 ${i + 1}` })),
  },
  {
    id: 'sizes', title: '남겨 둔 옷이 몇 벌인가요? · 카드 4개', ratio: '1',
    hint: '완성품 사진. 정사각형으로 잘려 보여요.',
    slots: [
      { name: 'sizes/basket', label: '1벌 · 패브릭 바구니' },
      { name: 'sizes/pouch', label: '3벌 · 복주머니' },
      { name: 'sizes/blanket-small', label: '7벌 · 작은 담요' },
      { name: 'sizes/blanket-large', label: '17벌 · 큰 담요' },
    ],
  },
  ...Array.from({ length: 6 }, (_, k): SlotGroup => ({
    id: `letter-${k + 1}`, title: `옷장 편지 ${k + 1}`, ratio: '1',
    hint: '큰 사진은 완성품, 작은 사진 4장은 원래 옷이에요. 고객 동의를 받은 사진만 올려 주세요.',
    slots: [
      { name: `letters/${two(k + 1)}-after`, label: '완성품 (큰 사진)' },
      ...Array.from({ length: 4 }, (_, j) => ({ name: `letters/${two(k + 1)}-before-${j + 1}`, label: `원래 옷 ${j + 1}` })),
    ],
  })),
];
