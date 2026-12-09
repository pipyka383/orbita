// Чистые функции расчётов каталога: остатки, метки, скидка 25%.
// Не зависят от React и localStorage, поэтому легко тестируются отдельно.

export function formatPrice(value) {
  return `${Number(value).toLocaleString("ru-RU")} ₽`;
}

export function formatDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString("ru-RU");
}

export function getTotalStock(product) {
  return product.variants.reduce((sum, variant) => sum + variant.quantity, 0);
}

// Проверяет, есть ли заказы товара за предыдущий календарный месяц.
// new Date(year, month - 1, 1) корректно обрабатывает переход через январь.
export function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const previousMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const targetYear = previousMonthDate.getFullYear();
  const targetMonth = previousMonthDate.getMonth();

  return orders.some((order) => {
    const orderDate = new Date(`${order.order_date}T00:00:00`);
    if (Number.isNaN(orderDate.getTime())) {
      return false;
    }
    const samePreviousMonth =
      orderDate.getFullYear() === targetYear &&
      orderDate.getMonth() === targetMonth;
    if (!samePreviousMonth) {
      return false;
    }
    return order.items.some((item) => item.product_id === productId);
  });
}

// Обогащает товар из mockData.json расчётными полями для интерфейса.
export function enrichProduct(product, categories, orders, today = new Date()) {
  const category = categories.find((item) => item.id === product.category_id);
  const totalStock = getTotalStock(product);
  const hasPreviousOrders = hasOrdersInPreviousMonth(product.id, orders, today);
  const discountPercent = hasPreviousOrders ? 0 : 25;
  const basePrice = product.base_price ?? product.price ?? 0;
  const discountedPrice = Math.round(basePrice * (1 - discountPercent / 100));

  return {
    ...product,
    categoryName: product.category_name || (category ? category.name : "Без категории"),
    basePrice,
    totalStock,
    stockLabel: totalStock > 5 ? "много" : "мало",
    isLowStock: totalStock <= 3,
    discountPercent,
    discountedPrice,
  };
}
