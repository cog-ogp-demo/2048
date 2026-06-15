import { useState } from "react";
import type { Item } from "../types";

interface OrderFormProps {
  selectedItems: Item[];
  onSubmit: (name: string, useOIF: boolean) => void;
  submitting: boolean;
}

export function OrderForm({ selectedItems, onSubmit, submitting }: OrderFormProps) {
  const [name, setName] = useState("");
  const [useOIF, setUseOIF] = useState(true);

  const total = selectedItems.reduce((sum, item) => sum + item.price, 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || selectedItems.length === 0) return;
    onSubmit(name.trim(), useOIF);
  }

  return (
    <form className="order-form" onSubmit={handleSubmit}>
      <h2>Submit Your Interest</h2>

      <div className="order-summary">
        <h3>Selected Items ({selectedItems.length})</h3>
        {selectedItems.length === 0 ? (
          <p className="empty-hint">Select items above to get started</p>
        ) : (
          <>
            <ul className="selected-list">
              {selectedItems.map((item) => (
                <li key={item.id}>
                  <span>{item.name}</span>
                  <span className="price">${item.price.toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div className="order-total">
              <strong>Total:</strong>
              <strong>${total.toFixed(2)}</strong>
            </div>
          </>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="order-name">Your Name *</label>
        <input
          id="order-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          required
        />
      </div>

      <div className="form-field checkbox-field">
        <label>
          <input
            type="checkbox"
            checked={useOIF}
            onChange={(e) => setUseOIF(e.target.checked)}
          />
          <span>
            Use my OIF budget ($50/quarter) for this purchase
          </span>
        </label>
      </div>

      <button
        type="submit"
        className="btn btn-submit"
        disabled={selectedItems.length === 0 || !name.trim() || submitting}
      >
        {submitting ? "Submitting..." : "Submit Interest"}
      </button>
    </form>
  );
}
