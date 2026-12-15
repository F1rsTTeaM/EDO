import { afterEach, describe, expect, it, vi } from 'vitest';
import { login, register, reviewDocument } from './api';

function mockResponse(status, data) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('отправляет данные входа и возвращает ответ', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse(200, { token: 'abc', username: 'alice' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await login({ username: 'alice', password: 'secret123' });

    expect(result).toEqual({ token: 'abc', username: 'alice' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ username: 'alice', password: 'secret123' }),
      })
    );
  });

  it('показывает message из ответа сервера', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(mockResponse(401, { message: 'Неверное имя пользователя или пароль' }))
    );

    await expect(login({ username: 'alice', password: 'bad' })).rejects.toThrow(
      'Неверное имя пользователя или пароль'
    );
  });

  it('раскладывает ошибки валидации по полям', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockResponse(400, {
          username: 'Имя пользователя должно быть от 3 до 15 символов',
          email: 'Некорректный формат email',
        })
      )
    );

    await expect(
      register({ username: 'ab', email: 'bad', password: 'secret123', role: 'SENDER' })
    ).rejects.toMatchObject({
      message: 'Имя пользователя должно быть от 3 до 15 символов',
      fields: {
        username: 'Имя пользователя должно быть от 3 до 15 символов',
        email: 'Некорректный формат email',
      },
    });
  });

  it('сообщает, если сервер недоступен', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    await expect(login({ username: 'alice', password: 'secret123' })).rejects.toThrow(
      'Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.'
    );
  });

  it('отправляет решение по документу', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(200, { status: 'APPROVED' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await reviewDocument('abc', 5, 'APPROVE');

    expect(result).toEqual({ status: 'APPROVED' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/documents/5/review',
      expect.objectContaining({
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer abc',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'APPROVE' }),
      })
    );
  });
});
