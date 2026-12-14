import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { register } from '../api';
import RegisterPage from './RegisterPage';

vi.mock('../api', () => ({
  register: vi.fn(),
}));

function fillForm({
  username = 'alice',
  email = 'alice@example.com',
  role = 'SENDER',
  password = 'secret123',
  confirmPassword = 'secret123',
} = {}) {
  fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: username } });
  fireEvent.change(screen.getByLabelText('Электронная почта'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Роль в системе'), { target: { value: role } });
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Повторите пароль'), {
    target: { value: confirmPassword },
  });
  fireEvent.click(screen.getByRole('checkbox'));
}

describe('RegisterPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает ошибку, если пароли не совпадают', async () => {
    render(<RegisterPage onSuccess={vi.fn()} onSwitch={vi.fn()} />);

    fillForm({ confirmPassword: 'other123' });
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findAllByText('Пароли не совпадают')).toHaveLength(2);
    expect(register).not.toHaveBeenCalled();
  });

  it('показывает ошибки от сервера по полям', async () => {
    const error = new Error('Имя пользователя должно быть от 3 до 15 символов');
    error.fields = { username: 'Имя пользователя должно быть от 3 до 15 символов' };
    register.mockRejectedValueOnce(error);
    render(<RegisterPage onSuccess={vi.fn()} onSwitch={vi.fn()} />);

    fillForm();
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(
      await screen.findAllByText('Имя пользователя должно быть от 3 до 15 символов')
    ).toHaveLength(2);
  });

  it('отправляет роль и вызывает onSuccess', async () => {
    const onSuccess = vi.fn();
    const data = {
      token: 'abc',
      username: 'alice',
      role: 'ROLE_RECIPIENT',
      userCode: 123456789,
    };
    register.mockResolvedValueOnce(data);
    render(<RegisterPage onSuccess={onSuccess} onSwitch={vi.fn()} />);

    fillForm({ role: 'RECIPIENT' });
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        username: 'alice',
        email: 'alice@example.com',
        password: 'secret123',
        role: 'RECIPIENT',
      })
    );
    expect(onSuccess).toHaveBeenCalledWith(data);
  });
});
