import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import CharacterCreate from './pages/CharacterCreate';
import CharacterEdit from './pages/CharacterEdit';
import Chat from './pages/Chat';
import Settings from './pages/Settings';

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  return (
    <div className="app">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CharacterCreate />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/character/:id/edit" element={<CharacterEdit />} />
          <Route path="/character/:id" element={<Chat />} />
          <Route path="/conversation/:conversationId" element={<Chat />} />
        </Routes>
      </main>
    </div>
  );
}
