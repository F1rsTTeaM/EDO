import { useState } from 'react';
import { register } from '../api';
import AuthLayout from '../components/AuthLayout';
import Logo from '../components/Logo';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export default function RegisterPage({ onSuccess, onSwitch }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('SENDER');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const errors = {};
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedUsername) {
      errors.username = 'Введите имя пользователя';
    } else if (trimmedUsername.length < 3 || trimmedUsername.length > 15) {
      errors.username = 'Имя пользователя должно быть от 3 до 15 символов';
    }

    if (!trimmedEmail) {
      errors.email = 'Введите электронную почту';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Некорректный формат email';
    }

    if (!password) {
      errors.password = 'Введите пароль';
    } else if (password.length < 6 || password.length > 20) {
      errors.password = 'Пароль должен быть от 6 до 20 символов';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Повторите пароль';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Пароли не совпадают';
    }

    if (!agreed) {
      errors.agreed = 'Нужно согласиться с условиями';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setLoading(true);
    try {
      const data = await register({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
        role,
      });
      onSuccess(data);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Начните работать с документами за 2 минуты"
      text="Зарегистрируйтесь и получите доступ ко всем возможностям платформы."
      features={[
        { dot: '1', text: 'Создайте аккаунт' },
        { dot: '2', text: 'Загрузите первый документ' },
        { dot: '3', text: 'Отправьте на согласование' },
      ]}
    >
      <form className="card" onSubmit={handleSubmit} noValidate>
        <Logo inline />

        <h2>Создать аккаунт</h2>
        <p className="sub">Заполните данные, чтобы начать работу</p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="field">
          <label htmlFor="username">Имя пользователя</label>
          <input
            className={fieldErrors.username ? 'input input--error' : 'input'}
            id="username"
            type="text"
            placeholder="alice"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          {fieldErrors.username && <p className="field-error">{fieldErrors.username}</p>}
        </div>

        <div className="field">
          <label htmlFor="email">Электронная почта</label>
          <input
            className={fieldErrors.email ? 'input input--error' : 'input'}
            id="email"
            type="email"
            placeholder="you@company.ru"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="role">Роль в системе</label>
          <select
            className="input"
            id="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="SENDER">Отправитель документов</option>
            <option value="RECIPIENT">Согласующий (проверяющий)</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="password">Пароль</label>
          <input
            className={fieldErrors.password ? 'input input--error' : 'input'}
            id="password"
            type="password"
            placeholder="От 6 до 20 символов"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
        </div>

        <div className="field">
          <label htmlFor="confirmPassword">Повторите пароль</label>
          <input
            className={fieldErrors.confirmPassword ? 'input input--error' : 'input'}
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          {fieldErrors.confirmPassword && (
            <p className="field-error">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <div className="form-row">
          <label className="check">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />{' '}
            Согласен с <a href="#">условиями</a>
          </label>
        </div>
        {fieldErrors.agreed && <p className="field-error">{fieldErrors.agreed}</p>}

        <button className="btn btn--primary btn--block" type="submit" disabled={loading}>
          {loading ? 'Создаём аккаунт...' : 'Зарегистрироваться'}
        </button>

        <p className="switch">
          Уже есть аккаунт?{' '}
          <a
            href="#login"
            onClick={(event) => {
              event.preventDefault();
              onSwitch();
            }}
          >
            Войти
          </a>
        </p>
      </form>
    </AuthLayout>
  );
}
