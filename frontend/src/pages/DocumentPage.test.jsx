import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadDocument, getDocument, reviewDocument, updateDocument } from '../api';
import DocumentPage from './DocumentPage';

vi.mock('../api', () => ({
  getDocument: vi.fn(),
  downloadDocument: vi.fn(),
  reviewDocument: vi.fn(),
  updateDocument: vi.fn(),
}));

const user = { token: 'abc', username: 'bob', role: 'ROLE_RECIPIENT', userCode: 987654321 };

const doc = {
  id: 1,
  title: 'Договор',
  description: 'Прошу согласовать',
  status: 'PENDING',
  senderUsername: 'alice',
  recipientUsername: 'bob',
  fileName: null,
  fileSize: null,
  reviewComment: null,
  createdAt: '2026-12-14T10:00:00',
  updatedAt: '2026-12-14T10:00:00',
};

function renderPage() {
  render(<DocumentPage user={user} documentId={1} onNavigate={vi.fn()} />);
}

describe('DocumentPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('показывает документ и кнопки решения для получателя', async () => {
    getDocument.mockResolvedValueOnce(doc);
    renderPage();

    expect(await screen.findByText('Договор')).toBeInTheDocument();
    expect(screen.getByText('Прошу согласовать')).toBeInTheDocument();
    expect(screen.getByText('Ожидает решения')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Отклонить/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Принять/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отправить на исправление' })).toBeInTheDocument();
    expect(downloadDocument).not.toHaveBeenCalled();
  });

  it('не отправляет отказ без комментария', async () => {
    getDocument.mockResolvedValueOnce(doc);
    renderPage();
    await screen.findByText('Договор');

    fireEvent.click(screen.getByRole('button', { name: /Отклонить/ }));

    expect(
      await screen.findByText('Для отказа или отправки на исправление нужен комментарий')
    ).toBeInTheDocument();
    expect(reviewDocument).not.toHaveBeenCalled();
  });

  it('принимает документ', async () => {
    getDocument.mockResolvedValueOnce(doc);
    reviewDocument.mockResolvedValueOnce({ ...doc, status: 'APPROVED' });
    renderPage();
    await screen.findByText('Договор');

    fireEvent.click(screen.getByRole('button', { name: /Принять/ }));

    await waitFor(() =>
      expect(reviewDocument).toHaveBeenCalledWith('abc', 1, 'APPROVE', undefined)
    );
    expect(await screen.findByText('Решение сохранено')).toBeInTheDocument();
    expect(screen.getByText('Принят')).toBeInTheDocument();
    expect(screen.getByText('Решение уже вынесено: Принят')).toBeInTheDocument();
  });

  it('отклоняет документ с комментарием', async () => {
    getDocument.mockResolvedValueOnce(doc);
    reviewDocument.mockResolvedValueOnce({
      ...doc,
      status: 'REJECTED',
      reviewComment: 'Неверные реквизиты',
    });
    renderPage();
    await screen.findByText('Договор');

    fireEvent.change(screen.getByLabelText('Замечания (обязательны для отказа и исправления)'), {
      target: { value: 'Неверные реквизиты' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Отклонить/ }));

    await waitFor(() =>
      expect(reviewDocument).toHaveBeenCalledWith('abc', 1, 'REJECT', 'Неверные реквизиты')
    );
    expect(await screen.findByText('Комментарий к решению')).toBeInTheDocument();
    expect(screen.getByText('Неверные реквизиты')).toBeInTheDocument();
  });

  it('отправитель загружает исправленный файл после доработки', async () => {
    const sender = { token: 'abc', username: 'alice', role: 'ROLE_SENDER', userCode: 111222333 };
    const revisionDoc = {
      ...doc,
      status: 'REVISION',
      reviewComment: 'Нужны правки',
      senderUsername: 'alice',
      recipientUsername: 'bob',
      fileName: 'old.pdf',
      fileSize: 100,
    };
    const fixedDoc = {
      ...revisionDoc,
      status: 'PENDING',
      reviewComment: null,
      fileName: 'fixed.pdf',
    };
    getDocument.mockResolvedValueOnce(revisionDoc).mockResolvedValueOnce(fixedDoc);
    downloadDocument.mockResolvedValue(new Blob(['old']));
    updateDocument.mockResolvedValueOnce(fixedDoc);

    render(<DocumentPage user={sender} documentId={1} onNavigate={vi.fn()} active="profile" />);

    expect(await screen.findByText('Доработка документа')).toBeInTheDocument();
    expect(screen.getByText('Нужны правки')).toBeInTheDocument();

    const input = document.getElementById('fix-file');
    Object.defineProperty(input, 'files', {
      value: [new File(['fixed'], 'fixed.pdf', { type: 'application/pdf' })],
      configurable: true,
    });
    fireEvent.change(input);
    fireEvent.click(screen.getByRole('button', { name: 'Отправить на проверку' }));

    await waitFor(() => expect(updateDocument).toHaveBeenCalledTimes(1));
    const [token, id, formData] = updateDocument.mock.calls[0];
    expect(token).toBe('abc');
    expect(id).toBe(1);
    expect(formData.get('title')).toBe('Договор');
    expect(formData.get('file').name).toBe('fixed.pdf');
    expect(
      await screen.findByText('Документ отправлен на повторное согласование')
    ).toBeInTheDocument();
  });

  it('не отправляет исправление без нового файла', async () => {
    const sender = { token: 'abc', username: 'alice', role: 'ROLE_SENDER', userCode: 111222333 };
    getDocument.mockResolvedValueOnce({
      ...doc,
      status: 'REVISION',
      reviewComment: 'Нужны правки',
      senderUsername: 'alice',
      recipientUsername: 'bob',
      fileName: 'old.pdf',
      fileSize: 100,
    });
    downloadDocument.mockResolvedValueOnce(new Blob(['old']));

    render(<DocumentPage user={sender} documentId={1} onNavigate={vi.fn()} active="profile" />);
    await screen.findByText('Доработка документа');

    fireEvent.click(screen.getByRole('button', { name: 'Отправить на проверку' }));

    expect(await screen.findByText('Выберите исправленный файл')).toBeInTheDocument();
    expect(updateDocument).not.toHaveBeenCalled();
  });
});
