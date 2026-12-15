import { useState } from 'react';
import DocumentPage from './pages/DocumentPage';
import InboxPage from './pages/InboxPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import UploadPage from './pages/UploadPage';

const STORAGE_KEY = 'edo_user';

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(loadUser);
  const [page, setPage] = useState('login');
  const [appPage, setAppPage] = useState('profile');
  const [documentId, setDocumentId] = useState(null);
  const [documentSource, setDocumentSource] = useState('inbox');

  function handleAuth(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setUser(data);
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setPage('login');
    setAppPage('profile');
    setDocumentId(null);
  }

  function openDocument(id, source) {
    setDocumentId(id);
    setDocumentSource(source);
    setAppPage('document');
  }

  if (user) {
    const isRecipient = user.role === 'ROLE_RECIPIENT';

    if (appPage === 'document') {
      return (
        <DocumentPage
          user={user}
          documentId={documentId}
          active={documentSource}
          onNavigate={setAppPage}
        />
      );
    }
    if (appPage === 'upload' && !isRecipient) {
      return <UploadPage user={user} onNavigate={setAppPage} />;
    }
    if (appPage === 'inbox' && isRecipient) {
      return (
        <InboxPage
          user={user}
          onNavigate={setAppPage}
          onOpenDocument={(id) => openDocument(id, 'inbox')}
        />
      );
    }
    return (
      <ProfilePage
        user={user}
        onLogout={handleLogout}
        onNavigate={setAppPage}
        onOpenDocument={(id) => openDocument(id, 'profile')}
      />
    );
  }

  if (page === 'register') {
    return <RegisterPage onSuccess={handleAuth} onSwitch={() => setPage('login')} />;
  }

  return <LoginPage onSuccess={handleAuth} onSwitch={() => setPage('register')} />;
}
