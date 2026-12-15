import { useEffect, useState } from 'react';
import { getIncoming } from '../api';
import AppLayout from '../components/AppLayout';

const STATUS_TEXT = {
  DRAFT: 'Черновик',
  PENDING: 'Ожидает',
  REVISION: 'На доработке',
  APPROVED: 'Принят',
  REJECTED: 'Отклонён',
};

const STATUS_CLASS = {
  DRAFT: 'tag',
  PENDING: 'tag tag--amber',
  REVISION: 'tag tag--blue',
  APPROVED: 'tag tag--green',
  REJECTED: 'tag tag--red',
};

const FILTERS = [
  { key: 'all', label: 'Все' },
  { key: 'pending', label: 'Ожидают решения' },
  { key: 'approved', label: 'Принятые' },
  { key: 'rejected', label: 'Отклонённые' },
];

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(1).replace('.', ',') + ' КБ';
  }
  return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
}

function formatDateTime(date) {
  if (!date) {
    return '—';
  }
  return new Date(date).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function InboxPage({ user, onNavigate, onOpenDocument = () => {} }) {
  const { token } = user;
  const [docs, setDocs] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getIncoming(token);
        if (!cancelled) {
          setDocs(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const counts = {
    all: docs.length,
    pending: docs.filter((doc) => doc.status === 'PENDING').length,
    approved: docs.filter((doc) => doc.status === 'APPROVED').length,
    rejected: docs.filter((doc) => doc.status === 'REJECTED').length,
  };

  const filtered = docs.filter((doc) => {
    if (filter === 'pending' && doc.status !== 'PENDING') {
      return false;
    }
    if (filter === 'approved' && doc.status !== 'APPROVED') {
      return false;
    }
    if (filter === 'rejected' && doc.status !== 'REJECTED') {
      return false;
    }

    const text = search.trim().toLowerCase();
    if (!text) {
      return true;
    }
    return [doc.title, doc.fileName, doc.senderUsername].some((value) =>
      (value || '').toLowerCase().includes(text)
    );
  });

  return (
    <AppLayout user={user} incomingCount={docs.length} active="inbox" onNavigate={onNavigate}>
      <div className="topbar">
        <div>
          <h1>Входящие на согласование</h1>
          <p className="sub">Ожидают вашего решения: {counts.pending}</p>
        </div>
        <div className="topbar__actions">
          <div className="search">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              className="input"
              type="search"
              placeholder="Поиск по документам..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}

      <div className="filters">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={filter === item.key ? 'chip is-active' : 'chip'}
            onClick={() => setFilter(item.key)}
          >
            {item.label} <span className="count">{counts[item.key]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty">Загрузка...</div>
      ) : error ? (
        <div className="empty">
          <strong>Не удалось загрузить документы</strong>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty">
          <strong>{docs.length === 0 ? 'Документов пока нет' : 'Ничего не найдено'}</strong>
          {docs.length === 0
            ? 'Здесь появятся документы, которые вам отправят на согласование'
            : 'Попробуйте изменить поиск или фильтр'}
        </div>
      ) : (
        <div className="inbox-list">
          {filtered.map((doc) => (
            <a
              key={doc.id}
              href={`#document-${doc.id}`}
              className="inbox-item"
              title="Открыть документ"
              onClick={(event) => {
                event.preventDefault();
                onOpenDocument(doc.id);
              }}
            >
              <div className="inbox-item__icon">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                  <path d="M14 3v6h6" />
                </svg>
              </div>

              <div className="inbox-item__body">
                <div className="inbox-item__title">{doc.title}</div>
                <div className="inbox-item__meta">
                  <span>{doc.senderUsername}</span>
                  {doc.fileName && (
                    <>
                      <span className="sep"></span>
                      <span>{doc.fileName}</span>
                    </>
                  )}
                  {doc.fileSize !== null && doc.fileSize !== undefined && (
                    <>
                      <span className="sep"></span>
                      <span>{formatSize(doc.fileSize)}</span>
                    </>
                  )}
                  <span className="sep"></span>
                  <span>{formatDateTime(doc.createdAt)}</span>
                </div>
              </div>

              <div className="inbox-item__aside">
                <span className={STATUS_CLASS[doc.status] || 'tag'}>
                  {STATUS_TEXT[doc.status] || doc.status}
                </span>
                <svg
                  className="inbox-item__arrow"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>
            </a>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
