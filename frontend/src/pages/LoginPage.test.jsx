import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { login } from '../api';
import LoginPage from './LoginPage';

vi.mock('../api', () => ({
  login: vi.fn(),
}));

describe('LoginPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает ошибки, если поля пустые', async () => {
    render(<LoginPage onSuccess={vi.fn()} onSwitch={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findAllByText('Введите имя пользователя')).toHaveLength(2);
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('показывает ошибку от сервера', async () => {
    login.mockRejectedValueOnce(new Error('Неверное имя пользователя или пароль'));
    render(<LoginPage onSuccess={vi.fn()} onSwitch={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: 'alice' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'bad-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Неверное имя пользователя или пароль')).toBeInTheDocument();
  });

  it('вызывает onSuccess при успешном входе', async () => {
    const onSuccess = vi.fn();
    const data = { token: 'abc', username: 'alice', role: 'ROLE_SENDER', userCode: 123456789 };
    login.mockResolvedValueOnce(data);
    render(<LoginPage onSuccess={onSuccess} onSwitch={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: ' alice ' } });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(data));
    expect(login).toHaveBeenCalledWith({ username: 'alice', password: 'secret123' });
  });
});
