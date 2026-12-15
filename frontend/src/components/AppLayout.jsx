import Logo from './Logo';

function initials(name) {
  return (name || '??').slice(0, 2).toUpperCase();
}

export default function AppLayout({
  user,
  incomingCount = 0,
  active = 'profile',
  onNavigate = () => {},
  children,
}) {
  const roleText = user.role === 'ROLE_RECIPIENT' ? 'Согласующий' : 'Отправитель';
  const isRecipient = user.role === 'ROLE_RECIPIENT';

  return (
    <div className="app">
      <aside className="sidebar">
        <Logo />

        <nav className="nav">
          <p className="nav__title">Рабочее пространство</p>

          <a
            href="#profile"
            className={active === 'profile' ? 'nav__link is-active' : 'nav__link'}
            onClick={(event) => {
              event.preventDefault();
              onNavigate('profile');
            }}
          >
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
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Профиль
          </a>

          {!isRecipient && (
            <a
              href="#upload"
              className={active === 'upload' ? 'nav__link is-active' : 'nav__link'}
              onClick={(event) => {
                event.preventDefault();
                onNavigate('upload');
              }}
            >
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Загрузить документ
            </a>
          )}

          {isRecipient && (
            <a
              href="#inbox"
              className={active === 'inbox' ? 'nav__link is-active' : 'nav__link'}
              onClick={(event) => {
                event.preventDefault();
                onNavigate('inbox');
              }}
            >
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
              Входящие
              {incomingCount > 0 && <span className="badge">{incomingCount}</span>}
            </a>
          )}
        </nav>

        <div className="sidebar__footer">
          <div className="user-mini">
            <div className="avatar">{initials(user.username)}</div>
            <div>
              <div className="user-mini__name">{user.username}</div>
              <div className="user-mini__role">{roleText}</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}
