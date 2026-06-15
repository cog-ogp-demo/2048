import { useState } from "react";
import type { Item } from "../types";

interface AddItemFormProps {
  onAdd: (item: Item) => void;
  onCancel: () => void;
}

export function AddItemForm({ onAdd, onCancel }: AddItemFormProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price.trim()) return;

    const item: Item = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      price: parseFloat(price),
      imageUrl: imageUrl.trim(),
      isCustom: true,
    };
    onAdd(item);
  }

  return (
    <form className="add-item-form" onSubmit={handleSubmit}>
      <h3>Add a Custom Item</h3>
      <div className="form-field">
        <label htmlFor="item-name">Item Name *</label>
        <input
          id="item-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Organic Almonds"
          required
        />
      </div>
      <div className="form-field">
        <label htmlFor="item-price">Price ($) *</label>
        <input
          id="item-price"
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="e.g. 12.50"
          required
        />
      </div>
      <div className="form-field">
        <label htmlFor="item-image">Image URL (optional)</label>
        <input
          id="item-image"
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://example.com/image.jpg"
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          Add Item
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
