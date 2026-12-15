import { useEffect, useState } from 'react';
import { getIncoming, getOutgoing } from '../api';
import AppLayout from '../components/AppLayout';

const ROLE_TEXT = {
  ROLE_SENDER: 'Отправитель документов',
  ROLE_RECIPIENT: 'Согласующий (проверяющий)',
};

const STATUS_TEXT = {
  DRAFT: 'Черновик',
  PENDING: 'На согласовании',
  REVISION: 'На доработке',
  APPROVED: 'Согласован',
  REJECTED: 'Отклонён',
};

const STATUS_CLASS = {
  DRAFT: 'tag',
  PENDING: 'tag tag--blue',
  REVISION: 'tag tag--amber',
  APPROVED: 'tag tag--green',
  REJECTED: 'tag tag--red',
};

function formatDate(date) {
  if (!date) {
    return '—';
  }
  return new Date(date).toLocaleDateString('ru-RU');
}

export default function ProfilePage({ user, onLogout, onNavigate, onOpenDocument = () => {} }) {
  const { token } = user;
  const [outgoing, setOutgoing] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [out, inc] = await Promise.all([getOutgoing(token), getIncoming(token)]);
        if (!cancelled) {
          setOutgoing(out);
          setIncoming(inc);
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

  const roleText = ROLE_TEXT[user.role] || user.role;
  const isRecipient = user.role === 'ROLE_RECIPIENT';
  const documents = isRecipient ? incoming : outgoing;
  const pending = documents.filter((doc) => doc.status === 'PENDING').length;
  const rejected = documents.filter((doc) => doc.status === 'REJECTED').length;
  const recent = documents.slice(0, 5);

  return (
    <AppLayout user={user} incomingCount={incoming.length} onNavigate={onNavigate}>
      <div className="topbar">
        <div>
          <h1>Личный кабинет</h1>
          <p className="sub">
            Добро пожаловать, {user.username}.{' '}
            {isRecipient
              ? 'Вот сводка по документам, отправленным вам.'
              : 'Вот сводка по вашим документам.'}
          </p>
        </div>
        {!isRecipient && (
          <div className="topbar__actions">
            <button className="btn btn--primary" type="button" onClick={() => onNavigate('upload')}>
              Загрузить документ
            </button>
          </div>
        )}
      </div>

      <div className="stack">
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="grid grid--3">
          <div className="stat">
            <div className="stat__label">Всего документов</div>
            <div className="stat__value">{documents.length}</div>
          </div>
          <div className="stat">
            <div className="stat__label">На согласовании</div>
            <div className="stat__value">
              {pending} <small>в ожидании</small>
            </div>
          </div>
          <div className="stat">
            <div className="stat__label">Отклонено</div>
            <div className="stat__value">{rejected}</div>
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2>Последние документы</h2>
          </div>

          {loading ? (
            <p className="hint">Загрузка...</p>
          ) : error ? (
            <p className="hint">Не удалось загрузить документы</p>
          ) : recent.length === 0 ? (
            <p className="hint">Документов пока нет</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Документ</th>
                    <th>{isRecipient ? 'Отправитель' : 'Получатель'}</th>
                    <th>Дата</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((doc) => (
                    <tr key={doc.id}>
                      <td className="doc-name">
                        <a
                          href={`#document-${doc.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            onOpenDocument(doc.id);
                          }}
                        >
                          {doc.fileName || doc.title}
                        </a>
                      </td>
                      <td>{isRecipient ? doc.senderUsername : doc.recipientUsername}</td>
                      <td>{formatDate(doc.createdAt)}</td>
                      <td>
                        <span className={STATUS_CLASS[doc.status] || 'tag'}>
                          {STATUS_TEXT[doc.status] || doc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2>Профиль</h2>
          </div>

          <div className="profile-head">
            <div className="avatar avatar--xl">
              {(user.username || '??').slice(0, 2).toUpperCase()}
            </div>

            <div className="profile-head__text">
              <h2>{user.username}</h2>
              <div className="role">{roleText}</div>
              <div className="profile-tags">
                <span className="tag tag--blue">Код: {user.userCode}</span>
              </div>
            </div>

            <div className="profile-head__actions">
              <button className="btn btn--ghost btn--sm" type="button" onClick={onLogout}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
