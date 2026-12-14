import { useState } from 'react';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const STORAGE_KEY = 'edo_user';

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadUser);
  const [page, setPage] = useState('login');

  function handleAuth(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setUser(data);
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setPage('login');
  }

  if (user) {
    const roleText =
      user.role === 'ROLE_RECIPIENT' ? 'Согласующий (проверяющий)' : 'Отправитель документов';

    return (
      <div className="auth auth--single">
        <div className="auth__panel">
          <div className="card">
            <h2>Вы вошли в аккаунт</h2>
            <p className="sub">Добро пожаловать, {user.username}!</p>

            <div className="field">
              <label>Роль</label>
              <div className="input">{roleText}</div>
            </div>

            <div className="field">
              <label>Ваш код пользователя</label>
              <div className="input">{user.userCode}</div>
            </div>

            <button className="btn btn--ghost btn--block" type="button" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'register') {
    return <RegisterPage onSuccess={handleAuth} onSwitch={() => setPage('login')} />;
  }

  return <LoginPage onSuccess={handleAuth} onSwitch={() => setPage('register')} />;
}
