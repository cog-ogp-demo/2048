import type { Item, OrderSubmission } from "../types";
import { SHEETS_CONFIG } from "../config";

const SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

function sheetsUrl(range: string, action?: string): string {
  const { apiKey, spreadsheetId } = SHEETS_CONFIG;
  const base = `${SHEETS_API_BASE}/${spreadsheetId}`;
  if (action === "append") {
    return `${base}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS&key=${apiKey}`;
  }
  return `${base}/values/${encodeURIComponent(range)}?key=${apiKey}`;
}

export function isSheetsConfigured(): boolean {
  return Boolean(SHEETS_CONFIG.apiKey && SHEETS_CONFIG.spreadsheetId);
}

export async function fetchItems(): Promise<Item[]> {
  if (!isSheetsConfigured()) return [];

  try {
    const response = await fetch(sheetsUrl("Items!A2:E"));
    if (!response.ok) {
      console.error("Failed to fetch items from sheet:", response.statusText);
      return [];
    }
    const data = await response.json();
    const rows: string[][] = data.values || [];

    return rows.map((row) => ({
      id: row[0] || crypto.randomUUID(),
      name: row[1] || "Unknown Item",
      price: parseFloat(row[2]) || 0,
      imageUrl: row[3] || "",
      isCustom: row[4] === "TRUE",
    }));
  } catch (err) {
    console.error("Error fetching items:", err);
    return [];
  }
}

export async function appendItem(item: Item): Promise<boolean> {
  if (!isSheetsConfigured()) return false;

  try {
    const response = await fetch(sheetsUrl("Items!A:E", "append"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        values: [
          [item.id, item.name, item.price, item.imageUrl, String(item.isCustom).toUpperCase()],
        ],
      }),
    });
    return response.ok;
  } catch (err) {
    console.error("Error appending item:", err);
    return false;
  }
}

export async function appendOrder(order: OrderSubmission): Promise<boolean> {
  if (!isSheetsConfigured()) return false;

  try {
    const itemsSummary = order.items.map((i) => `${i.name} ($${i.price})`).join(", ");
    const response = await fetch(sheetsUrl("Orders!A:E", "append"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        values: [
          [
            order.timestamp,
            order.name,
            itemsSummary,
            order.items.reduce((sum, i) => sum + i.price, 0).toFixed(2),
            order.useOIF ? "YES" : "NO",
          ],
        ],
      }),
    });
    return response.ok;
  } catch (err) {
    console.error("Error appending order:", err);
    return false;
  }
}
