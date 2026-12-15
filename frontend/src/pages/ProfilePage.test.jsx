import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getIncoming, getOutgoing } from '../api';
import ProfilePage from './ProfilePage';

vi.mock('../api', () => ({
  getOutgoing: vi.fn(),
  getIncoming: vi.fn(),
}));

const user = { token: 'abc', username: 'alice', role: 'ROLE_SENDER', userCode: 123456789 };

describe('ProfilePage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает пользователя, статистику и последние документы', async () => {
    getOutgoing.mockResolvedValueOnce([
      {
        id: 1,
        title: 'Договор',
        fileName: 'dogovor.pdf',
        recipientUsername: 'bob',
        status: 'PENDING',
        createdAt: '2026-12-14T10:00:00',
      },
      {
        id: 2,
        title: 'Акт',
        fileName: null,
        recipientUsername: 'bob',
        status: 'REJECTED',
        createdAt: '2026-12-13T10:00:00',
      },
    ]);
    getIncoming.mockResolvedValueOnce([]);

    render(<ProfilePage user={user} onLogout={vi.fn()} />);

    expect(await screen.findByText('dogovor.pdf')).toBeInTheDocument();
    expect(screen.getByText('Акт')).toBeInTheDocument();
    expect(screen.getAllByText('alice').length).toBeGreaterThan(0);
    expect(screen.getByText('Код: 123456789')).toBeInTheDocument();
    expect(screen.getAllByText('На согласовании').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Отклонён')).toBeInTheDocument();
    expect(screen.queryByText('Входящие')).not.toBeInTheDocument();
  });

  it('для согласующего показывает статистику по входящим документам', async () => {
    const recipient = {
      token: 'abc',
      username: 'bob',
      role: 'ROLE_RECIPIENT',
      userCode: 987654321,
    };
    getOutgoing.mockResolvedValueOnce([]);
    getIncoming.mockResolvedValueOnce([
      {
        id: 1,
        title: 'Договор',
        fileName: 'dogovor.pdf',
        senderUsername: 'alice',
        status: 'PENDING',
        createdAt: '2026-12-14T10:00:00',
      },
      {
        id: 2,
        title: 'Акт',
        fileName: null,
        senderUsername: 'carol',
        status: 'REJECTED',
        createdAt: '2026-12-13T10:00:00',
      },
    ]);

    render(<ProfilePage user={recipient} onLogout={vi.fn()} />);

    expect(await screen.findByText('dogovor.pdf')).toBeInTheDocument();
    expect(screen.getByText('Акт')).toBeInTheDocument();
    expect(screen.getByText('Отправитель')).toBeInTheDocument();
    expect(screen.getByText('alice')).toBeInTheDocument();
    expect(screen.getByText('Всего документов').parentElement).toHaveTextContent('2');
    expect(screen.getAllByText('На согласовании').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Отклонён')).toBeInTheDocument();
    expect(screen.queryByText('Загрузить документ')).not.toBeInTheDocument();
    expect(screen.getByText('Входящие')).toBeInTheDocument();
  });

  it('показывает ошибку, если документы не загрузились', async () => {
    getOutgoing.mockRejectedValueOnce(new Error('Сессия истекла. Войдите снова.'));
    getIncoming.mockResolvedValueOnce([]);

    render(<ProfilePage user={user} onLogout={vi.fn()} />);

    expect(await screen.findByText('Сессия истекла. Войдите снова.')).toBeInTheDocument();
    expect(screen.getByText('Не удалось загрузить документы')).toBeInTheDocument();
  });
});
