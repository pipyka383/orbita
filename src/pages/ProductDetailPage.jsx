import { useEffect, useState } from "react";
import { formatPrice } from "../utils/catalogLogic.js";

// Экран карточки товара: выбор варианта, количества и черновик заказа.
function ProductDetailPage({
  product,
  user,
  draftItems,
  onBack,
  onAddToDraft,
  onRemoveDraftItem,
  onConfirmOrder,
  onCancelOrder,
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  useEffect(() => {
    const firstAvailable = product.variants.find((variant) => variant.quantity > 0);
    setSelectedVariantId(firstAvailable ? firstAvailable.id : null);
    setQuantity("1");
    setFieldError("");
  }, [product.id]);

  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) || null;

  const imageSrc = product.image_name
    ? `/images/${product.image_name}`
    : product.image || "/picture.png";

  const handleImageError = (event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/picture.png";
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;

    if (raw === "") {
      setQuantity("");
      setFieldError("");
      return;
    }

    if (!/^\d+$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    const nextValue = Number(raw);

    if (nextValue < 1) {
      setFieldError("Количество должно быть больше нуля.");
      return;
    }

    if (selectedVariant && nextValue > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      return;
    }

    setFieldError("");
    setQuantity(raw);
  };

  const handleAddToDraft = () => {
    if (!selectedVariant) {
      setFieldError("Выберите доступный вариант.");
      return;
    }

    const nextQuantity = Number(quantity);

    if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
      setFieldError("Введите целое положительное число.");
      return;
    }

    if (nextQuantity > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      return;
    }

    onAddToDraft(product, selectedVariant, nextQuantity);
    setQuantity("1");
    setFieldError("");
  };

  const draftTotal = draftItems.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );

  return (
    <div>
      <div className="page-bar">
        <h1>Карточка товара</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="panel">
        <div className="detail-grid">
          <div>
            <img
              className="detail-image"
              src={imageSrc}
              alt={product.name}
              onError={handleImageError}
            />
            <p className="field-hint">
              Остаток на складе: {product.totalStock} шт. ({product.stockLabel})
            </p>
          </div>

          <div>
            <h2 className="detail-title">
              {product.manufacturer_name} | {product.name}
            </h2>
            <p className="detail-description">{product.description}</p>

            <dl className="detail-specs">
              <div>
                <dt>Категория</dt>
                <dd>{product.categoryName}</dd>
              </div>
              <div>
                <dt>Состав</dt>
                <dd>{product.composition}</dd>
              </div>
              <div>
                <dt>Количество</dt>
                <dd>
                  {product.stockLabel} (всего {product.totalStock})
                </dd>
              </div>
            </dl>

            <div className="detail-price">
              {product.discountPercent > 0 ? (
                <>
                  <span className="price-old">{formatPrice(product.basePrice)}</span>
                  <span className="price-current">{formatPrice(product.discountedPrice)}</span>
                  <span className="discount-badge">
                    Скидка −{product.discountPercent}%
                  </span>
                </>
              ) : (
                <span className="price-current">{formatPrice(product.discountedPrice)}</span>
              )}
            </div>

            {user ? (
              <div className="order-form">
                <p className="field-label">Выберите параметр:</p>
                <div className="size-buttons">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className={
                        variant.id === selectedVariantId
                          ? "size-btn active"
                          : "size-btn"
                      }
                      disabled={variant.quantity === 0}
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setFieldError("");
                      }}
                      title={
                        variant.quantity === 0
                          ? "Нет в наличии"
                          : `В наличии: ${variant.quantity} шт.`
                      }
                    >
                      {variant.size} ({variant.quantity} шт.)
                    </button>
                  ))}
                </div>

                <label htmlFor="order-quantity" className="field-label">
                  Количество:
                </label>
                <div className="quantity-row">
                  <input
                    id="order-quantity"
                    className={fieldError ? "input input-error" : "input"}
                    inputMode="numeric"
                    value={quantity}
                    onChange={handleQuantityChange}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddToDraft}
                  >
                    Добавить в заказ
                  </button>
                </div>
                {selectedVariant ? (
                  <p className="field-hint">
                    Доступно для размера «{selectedVariant.size}»:{" "}
                    {selectedVariant.quantity} шт.
                  </p>
                ) : null}
                {fieldError ? <p className="field-error">{fieldError}</p> : null}
              </div>
            ) : (
              <div className="notice notice-info">
                <div className="notice-body">
                  <span className="notice-icon" aria-hidden="true">
                    i
                  </span>
                  <span>
                    Чтобы выбрать параметр, количество и оформить заказ, войдите
                    в систему по кнопке «Войти» в шапке.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {user ? (
        <div className="panel">
          <div className="page-bar">
            <h2>Черновик заказа</h2>
            <span className="muted">Позиций: {draftItems.length}</span>
          </div>

          {draftItems.length === 0 ? (
            <p className="muted">
              Добавьте хотя бы одну позицию, чтобы подтвердить заказ.
            </p>
          ) : (
            <>
              <ul className="draft-list">
                {draftItems.map((item) => (
                  <li key={item.variant_id} className="draft-item">
                    <div>
                      <strong>
                        {item.manufacturer_name} | {item.product_name}
                      </strong>
                      <div className="muted">
                        Параметр: {item.size} · Количество: {item.quantity} шт. ·{" "}
                        {formatPrice(item.unit_price)} за шт.
                      </div>
                    </div>
                    <div className="draft-item-actions">
                      <strong>{formatPrice(item.unit_price * item.quantity)}</strong>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onRemoveDraftItem(item.variant_id)}
                      >
                        Убрать
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="draft-total">
                Итого к оплате: <strong>{formatPrice(draftTotal)}</strong>
              </div>

              <div className="draft-actions">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={onCancelOrder}
                >
                  Отказаться от заказа
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onConfirmOrder}
                >
                  Подтвердить заказ
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default ProductDetailPage;
