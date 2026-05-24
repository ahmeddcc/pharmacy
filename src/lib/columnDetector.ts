export const REQUIRED_COLUMNS = ['DrugName', 'Quantity', 'CostPrice', 'SellPrice', 'Date'] as const;
export type RequiredColumn = typeof REQUIRED_COLUMNS[number];

const COLUMN_ALIASES: Record<RequiredColumn, string[]> = {
  DrugName: ['اسم الدواء', 'اسم المنتج', 'المنتج', 'الصنف', 'drug name', 'drugname', 'drug', 'medicine', 'item', 'product'],
  Quantity: ['الكمية', 'كمية', 'العدد', 'عدد', 'quantity', 'qty', 'count', 'amount'],
  CostPrice: ['سعر التكلفة', 'تكلفة', 'التكلفة', 'cost price', 'cost', 'costprice', 'buy price'],
  SellPrice: ['سعر البيع', 'السعر', 'سعر', 'sell price', 'sellprice', 'price', 'revenue'],
  Date: ['التاريخ', 'تاريخ', 'وقت', 'date', 'timestamp', 'created_at', 'createdat'],
};

/**
 * Normalizes a header string by lowercasing and removing special characters/extra spaces.
 */
const normalizeString = (str: string): string => {
  return String(str)
    .toLowerCase()
    .replace(/[_,-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Attempts to automatically map an array of raw headers to the required columns
 * based on exact aliases or similarity matching.
 * Returns a mapping dictionary (e.g., { 'DrugName': 'اسم المنتج', 'Quantity': 'الكمية' })
 */
export const detectColumns = (rawHeaders: string[]): Record<RequiredColumn, string | null> => {
  const mapping: Record<RequiredColumn, string | null> = {
    DrugName: null,
    Quantity: null,
    CostPrice: null,
    SellPrice: null,
    Date: null,
  };

  const normalizedHeaders = rawHeaders.map(h => ({ raw: h, norm: normalizeString(h) }));

  for (const requiredCol of REQUIRED_COLUMNS) {
    const aliases = COLUMN_ALIASES[requiredCol].map(normalizeString);
    
    // Find the first raw header whose normalized form exactly matches one of the aliases
    const match = normalizedHeaders.find(h => aliases.includes(h.norm));
    if (match) {
      mapping[requiredCol] = match.raw;
    } else {
       // Optional: Add simple similarity scoring here if exact match fails
       // For now, exact normalized match is robust enough for most cases
    }
  }

  return mapping;
};

/**
 * Checks if the current mapping covers all required columns
 */
export const isMappingComplete = (mapping: Record<string, string | null>): boolean => {
  return REQUIRED_COLUMNS.every(col => mapping[col] !== null && mapping[col] !== undefined);
};
