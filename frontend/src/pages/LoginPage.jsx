import { useState } from 'react';
import { login } from '../api';
import AuthLayout from '../components/AuthLayout';
import Logo from '../components/Logo';

export default function LoginPage({ onSuccess, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});

    const errors = {};
    if (!username.trim()) {
      errors.username = 'Введите имя пользователя';
    }
    if (!password) {
      errors.password = 'Введите пароль';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setLoading(true);
    try {
      const data = await login({ username: username.trim(), password });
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
      title="Электронный документооборот нового поколения"
      text="Загружайте, согласовывайте и храните документы в одном защищённом пространстве."
      features={[
        { dot: '✓', text: 'Мгновенная отправка и согласование' },
        { dot: '✓', text: 'Прозрачные статусы и история решений' },
        { dot: '✓', text: 'Безопасное хранение и шифрование' },
      ]}
    >
      <form className="card" onSubmit={handleSubmit} noValidate>
        <Logo inline />

        <h2>С возвращением</h2>
        <p className="sub">Войдите, чтобы продолжить работу с документами</p>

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
          <label htmlFor="password">Пароль</label>
          <input
            className={fieldErrors.password ? 'input input--error' : 'input'}
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
        </div>

        <button className="btn btn--primary btn--block" type="submit" disabled={loading}>
          {loading ? 'Входим...' : 'Войти'}
        </button>

        <div className="divider">или</div>

        <p className="switch">
          Нет аккаунта?{' '}
          <a
            href="#register"
            onClick={(event) => {
              event.preventDefault();
              onSwitch();
            }}
          >
            Создать аккаунт
          </a>
        </p>
      </form>
    </AuthLayout>
  );
}
