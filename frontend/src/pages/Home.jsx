import { useState, useEffect } from 'react';
import { getCharacters, deleteCharacter } from '../api/client';
import CharacterCard from '../components/CharacterCard';
import { Search } from 'lucide-react';

export default function Home() {
  const [characters, setCharacters] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCharacters();
  }, []);

  async function loadCharacters() {
    try {
      const data = await getCharacters();
      setCharacters(data);
    } catch (err) {
      console.error('Failed to load characters:', err);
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
      console.error('Failed to delete character:', err);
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
        <h1>Characters</h1>
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search characters..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>{characters.length === 0 ? 'No characters yet. Create your first one!' : 'No characters match your search.'}</p>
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
