const ICONS = {
  error: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M9 9l6 6M15 9l-6 6" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3l9 17H3L12 3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12 9v5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="17" r="1" fill="currentColor" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 11v6" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" />
    </svg>
  ),
};

// Баннер уведомлений трёх типов: ошибка, предупреждение, информация.
function Notification({ notice, onClose }) {
  if (!notice) {
    return null;
  }

  const icon = ICONS[notice.type] || ICONS.info;

  return (
    <div className={`notice notice-${notice.type}`} role="alert">
      <div className="notice-body">
        <span className="notice-icon">{icon}</span>
        <div>
          <strong className="notice-title">{notice.title}</strong>
          <span>{notice.message}</span>
        </div>
      </div>
      <button type="button" className="btn btn-sm" onClick={onClose}>
        Закрыть
      </button>
    </div>
  );
}

export default Notification;
