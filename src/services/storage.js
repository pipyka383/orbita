// Единые функции для работы с localStorage.
// В следующей работе этот слой можно заменить на запросы к Django API.

export function loadFromStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Хранилище может быть недоступно (приватный режим, переполнение).
    // Приложение продолжает работать с данными в состоянии React.
  }
}
