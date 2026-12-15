import { useState } from 'react';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';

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

  function handleAuth(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setUser(data);
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setPage('login');
  }

  if (user) {
    return <ProfilePage user={user} onLogout={handleLogout} />;
  }

  if (page === 'register') {
    return <RegisterPage onSuccess={handleAuth} onSwitch={() => setPage('login')} />;
  }

  return <LoginPage onSuccess={handleAuth} onSwitch={() => setPage('register')} />;
}
