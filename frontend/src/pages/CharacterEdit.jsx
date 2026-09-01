import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCharacter, updateCharacter } from '../api/client';
import AvatarUpload from '../components/AvatarUpload';

export default function CharacterEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCharacter(id)
      .then((c) =>
        setForm({
          name: c.name,
          tagline: c.tagline || '',
          description: c.description || '',
          persona: c.persona,
          greeting: c.greeting || '',
          avatar_url: c.avatar_url || '',
        })
      )
      .catch(() => setError('Character not found'));
  }, [id]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleAvatarChange(fieldName, value) {
    setForm((f) => ({ ...f, [fieldName]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.persona.trim()) {
      setError('Name and Persona are required.');
      return;
    }

    setSaving(true);
    try {
      const data = { ...form };
      Object.keys(data).forEach((k) => {
        if (data[k] === '') data[k] = null;
      });
      data.name = form.name.trim();
      data.persona = form.persona.trim();
      await updateCharacter(id, data);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!form) return <div className="loading">{error || 'Loading...'}</div>;

  return (
    <div className="form-page">
      <h1>Edit Character</h1>
      <form onSubmit={handleSubmit} className="character-form">
        {error && <div className="error-banner">{error}</div>}

        <div className="form-group">
          <label htmlFor="name">Name *</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} maxLength={100} />
        </div>

        <div className="form-group">
          <label htmlFor="tagline">Tagline</label>
          <input id="tagline" name="tagline" value={form.tagline} onChange={handleChange} maxLength={200} />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" value={form.description} onChange={handleChange} rows={3} />
        </div>

        <div className="form-group">
          <label htmlFor="persona">Persona / System Prompt *</label>
          <textarea id="persona" name="persona" value={form.persona} onChange={handleChange} rows={6} />
        </div>

        <div className="form-group">
          <label htmlFor="greeting">Greeting Message</label>
          <textarea id="greeting" name="greeting" value={form.greeting} onChange={handleChange} rows={3} />
        </div>

        <div className="form-group">
          <label>Avatar Image</label>
          <AvatarUpload value={form.avatar_url} name="avatar_url" onChange={handleAvatarChange} onError={setError} />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </form>
    </div>
  );
}
