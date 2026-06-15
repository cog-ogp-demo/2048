import { useCallback, useEffect, useState } from "react";
import { ItemCard } from "./components/ItemCard";
import { AddItemForm } from "./components/AddItemForm";
import { OrderForm } from "./components/OrderForm";
import { appendItem, appendOrder, fetchItems, isSheetsConfigured } from "./services/sheets";
import { DEFAULT_ITEMS } from "./config";
import type { Item } from "./types";
import "./App.css";

function App() {
  const [items, setItems] = useState<Item[]>(DEFAULT_ITEMS);
  const [selectedItems, setSelectedItems] = useState<Item[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isSheetsConfigured()) {
      fetchItems().then((sheetItems) => {
        if (sheetItems.length > 0) {
          setItems(sheetItems);
        }
      });
    }
  }, []);

  const toggleItem = useCallback((item: Item) => {
    setSelectedItems((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      if (exists) {
        return prev.filter((i) => i.id !== item.id);
      }
      return [...prev, item];
    });
  }, []);

  async function handleAddItem(item: Item) {
    setItems((prev) => [...prev, item]);
    setShowAddForm(false);

    if (isSheetsConfigured()) {
      await appendItem(item);
    }
  }

  async function handleSubmit(name: string, useOIF: boolean) {
    setSubmitting(true);
    setError(null);

    const order = {
      name,
      items: selectedItems,
      useOIF,
      timestamp: new Date().toISOString(),
    };

    if (isSheetsConfigured()) {
      const success = await appendOrder(order);
      if (!success) {
        setError("Failed to submit order. Please try again.");
        setSubmitting(false);
        return;
      }
    }

    setSubmitting(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="app">
        <div className="success-screen">
          <div className="success-icon">🎉</div>
          <h1>Interest Submitted!</h1>
          <p>
            Your selections have been recorded. You'll be tagged when it's time
            to use your OIF budget for these items.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSubmitted(false);
              setSelectedItems([]);
            }}
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🍿 OIF Pantry</h1>
        <p className="subtitle">
          Pick snacks &amp; drinks for the office pantry. Your OIF budget covers it!
        </p>
        {!isSheetsConfigured() && (
          <div className="config-notice">
            <p>
              <strong>Demo mode</strong> &mdash; No Google Sheets configured.
              Set <code>VITE_GOOGLE_SHEETS_API_KEY</code> and{" "}
              <code>VITE_GOOGLE_SHEETS_ID</code> environment variables to enable
              persistence.
            </p>
          </div>
        )}
      </header>

      <main>
        <section className="items-section">
          <div className="section-header">
            <h2>Available Items</h2>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? "Close" : "+ Add Item"}
            </button>
          </div>

          {showAddForm && (
            <AddItemForm
              onAdd={handleAddItem}
              onCancel={() => setShowAddForm(false)}
            />
          )}

          <div className="items-grid">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                selected={selectedItems.some((s) => s.id === item.id)}
                onToggle={toggleItem}
              />
            ))}
          </div>
        </section>

        <section className="order-section">
          {error && <div className="error-message">{error}</div>}
          <OrderForm
            selectedItems={selectedItems}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        </section>
      </main>

      <footer className="app-footer">
        <p>Office Improvement Fund &bull; $50/quarter per person</p>
      </footer>
    </div>
  );
}

export default App;
