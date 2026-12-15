import { useEffect, useRef, useState } from 'react';
import { downloadDocument, getDocument, reviewDocument, updateDocument } from '../api';
import AppLayout from '../components/AppLayout';

const STATUS_TEXT = {
  DRAFT: 'Черновик',
  PENDING: 'Ожидает решения',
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

const COMMENT_CHIPS = ['Неверные реквизиты', 'Нужны правки', 'Отсутствует спецификация'];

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

function getResultNote(doc, isRecipient) {
  if (isRecipient) {
    return `Решение уже вынесено: ${STATUS_TEXT[doc.status] || doc.status}`;
  }
  if (doc.status === 'PENDING') {
    return 'Документ ожидает решения получателя';
  }
  if (doc.status === 'APPROVED') {
    return 'Документ согласован';
  }
  if (doc.status === 'REJECTED') {
    return 'Документ отклонён';
  }
  return 'Решение по документу принимает получатель';
}

export default function DocumentPage({ user, documentId, onNavigate, active = 'inbox' }) {
  const { token } = user;
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('');
  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newFile, setNewFile] = useState(null);
  const [isOver, setIsOver] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const fixInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';

    async function load() {
      try {
        const data = await getDocument(token, documentId);
        if (cancelled) {
          return;
        }
        setDoc(data);
        setNewTitle(data.title || '');
        setNewDescription(data.description || '');

        if (data.fileName) {
          try {
            const blob = await downloadDocument(token, documentId);
            if (!cancelled) {
              objectUrl = URL.createObjectURL(blob);
              setFileUrl(objectUrl);
              setFileType(blob.type || '');
            }
          } catch {
            // файл всё равно можно скачать
          }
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
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [token, documentId, reloadKey]);

  async function handleReview(action) {
    setActionError('');
    setActionSuccess('');

    if ((action === 'REJECT' || action === 'REQUEST_REVISION') && !comment.trim()) {
      setActionError('Для отказа или отправки на исправление нужен комментарий');
      return;
    }

    setSaving(true);
    try {
      const updated = await reviewDocument(token, doc.id, action, comment.trim() || undefined);
      setDoc(updated);
      setActionSuccess('Решение сохранено');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDownload() {
    setActionError('');
    try {
      const blob = await downloadDocument(token, doc.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.fileName || 'document';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err.message);
    }
  }

  function handleFixDrop(event) {
    event.preventDefault();
    setIsOver(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) {
      setNewFile(dropped);
    }
  }

  function removeNewFile() {
    setNewFile(null);
    if (fixInputRef.current) {
      fixInputRef.current.value = '';
    }
  }

  async function handleResubmit() {
    setActionError('');
    setActionSuccess('');

    if (!newTitle.trim()) {
      setActionError('Введите название документа');
      return;
    }
    if (!newFile) {
      setActionError('Выберите исправленный файл');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', newTitle.trim());
      if (newDescription.trim()) {
        formData.append('description', newDescription.trim());
      }
      formData.append('file', newFile);

      const updated = await updateDocument(token, doc.id, formData);
      setDoc(updated);
      removeNewFile();
      setActionSuccess('Документ отправлен на повторное согласование');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const fileName = doc && doc.fileName ? doc.fileName.toLowerCase() : '';
  const isPdf = fileType === 'application/pdf' || fileName.endsWith('.pdf');
  const isImage = fileType.startsWith('image/');
  const isRecipient = doc ? user.username === doc.recipientUsername : false;
  const canFix = doc && !isRecipient && (doc.status === 'REVISION' || doc.status === 'DRAFT');

  return (
    <AppLayout user={user} active={active} onNavigate={onNavigate}>
      {loading && (
        <div className="empty">
          <strong>Загрузка...</strong>
        </div>
      )}

      {error && (
        <div className="auth-error" role="alert">
          {error}{' '}
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            onClick={() => onNavigate('inbox')}
          >
            К входящим
          </button>
        </div>
      )}

      {doc && (
        <>
          <div className="topbar">
            <div>
              <h1>{doc.title}</h1>
              <p className="sub">
                Отправитель: {doc.senderUsername} · {formatDateTime(doc.createdAt)}
              </p>
            </div>
            <div className="topbar__actions">
              <span className={STATUS_CLASS[doc.status] || 'tag'}>
                {STATUS_TEXT[doc.status] || doc.status}
              </span>
            </div>
          </div>

          <div className="doc-layout">
            <div className="viewer">
              <div className="viewer__toolbar">
                <div>
                  <div style={{ fontWeight: 600 }}>{doc.fileName || 'Файл не прикреплён'}</div>
                  <div className="hint">
                    {doc.fileSize !== null && doc.fileSize !== undefined
                      ? formatSize(doc.fileSize)
                      : 'Нет файла'}
                  </div>
                </div>
                <div className="viewer__tools">
                  <button
                    className="tool"
                    type="button"
                    aria-label="Скачать"
                    title="Скачать"
                    disabled={!doc.fileName}
                    onClick={handleDownload}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </button>
                </div>
              </div>

              {doc.fileName ? (
                isPdf && fileUrl ? (
                  <iframe className="doc-preview" src={fileUrl} title={doc.fileName} />
                ) : isImage && fileUrl ? (
                  <img className="doc-preview-img" src={fileUrl} alt={doc.fileName} />
                ) : (
                  <div className="doc-placeholder">
                    <p>Предпросмотр этого файла недоступен</p>
                    <p className="hint">Скачайте файл, чтобы открыть его на компьютере</p>
                  </div>
                )
              ) : (
                <div className="doc-placeholder">
                  <p>К документу не прикреплён файл</p>
                </div>
              )}
            </div>

            <aside className="panel action-panel">
              <div className="panel__head">
                <h2>{canFix ? 'Доработка документа' : 'Решение по документу'}</h2>
              </div>

              {actionError && (
                <div className="auth-error" role="alert">
                  {actionError}
                </div>
              )}

              {actionSuccess && (
                <div className="doc-success" role="status">
                  {actionSuccess}
                </div>
              )}

              <div className="meta-row">
                <span className="k">Отправитель</span>
                <span className="v">{doc.senderUsername}</span>
              </div>
              <div className="meta-row">
                <span className="k">Получатель</span>
                <span className="v">{doc.recipientUsername}</span>
              </div>
              <div className="meta-row">
                <span className="k">Поступил</span>
                <span className="v">{formatDateTime(doc.createdAt)}</span>
              </div>

              {doc.description && (
                <div className="review-comment">
                  <div className="hint">Комментарий отправителя</div>
                  <div>{doc.description}</div>
                </div>
              )}

              {doc.reviewComment && (
                <div className="review-comment">
                  <div className="hint">Комментарий к решению</div>
                  <div>{doc.reviewComment}</div>
                </div>
              )}

              {isRecipient && doc.status === 'PENDING' ? (
                <div style={{ marginTop: '22px' }}>
                  <label
                    htmlFor="notes"
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      color: '#a9b8d1',
                      marginBottom: '8px',
                    }}
                  >
                    Замечания (обязательны для отказа и исправления)
                  </label>
                  <textarea
                    className="input"
                    id="notes"
                    placeholder="Кратко опишите причину отказа или замечания..."
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                  />

                  <div className="chips" style={{ marginTop: '10px' }}>
                    {COMMENT_CHIPS.map((text) => (
                      <span key={text} className="chip" onClick={() => setComment(text)}>
                        {text}
                      </span>
                    ))}
                  </div>

                  <div className="actions">
                    <button
                      className="btn btn--danger"
                      type="button"
                      disabled={saving}
                      onClick={() => handleReview('REJECT')}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      Отклонить
                    </button>

                    <button
                      className="btn btn--success"
                      type="button"
                      disabled={saving}
                      onClick={() => handleReview('APPROVE')}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Принять
                    </button>

                    <button
                      className="btn btn--ghost btn--wide"
                      type="button"
                      disabled={saving}
                      onClick={() => handleReview('REQUEST_REVISION')}
                    >
                      Отправить на исправление
                    </button>
                  </div>

                  {saving && (
                    <p className="hint" style={{ marginTop: '10px' }}>
                      Сохраняем решение...
                    </p>
                  )}

                  <div className="note">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <span>Комментарий будет отправлен автору документа вместе с решением.</span>
                  </div>
                </div>
              ) : canFix ? (
                <div style={{ marginTop: '22px' }}>
                  <div className="note" style={{ marginTop: 0, marginBottom: '14px' }}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    <span>
                      Документ вернули с замечаниями. Скачайте старый файл, исправьте его у себя и
                      загрузите новую версию.
                    </span>
                  </div>

                  <button
                    className="btn btn--ghost btn--block"
                    type="button"
                    disabled={!doc.fileName}
                    onClick={handleDownload}
                  >
                    Скачать текущий файл
                  </button>

                  <div className="field" style={{ marginTop: '16px' }}>
                    <label htmlFor="fix-title">Название документа</label>
                    <input
                      className="input"
                      id="fix-title"
                      type="text"
                      value={newTitle}
                      onChange={(event) => setNewTitle(event.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="fix-description">Комментарий (необязательно)</label>
                    <textarea
                      className="input"
                      id="fix-description"
                      value={newDescription}
                      onChange={(event) => setNewDescription(event.target.value)}
                    />
                  </div>

                  <label
                    className={
                      isOver ? 'dropzone dropzone--compact is-over' : 'dropzone dropzone--compact'
                    }
                    htmlFor="fix-file"
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsOver(true);
                    }}
                    onDragLeave={() => setIsOver(false)}
                    onDrop={handleFixDrop}
                  >
                    <div className="dropzone__icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <h3>Исправленный файл</h3>
                    <p>
                      или <span className="link">выберите на устройстве</span>
                    </p>
                    <input
                      id="fix-file"
                      ref={fixInputRef}
                      type="file"
                      hidden
                      onChange={(event) => setNewFile(event.target.files[0] || null)}
                    />
                  </label>

                  {newFile && (
                    <div className="file-item">
                      <div className="file-item__icon">
                        <svg
                          width="18"
                          height="18"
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
                      <div>
                        <div className="file-item__name">{newFile.name}</div>
                        <div className="file-item__meta">{formatSize(newFile.size)} · выбран</div>
                      </div>
                      <button
                        className="file-item__remove"
                        type="button"
                        aria-label="Удалить файл"
                        onClick={removeNewFile}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        >
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  )}

                  <button
                    className="btn btn--primary btn--block"
                    type="button"
                    disabled={saving}
                    onClick={handleResubmit}
                  >
                    {saving ? 'Отправляем...' : 'Отправить на проверку'}
                  </button>
                </div>
              ) : (
                <div className="review-comment" style={{ marginTop: '18px' }}>
                  {getResultNote(doc, isRecipient)}
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </AppLayout>
  );
}
