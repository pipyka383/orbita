import ProductCard from "../components/ProductCard.jsx";
import { enrichProduct } from "../utils/catalogLogic.js";

// Экран каталога: поиск, фильтр категорий и сортировка работают совместно.
function CatalogPage({
  products,
  categories,
  orders,
  user,
  search,
  categoryId,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onSelectProduct,
}) {
  const enrichedProducts = products.map((product) =>
    enrichProduct(product, categories, orders)
  );

  const normalizedQuery = search.trim().toLowerCase();

  const visibleProducts = enrichedProducts
    .filter((product) => {
      if (categoryId !== "all" && String(product.category_id) !== String(categoryId)) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.description.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((first, second) => {
      if (sortBy === "price_asc") {
        return first.discountedPrice - second.discountedPrice;
      }
      if (sortBy === "price_desc") {
        return second.discountedPrice - first.discountedPrice;
      }
      return 0;
    });

  return (
    <div>
      <div className="page-bar">
        <h1>Каталог товаров</h1>
        {user ? (
          <span className="muted">
            Товаров: {visibleProducts.length} из {products.length}
          </span>
        ) : (
          <span className="muted">Гостевой режим</span>
        )}
      </div>

      {user ? (
        <div className="filters-bar">
          <input
            className="input"
            type="search"
            placeholder="Поиск по названию и описанию..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Поиск по названию и описанию"
          />
          <select
            className="select"
            value={categoryId}
            onChange={(event) => onCategoryChange(event.target.value)}
            aria-label="Фильтр по категории"
          >
            <option value="all">Все категории</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value)}
            aria-label="Сортировка по цене"
          >
            <option value="">Сортировка по цене</option>
            <option value="price_asc">Цена: по возрастанию</option>
            <option value="price_desc">Цена: по убыванию</option>
          </select>
        </div>
      ) : (
        <div className="notice notice-info">
          <div className="notice-body">
            <span className="notice-icon" aria-hidden="true">
              i
            </span>
            <span>
              Каталог доступен без входа. Чтобы пользоваться поиском, фильтрами,
              сортировкой и оформлять заказы, войдите в систему.
            </span>
          </div>
        </div>
      )}

      {visibleProducts.length === 0 ? (
        <div className="panel empty-state">
          <strong>Ничего не найдено.</strong>
          <p>Измените поисковый запрос или выберите другую категорию.</p>
        </div>
      ) : (
        <div className="catalog-list">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={() => onSelectProduct(product.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default CatalogPage;
