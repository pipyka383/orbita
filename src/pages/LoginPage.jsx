// Экран авторизации: только логин, без пароля.
function LoginPage({ loginInput, users, onLoginInputChange, onSubmit, onBack }) {
  return (
    <div className="panel login-box">
      <div className="page-bar">
        <h1>Вход в систему</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="login-input" className="field-label">
          Логин пользователя
        </label>
        <input
          id="login-input"
          className="input"
          value={loginInput}
          onChange={(event) => onLoginInputChange(event.target.value)}
          placeholder="Например: client1, manager1, admin1"
          autoComplete="username"
          autoFocus
        />
        <button type="submit" className="btn btn-primary btn-block">
          Войти
        </button>
      </form>

      <p className="field-hint">
        Пароль не требуется. Доступные логины для проверки:
      </p>
      <div className="hint-logins">
        {users.map((user) => (
          <span key={user.id} className="login-chip">
            <strong>{user.login}</strong> — {user.role_name}
          </span>
        ))}
      </div>
    </div>
  );
}

export default LoginPage;
