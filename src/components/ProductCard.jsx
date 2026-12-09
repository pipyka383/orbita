import { formatPrice } from "../utils/catalogLogic.js";

// Карточка каталога: фото, характеристики и цена со скидкой.
function ProductCard({ product, onSelect }) {
  const imageSrc = product.image_name
    ? `/images/${product.image_name}`
    : product.image || "/picture.png";
  const cardClass = product.isLowStock
    ? "product-card low-stock card-low-stock"
    : "product-card";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <article
      className={cardClass}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Открыть карточку товара ${product.name}`}
    >
      <img
        className="product-thumb"
        src={imageSrc}
        alt={product.name}
        onError={handleImageError}
      />
      <div className="product-info">
        <h3 className="product-title">
          {product.manufacturer_name} | {product.name}
        </h3>
        <p className="product-meta">Категория: {product.categoryName}</p>
        <p className="product-meta">
          Количество: {product.stockLabel} (всего {product.totalStock})
        </p>
        <p className="product-meta">Состав: {product.composition}</p>
      </div>
      <div className="product-price-col">
        {product.discountPercent > 0 ? (
          <span className="price-old">{formatPrice(product.basePrice)}</span>
        ) : null}
        <span className="price-current">{formatPrice(product.discountedPrice)}</span>
        {product.discountPercent > 0 ? (
          <span className="discount-badge">Скидка −{product.discountPercent}%</span>
        ) : (
          <span className="price-note">Без скидки</span>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
