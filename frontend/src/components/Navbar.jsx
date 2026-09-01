import { Link } from 'react-router-dom';
import { MessageSquare, Plus, Sun, Moon, Settings } from 'lucide-react';

export default function Navbar({ theme, onToggleTheme }) {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <MessageSquare size={24} />
        <span>Persona Engine</span>
      </Link>
      <div className="navbar-actions">
        <Link to="/settings" className="btn btn-icon" title="Settings">
          <Settings size={20} />
        </Link>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <Link to="/create" className="btn btn-primary">
          <Plus size={18} />
          <span>New Character</span>
        </Link>
      </div>
    </nav>
  );
}
