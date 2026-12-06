// 사이트 콘텐츠. 실제 운영 전 작가님이 직접 고쳐 쓰는 것을 전제로 합니다.

export const STORE_URL = 'https://smartstore.naver.com/remuatelier';
export const INSTAGRAM_URL = 'https://www.instagram.com/remu.atelier/';

/**
 * 스마트스토어 상품 번호 (2026-11-15 스토어 목록에서 확인).
 * 상품 주소: https://smartstore.naver.com/remuatelier/products/번호
 * 상품을 새로 올리거나 번호가 바뀌면 여기만 고치면 자랑방·작품 페이지 링크가 함께 바뀌어요.
 * label: 자랑방에서 고객이 고르는 이름 (30자 이내)
 */
export const STORE_ITEMS = [
  { label: '패치워크 무릎담요 (70×110)', no: '12845269784', emoji: '🛏️' },
  { label: '패치워크 미니담요 (50×60)', no: '13150129078', emoji: '🧸' },
  { label: '1벌 패브릭 바구니', no: '13010921911', emoji: '🧺' },
  { label: '4벌 바구니 패키지', no: '13015795409', emoji: '🧺' },
  { label: '노시부 보관함 바구니', no: '13446672533', emoji: '🧺' },
  { label: '명절 복주머니', no: '13093760330', emoji: '🎁' },
  { label: '거북이 패치워크 파우치', no: '12947246290', emoji: '🐢' },
  { label: '자투리 지퍼·스트링 파우치', no: '12850495934', emoji: '👝' },
  { label: '패치워크 동물 인형', no: '12850382764', emoji: '🐻' },
  { label: '자투리 동물 인형', no: '13771815689', emoji: '🐰' },
  { label: '미니 토트백', no: '13732869088', emoji: '👜' },
] as const;

/** 예전 이름으로 올라온 글도 맞는 상품으로 연결 */
const LEGACY: Record<string, string> = {
  '패치워크 담요 (큰)': '12845269784', '패치워크 담요 (작은)': '13150129078', '패브릭 바구니': '13010921911',
  '복주머니': '13093760330', '파우치': '12947246290', '동물 인형': '12850382764',
};

export const productUrl = (no: string) => `${STORE_URL}/products/${no}`;

/** 자랑방 글의 작품 이름 → 상품 정보 (모르는 이름이면 스토어 첫 화면) */
export function storeItem(label: string) {
  const hit = STORE_ITEMS.find((x) => x.label === label);
  const no = hit?.no ?? LEGACY[label];
  return { label, emoji: hit?.emoji ?? '🧵', url: no ? productUrl(no) : STORE_URL, known: Boolean(no) };
}

/** 다음 예약 오픈 — 운영 시 이 값만 바꾸면 홈·예약 페이지가 함께 바뀝니다. */
export const NEXT_OPEN = {
  date: '2027-01-01',
  time: '20:00',
  slots: 10,
};

export type Product = {
  id: string;
  no?: string; // 스마트스토어 상품 번호
  name: string;
  clothes: number | null; // 필요한 옷 벌 수 (확인 전이면 null)
  clothesNote?: string;
  price: number; // 스마트스토어 최대 할인가 기준 (2026-11-01 확인)
  desc: string;
  fabric: number;
  open: boolean;
};

export const products: Product[] = [
  { id: 'blanket-l', no: '12845269784', name: '패치워크 담요 (큰)', clothes: 17, price: 157000, desc: '열일곱 벌의 계절이 아이를 폭 덮는 한 장이 됩니다. 언젠가 아이가 자라 제 아이에게 덮어 줄 수 있도록 튼튼하게 지어요.', fabric: 7, open: false },
  { id: 'blanket-s', no: '13150129078', name: '패치워크 담요 (작은)', clothes: 7, price: 77000, desc: '손바닥만 하던 신생아 시절 옷 일곱 벌로 짓는 애착 담요. 낮잠 잘 때마다 그 시절이 아이를 덮어 줍니다.', fabric: 0, open: false },
  { id: 'tote', no: '13732869088', name: '미니 토트백', clothes: null, clothesNote: '옷 수 상담', price: 54500, desc: '아이 옷 조각으로 지은 작은 가방. 아이는 훌쩍 커도, 엄마 손에는 그 시절이 들려 있어요.', fabric: 5, open: false },
  { id: 'doll', no: '13771815689', name: '자투리 동물 인형', clothes: null, clothesNote: '자투리 활용', price: 44130, desc: '담요를 짓고 남은 조각 하나도 버리지 않아요. 아이 곁을 지켜 줄 작은 친구가 됩니다.', fabric: 1, open: false },
  { id: 'pouch-bag', no: '13093760330', name: '복주머니', clothes: 3, price: 41220, desc: '옷 세 벌로 만드는 복주머니. 명절과 돌 선물로 많이 찾으세요.', fabric: 14, open: false },
  { id: 'basket', no: '13010921911', name: '패브릭 바구니', clothes: 1, price: 39280, desc: '차마 버리지 못한 단 한 벌이면 충분해요. 아이 방 한쪽에서 작은 보물들을 담아 줍니다.', fabric: 2, open: false },
  { id: 'zip-pouch', no: '12850495934', name: '지퍼 파우치', clothes: null, clothesNote: '자투리 활용', price: 24790, desc: '자투리 천으로 만드는 파우치. 가장 가볍게 시작하는 방법.', fabric: 12, open: true },
];

/** 스마트스토어에서 확인한 숫자 (2026-11-15 기준). 바뀌면 여기만 고쳐 주세요. */
export const STATS = { reviews: 140, rating: 4.9, fans: 2384 };

/** 실제 리뷰를 바탕으로 다시 쓴 샘플 문구입니다. 게재 전 고객 동의를 받아 원문으로 바꿔 주세요. */
export const stories = [
  {
    quote: '상자를 열자마자 아이 냄새가 올라왔어요. 그 옷을 입고 지내던 날들이 한꺼번에 떠올라서, 한참을 안고 있었어요.',
    who: '세 살 아이 엄마',
    item: '패치워크 담요 (큰)',
    from: [0, 5, 3, 9],
    to: 7,
  },
  {
    quote: '남편이 조각을 하나씩 짚으면서 "이거 조리원에서 나오던 날 옷이네" 하더라고요. 둘이서 한참 그 얘기만 했어요.',
    who: '돌을 앞둔 아이 엄마',
    item: '패치워크 담요 (작은)',
    from: [2, 11, 6, 0],
    to: 8,
  },
  {
    quote: '아이가 먼저 알아봤어요. "이거 내가 잘 때 입던 거야!" 하면서 그날부터 꼭 덮고 자요.',
    who: '다섯 살 아이 엄마',
    item: '패치워크 담요 (큰)',
    from: [9, 13, 4, 15],
    to: 0,
  },
  {
    quote: '작아진 옷이 옷장 한쪽에서 짐처럼 느껴졌는데, 열어 보는 순간 그 시절이 통째로 돌아왔어요.',
    who: '첫째 엄마',
    item: '패치워크 담요 (작은)',
    from: [1, 6, 12, 3],
    to: 5,
  },
  {
    quote: '똑딱이 많아서 애먹던 옷, 리본이 자꾸 풀리던 배냇저고리. 조각마다 그날이 떠올라 담요를 안고 울었어요.',
    who: '돌 지난 아이 엄마',
    item: '패치워크 담요 (큰)',
    from: [7, 2, 14, 10],
    to: 11,
  },
  {
    quote: '태명이 꼬부기였거든요. 거북이 모양을 보자마자 이건 우리 아이 거다 싶었어요. 때 탈까 봐 아직 쓰지도 못하고 있어요.',
    who: '첫돌 아이 엄마',
    item: '거북이 패치워크 파우치',
    from: [3, 8, 9, 6],
    to: 3,
  },
];

export const steps = [
  { title: '예약 오픈일에 자리 잡기', body: '한 벌씩 손으로 짓다 보니 한 달에 한 번, 정해진 수량만 받아요. 알림을 신청하면 오픈 하루 전과 당일에 알려드립니다.' },
  { title: '옷장 앞에서 옷 고르기', body: '처음 집에 오던 날, 백일, 첫 걸음마. 그날이 떠오르는 옷부터 골라 주세요. 면 100%에 가까운 옷이 잘 어울려요. 니트·기모처럼 두꺼운 옷은 함께 보내 주시면 작가가 쓸 수 있는지 봐 드려요.' },
  { title: '세탁 후 이야기와 함께 보내기', body: '한 번 세탁해 말린 옷을 보내 주세요. "이 옷을 입던 날"을 짧게 적어 함께 넣어 주시면 배치와 자수에 반영합니다.' },
  { title: '작업대 위의 한 달', body: '옷이 도착한 날부터 최대 한 달이 걸려요. 재단과 바느질 단계마다 작업 일지에 사진을 올려 드립니다.' },
  { title: '손편지와 함께 받기', body: '완성품과 작가의 손편지가 함께 갑니다. 여는 순간을 영상으로 남겨 보내 주시면 옷장 편지에 실어 드려요.' },
];

export const faqs = [
  { q: '옷이 몇 벌 있어야 하나요?', a: '바구니는 1벌, 복주머니는 3벌, 작은 담요는 7벌, 큰 담요는 17벌이 필요해요. 작품 페이지의 계산기로 확인해 보세요.' },
  { q: '얼룩이 있거나 해진 옷도 되나요?', a: '작은 얼룩은 그대로 두는 게 더 좋다는 분도 많아요. 크게 해진 부분은 피해서 재단하고, 어려운 경우 미리 연락드립니다.' },
  { q: '남은 옷은 돌려받을 수 있나요?', a: '쓰고 남은 조각은 원하시면 완성품과 함께 돌려보내 드려요. 자투리 인형이나 파우치로 만들 수도 있습니다.' },
  { q: '해외에서도 맡길 수 있나요?', a: '한국 주소로 옷을 보내고 받을 수 있다면 가능합니다. 한국 방문 일정이 있으면 예약 시 메모로 알려 주세요.' },
  { q: '결제는 어디서 하나요?', a: '결제와 리뷰는 네이버 스마트스토어에서 진행합니다. 예약 페이지의 버튼을 누르면 해당 상품으로 이동해요.' },
];

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';

export const openLabel = () => {
  const [y, m, d] = NEXT_OPEN.date.split('-').map(Number);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}월 ${d}일 (${wd}) ${NEXT_OPEN.time}`;
};

/** 다음 오픈 시각 (한국 시간) 을 밀리초로 */
export const openAt = () => new Date(`${NEXT_OPEN.date}T${NEXT_OPEN.time}:00+09:00`).getTime();
