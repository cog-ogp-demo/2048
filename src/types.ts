export interface Item {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  isCustom: boolean;
}

export interface OrderSubmission {
  name: string;
  items: Item[];
  useOIF: boolean;
  timestamp: string;
}

export interface SheetsConfig {
  apiKey: string;
  spreadsheetId: string;
}
