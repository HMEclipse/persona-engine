import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, PencilLine } from 'lucide-react';
import { createCharacter, generateCharacter } from '../api/client';
import AvatarUpload from '../components/AvatarUpload';

export default function CharacterCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    tagline: '',
    description: '',
    persona: '',
    greeting: '',
    avatar_url: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [idea, setIdea] = useState('');
  const [generating, setGenerating] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleAvatarChange(fieldName, value) {
    setForm((f) => ({ ...f, [fieldName]: value }));
  }

  async function handleGenerate() {
    if (!idea.trim()) return;
    setError('');
    setGenerating(true);
    try {
      const result = await generateCharacter(idea.trim());
      setForm((f) => ({
        ...f,
        name: result.name || f.name,
        tagline: result.tagline || f.tagline,
        description: result.description || f.description,
        persona: result.persona || f.persona,
        greeting: result.greeting || f.greeting,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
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
      // Remove empty optional fields
      Object.keys(data).forEach((k) => {
        if (data[k] === '') data[k] = null;
      });
      data.name = form.name.trim();
      data.persona = form.persona.trim();

      const character = await createCharacter(data);
      navigate(`/character/${character.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-page">
      <div className="page-heading"><span className="eyebrow">THE CHARACTER STUDIO</span><h1>Create Character<span className="heading-dot">.</span><PencilLine className="heading-pencil" size={24} /></h1></div>
      <form onSubmit={handleSubmit} className="character-form">
        {error && <div className="error-banner">{error}</div>}

        <div className="ai-assist">
          <div className="ai-assist-header">
            <Sparkles size={18} />
            <span>Create with AI</span>
          </div>
          <textarea
            aria-label="Character idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="e.g. A grumpy medieval blacksmith who secretly writes poetry"
            rows={2}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={generating || !idea.trim()}
          >
            <Sparkles size={16} /> {generating ? 'Generating...' : 'Generate Details'}
          </button>
        </div>

        <div className="form-group">
          <label htmlFor="name">Name *</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Sherlock Holmes" maxLength={100} />
        </div>

        <div className="form-group">
          <label htmlFor="tagline">Tagline</label>
          <input id="tagline" name="tagline" value={form.tagline} onChange={handleChange} placeholder="Short description shown on the card" maxLength={200} />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" value={form.description} onChange={handleChange} placeholder="A longer description of the character (optional)" rows={3} />
        </div>

        <div className="form-group">
          <label htmlFor="persona">Persona / System Prompt *</label>
          <textarea
            id="persona"
            name="persona"
            value={form.persona}
            onChange={handleChange}
            placeholder="Describe the character's personality, backstory, speaking style, knowledge, etc. This is sent as context to the LLM."
            rows={6}
          />
        </div>

        <div className="form-group">
          <label htmlFor="greeting">Greeting Message</label>
          <textarea id="greeting" name="greeting" value={form.greeting} onChange={handleChange} placeholder="The first message the character sends when a new chat starts" rows={3} />
        </div>

        <div className="form-group">
          <label>Avatar Image</label>
          <AvatarUpload value={form.avatar_url} name="avatar_url" onChange={handleAvatarChange} onError={setError} />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-create" disabled={saving}><PencilLine size={16} />{saving ? 'Creating...' : 'Create Character'}</button>
        </div>
      </form>
    </div>
  );
}
