import { useEffect, useState } from "react";
import {
  enrichProduct,
  formatDate,
  formatPrice,
} from "../utils/catalogLogic.js";

// Экран управления заказами. Добавление и удаление заказов доступно
// менеджеру и администратору, а правка даты и удаление позиций — только admin.
function OrdersPage({
  orders,
  products,
  users,
  categories,
  user,
  draftItems,
  targetClient,
  onBack,
  onSelectClient,
  onAddToDraft,
  onRemoveDraftItem,
  onConfirmOrder,
  onClearDraft,
  onDeleteOrder,
  onDeleteOrderItem,
  onUpdateOrderDate,
}) {
  const [productQuery, setProductQuery] = useState("");
  const [pickedProductId, setPickedProductId] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const isAdmin = user.role_code === "admin";
  const clients = users.filter((item) => item.role_code === "client");
  const selectedClientId = clients.some((item) => item.id === targetClient?.id)
    ? String(targetClient.id)
    : clients.length > 0
      ? String(clients[0].id)
      : "";

  // Новый заказ менеджера оформляется на клиента, а не на самого менеджера.
  useEffect(() => {
    const targetIsClient = clients.some((item) => item.id === targetClient?.id);
    if (!targetIsClient && clients.length > 0) {
      onSelectClient(clients[0]);
    }
  }, []);

  const enrichedProducts = products.map((product) =>
    enrichProduct(product, categories, orders)
  );

  const normalizedQuery = productQuery.trim().toLowerCase();
  const matchedProducts = enrichedProducts
    .filter((product) => {
      if (!normalizedQuery) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.manufacturer_name.toLowerCase().includes(normalizedQuery)
      );
    })
    .slice(0, 6);

  const pickedProduct =
    enrichedProducts.find((product) => product.id === pickedProductId) || null;

  const selectedVariant =
    pickedProduct?.variants.find((variant) => variant.id === selectedVariantId) ||
    null;

  const draftTotal = draftItems.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0
  );

  const handlePickProduct = (product) => {
    const firstAvailable = product.variants.find((variant) => variant.quantity > 0);
    setPickedProductId(product.id);
    setSelectedVariantId(firstAvailable ? firstAvailable.id : null);
    setQuantity("1");
    setFieldError("");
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

  const handleAddPosition = () => {
    if (!pickedProduct || !selectedVariant) {
      setFieldError("Выберите товар и доступный параметр.");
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

    onAddToDraft(pickedProduct, selectedVariant, nextQuantity);
    setQuantity("1");
    setFieldError("");
  };

  const handleConfirmDelete = () => {
    if (!pendingAction) {
      return;
    }

    if (pendingAction.type === "order") {
      onDeleteOrder(pendingAction.orderId);
    } else {
      onDeleteOrderItem(pendingAction.orderId, pendingAction.itemId);
    }

    setPendingAction(null);
  };

  const getOrderTotal = (order) =>
    order.items.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );

  return (
    <div>
      <div className="page-bar">
        <h1>Управление заказами</h1>
        <div className="page-bar-actions">
          <span className="muted">Роль: {user.role_name}</span>
          <button type="button" className="btn" onClick={onBack}>
            ← Назад
          </button>
        </div>
      </div>

      {pendingAction ? (
        <div className="notice notice-warning confirm-bar" role="alert">
          <div className="notice-body">
            <span className="notice-icon" aria-hidden="true">
              !
            </span>
            <div>
              <strong className="notice-title">Подтвердите удаление</strong>
              <span>
                {pendingAction.message} Операция необратима, а списанное
                количество будет возвращено в остатки каталога.
              </span>
            </div>
          </div>
          <div className="confirm-actions">
            <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
              Удалить
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setPendingAction(null)}
            >
              Отмена
            </button>
          </div>
        </div>
      ) : null}

      <section className="panel">
        <h2 className="section-title">Новый заказ</h2>

        <div className="order-create-grid">
          <div>
            <label htmlFor="order-client" className="field-label">
              Клиент
            </label>
            <select
              id="order-client"
              className="select"
              value={selectedClientId}
              onChange={(event) => {
                const nextClient = clients.find(
                  (item) => String(item.id) === event.target.value
                );
                if (nextClient) {
                  onSelectClient(nextClient);
                }
              }}
            >
              {clients.map((client) => (
                <option key={client.id} value={String(client.id)}>
                  {client.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="order-product-search" className="field-label">
              Поиск товара в каталоге
            </label>
            <input
              id="order-product-search"
              className="input"
              type="search"
              placeholder="Начните вводить наименование..."
              value={productQuery}
              onChange={(event) => setProductQuery(event.target.value)}
            />
          </div>
        </div>

        <div className="product-picker">
          {matchedProducts.map((product) => (
            <button
              key={product.id}
              type="button"
              className={
                product.id === pickedProductId
                  ? "picker-item active"
                  : "picker-item"
              }
              onClick={() => handlePickProduct(product)}
            >
              <span>
                {product.manufacturer_name} | {product.name}
              </span>
              <span className="muted">
                {formatPrice(product.discountedPrice)} · в наличии{" "}
                {product.totalStock} шт.
              </span>
            </button>
          ))}
          {matchedProducts.length === 0 ? (
            <p className="muted">Товары не найдены.</p>
          ) : null}
        </div>

        {pickedProduct ? (
          <div className="picker-form">
            <p className="field-label">Параметр для «{pickedProduct.name}»:</p>
            <div className="size-buttons">
              {pickedProduct.variants.map((variant) => (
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
                >
                  {variant.size} ({variant.quantity} шт.)
                </button>
              ))}
            </div>

            <div className="quantity-row">
              <input
                className={fieldError ? "input input-error" : "input"}
                inputMode="numeric"
                value={quantity}
                onChange={handleQuantityChange}
                aria-label="Количество"
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddPosition}
              >
                Добавить позицию
              </button>
            </div>
            {selectedVariant ? (
              <p className="field-hint">
                Доступно: {selectedVariant.quantity} шт.
              </p>
            ) : null}
            {fieldError ? <p className="field-error">{fieldError}</p> : null}
          </div>
        ) : null}

        {draftItems.length > 0 ? (
          <div className="draft-box">
            <h3>Черновик заказа</h3>
            <p className="muted">
              Клиент: {targetClient ? targetClient.full_name : "не выбран"}
            </p>
            <ul className="draft-list">
              {draftItems.map((item) => (
                <li key={item.variant_id} className="draft-item">
                  <div>
                    <strong>
                      {item.manufacturer_name} | {item.product_name}
                    </strong>
                    <div className="muted">
                      Параметр: {item.size} · {item.quantity} шт. ×{" "}
                      {formatPrice(item.unit_price)}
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
              Итого: <strong>{formatPrice(draftTotal)}</strong>
            </div>
            <div className="draft-actions">
              <button type="button" className="btn" onClick={onClearDraft}>
                Очистить черновик
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onConfirmOrder}
              >
                Оформить заказ
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section>
        <div className="page-bar">
          <h2>Список заказов</h2>
          <span className="muted">Всего заказов: {orders.length}</span>
        </div>

        {orders.length === 0 ? (
          <div className="panel empty-state">
            <strong>Заказов пока нет.</strong>
            <p>Создайте первый заказ через панель «Новый заказ».</p>
          </div>
        ) : (
          orders.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-head">
                <div>
                  <div className="order-title">Заказ №{order.id}</div>
                  <div className="muted">
                    Дата: {formatDate(order.order_date)} · Клиент:{" "}
                    {order.client_full_name} · Позиций: {order.items.length}
                  </div>
                </div>
                <div className="order-total">
                  {formatPrice(getOrderTotal(order))}
                </div>
              </div>

              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Модель</th>
                      <th>Параметр</th>
                      <th>Кол-во</th>
                      <th>Цена за ед.</th>
                      <th>Сумма</th>
                      {isAdmin ? <th>Действие</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          {item.manufacturer_name} | {item.product_name}
                        </td>
                        <td>{item.size}</td>
                        <td>{item.quantity}</td>
                        <td>{formatPrice(item.unit_price)}</td>
                        <td>{formatPrice(item.quantity * item.unit_price)}</td>
                        {isAdmin ? (
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                setPendingAction({
                                  type: "item",
                                  orderId: order.id,
                                  itemId: item.id,
                                  message: `Удалить позицию «${item.product_name}» (${item.size}) из заказа №${order.id}?`,
                                })
                              }
                            >
                              Удалить позицию
                            </button>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="order-actions">
                {isAdmin ? (
                  <label className="inline-field">
                    <span>Дата заказа:</span>
                    <input
                      type="date"
                      className="input date-input"
                      value={order.order_date}
                      onChange={(event) =>
                        onUpdateOrderDate(order.id, event.target.value)
                      }
                    />
                  </label>
                ) : null}

                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() =>
                    setPendingAction({
                      type: "order",
                      orderId: order.id,
                      message: `Удалить заказ №${order.id} целиком?`,
                    })
                  }
                >
                  Удалить заказ
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default OrdersPage;
