import { useEffect, useState } from "react";
import rawMockData from "./data/mockData.json";
import Header from "./components/Header.jsx";
import Notification from "./components/Notification.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import { loadFromStorage, saveToStorage } from "./services/storage.js";
import { enrichProduct } from "./utils/catalogLogic.js";

// Выберите ваш вариант: "variantA" (обувь) или "variantB" (спортинвентарь)
const ACTIVE_VARIANT = "variantA";
const STORAGE_KEY = `pr_de_state_${ACTIVE_VARIANT}_v2`;

const initialDataset = rawMockData[ACTIVE_VARIANT];
const COMPANY_NAME = initialDataset.companyName;

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — Каталог товаров`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Вход в систему`,
  orders: `${COMPANY_NAME} — Управление заказами`,
};

function loadInitialState() {
  const saved = loadFromStorage(STORAGE_KEY, null);

  if (saved && Array.isArray(saved.products) && Array.isArray(saved.orders)) {
    return saved;
  }

  return {
    products: initialDataset.products,
    orders: initialDataset.orders,
  };
}

// Иммутабельно меняет остатки вариантов: direction = -1 (списание),
// direction = 1 (возврат). Исходные массивы не мутируются.
function changeStock(products, items, direction) {
  return products.map((product) => {
    const relatedItems = items.filter(
      (item) => item.product_id === product.id
    );

    if (relatedItems.length === 0) {
      return product;
    }

    return {
      ...product,
      variants: product.variants.map((variant) => {
        const relatedItem = relatedItems.find(
          (item) => item.variant_id === variant.id
        );

        if (!relatedItem) {
          return variant;
        }

        return {
          ...variant,
          quantity: Math.max(
            0,
            variant.quantity + direction * relatedItem.quantity
          ),
        };
      }),
    };
  });
}

export default function App() {
  const [initialState] = useState(loadInitialState);

  // Основные данные приложения (синхронизируются с localStorage)
  const [products, setProducts] = useState(initialState.products);
  const [orders, setOrders] = useState(initialState.orders);
  const users = initialDataset.users;
  const categories = initialDataset.categories;

  // Текущий авторизованный пользователь (null = Гость)
  const [user, setUser] = useState(null);
  const [loginInput, setLoginInput] = useState("");

  // Многоэкранная навигация: "catalog" | "detail" | "login" | "orders"
  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  // Фильтры каталога (доступны авторизованному пользователю)
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [sortBy, setSortBy] = useState("");

  // Черновик текущего заказа и клиент, на которого он оформляется
  const [draftItems, setDraftItems] = useState([]);
  const [targetClient, setTargetClient] = useState(null);

  // Единое уведомление (type: "info" | "warning" | "error")
  const [notice, setNotice] = useState(null);

  // 1. Динамический заголовок вкладки браузера
  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  // 2. Сохранение товаров и заказов в localStorage при любых изменениях
  useEffect(() => {
    saveToStorage(STORAGE_KEY, { products, orders });
  }, [products, orders]);

  // Навигация между экранами с запоминанием предыдущего экрана
  const navigateTo = (nextScreen) => {
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    if (screen === "detail") {
      const targetScreen =
        prevScreen && prevScreen !== "detail" ? prevScreen : "catalog";
      setScreen(targetScreen);
      return;
    }

    setScreen("catalog");
  };

  // Авторизация только по логину (без пароля)
  const handleLogin = (event) => {
    event.preventDefault();
    const cleanedLogin = loginInput.trim();

    if (!cleanedLogin) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Введите логин пользователя.",
      });
      return;
    }

    const foundUser = users.find((item) => item.login === cleanedLogin);

    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: `Пользователь с логином «${cleanedLogin}» не найден. Проверьте написание или выберите логин из подсказки.`,
      });
      return;
    }

    setUser(foundUser);
    setTargetClient(foundUser);
    setLoginInput("");
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Вход выполнен",
      message: `Добро пожаловать, ${foundUser.full_name} (${foundUser.role_name}).`,
    });
  };

  // Выход из аккаунта и сброс фильтров и черновика
  const handleLogout = () => {
    setUser(null);
    setTargetClient(null);
    setDraftItems([]);
    setSearch("");
    setCategoryId("all");
    setSortBy("");
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Выход выполнен",
      message: "Вы работаете в гостевом режиме.",
    });
  };

  const handleOpenProduct = (productId) => {
    setSelectedProductId(productId);
    navigateTo("detail");
  };

  const handleSelectClient = (client) => {
    setTargetClient(client);
  };

  // Добавление позиции в черновик заказа с объединением одинаковых вариантов
  const handleAddDraftItem = (product, variant, quantity) => {
    const freshProduct = products.find((item) => item.id === product.id);
    const freshVariant = freshProduct
      ? freshProduct.variants.find((item) => item.id === variant.id)
      : null;

    if (!freshProduct || !freshVariant) {
      setNotice({
        type: "error",
        title: "Товар не найден",
        message: "Не удалось добавить позицию: товар отсутствует в каталоге.",
      });
      return;
    }

    if (freshVariant.quantity < 1) {
      setNotice({
        type: "warning",
        title: "Нет в наличии",
        message: `Вариант «${freshVariant.size}» закончился на складе.`,
      });
      return;
    }

    const enriched = enrichProduct(freshProduct, categories, orders);

    setDraftItems((prevItems) => {
      const existingItem = prevItems.find(
        (item) => item.variant_id === freshVariant.id
      );

      if (existingItem) {
        return prevItems.map((item) => {
          if (item.variant_id !== freshVariant.id) {
            return item;
          }
          return {
            ...item,
            quantity: Math.min(
              item.quantity + quantity,
              freshVariant.quantity
            ),
          };
        });
      }

      return [
        ...prevItems,
        {
          product_id: freshProduct.id,
          variant_id: freshVariant.id,
          product_name: freshProduct.name,
          manufacturer_name: freshProduct.manufacturer_name,
          size: freshVariant.size,
          quantity,
          unit_price: enriched.discountedPrice,
        },
      ];
    });

    setNotice({
      type: "info",
      title: "Позиция добавлена",
      message: `«${freshProduct.name}», параметр ${freshVariant.size}, ${quantity} шт.`,
    });
  };

  const handleRemoveDraftItem = (variantId) => {
    setDraftItems((prevItems) =>
      prevItems.filter((item) => item.variant_id !== variantId)
    );
  };

  const handleClearDraft = () => {
    setDraftItems([]);
  };

  // Подтверждение заказа: проверка остатков, списание, сохранение заказа
  const handleConfirmOrder = () => {
    const orderOwner = targetClient || user;

    if (!orderOwner || draftItems.length === 0) {
      return;
    }

    for (const item of draftItems) {
      const product = products.find((entry) => entry.id === item.product_id);
      const variant = product
        ? product.variants.find((entry) => entry.id === item.variant_id)
        : null;

      if (!variant || variant.quantity < item.quantity) {
        setNotice({
          type: "error",
          title: "Недостаточно товара",
          message: `Для позиции «${item.product_name}» (${item.size}) доступно меньше ${item.quantity} шт. Уменьшите количество или удалите позицию.`,
        });
        return;
      }
    }

    const nextOrderId =
      orders.length > 0
        ? Math.max(...orders.map((order) => order.id)) + 1
        : 1;

    const newOrder = {
      id: nextOrderId,
      user_id: orderOwner.id,
      client_full_name: orderOwner.full_name,
      order_date: new Date().toISOString().slice(0, 10),
      items: draftItems.map((item, index) => ({
        id: Date.now() + index,
        variant_id: item.variant_id,
        product_id: item.product_id,
        product_name: item.product_name,
        manufacturer_name: item.manufacturer_name,
        size: item.size,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
    };

    // Иммутабельное списание остатков по заказанным вариантам
    setProducts((prevProducts) =>
      changeStock(prevProducts, draftItems, -1)
    );
    setOrders((prevOrders) => [newOrder, ...prevOrders]);
    setDraftItems([]);
    setTargetClient(orderOwner);

    // При оформлении из каталога возвращаемся в каталог,
    // а на экране заказов остаёмся, чтобы сразу увидеть новый заказ.
    if (screen !== "orders") {
      setScreen("catalog");
    }

    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: `Заказ №${newOrder.id} на сумму ${newOrder.items
        .reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
        .toLocaleString("ru-RU")} ₽ успешно сохранён.`,
    });
  };

  const handleCancelOrder = () => {
    setDraftItems([]);
    setTargetClient(user);
    setScreen("catalog");
    setNotice({
      type: "info",
      title: "Заказ отменён",
      message: "Черновик заказа очищен, остатки не изменились.",
    });
  };

  const handleDeleteOrder = (orderId) => {
    const order = orders.find((item) => item.id === orderId);

    if (!order) {
      return;
    }

    // Возвращаем в каталог количество из всех позиций удаляемого заказа
    setProducts((prevProducts) => changeStock(prevProducts, order.items, 1));
    setOrders((prevOrders) =>
      prevOrders.filter((item) => item.id !== orderId)
    );
    setNotice({
      type: "info",
      title: "Заказ удалён",
      message: `Заказ №${orderId} удалён, остатки возвращены в каталог.`,
    });
  };

  const handleDeleteOrderItem = (orderId, itemId) => {
    const order = orders.find((item) => item.id === orderId);
    const orderItem = order
      ? order.items.find((item) => item.id === itemId)
      : null;

    if (!order || !orderItem) {
      return;
    }

    setProducts((prevProducts) =>
      changeStock(prevProducts, [orderItem], 1)
    );

    const nextItems = order.items.filter((item) => item.id !== itemId);

    if (nextItems.length === 0) {
      setOrders((prevOrders) =>
        prevOrders.filter((item) => item.id !== orderId)
      );
      setNotice({
        type: "info",
        title: "Заказ удалён",
        message: `Из заказа №${orderId} удалена последняя позиция, поэтому заказ удалён целиком. Остатки возвращены в каталог.`,
      });
      return;
    }

    setOrders((prevOrders) =>
      prevOrders.map((item) => {
        if (item.id !== orderId) {
          return item;
        }
        return { ...item, items: nextItems };
      })
    );
    setNotice({
      type: "info",
      title: "Позиция удалена",
      message: `«${orderItem.product_name}» (${orderItem.size}) удалена из заказа №${orderId}. Количество возвращено в остатки.`,
    });
  };

  const handleUpdateOrderDate = (orderId, nextDate) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      setNotice({
        type: "warning",
        title: "Некорректная дата",
        message: "Выберите дату заказа в формате ГГГГ-ММ-ДД.",
      });
      return;
    }

    setOrders((prevOrders) =>
      prevOrders.map((item) => {
        if (item.id !== orderId) {
          return item;
        }
        return { ...item, order_date: nextDate };
      })
    );
    setNotice({
      type: "info",
      title: "Дата изменена",
      message: `Дата заказа №${orderId} обновлена.`,
    });
  };

  const canManageOrders =
    user !== null &&
    (user.role_code === "manager" || user.role_code === "admin");

  const selectedProduct =
    products.find((item) => item.id === selectedProductId) || null;
  const enrichedSelectedProduct = selectedProduct
    ? enrichProduct(selectedProduct, categories, orders)
    : null;

  return (
    <div>
      <Header
        companyName={COMPANY_NAME}
        user={user}
        canManageOrders={canManageOrders}
        onGoCatalog={() => navigateTo("catalog")}
        onGoOrders={() => navigateTo("orders")}
        onGoLogin={() => navigateTo("login")}
        onLogout={handleLogout}
      />

      <main className="container">
        <Notification notice={notice} onClose={() => setNotice(null)} />

        {/* Экран 1: Авторизация */}
        {screen === "login" && (
          <LoginPage
            loginInput={loginInput}
            users={users}
            onLoginInputChange={setLoginInput}
            onSubmit={handleLogin}
            onBack={handleBack}
          />
        )}

        {/* Экран 2: Главный каталог */}
        {screen === "catalog" && (
          <CatalogPage
            products={products}
            categories={categories}
            orders={orders}
            user={user}
            search={search}
            categoryId={categoryId}
            sortBy={sortBy}
            onSearchChange={setSearch}
            onCategoryChange={setCategoryId}
            onSortChange={setSortBy}
            onSelectProduct={handleOpenProduct}
          />
        )}

        {/* Экран 3: Карточка просмотра товара */}
        {screen === "detail" &&
          (enrichedSelectedProduct ? (
            <ProductDetailPage
              product={enrichedSelectedProduct}
              user={user}
              draftItems={draftItems}
              onBack={handleBack}
              onAddToDraft={handleAddDraftItem}
              onRemoveDraftItem={handleRemoveDraftItem}
              onConfirmOrder={handleConfirmOrder}
              onCancelOrder={handleCancelOrder}
            />
          ) : (
            <div className="panel empty-state">
              <strong>Товар не найден.</strong>
              <p>Вернитесь в каталог и выберите другую позицию.</p>
              <button type="button" className="btn" onClick={handleBack}>
                ← Назад в каталог
              </button>
            </div>
          ))}

        {/* Экран 4: Управление заказами (Менеджер / Администратор) */}
        {screen === "orders" && canManageOrders && (
          <OrdersPage
            orders={orders}
            products={products}
            users={users}
            categories={categories}
            user={user}
            draftItems={draftItems}
            targetClient={targetClient}
            onBack={handleBack}
            onSelectClient={handleSelectClient}
            onAddToDraft={handleAddDraftItem}
            onRemoveDraftItem={handleRemoveDraftItem}
            onConfirmOrder={handleConfirmOrder}
            onClearDraft={handleClearDraft}
            onDeleteOrder={handleDeleteOrder}
            onDeleteOrderItem={handleDeleteOrderItem}
            onUpdateOrderDate={handleUpdateOrderDate}
          />
        )}
      </main>
    </div>
  );
}
