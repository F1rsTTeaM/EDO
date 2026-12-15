import { useRef, useState } from 'react';
import { createDocument } from '../api';
import AppLayout from '../components/AppLayout';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(1).replace('.', ',') + ' КБ';
  }
  return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
}

export default function UploadPage({ user, onNavigate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [recipientCode, setRecipientCode] = useState('');
  const [file, setFile] = useState(null);
  const [isOver, setIsOver] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  function handleDrop(event) {
    event.preventDefault();
    setIsOver(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) {
      setFile(dropped);
    }
  }

  function removeFile() {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({});

    const errors = {};
    if (!title.trim()) {
      errors.title = 'Введите название документа';
    }
    if (!/^\d{9}$/.test(recipientCode.trim())) {
      errors.recipientCode = 'Код получателя должен состоять из 9 цифр';
    }
    if (file && file.size > MAX_FILE_SIZE) {
      errors.file = 'Файл больше 20 МБ';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('recipientCode', recipientCode.trim());
      if (description.trim()) {
        formData.append('description', description.trim());
      }
      if (file) {
        formData.append('file', file);
      }

      const doc = await createDocument(user.token, formData);
      setSuccess(`Документ «${doc.title}» отправлен получателю ${doc.recipientUsername}`);
      setTitle('');
      setDescription('');
      setRecipientCode('');
      removeFile();
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppLayout user={user} active="upload" onNavigate={onNavigate}>
      <div className="topbar">
        <div>
          <h1>Загрузка документа</h1>
          <p className="sub">Прикрепите файл и укажите параметры отправки</p>
        </div>
      </div>

      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="upload-success" role="status">
          <span>{success}</span>
          <button
            className="btn btn--ghost btn--sm"
            type="button"
            onClick={() => onNavigate('profile')}
          >
            К профилю
          </button>
        </div>
      )}

      <form className="upload-grid" onSubmit={handleSubmit} noValidate>
        <div className="stack">
          <div className="panel">
            <div className="panel__head">
              <h2>Файл документа</h2>
            </div>

            <label
              className={isOver ? 'dropzone is-over' : 'dropzone'}
              htmlFor="file-input"
              onDragOver={(event) => {
                event.preventDefault();
                setIsOver(true);
              }}
              onDragLeave={() => setIsOver(false)}
              onDrop={handleDrop}
            >
              <div className="dropzone__icon">
                <svg
                  width="26"
                  height="26"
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
              <h3>Перетащите файл сюда</h3>
              <p>
                или <span className="link">выберите на устройстве</span>
              </p>
              <p style={{ marginTop: '6px', fontSize: '12px' }}>PDF, DOCX, XLSX · до 20 МБ</p>
              <input
                id="file-input"
                ref={fileInputRef}
                type="file"
                hidden
                onChange={(event) => setFile(event.target.files[0] || null)}
              />
            </label>

            {fieldErrors.file && <p className="field-error">{fieldErrors.file}</p>}

            {file && (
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
                  <div className="file-item__name">{file.name}</div>
                  <div className="file-item__meta">{formatSize(file.size)} · выбран</div>
                </div>
                <button
                  className="file-item__remove"
                  type="button"
                  aria-label="Удалить файл"
                  onClick={removeFile}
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
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2>Параметры отправки</h2>
            </div>

            <div className="field">
              <label htmlFor="doc-title">Название документа</label>
              <input
                className={fieldErrors.title ? 'input input--error' : 'input'}
                id="doc-title"
                type="text"
                placeholder="Например, Договор поставки №2025/034"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
            </div>

            <div className="field">
              <label htmlFor="doc-recipient">Код получателя</label>
              <input
                className={fieldErrors.recipientCode ? 'input input--error' : 'input'}
                id="doc-recipient"
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="123456789"
                value={recipientCode}
                onChange={(event) => setRecipientCode(event.target.value)}
              />
              {fieldErrors.recipientCode && (
                <p className="field-error">{fieldErrors.recipientCode}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="doc-comment">Комментарий (необязательно)</label>
              <textarea
                className="input"
                id="doc-comment"
                placeholder="Добавьте пояснение для согласующего..."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <button className="btn btn--primary btn--block" type="submit" disabled={loading}>
              {loading ? 'Отправляем...' : 'Отправить на согласование'}
            </button>
          </div>
        </div>

        <aside className="panel">
          <div className="panel__head">
            <h2>Сводка</h2>
          </div>

          <div className="summary-row">
            <span className="k">Файл</span>
            <span className="v">{file ? file.name : 'Не выбран'}</span>
          </div>
          <div className="summary-row">
            <span className="k">Размер</span>
            <span className="v">{file ? formatSize(file.size) : '—'}</span>
          </div>
          <div className="summary-row">
            <span className="k">Название</span>
            <span className="v">{title || '—'}</span>
          </div>
          <div className="summary-row">
            <span className="k">Получатель</span>
            <span className="v">{recipientCode || '—'}</span>
          </div>

          <div style={{ marginTop: '24px' }}>
            <p className="hint" style={{ marginBottom: '14px' }}>
              Что произойдёт дальше
            </p>
            <ol className="steps">
              <li>
                <span className="num">1</span> Документ будет загружен в систему
              </li>
              <li>
                <span className="num">2</span> Получатель получит уведомление
              </li>
              <li>
                <span className="num">3</span> После решения вы увидите статус
              </li>
            </ol>
          </div>
        </aside>
      </form>
    </AppLayout>
  );
}
