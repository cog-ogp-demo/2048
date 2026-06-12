import type {
  ConnectionInfo,
  QueryResult,
  SchemaInfo,
  AiConfig,
} from "./types";

const DEMO_SCHEMA: SchemaInfo = {
  tables: [
    {
      name: "users",
      columns: [
        {
          name: "id",
          data_type: "INTEGER",
          nullable: false,
          primary_key: true,
        },
        {
          name: "name",
          data_type: "TEXT",
          nullable: false,
          primary_key: false,
        },
        {
          name: "email",
          data_type: "TEXT",
          nullable: false,
          primary_key: false,
        },
        {
          name: "created_at",
          data_type: "DATETIME",
          nullable: false,
          primary_key: false,
        },
        {
          name: "role",
          data_type: "TEXT",
          nullable: true,
          primary_key: false,
        },
      ],
      row_count: 5,
    },
    {
      name: "orders",
      columns: [
        {
          name: "id",
          data_type: "INTEGER",
          nullable: false,
          primary_key: true,
        },
        {
          name: "user_id",
          data_type: "INTEGER",
          nullable: false,
          primary_key: false,
        },
        {
          name: "product",
          data_type: "TEXT",
          nullable: false,
          primary_key: false,
        },
        {
          name: "amount",
          data_type: "REAL",
          nullable: false,
          primary_key: false,
        },
        {
          name: "status",
          data_type: "TEXT",
          nullable: false,
          primary_key: false,
        },
        {
          name: "ordered_at",
          data_type: "DATETIME",
          nullable: false,
          primary_key: false,
        },
      ],
      row_count: 8,
    },
    {
      name: "products",
      columns: [
        {
          name: "id",
          data_type: "INTEGER",
          nullable: false,
          primary_key: true,
        },
        {
          name: "name",
          data_type: "TEXT",
          nullable: false,
          primary_key: false,
        },
        {
          name: "price",
          data_type: "REAL",
          nullable: false,
          primary_key: false,
        },
        {
          name: "category",
          data_type: "TEXT",
          nullable: true,
          primary_key: false,
        },
        {
          name: "in_stock",
          data_type: "INTEGER",
          nullable: false,
          primary_key: false,
        },
      ],
      row_count: 6,
    },
  ],
};

const DEMO_DATA: Record<string, QueryResult> = {
  users: {
    columns: ["id", "name", "email", "created_at", "role"],
    rows: [
      [1, "Alice Chen", "alice@example.com", "2024-01-15 09:30:00", "admin"],
      [2, "Bob Smith", "bob@example.com", "2024-02-20 14:15:00", "user"],
      [
        3,
        "Carol Davis",
        "carol@example.com",
        "2024-03-10 11:45:00",
        "user",
      ],
      [
        4,
        "Dan Wilson",
        "dan@example.com",
        "2024-04-05 16:20:00",
        "moderator",
      ],
      [5, "Eve Taylor", "eve@example.com", "2024-05-12 08:00:00", "user"],
    ],
    row_count: 5,
    execution_time_ms: 2,
  },
  orders: {
    columns: ["id", "user_id", "product", "amount", "status", "ordered_at"],
    rows: [
      [1, 1, "Laptop Pro", 1299.99, "completed", "2024-03-01 10:00:00"],
      [2, 2, "Wireless Mouse", 49.99, "completed", "2024-03-05 14:30:00"],
      [3, 1, "USB-C Hub", 79.99, "shipped", "2024-03-10 09:15:00"],
      [4, 3, "Mechanical Keyboard", 159.99, "completed", "2024-03-12 11:00:00"],
      [5, 5, "Monitor 4K", 599.99, "processing", "2024-03-15 16:45:00"],
      [6, 2, "Webcam HD", 89.99, "completed", "2024-03-18 13:20:00"],
      [7, 4, "Desk Lamp", 39.99, "shipped", "2024-03-20 10:30:00"],
      [8, 1, "Headphones", 249.99, "processing", "2024-03-22 15:00:00"],
    ],
    row_count: 8,
    execution_time_ms: 3,
  },
  products: {
    columns: ["id", "name", "price", "category", "in_stock"],
    rows: [
      [1, "Laptop Pro", 1299.99, "Electronics", 15],
      [2, "Wireless Mouse", 49.99, "Peripherals", 150],
      [3, "USB-C Hub", 79.99, "Accessories", 80],
      [4, "Mechanical Keyboard", 159.99, "Peripherals", 45],
      [5, "Monitor 4K", 599.99, "Electronics", 20],
      [6, "Webcam HD", 89.99, "Peripherals", 60],
    ],
    row_count: 6,
    execution_time_ms: 1,
  },
};

let mockConnections: ConnectionInfo[] = [];
let mockAiConfig: AiConfig = {
  api_key: null,
  api_url: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  configured: false,
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockBackend = {
  async connectDatabase(): Promise<string> {
    await delay(300);
    const id = crypto.randomUUID();
    mockConnections.push({
      id,
      name: "Demo Database",
      database_type: "sqlite",
      details: "demo.db (in-memory)",
    });
    return id;
  },

  async disconnectDatabase(connectionId: string): Promise<void> {
    await delay(100);
    mockConnections = mockConnections.filter((c) => c.id !== connectionId);
  },

  async listConnections(): Promise<ConnectionInfo[]> {
    return mockConnections;
  },

  async executeQuery(_connectionId: string, sql: string): Promise<QueryResult> {
    await delay(150 + Math.random() * 200);
    const upper = sql.trim().toUpperCase();

    // Simple SQL parsing for demo
    for (const tableName of Object.keys(DEMO_DATA)) {
      if (upper.includes(tableName.toUpperCase())) {
        const data = DEMO_DATA[tableName];

        // Handle WHERE-like filtering for demo
        if (upper.includes("WHERE") || upper.includes("COUNT")) {
          if (upper.includes("COUNT")) {
            return {
              columns: ["count"],
              rows: [[data.row_count]],
              row_count: 1,
              execution_time_ms: Math.floor(Math.random() * 5) + 1,
            };
          }
        }

        // Handle LIMIT
        const limitMatch = upper.match(/LIMIT\s+(\d+)/);
        if (limitMatch) {
          const limit = parseInt(limitMatch[1]);
          return {
            ...data,
            rows: data.rows.slice(0, limit),
            row_count: Math.min(limit, data.row_count),
          };
        }

        return data;
      }
    }

    // Handle general queries
    if (
      upper.startsWith("CREATE") ||
      upper.startsWith("INSERT") ||
      upper.startsWith("UPDATE") ||
      upper.startsWith("DELETE")
    ) {
      return {
        columns: ["result"],
        rows: [["1 row(s) affected"]],
        row_count: 1,
        execution_time_ms: Math.floor(Math.random() * 10) + 1,
      };
    }

    throw new Error(
      "Table not found. Available tables: users, orders, products",
    );
  },

  async getSchema(): Promise<SchemaInfo> {
    await delay(100);
    return DEMO_SCHEMA;
  },

  async getTableData(
    connectionId: string,
    tableName: string,
  ): Promise<QueryResult> {
    return this.executeQuery(
      connectionId,
      `SELECT * FROM ${tableName} LIMIT 100`,
    );
  },

  async aiGenerateSql(prompt: string): Promise<string> {
    await delay(800 + Math.random() * 400);
    const lower = prompt.toLowerCase();

    if (lower.includes("user") && lower.includes("order")) {
      return "SELECT u.name, u.email, COUNT(o.id) AS order_count, SUM(o.amount) AS total_spent\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id\nGROUP BY u.id, u.name, u.email\nORDER BY total_spent DESC;";
    }
    if (lower.includes("revenue") || lower.includes("total")) {
      return "SELECT \n  strftime('%Y-%m', ordered_at) AS month,\n  COUNT(*) AS order_count,\n  SUM(amount) AS revenue\nFROM orders\nWHERE status = 'completed'\nGROUP BY month\nORDER BY month;";
    }
    if (lower.includes("product") && lower.includes("popular")) {
      return "SELECT p.name, p.category, COUNT(o.id) AS times_ordered\nFROM products p\nJOIN orders o ON p.name = o.product\nGROUP BY p.id\nORDER BY times_ordered DESC\nLIMIT 5;";
    }
    if (lower.includes("admin") || lower.includes("role")) {
      return "SELECT name, email, role, created_at\nFROM users\nWHERE role = 'admin'\nORDER BY created_at;";
    }

    return `SELECT * FROM users\nWHERE name LIKE '%${prompt.split(" ").pop()}%'\nLIMIT 10;`;
  },

  async aiExplainQuery(sql: string): Promise<string> {
    await delay(600);
    const upper = sql.toUpperCase();
    if (upper.includes("JOIN")) {
      return "This query joins multiple tables to combine related data. It selects columns from both tables where the join condition matches, giving you a unified view of the data.";
    }
    if (upper.includes("GROUP BY")) {
      return "This query groups rows that share common values in the specified columns, then applies aggregate functions (COUNT, SUM, AVG, etc.) to each group. The result is one row per unique group.";
    }
    if (upper.includes("WHERE")) {
      return "This query filters the table to return only rows matching the specified condition. Only records that satisfy the WHERE clause will appear in the results.";
    }
    return "This query retrieves data from the database. It selects the specified columns and returns matching rows.";
  },

  async configureAi(
    apiKey: string,
    apiUrl?: string,
    model?: string,
  ): Promise<void> {
    await delay(100);
    mockAiConfig = {
      api_key: apiKey.substring(0, 4) + "..." + apiKey.slice(-4),
      api_url: apiUrl ?? mockAiConfig.api_url,
      model: model ?? mockAiConfig.model,
      configured: true,
    };
  },

  async getAiConfig(): Promise<AiConfig> {
    return mockAiConfig;
  },
};
