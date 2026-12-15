import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDocument } from '../api';
import UploadPage from './UploadPage';

vi.mock('../api', () => ({
  createDocument: vi.fn(),
}));

const user = { token: 'abc', username: 'alice', role: 'ROLE_SENDER', userCode: 123456789 };

describe('UploadPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает ошибки, если обязательные поля не заполнены', async () => {
    render(<UploadPage user={user} onNavigate={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Отправить на согласование' }));

    expect(await screen.findAllByText('Введите название документа')).toHaveLength(2);
    expect(screen.getByText('Код получателя должен состоять из 9 цифр')).toBeInTheDocument();
    expect(createDocument).not.toHaveBeenCalled();
  });

  it('отправляет документ и показывает сообщение об успехе', async () => {
    createDocument.mockResolvedValueOnce({
      id: 1,
      title: 'Договор',
      recipientUsername: 'bob',
      status: 'PENDING',
    });
    render(<UploadPage user={user} onNavigate={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Название документа'), {
      target: { value: 'Договор' },
    });
    fireEvent.change(screen.getByLabelText('Код получателя'), {
      target: { value: '123456789' },
    });
    fireEvent.change(screen.getByLabelText('Комментарий (необязательно)'), {
      target: { value: 'Прошу согласовать' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить на согласование' }));

    await waitFor(() => expect(createDocument).toHaveBeenCalledTimes(1));
    const [token, formData] = createDocument.mock.calls[0];
    expect(token).toBe('abc');
    expect(formData.get('title')).toBe('Договор');
    expect(formData.get('recipientCode')).toBe('123456789');
    expect(formData.get('description')).toBe('Прошу согласовать');
    expect(
      await screen.findByText('Документ «Договор» отправлен получателю bob')
    ).toBeInTheDocument();
  });

  it('показывает ошибку сервера', async () => {
    createDocument.mockRejectedValueOnce(new Error('Получатель с кодом 123456789 не найден'));
    render(<UploadPage user={user} onNavigate={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Название документа'), {
      target: { value: 'Договор' },
    });
    fireEvent.change(screen.getByLabelText('Код получателя'), {
      target: { value: '123456789' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить на согласование' }));

    expect(await screen.findByText('Получатель с кодом 123456789 не найден')).toBeInTheDocument();
  });
});
