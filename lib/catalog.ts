import type { FoodItem, Menu } from './types';
import seedFoods from '../data/foods-seed.json';
import expandedMenus from '../data/menus-expanded.json';

// Keep the legacy seed crosswalk separate from names used by the expanded menu catalog.
export const menuFoods = seedFoods as FoodItem[];

export const foodItems: FoodItem[] = [
  { id: 'rice', name: '쌀밥', category: '곡류', fodmap: '저포드맵', serving: '밥 1공기', note: '출처 검토 전 샘플 기준입니다.' },
  { id: 'buckwheat', name: '메밀면', category: '곡류', fodmap: '저포드맵', serving: '삶은 면 1인분', note: '가공 소스는 첫 버전 범위에서 제외했습니다.' },
  { id: 'potato', name: '감자', category: '채소', fodmap: '저포드맵', serving: '중간 크기 1개', note: '껍질 제거 여부는 레시피에 따릅니다.' },
  { id: 'zucchini', name: '애호박', category: '채소', fodmap: '주의', serving: '약 75g', note: '섭취량 기준 확정 전 표시입니다.' },
  { id: 'carrot', name: '당근', category: '채소', fodmap: '저포드맵', serving: '중간 크기 1개', note: '기본 식재료 샘플입니다.' },
  { id: 'spinach', name: '시금치', category: '채소', fodmap: '저포드맵', serving: '익힌 것 한 줌', note: '기본 식재료 샘플입니다.' },
  { id: 'cucumber', name: '오이', category: '채소', fodmap: '저포드맵', serving: '반 개', note: '기본 식재료 샘플입니다.' },
  { id: 'tomato', name: '토마토', category: '채소', fodmap: '주의', serving: '작은 것 1개', note: '섭취량 기준 확정 전 표시입니다.' },
  { id: 'egg', name: '달걀(계란)', category: '단백질', fodmap: '저포드맵', serving: '1~2개', note: '단백질 식재료 샘플입니다.' },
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

const originalMenus: Menu[] = [
  {
    id: 'rice-egg-spinach-bowl',
    imageSrc: '/menus/rice-egg-spinach-bowl.webp',
    name: '시금치 달걀 덮밥',
    summary: '쌀밥 위에 부드러운 달걀과 데친 시금치를 올린 간단한 한 그릇입니다.',
    mainIngredientIds: ['rice', 'egg', 'spinach'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'egg', amount: '2개' }, { id: 'spinach', amount: '한 줌' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['시금치를 데쳐 물기를 짭니다.', '달걀을 풀어 약한 불에서 부드럽게 익힙니다.', '밥 위에 시금치와 달걀을 올리고 참깨를 뿌립니다.']
  },
  {
    id: 'chicken-carrot-rice',
    imageSrc: '/menus/chicken-carrot-rice.webp',
    name: '닭가슴살 당근 볶음밥',
    summary: '닭가슴살과 당근을 잘게 썰어 빠르게 볶는 담백한 메뉴입니다.',
    mainIngredientIds: ['chicken', 'carrot', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'chicken', amount: '100g' }, { id: 'carrot', amount: '1/3개' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['닭가슴살과 당근을 작게 썹니다.', '팬에 닭가슴살을 익힌 뒤 당근을 넣어 볶습니다.', '밥과 대파 초록 부분을 넣고 고슬하게 볶습니다.']
  },
  {
    id: 'salmon-cucumber-rice',
    imageSrc: '/menus/salmon-cucumber-rice.webp',
    name: '연어 오이 밥상',
    summary: '구운 연어와 오이를 곁들여 준비 시간이 짧은 한 끼입니다.',
    mainIngredientIds: ['salmon', 'cucumber', 'rice'],
    ingredients: [{ id: 'salmon', amount: '100g' }, { id: 'cucumber', amount: '1/2개' }, { id: 'rice', amount: '밥 1공기' }, { id: 'seaweed', amount: '김 2장' }],
    steps: ['연어를 팬이나 오븐에서 속까지 익힙니다.', '오이는 먹기 좋게 썹니다.', '밥, 연어, 오이, 김을 한 접시에 담습니다.']
  },
  {
    id: 'potato-egg-salad-bowl',
    imageSrc: '/menus/potato-egg-salad-bowl.webp',
    name: '감자 달걀 샐러드 볼',
    summary: '삶은 감자와 달걀을 중심으로 한 부드러운 샐러드형 식사입니다.',
    mainIngredientIds: ['potato', 'egg', 'cucumber'],
    ingredients: [{ id: 'potato', amount: '중간 크기 1개' }, { id: 'egg', amount: '1개' }, { id: 'cucumber', amount: '1/3개' }, { id: 'carrot', amount: '소량' }],
    steps: ['감자와 달걀을 삶아 식힙니다.', '오이와 당근을 얇게 썹니다.', '모든 재료를 한입 크기로 섞어 담습니다.']
  },
  {
    id: 'buckwheat-cucumber-egg',
    imageSrc: '/menus/buckwheat-cucumber-egg.webp',
    name: '오이 달걀 메밀면',
    summary: '차게 헹군 메밀면에 오이와 달걀을 올린 가벼운 면 요리입니다.',
    mainIngredientIds: ['buckwheat', 'cucumber', 'egg'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'cucumber', amount: '1/2개' }, { id: 'egg', amount: '1개' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['메밀면을 삶아 찬물에 헹굽니다.', '달걀은 삶고 오이는 채 썹니다.', '면 위에 오이와 달걀을 올리고 참깨를 뿌립니다.']
  },
  {
    id: 'beef-spinach-rice',
    imageSrc: '/menus/beef-spinach-rice.webp',
    name: '소고기 시금치 밥',
    summary: '소고기와 시금치를 각각 익혀 밥과 함께 먹는 든든한 메뉴입니다.',
    mainIngredientIds: ['beef', 'spinach', 'rice'],
    ingredients: [{ id: 'beef', amount: '100g' }, { id: 'spinach', amount: '한 줌' }, { id: 'rice', amount: '밥 1공기' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['소고기를 먹기 좋게 썰어 익힙니다.', '시금치를 데쳐 물기를 짭니다.', '밥 위에 소고기와 시금치를 올립니다.']
  },
  {
    id: 'tofu-carrot-zucchini',
    imageSrc: '/menus/tofu-carrot-zucchini.webp',
    name: '두부 당근 애호박 구이',
    summary: '단단한 두부와 채소를 노릇하게 구워 밥과 곁들이는 메뉴입니다.',
    mainIngredientIds: ['tofu', 'carrot', 'zucchini'],
    ingredients: [{ id: 'tofu', amount: '100g' }, { id: 'carrot', amount: '1/3개' }, { id: 'zucchini', amount: '약 75g' }, { id: 'rice', amount: '밥 1공기' }],
    steps: ['두부의 물기를 닦고 도톰하게 썹니다.', '당근과 애호박을 얇게 썹니다.', '재료를 팬에 노릇하게 굽고 밥과 담습니다.']
  },
  {
    id: 'seaweed-egg-rice-roll',
    imageSrc: '/menus/seaweed-egg-rice-roll.webp',
    name: '김 달걀 밥말이',
    summary: '김과 달걀, 밥을 이용한 간단한 말이형 한 끼입니다.',
    mainIngredientIds: ['seaweed', 'egg', 'rice'],
    ingredients: [{ id: 'seaweed', amount: '김 2장' }, { id: 'egg', amount: '2개' }, { id: 'rice', amount: '밥 1공기' }, { id: 'carrot', amount: '소량' }],
    steps: ['달걀 지단을 얇게 부칩니다.', '김 위에 밥, 지단, 당근을 올립니다.', '단단히 말아 한입 크기로 자릅니다.']
  },
  {
    id: 'tomato-chicken-potato',
    imageSrc: '/menus/tomato-chicken-potato.webp',
    name: '토마토 닭감자 팬구이',
    summary: '닭가슴살과 감자를 익힌 뒤 토마토를 곁들이는 따뜻한 한 접시입니다.',
    mainIngredientIds: ['tomato', 'chicken', 'potato'],
    ingredients: [{ id: 'chicken', amount: '100g' }, { id: 'potato', amount: '중간 크기 1개' }, { id: 'tomato', amount: '작은 것 1개' }, { id: 'green-onion-top', amount: '소량' }],
    steps: ['감자는 얇게 썰어 먼저 익힙니다.', '닭가슴살을 넣고 속까지 익힙니다.', '토마토를 마지막에 올려 살짝 데웁니다.']
  },
  {
    id: 'spinach-salmon-buckwheat',
    imageSrc: '/menus/spinach-salmon-buckwheat.webp',
    name: '시금치 연어 메밀면',
    summary: '구운 연어와 데친 시금치를 메밀면에 곁들인 단백질 중심 메뉴입니다.',
    mainIngredientIds: ['spinach', 'salmon', 'buckwheat'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'salmon', amount: '100g' }, { id: 'spinach', amount: '한 줌' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['메밀면을 삶아 물기를 뺍니다.', '연어를 노릇하게 굽고 시금치를 데칩니다.', '면 위에 연어와 시금치를 올리고 참깨를 뿌립니다.']
  },
  {
    id: 'chicken-spinach-rice-porridge',
    imageSrc: '/menus/chicken-spinach-rice-porridge.webp',
    name: '닭가슴살 시금치죽',
    summary: '잘게 찢은 닭가슴살과 시금치를 넣고 밥을 푹 끓인 따뜻한 죽입니다.',
    mainIngredientIds: ['chicken', 'spinach', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'chicken', amount: '100g' }, { id: 'spinach', amount: '30g' }, { id: 'carrot', amount: '30g' }],
    steps: ['닭가슴살과 당근을 작게 썰고 시금치는 씻어 잘게 썹니다.', '냄비에 물 400ml, 닭가슴살, 당근을 넣어 닭고기 속까지 완전히 익힙니다.', '밥을 넣고 약한 불에서 저어가며 8~10분 끓입니다.', '시금치를 넣어 2분 더 끓이고 농도에 따라 물을 조금 보충합니다.']
  },
  {
    id: 'beef-potato-rice-soup',
    imageSrc: '/menus/beef-potato-rice-soup.webp',
    name: '소고기 감자 국밥',
    summary: '소고기와 감자를 맑게 끓여 밥과 함께 담는 국밥입니다.',
    mainIngredientIds: ['beef', 'potato', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'beef', amount: '100g' }, { id: 'potato', amount: '100g' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['소고기는 한입 크기로 썰고 감자는 껍질을 벗겨 얇게 썹니다.', '냄비에 물 400ml와 소고기를 넣어 끓이고 떠오르는 거품을 걷습니다.', '감자를 넣고 부드러워질 때까지 10~12분 끓입니다.', '밥을 그릇에 담아 국을 붓고 잘게 썬 대파 초록 부분을 올립니다.']
  },
  {
    id: 'tofu-egg-steamed-rice',
    imageSrc: '/menus/tofu-egg-steamed-rice.webp',
    name: '두부 달걀찜 밥상',
    summary: '단단한 두부와 당근을 달걀물에 넣어 찐 뒤 밥을 곁들입니다.',
    mainIngredientIds: ['tofu', 'egg', 'rice'],
    ingredients: [{ id: 'tofu', amount: '100g' }, { id: 'egg', amount: '2개' }, { id: 'carrot', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }],
    steps: ['두부는 물기를 닦아 작게 깍둑썰고 당근도 잘게 썹니다.', '내열 그릇에 달걀 2개와 물 100ml를 풀고 두부와 당근을 섞습니다.', '김이 오른 찜기에 넣어 뚜껑을 덮고 12~15분 찝니다.', '가운데까지 단단히 익었는지 확인한 뒤 밥과 함께 담습니다.']
  },
  {
    id: 'salmon-potato-spinach-plate',
    imageSrc: '/menus/salmon-potato-spinach-plate.webp',
    name: '연어 구이와 으깬 감자',
    summary: '노릇하게 구운 연어에 부드럽게 으깬 감자와 데친 시금치를 곁들입니다.',
    mainIngredientIds: ['salmon', 'potato', 'spinach'],
    ingredients: [{ id: 'salmon', amount: '100g' }, { id: 'potato', amount: '200g' }, { id: 'spinach', amount: '30g' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['감자는 껍질을 벗겨 잘게 썬 뒤 물에 삶아 속까지 익힙니다.', '감자를 건져 으깨고 삶은 물 1~2큰술로 부드럽게 만듭니다.', '시금치를 데쳐 물기를 짜고 연어는 달군 코팅 팬에서 속까지 익힙니다.', '접시에 연어와 으깬 감자, 시금치를 담고 참깨를 뿌립니다.']
  },
  {
    id: 'chicken-cucumber-rice-balls',
    imageSrc: '/menus/chicken-cucumber-rice-balls.webp',
    name: '닭가슴살 오이 주먹밥',
    summary: '익힌 닭가슴살과 잘게 썬 오이를 밥에 섞어 김으로 감싼 주먹밥입니다.',
    mainIngredientIds: ['chicken', 'cucumber', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'chicken', amount: '100g' }, { id: 'cucumber', amount: '50g' }, { id: 'seaweed', amount: '김 2장' }],
    steps: ['닭가슴살을 끓는 물에서 속까지 완전히 익힌 뒤 식혀 잘게 찢습니다.', '오이는 씻어 잘게 썰고 밥은 뜨겁지 않게 식힙니다.', '밥에 닭가슴살과 오이를 섞어 작은 타원형 주먹밥으로 뭉칩니다.', '김을 길게 잘라 주먹밥 가운데를 감싸 바로 먹습니다.']
  },
  {
    id: 'beef-zucchini-fried-rice',
    imageSrc: '/menus/beef-zucchini-fried-rice.webp',
    name: '소고기 애호박 볶음밥',
    summary: '잘게 썬 소고기와 애호박을 밥과 함께 볶아 담는 한 그릇입니다.',
    mainIngredientIds: ['beef', 'zucchini', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'beef', amount: '100g' }, { id: 'zucchini', amount: '50g' }, { id: 'carrot', amount: '30g' }],
    steps: ['소고기와 애호박, 당근을 작은 크기로 썹니다.', '코팅 팬에 소고기와 물 2큰술을 넣고 속까지 익힙니다.', '당근과 애호박을 넣어 부드러워질 때까지 볶습니다.', '밥을 넣고 덩어리를 풀며 볶아 물기를 날린 뒤 담습니다.']
  },
  {
    id: 'carrot-spinach-omelet-rice',
    imageSrc: '/menus/carrot-spinach-omelet-rice.webp',
    name: '당근 시금치 오믈렛 밥',
    summary: '당근과 시금치를 넣은 오믈렛에 밥을 곁들인 달걀 메뉴입니다.',
    mainIngredientIds: ['egg', 'carrot', 'spinach'],
    ingredients: [{ id: 'egg', amount: '2개' }, { id: 'carrot', amount: '30g' }, { id: 'spinach', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }],
    steps: ['당근은 잘게 썰고 시금치는 데쳐 물기를 짠 뒤 잘게 썹니다.', '코팅 팬에 당근과 물 1큰술을 넣어 부드럽게 익힙니다.', '달걀을 풀어 시금치와 당근을 섞고 팬에 부어 약한 불에서 익힙니다.', '가운데까지 익으면 반으로 접고 밥을 곁들여 담습니다.']
  },
  {
    id: 'tofu-carrot-seaweed-rice-balls',
    imageSrc: '/menus/tofu-carrot-seaweed-rice-balls.webp',
    name: '두부 당근 김주먹밥',
    summary: '물기를 날린 두부와 당근을 밥에 섞고 김가루를 입힌 주먹밥입니다.',
    mainIngredientIds: ['tofu', 'carrot', 'rice'],
    ingredients: [{ id: 'tofu', amount: '100g' }, { id: 'carrot', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }, { id: 'seaweed', amount: '김 2장' }],
    steps: ['두부는 물기를 짠 뒤 으깨고 당근은 잘게 썹니다.', '코팅 팬에 두부와 당근을 넣고 약한 불에서 수분을 충분히 날립니다.', '한김 식힌 밥에 두부와 당근을 골고루 섞습니다.', '작고 둥근 주먹밥을 만들고 잘게 부순 김을 겉에 묻힙니다.']
  },
  {
    id: 'chicken-spinach-soba-soup',
    imageSrc: '/menus/chicken-spinach-soba-soup.webp',
    name: '닭가슴살 시금치 온메밀',
    summary: '닭가슴살을 끓인 맑은 국물에 메밀면과 시금치를 담은 따뜻한 면 요리입니다.',
    mainIngredientIds: ['chicken', 'spinach', 'buckwheat'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'chicken', amount: '100g' }, { id: 'spinach', amount: '30g' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['닭가슴살을 가늘게 썰어 물 400ml에 넣고 속까지 완전히 익힙니다.', '메밀면은 별도 냄비에서 제품 안내대로 삶아 헹굽니다.', '닭고기 국물에 시금치를 넣고 2분 더 끓입니다.', '그릇에 면을 담아 뜨거운 국물과 닭고기, 시금치를 올리고 대파 초록 부분을 뿌립니다.']
  },
  {
    id: 'beef-cucumber-soba-salad',
    imageSrc: '/menus/beef-cucumber-soba-salad.webp',
    name: '소고기 오이 메밀샐러드',
    summary: '식힌 메밀면에 익힌 소고기와 오이, 당근을 올린 담백한 면 샐러드입니다.',
    mainIngredientIds: ['beef', 'cucumber', 'buckwheat'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'beef', amount: '100g' }, { id: 'cucumber', amount: '50g' }, { id: 'carrot', amount: '30g' }],
    steps: ['메밀면을 제품 안내대로 삶아 찬물에 헹구고 물기를 뺍니다.', '소고기는 가늘게 썰어 코팅 팬에서 속까지 익힌 뒤 식힙니다.', '오이와 당근을 씻어 가늘게 채 썹니다.', '메밀면 위에 소고기와 채소를 올려 가볍게 섞어 담습니다.']
  },
  {
    id: 'tofu-tomato-soba',
    imageSrc: '/menus/tofu-tomato-soba.webp',
    name: '두부 토마토 메밀볶음',
    summary: '두부와 토마토를 살짝 익혀 메밀면과 볶은 따뜻한 한 접시입니다.',
    mainIngredientIds: ['tofu', 'tomato', 'buckwheat'],
    ingredients: [{ id: 'buckwheat', amount: '삶은 면 1인분' }, { id: 'tofu', amount: '100g' }, { id: 'tomato', amount: '40g' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['두부는 물기를 닦아 깍둑썰고 토마토는 작은 조각으로 썹니다.', '메밀면은 제품 안내대로 삶아 물기를 뺍니다.', '코팅 팬에서 두부를 노릇하게 굽고 토마토와 물 2큰술을 넣어 살짝 익힙니다.', '면과 잘게 썬 대파 초록 부분을 넣고 1~2분 가볍게 볶습니다.']
  },
  {
    id: 'salmon-carrot-fried-rice',
    imageSrc: '/menus/salmon-carrot-fried-rice.webp',
    name: '연어 당근 볶음밥',
    summary: '완전히 익힌 연어를 잘게 나누어 당근과 밥에 섞어 볶는 메뉴입니다.',
    mainIngredientIds: ['salmon', 'carrot', 'rice'],
    ingredients: [{ id: 'salmon', amount: '100g' }, { id: 'carrot', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['연어는 코팅 팬에서 속까지 익히고 가시를 확인해 잘게 나눕니다.', '당근을 잘게 썰어 물 2큰술과 함께 팬에서 익힙니다.', '밥과 연어를 넣고 가볍게 섞어가며 볶습니다.', '잘게 썬 대파 초록 부분을 넣어 한 번 더 볶아 담습니다.']
  },
  {
    id: 'potato-spinach-frittata',
    imageSrc: '/menus/potato-spinach-frittata.webp',
    name: '감자 시금치 프리타타',
    summary: '얇게 익힌 감자 위에 시금치와 달걀을 부어 굳힌 팬 요리입니다.',
    mainIngredientIds: ['potato', 'spinach', 'egg'],
    ingredients: [{ id: 'potato', amount: '200g' }, { id: 'spinach', amount: '30g' }, { id: 'egg', amount: '2개' }, { id: 'carrot', amount: '30g' }],
    steps: ['감자는 껍질을 벗겨 얇게 썰고 당근은 잘게 썹니다.', '작은 코팅 팬에 감자와 당근, 물 80ml를 넣고 뚜껑을 덮어 부드럽게 익힙니다.', '시금치를 잘게 썰어 풀어둔 달걀과 함께 팬에 넣습니다.', '약한 불에서 뚜껑을 덮고 가운데까지 완전히 익힌 뒤 잘라 담습니다.']
  },
  {
    id: 'egg-zucchini-rice-porridge',
    imageSrc: '/menus/egg-zucchini-rice-porridge.webp',
    name: '애호박 달걀죽',
    summary: '애호박과 당근을 넣은 죽에 달걀을 풀어 부드럽게 마무리합니다.',
    mainIngredientIds: ['zucchini', 'egg', 'rice'],
    ingredients: [{ id: 'rice', amount: '밥 1공기' }, { id: 'zucchini', amount: '50g' }, { id: 'carrot', amount: '30g' }, { id: 'egg', amount: '1개' }],
    steps: ['애호박과 당근을 잘게 썰고 달걀을 풀어둡니다.', '냄비에 밥과 물 350ml, 당근을 넣고 8분 정도 저으며 끓입니다.', '애호박을 넣고 부드러워질 때까지 3분 더 끓입니다.', '달걀물을 가늘게 부어 저으며 완전히 익혀 담습니다.']
  },
  {
    id: 'chicken-potato-patties',
    imageSrc: '/menus/chicken-potato-patties.webp',
    name: '닭가슴살 감자 패티',
    summary: '익힌 감자와 닭가슴살을 뭉쳐 구운 패티에 오이를 곁들입니다.',
    mainIngredientIds: ['chicken', 'potato', 'cucumber'],
    ingredients: [{ id: 'chicken', amount: '100g' }, { id: 'potato', amount: '200g' }, { id: 'carrot', amount: '30g' }, { id: 'cucumber', amount: '50g' }],
    steps: ['감자와 당근을 잘라 물에 푹 삶고 건져 수분을 날린 뒤 으깹니다.', '닭가슴살은 별도로 속까지 완전히 삶아 아주 잘게 다집니다.', '감자, 당근, 닭가슴살을 섞어 납작한 작은 패티 3~4개로 뭉칩니다.', '코팅 팬에서 앞뒤를 노릇하게 굽고 씻어 썬 오이를 곁들입니다.']
  },
  {
    id: 'beef-carrot-rice-balls',
    imageSrc: '/menus/beef-carrot-rice-balls.webp',
    name: '소고기 당근 주먹밥',
    summary: '잘게 익힌 소고기와 당근을 밥에 섞고 참깨를 뿌린 주먹밥입니다.',
    mainIngredientIds: ['beef', 'carrot', 'rice'],
    ingredients: [{ id: 'beef', amount: '100g' }, { id: 'carrot', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }, { id: 'sesame', amount: '1작은술' }],
    steps: ['소고기와 당근은 잘게 다집니다.', '코팅 팬에 소고기와 당근, 물 2큰술을 넣고 고기 속까지 완전히 익힙니다.', '한김 식힌 밥에 볶은 재료를 섞습니다.', '작은 삼각형 주먹밥으로 뭉친 뒤 참깨를 뿌립니다.']
  },
  {
    id: 'tofu-cucumber-rice-bowl',
    imageSrc: '/menus/tofu-cucumber-rice-bowl.webp',
    name: '두부 오이 김덮밥',
    summary: '노릇하게 구운 두부와 오이채, 김가루를 밥 위에 올린 메뉴입니다.',
    mainIngredientIds: ['tofu', 'cucumber', 'rice'],
    ingredients: [{ id: 'tofu', amount: '100g' }, { id: 'cucumber', amount: '50g' }, { id: 'rice', amount: '밥 1공기' }, { id: 'seaweed', amount: '김 2장' }],
    steps: ['두부는 물기를 닦아 작게 깍둑썰고 오이는 씻어 채 썹니다.', '두부를 코팅 팬에 넣어 겉면이 노릇해질 때까지 굽습니다.', '그릇에 밥을 담고 두부와 오이채를 올립니다.', '김을 잘게 부수어 위에 뿌린 뒤 바로 먹습니다.']
  },
  {
    id: 'salmon-zucchini-rice-porridge',
    imageSrc: '/menus/salmon-zucchini-rice-porridge.webp',
    name: '연어 애호박죽',
    summary: '잘게 나눈 연어와 애호박을 밥과 함께 끓인 촉촉한 죽입니다.',
    mainIngredientIds: ['salmon', 'zucchini', 'rice'],
    ingredients: [{ id: 'salmon', amount: '100g' }, { id: 'zucchini', amount: '50g' }, { id: 'rice', amount: '밥 1공기' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['연어는 가시를 확인해 작게 썰고 애호박은 잘게 썹니다.', '냄비에 밥과 물 350ml를 넣고 약한 불에서 8분 정도 끓입니다.', '연어와 애호박을 넣고 연어 속까지 완전히 익도록 저어가며 끓입니다.', '잘게 썬 대파 초록 부분을 넣고 농도를 조절해 담습니다.']
  },
  {
    id: 'tomato-egg-rice',
    imageSrc: '/menus/tomato-egg-rice.webp',
    name: '토마토 달걀 볶음밥',
    summary: '작게 썬 토마토와 부드럽게 익힌 달걀을 밥에 섞어 볶습니다.',
    mainIngredientIds: ['tomato', 'egg', 'rice'],
    ingredients: [{ id: 'tomato', amount: '40g' }, { id: 'egg', amount: '2개' }, { id: 'rice', amount: '밥 1공기' }, { id: 'green-onion-top', amount: '5g' }],
    steps: ['토마토를 작은 조각으로 썰고 달걀을 풀어둡니다.', '달군 코팅 팬에 달걀을 부어 저으며 완전히 익힌 뒤 잠시 덜어둡니다.', '팬에 토마토와 물 1큰술을 넣어 익히고 밥을 넣어 볶습니다.', '달걀과 잘게 썬 대파 초록 부분을 넣고 가볍게 섞어 담습니다.']
  },
  {
    id: 'chicken-zucchini-steamed-rice',
    imageSrc: '/menus/chicken-zucchini-steamed-rice.webp',
    name: '닭가슴살 애호박 찜밥',
    summary: '닭가슴살과 애호박, 당근을 밥 위에 올려 촉촉하게 찐 한 그릇입니다.',
    mainIngredientIds: ['chicken', 'zucchini', 'rice'],
    ingredients: [{ id: 'chicken', amount: '100g' }, { id: 'zucchini', amount: '50g' }, { id: 'carrot', amount: '30g' }, { id: 'rice', amount: '밥 1공기' }],
    steps: ['닭가슴살은 작게 썰어 끓는 물에서 속까지 완전히 익힙니다.', '애호박과 당근을 얇게 썹니다.', '내열 그릇에 밥을 담고 닭가슴살과 채소, 물 2큰술을 올립니다.', '김이 오른 찜기에 넣어 채소가 부드러워질 때까지 8~10분 쪄서 담습니다.']
  }
];

export const menus: Menu[] = [...originalMenus, ...expandedMenus];
