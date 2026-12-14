export type FodmapLabel = '저포드맵' | '주의' | '고포드맵';

/** Three-label public catalog; evidence qualifications remain available in details. */
export type FoodRecord = {
  id: string;
  name: string;
  category: string;
  fodmap: FodmapLabel;
  serving: string;
  note: string;
  aliases: string[];
  sourceUrls: string[];
  checkedAt: string;
  evidence: 'primary' | 'secondary' | 'limited';
  origin: 'seed' | 'web';
};

export type FoodListResult = {
  items: FoodRecord[];
  total: number;
  offset: number;
  limit: number;
  researchAvailable: boolean;
};

export type FoodResearchResult = {
  food: FoodRecord;
  source: 'database' | 'web';
  created: boolean;
};

export type FoodApiError = { error: string; message: string };
