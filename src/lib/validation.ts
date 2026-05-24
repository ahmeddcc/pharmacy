import { RequiredColumn } from './columnDetector';

export interface ValidationError {
  row: number;
  column: string;
  type: 'MISSING' | 'INVALID_TYPE' | 'NEGATIVE_VALUE';
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  cleanData: any; // The normalized, validated object
}

/**
 * Validates a single row of mapped data
 */
export const validateRow = (
  row: any, 
  rowIndex: number, 
  mapping: Record<RequiredColumn, string>
): ValidationResult => {
  const errors: ValidationError[] = [];
  
  // Extract values using mapping
  const rawDate = row[mapping.Date];
  const rawDrugName = row[mapping.DrugName];
  const rawQuantity = row[mapping.Quantity];
  const rawCostPrice = row[mapping.CostPrice];
  const rawSellPrice = row[mapping.SellPrice];

  // 1. Validate DrugName
  const cleanDrugName = String(rawDrugName || '').trim();
  if (!cleanDrugName) {
    errors.push({
      row: rowIndex,
      column: mapping.DrugName,
      type: 'MISSING',
      message: 'Drug name is missing or empty'
    });
  }

  // 2. Validate Quantity
  let cleanQuantity = 0;
  if (rawQuantity === undefined || rawQuantity === null || rawQuantity === '') {
    errors.push({
      row: rowIndex,
      column: mapping.Quantity,
      type: 'MISSING',
      message: 'Quantity is missing'
    });
  } else {
    cleanQuantity = parseFloat(rawQuantity);
    if (isNaN(cleanQuantity)) {
      errors.push({
        row: rowIndex,
        column: mapping.Quantity,
        type: 'INVALID_TYPE',
        message: `Quantity "${rawQuantity}" is not a valid number`
      });
    } else if (cleanQuantity < 0) {
      errors.push({
        row: rowIndex,
        column: mapping.Quantity,
        type: 'NEGATIVE_VALUE',
        message: 'Quantity cannot be negative'
      });
    }
  }

  // 3. Validate CostPrice
  let cleanCostPrice = 0;
  if (rawCostPrice !== undefined && rawCostPrice !== null && rawCostPrice !== '') {
    cleanCostPrice = parseFloat(rawCostPrice);
    if (isNaN(cleanCostPrice)) {
      errors.push({
        row: rowIndex,
        column: mapping.CostPrice,
        type: 'INVALID_TYPE',
        message: `Cost Price "${rawCostPrice}" is not a valid number`
      });
    } else if (cleanCostPrice < 0) {
      errors.push({
        row: rowIndex,
        column: mapping.CostPrice,
        type: 'NEGATIVE_VALUE',
        message: 'Cost Price cannot be negative'
      });
    }
  } else {
     errors.push({
        row: rowIndex,
        column: mapping.CostPrice,
        type: 'MISSING',
        message: 'Cost Price is missing'
      });
  }

  // 4. Validate SellPrice
  let cleanSellPrice = 0;
  if (rawSellPrice !== undefined && rawSellPrice !== null && rawSellPrice !== '') {
    cleanSellPrice = parseFloat(rawSellPrice);
    if (isNaN(cleanSellPrice)) {
      errors.push({
        row: rowIndex,
        column: mapping.SellPrice,
        type: 'INVALID_TYPE',
        message: `Sell Price "${rawSellPrice}" is not a valid number`
      });
    } else if (cleanSellPrice < 0) {
      errors.push({
        row: rowIndex,
        column: mapping.SellPrice,
        type: 'NEGATIVE_VALUE',
        message: 'Sell Price cannot be negative'
      });
    }
  } else {
     errors.push({
        row: rowIndex,
        column: mapping.SellPrice,
        type: 'MISSING',
        message: 'Sell Price is missing'
      });
  }

  return {
    isValid: errors.length === 0,
    errors,
    cleanData: errors.length === 0 ? {
      Date: String(rawDate || '').trim(),
      DrugName: cleanDrugName,
      Quantity: cleanQuantity,
      CostPrice: cleanCostPrice,
      SellPrice: cleanSellPrice
    } : null
  };
};
