import type { FoodItem, Menu } from './types';

export const foodItems: FoodItem[] = [
  { id: 'rice', name: '쌀밥', category: '곡류', fodmap: '저포드맵', serving: '밥 1공기', note: '출처 검토 전 샘플 기준입니다.' },
  { id: 'buckwheat', name: '메밀면', category: '곡류', fodmap: '저포드맵', serving: '삶은 면 1인분', note: '가공 소스는 첫 버전 범위에서 제외했습니다.' },
  { id: 'potato', name: '감자', category: '채소', fodmap: '저포드맵', serving: '중간 크기 1개', note: '껍질 제거 여부는 레시피에 따릅니다.' },
  { id: 'zucchini', name: '애호박', category: '채소', fodmap: '주의', serving: '약 75g', note: '섭취량 기준 확정 전 표시입니다.' },
  { id: 'carrot', name: '당근', category: '채소', fodmap: '저포드맵', serving: '중간 크기 1개', note: '기본 식재료 샘플입니다.' },
  { id: 'spinach', name: '시금치', category: '채소', fodmap: '저포드맵', serving: '익힌 것 한 줌', note: '기본 식재료 샘플입니다.' },
  { id: 'cucumber', name: '오이', category: '채소', fodmap: '저포드맵', serving: '반 개', note: '기본 식재료 샘플입니다.' },
  { id: 'tomato', name: '토마토', category: '채소', fodmap: '주의', serving: '작은 것 1개', note: '섭취량 기준 확정 전 표시입니다.' },
  { id: 'egg', name: '달걀', category: '단백질', fodmap: '저포드맵', serving: '1~2개', note: '단백질 식재료 샘플입니다.' },
  { id: 'tofu', name: '단단한 두부', category: '단백질', fodmap: '주의', serving: '약 100g', note: '두부 종류별 차이는 검토가 필요합니다.' },
  { id: 'chicken', name: '닭가슴살', category: '단백질', fodmap: '저포드맵', serving: '100g', note: '양념 제품은 제외했습니다.' },
  { id: 'beef', name: '소고기', category: '단백질', fodmap: '저포드맵', serving: '100g', note: '양념 제품은 제외했습니다.' },
  { id: 'salmon', name: '연어', category: '단백질', fodmap: '저포드맵', serving: '100g', note: '가공 훈제 제품은 제외했습니다.' },
  { id: 'seaweed', name: '김', category: '해조류', fodmap: '저포드맵', serving: '구운 김 2장', note: '조미김은 가공식품으로 제외했습니다.' },
  { id: 'sesame', name: '참깨', category: '기타', fodmap: '저포드맵', serving: '1작은술', note: '향미용 소량 기준입니다.' },
  { id: 'green-onion-top', name: '대파 초록 부분', category: '채소', fodmap: '저포드맵', serving: '소량', note: '흰 부분과 구분이 필요합니다.' },
  { id: 'onion', name: '양파', category: '채소', fodmap: '고포드맵', serving: '제외 권장', note: '첫 버전에서는 추천 재료로 쓰지 않습니다.' },
  { id: 'garlic', name: '마늘', category: '채소', fodmap: '고포드맵', serving: '제외 권장', note: '첫 버전에서는 추천 재료로 쓰지 않습니다.' }
];

export const menus: Menu[] = [
  {
    id: 'rice-egg-spinach-bowl',
    name: '시금치 달걀 덮밥',
    summary: '쌀밥 위에 부드러운 달걀과 데친 시금치를 올린 간단한 한 그릇입니다.',
    mainIngredientIds: ['rice', 'egg', 'spinach'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'egg', amount: '2개' }, { id: 'spinach', amount: '한 줌' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['시금치를 데쳐 물기를 짭니다.', '달걀을 풀어 약한 불에서 부드럽게 익힙니다.', '밥 위에 시금치와 달걀을 올리고 참깨를 뿌립니다.']
  },
  {
    id: 'chicken-carrot-rice',
    name: '닭가슴살 당근 볶음밥',
    summary: '닭가슴살과 당근을 잘게 썰어 빠르게 볶는 담백한 메뉴입니다.',
    mainIngredientIds: ['chicken', 'carrot', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'chicken', amount: '100g' }, { id: 'carrot', amount: '1/3개' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['닭가슴살과 당근을 작게 썹니다.', '팬에 닭가슴살을 익힌 뒤 당근을 넣어 볶습니다.', '밥과 대파 초록 부분을 넣고 고슬하게 볶습니다.']
  },
  {
    id: 'salmon-cucumber-rice',
    name: '연어 오이 밥상',
    summary: '구운 연어와 오이를 곁들여 준비 시간이 짧은 한 끼입니다.',
    mainIngredientIds: ['salmon', 'cucumber', 'rice'],
    ingredients: [{ id: 'salmon', amount: '100g' }, { id: 'cucumber', amount: '1/2개' }, { id: 'rice', amount: '밥 1공기' }, { id: 'seaweed', amount: '김 2장' }],
    steps: ['연어를 팬이나 오븐에서 속까지 익힙니다.', '오이는 먹기 좋게 썹니다.', '밥, 연어, 오이, 김을 한 접시에 담습니다.']
  },
  {
    id: 'potato-egg-salad-bowl',
    name: '감자 달걀 샐러드 볼',
    summary: '삶은 감자와 달걀을 중심으로 한 부드러운 샐러드형 식사입니다.',
    mainIngredientIds: ['potato', 'egg', 'cucumber'],
    ingredients: [{ id: 'potato', amount: '중간 크기 1개' }, { id: 'egg', amount: '1개' }, { id: 'cucumber', amount: '1/3개' }, { id: 'carrot', amount: '소량' }],
    steps: ['감자와 달걀을 삶아 식힙니다.', '오이와 당근을 얇게 썹니다.', '모든 재료를 한입 크기로 섞어 담습니다.']
  },
  {
    id: 'buckwheat-cucumber-egg',
    name: '오이 달걀 메밀면',
    summary: '차게 헹군 메밀면에 오이와 달걀을 올린 가벼운 면 요리입니다.',
    mainIngredientIds: ['buckwheat', 'cucumber', 'egg'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'cucumber', amount: '1/2개' }, { id: 'egg', amount: '1개' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['메밀면을 삶아 찬물에 헹굽니다.', '달걀은 삶고 오이는 채 썹니다.', '면 위에 오이와 달걀을 올리고 참깨를 뿌립니다.']
  },
  {
    id: 'beef-spinach-rice',
    name: '소고기 시금치 밥',
    summary: '소고기와 시금치를 각각 익혀 밥과 함께 먹는 든든한 메뉴입니다.',
    mainIngredientIds: ['beef', 'spinach', 'rice'],
    ingredients: [{ id: 'beef', amount: '100g' }, { id: 'spinach', amount: '한 줌' }, { id: 'rice', amount: '밥 1공기' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['소고기를 먹기 좋게 썰어 익힙니다.', '시금치를 데쳐 물기를 짭니다.', '밥 위에 소고기와 시금치를 올립니다.']
  },
  {
    id: 'tofu-carrot-zucchini',
    name: '두부 당근 애호박 구이',
    summary: '단단한 두부와 채소를 노릇하게 구워 밥과 곁들이는 메뉴입니다.',
    mainIngredientIds: ['tofu', 'carrot', 'zucchini'],
    ingredients: [{ id: 'tofu', amount: '100g' }, { id: 'carrot', amount: '1/3개' }, { id: 'zucchini', amount: '약 75g' }, { id: 'rice', amount: '밥 1공기' }],
    steps: ['두부의 물기를 닦고 도톰하게 썹니다.', '당근과 애호박을 얇게 썹니다.', '재료를 팬에 노릇하게 굽고 밥과 담습니다.']
  },
  {
    id: 'seaweed-egg-rice-roll',
    name: '김 달걀 밥말이',
    summary: '김과 달걀, 밥을 이용한 간단한 말이형 한 끼입니다.',
    mainIngredientIds: ['seaweed', 'egg', 'rice'],
    ingredients: [{ id: 'seaweed', amount: '김 2장' }, { id: 'egg', amount: '2개' }, { id: 'rice', amount: '밥 1공기' }, { id: 'carrot', amount: '소량' }],
    steps: ['달걀 지단을 얇게 부칩니다.', '김 위에 밥, 지단, 당근을 올립니다.', '단단히 말아 한입 크기로 자릅니다.']
  },
  {
    id: 'tomato-chicken-potato',
    name: '토마토 닭감자 팬구이',
    summary: '닭가슴살과 감자를 익힌 뒤 토마토를 곁들이는 따뜻한 한 접시입니다.',
    mainIngredientIds: ['tomato', 'chicken', 'potato'],
    ingredients: [{ id: 'chicken', amount: '100g' }, { id: 'potato', amount: '중간 크기 1개' }, { id: 'tomato', amount: '작은 것 1개' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['감자는 얇게 썰어 먼저 익힙니다.', '닭가슴살을 넣고 속까지 익힙니다.', '토마토를 마지막에 올려 살짝 데웁니다.']
  },
  {
    id: 'spinach-salmon-buckwheat',
    name: '시금치 연어 메밀면',
    summary: '구운 연어와 데친 시금치를 메밀면에 곁들인 단백질 중심 메뉴입니다.',
    mainIngredientIds: ['spinach', 'salmon', 'buckwheat'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'salmon', amount: '100g' }, { id: 'spinach', amount: '한 줌' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['메밀면을 삶아 물기를 뺍니다.', '연어를 노릇하게 굽고 시금치를 데칩니다.', '면 위에 연어와 시금치를 올리고 참깨를 뿌립니다.']
  }
];
