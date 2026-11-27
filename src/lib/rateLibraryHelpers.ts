import { RateLibraryItem, TakeoffCategory } from '../types/takeoff';

export interface CreateRateLibraryItemInput {
  category: TakeoffCategory;
  code: string;
  descriptionAr: string;
  descriptionEn?: string;
  unit: string;
  materialRate: number;
  laborRate: number;
  equipmentRate: number;
  existingCount: number;
}

export function clampNonNegativeRate(value: number): number {
  return Math.max(0, Number.isFinite(value) ? value : 0);
}

export function createCustomRateLibraryItem(
  input: CreateRateLibraryItemInput
): RateLibraryItem {
  const materialRate = clampNonNegativeRate(input.materialRate);
  const laborRate = clampNonNegativeRate(input.laborRate);
  const equipmentRate = clampNonNegativeRate(input.equipmentRate);
  return {
    id: `RL-CUSTOM-${Date.now()}`,
    category: input.category,
    code: (input.code || '').trim() || `CUST-${input.existingCount + 1}`,
    descriptionAr: input.descriptionAr.trim(),
    descriptionEn: (input.descriptionEn || input.descriptionAr).trim(),
    unit: input.unit,
    materialRate,
    laborRate,
    equipmentRate,
    totalUnitRate: materialRate + laborRate + equipmentRate,
  };
}

export function updateRateLibraryItemField(
  item: RateLibraryItem,
  field: 'materialRate' | 'laborRate' | 'equipmentRate',
  value: number
): RateLibraryItem {
  const safeVal = clampNonNegativeRate(value);
  const updated: RateLibraryItem = { ...item, [field]: safeVal };
  updated.totalUnitRate =
    clampNonNegativeRate(updated.materialRate) +
    clampNonNegativeRate(updated.laborRate) +
    clampNonNegativeRate(updated.equipmentRate || 0);
  return updated;
}
