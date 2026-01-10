export interface Portion {
  quantity: number;
  unit: string;
  protein: number;
  calories: number;
}

export interface FoodItem {
  id?: string;
  name: string;
  portions: Portion[];
}

export interface DietEntry {
  id?: string;
  originalId: string;
  name: string;
  quantity: number;
  unit: string;
  protein: number;
  calories: number;
  preparation?: string;
  notes?: string;
  createdAt: number;
  meal?: string; 
  portions?: Portion[];
}

export type Goal =
  | 'lose_weight'
  | 'maintain_weight'
  | 'gain_weight'
  | 'fat_loss'
  | 'muscle_gain'
  | 'recomposition'
  | 'strength_gain'
  | 'endurance'
  | 'general_fitness'
  | 'health_improvement'
  | 'cutting'
  | 'bulking'
  | 'other';

export interface MealSectionConfig {
  id: string;
  label: string;
  time?: string | null;
  dynamicEveningTime?: boolean;
  dynamicProteinPowderTime?: boolean;
}

export interface UserProfile {
  sex: 'male' | 'female';
  height: number;
  weight: number;
  targetWeight: number;
  age: number;
  goal: Goal[];
  proteinTarget: { min: number; max: number };
  calorieTarget: { min: number; max: number };
  mealTimes?: Record<string, string>;
  mealSections?: MealSectionConfig[];
  isOnboardingComplete: boolean;
}
