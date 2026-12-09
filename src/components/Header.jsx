// Шапка приложения: логотип, название компании и блок пользователя.
function Header({
  companyName,
  user,
  canManageOrders,
  onGoCatalog,
  onGoOrders,
  onGoLogin,
  onLogout,
}) {
  const handleBrandKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onGoCatalog();
    }
  };

  return (
    <header className="app-header">
      <div
        className="brand"
        onClick={onGoCatalog}
        onKeyDown={handleBrandKeyDown}
        role="button"
        tabIndex={0}
        aria-label="Перейти в каталог"
      >
        <img src="/logo.png" alt="Логотип компании" />
        <div>
          <div className="brand-title">{companyName}</div>
          <div className="brand-subtitle">Система оформления заказов</div>
        </div>
      </div>

      <div className="header-actions">
        {canManageOrders ? (
          <button type="button" className="btn" onClick={onGoOrders}>
            Заказы
          </button>
        ) : null}

        {user ? (
          <>
            <div className="user-badge">
              <div className="user-fio">{user.full_name}</div>
              <div className="user-role">{user.role_name}</div>
            </div>
            <button type="button" className="btn" onClick={onLogout}>
              Выйти
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onGoLogin}>
            Войти
          </button>
        )}
      </div>
    </header>
  );
}

export default Header;
