export type FoodItem = {
  id: string;
  name: string;
  category: string;
  fodmap: '저포드맵' | '고포드맵' | '주의';
  serving: string;
  note: string;
};

export type RecipeIngredient = {
  id: string;
  amount: string;
};

export type Menu = {
  id: string;
  name: string;
  imageSrc: string;
  summary: string;
  mainIngredientIds: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  note?: string;
};
