import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCharacters, deleteCharacter } from '../api/client';
import CharacterCard from '../components/CharacterCard';
import { Search, PencilLine, UsersRound, ArrowUpRight } from 'lucide-react';

export default function Home() {
  const [characters, setCharacters] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCharacters();
  }, []);

  async function loadCharacters() {
    setError('');
    try {
      const data = await getCharacters();
      setCharacters(data);
    } catch (err) {
      setError('Could not load your characters. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this character and all conversations?')) return;
    try {
      await deleteCharacter(id);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = characters.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.tagline && c.tagline.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return <div className="loading">Loading characters...</div>;

  return (
    <div className="home-page">
      <div className="page-header">
        <div className="page-heading"><span className="eyebrow">YOUR LITTLE UNIVERSE</span><h1>Your characters<span className="heading-dot">.</span></h1></div>
        <Link to="/create" className="collection-create" title="Create a character" aria-label="Create a character"><PencilLine size={24} /></Link>
      </div>
      {error && <div className="error-banner" role="alert">{error}<button className="btn btn-secondary" onClick={loadCharacters}>Retry</button></div>}
      <div className="collection-toolbar">
        <div className="collection-count"><UsersRound size={17} /><strong>All characters</strong><span>{characters.length}</span></div>
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            aria-label="Search characters"
            placeholder="Search characters..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <PencilLine size={36} />
          <h2>{characters.length === 0 ? 'A new character awaits.' : 'No matches this time.'}</h2>
          {characters.length === 0 ? <Link to="/create" className="btn btn-primary btn-create">Create Character<ArrowUpRight size={17} /></Link> : <button className="btn btn-secondary" onClick={() => setSearch('')}>Clear search</button>}
        </div>
      ) : (
        <div className="character-grid">
          {filtered.map((character) => (
            <CharacterCard key={character.id} character={character} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
