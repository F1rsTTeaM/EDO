import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getIncoming } from '../api';
import InboxPage from './InboxPage';

vi.mock('../api', () => ({
  getIncoming: vi.fn(),
}));

const user = { token: 'abc', username: 'bob', role: 'ROLE_RECIPIENT', userCode: 987654321 };

const docs = [
  {
    id: 1,
    title: 'Договор',
    status: 'PENDING',
    senderUsername: 'alice',
    fileName: 'dogovor.pdf',
    fileSize: 1024,
    createdAt: '2026-12-14T10:00:00',
  },
  {
    id: 2,
    title: 'Счёт',
    status: 'APPROVED',
    senderUsername: 'carol',
    fileName: 'schet.pdf',
    fileSize: 2048,
    createdAt: '2026-12-13T10:00:00',
  },
  {
    id: 3,
    title: 'Акт',
    status: 'REJECTED',
    senderUsername: 'dave',
    fileName: null,
    fileSize: null,
    createdAt: '2026-12-12T10:00:00',
  },
];

describe('InboxPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает входящие документы и счётчики', async () => {
    getIncoming.mockResolvedValueOnce(docs);

    render(<InboxPage user={user} onNavigate={vi.fn()} />);

    expect(await screen.findByText('Договор')).toBeInTheDocument();
    expect(screen.getByText('Счёт')).toBeInTheDocument();
    expect(screen.getByText('Акт')).toBeInTheDocument();
    expect(screen.getByText('Ожидает')).toBeInTheDocument();
    expect(screen.getByText('Принят')).toBeInTheDocument();
    expect(screen.getByText('Отклонён')).toBeInTheDocument();
    expect(screen.getByText('Ожидают вашего решения: 1')).toBeInTheDocument();
  });

  it('фильтрует по статусу', async () => {
    getIncoming.mockResolvedValueOnce(docs);
    render(<InboxPage user={user} onNavigate={vi.fn()} />);
    await screen.findByText('Договор');

    fireEvent.click(screen.getByRole('button', { name: /Принятые/ }));

    expect(screen.getByText('Счёт')).toBeInTheDocument();
    expect(screen.queryByText('Договор')).not.toBeInTheDocument();
    expect(screen.queryByText('Акт')).not.toBeInTheDocument();
  });

  it('ищет по названию и показывает пустое состояние', async () => {
    getIncoming.mockResolvedValueOnce(docs);
    render(<InboxPage user={user} onNavigate={vi.fn()} />);
    await screen.findByText('Договор');

    const search = screen.getByPlaceholderText('Поиск по документам...');
    fireEvent.change(search, { target: { value: 'акт' } });

    expect(screen.getByText('Акт')).toBeInTheDocument();
    expect(screen.queryByText('Договор')).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'несуществующий' } });
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
  });

  it('показывает ошибку, если документы не загрузились', async () => {
    getIncoming.mockRejectedValueOnce(new Error('Сессия истекла. Войдите снова.'));

    render(<InboxPage user={user} onNavigate={vi.fn()} />);

    expect(await screen.findByText('Сессия истекла. Войдите снова.')).toBeInTheDocument();
    expect(screen.getByText('Не удалось загрузить документы')).toBeInTheDocument();
  });

  it('открывает документ по клику', async () => {
    const onOpenDocument = vi.fn();
    getIncoming.mockResolvedValueOnce(docs);

    render(<InboxPage user={user} onNavigate={vi.fn()} onOpenDocument={onOpenDocument} />);
    fireEvent.click(await screen.findByText('Договор'));

    expect(onOpenDocument).toHaveBeenCalledWith(1);
  });
});
