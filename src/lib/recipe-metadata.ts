export interface RecipeImportData {
  title: string;
  description: string;
  category: string;
  prep_minutes: number | null;
  ingredients: Array<{ name: string; quantity: number | null; unit: string }>;
  steps: string[];
}
