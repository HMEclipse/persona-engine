import { Link, NavLink } from 'react-router-dom';
import { MessageSquare, PencilLine, Sun, Moon, Settings } from 'lucide-react';

export default function Navbar({ theme, onToggleTheme }) {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="brand-mark"><MessageSquare size={22} /></span>
        <span>Persona Engine</span>
      </Link>
      <div className="navbar-actions">
        <NavLink to="/settings" className="btn btn-icon" title="Settings" aria-label="Settings">
          <Settings size={20} />
        </NavLink>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <Link to="/create" className="btn btn-primary btn-create" title="New Character" aria-label="New Character">
          <PencilLine size={18} />
          <span>New Character</span>
        </Link>
      </div>
    </nav>
  );
}
