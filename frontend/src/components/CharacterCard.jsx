import { Link } from 'react-router-dom';
import { MessageSquare, Edit, Trash2 } from 'lucide-react';

export default function CharacterCard({ character, onDelete }) {
  const initials = character.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="character-card">
      <div className="character-avatar">
        {character.avatar_url ? (
          <img src={character.avatar_url} alt={character.name} />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}
      </div>
      <div className="character-info">
        <h3>{character.name}</h3>
        {character.tagline && <p className="tagline">{character.tagline}</p>}
      </div>
      <div className="character-actions">
        <Link to={`/character/${character.id}`} className="btn btn-icon" title="Chat">
          <MessageSquare size={18} />
        </Link>
        <Link to={`/character/${character.id}/edit`} className="btn btn-icon" title="Edit">
          <Edit size={18} />
        </Link>
        <button
          className="btn btn-icon btn-danger"
          title="Delete"
          onClick={() => onDelete(character.id)}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
}
