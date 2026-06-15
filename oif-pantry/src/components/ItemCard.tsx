import type { Item } from "../types";

interface ItemCardProps {
  item: Item;
  selected: boolean;
  onToggle: (item: Item) => void;
}

export function ItemCard({ item, selected, onToggle }: ItemCardProps) {
  return (
    <button
      type="button"
      className={`item-card ${selected ? "selected" : ""}`}
      onClick={() => onToggle(item)}
      aria-pressed={selected}
    >
      <div className="item-image">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} loading="lazy" />
        ) : (
          <div className="item-placeholder">
            <span>🛒</span>
          </div>
        )}
      </div>
      <div className="item-info">
        <h3 className="item-name">{item.name}</h3>
        <p className="item-price">${item.price.toFixed(2)}</p>
      </div>
      {selected && <div className="item-check">✓</div>}
      {item.isCustom && <span className="item-badge">Custom</span>}
    </button>
  );
}
