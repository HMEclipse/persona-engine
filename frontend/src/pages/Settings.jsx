import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRound, SlidersHorizontal, Cpu, ShieldAlert, Save, Check, ArrowLeft } from 'lucide-react';
import { getSettings, updateSettings, clearDatabase, getUser, updateUser } from '../api/client';
import AvatarUpload from '../components/AvatarUpload';
import LLMInstaller from '../components/LLMInstaller';

const PROVIDERS = [
  { value: 'local', label: 'Local LLM (LM Studio, Ollama, etc.)' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
];

export default function Settings() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('user');
  
  // LLM Settings
  const [llmForm, setLlmForm] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [llmSaving, setLlmSaving] = useState(false);
  const [llmSaved, setLlmSaved] = useState(false);
  
  // User Settings
  const [userForm, setUserForm] = useState(null);
  const [userSaving, setUserSaving] = useState(false);
  const [userSaved, setUserSaved] = useState(false);
  
  // Common
  const [error, setError] = useState('');
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    Promise.all([
      getSettings().then((settings) => { setLlmForm(settings); setSavedSettings(settings); }).catch(() => setError('Failed to load LLM settings')),
      getUser().then(setUserForm).catch(() => setError('Failed to load user profile')),
    ]);
  }, []);

  // LLM Settings handlers
  function handleLlmChange(e) {
    setLlmForm({ ...llmForm, [e.target.name]: e.target.value });
    setLlmSaved(false);
  }

  async function handleLlmSubmit(e) {
    e.preventDefault();
    setError('');
    setLlmSaving(true);
    try {
      const result = await updateSettings(llmForm);
      setLlmForm(result);
      setSavedSettings(result);
      setLlmSaved(true);
      setTimeout(() => setLlmSaved(false), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLlmSaving(false);
    }
  }

  // User Settings handlers
  function handleUserChange(e) {
    setUserForm({ ...userForm, [e.target.name]: e.target.value });
    setUserSaved(false);
  }

  function handleAvatarChange(fieldName, value) {
    setUserForm({ ...userForm, [fieldName]: value });
    setUserSaved(false);
  }

  async function handleUserSubmit(e) {
    e.preventDefault();
    setError('');
    setUserSaving(true);
    try {
      const result = await updateUser(userForm);
      setUserForm(result);
      setUserSaved(true);
      setTimeout(() => setUserSaved(false), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setUserSaving(false);
    }
  }

  // Danger Zone handler
  async function handleClearDatabase() {
    setError('');
    setClearing(true);
    try {
      await clearDatabase();
      setConfirmingClear(false);
      setCleared(true);
      setTimeout(() => setCleared(false), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  }

  if (!llmForm || !userForm) return <div className="loading">{error || 'Loading...'}</div>;

  return (
    <div className="form-page settings-page">
      <div className="page-heading"><span className="eyebrow">THE CONTROL ROOM</span><h1>Settings<span className="heading-dot">.</span></h1></div>
      
      {error && <div className="error-banner">{error}</div>}

      {/* Tabs */}
      <div className="settings-tabs" role="group" aria-label="Settings sections">
        <button 
          aria-pressed={tab === 'user'}
          className={`tab-button ${tab === 'user' ? 'active' : ''}`}
          onClick={() => setTab('user')}
        >
          <UserRound size={17} />Profile
        </button>
        <button 
          aria-pressed={tab === 'llm'}
          className={`tab-button ${tab === 'llm' ? 'active' : ''}`}
          onClick={() => setTab('llm')}
        >
          <SlidersHorizontal size={17} />Provider
        </button>
        {savedSettings?.provider === 'local' && (
          <button 
            aria-pressed={tab === 'local-llm'}
            className={`tab-button ${tab === 'local-llm' ? 'active' : ''}`}
            onClick={() => setTab('local-llm')}
          >
            <Cpu size={17} />Models
          </button>
        )}
        <button 
          aria-pressed={tab === 'danger'}
          className={`tab-button ${tab === 'danger' ? 'active' : ''}`}
          onClick={() => setTab('danger')}
        >
          <ShieldAlert size={17} />Data
        </button>
      </div>

      {/* User Profile Tab */}
      {tab === 'user' && (
        <form onSubmit={handleUserSubmit} className="character-form">
          <div className="form-group">
            <label>Your Avatar</label>
            <AvatarUpload
              value={userForm.avatar_url}
              name="avatar_url"
              onChange={handleAvatarChange}
              onError={(err) => setError(err)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="name">Your Name</label>
            <input
              id="name"
              name="name"
              value={userForm.name || ''}
              onChange={handleUserChange}
              placeholder="Enter your name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="pronouns">Pronouns</label>
            <input
              id="pronouns"
              name="pronouns"
              value={userForm.pronouns || ''}
              onChange={handleUserChange}
              placeholder="e.g., they/them, she/her"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">About You</label>
            <textarea
              id="description"
              name="description"
              value={userForm.description || ''}
              onChange={handleUserChange}
              placeholder="What do you like? What don't you like? Any preferences for character interactions?"
              rows="4"
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Back</button>
            <button type="submit" className="btn btn-primary" disabled={userSaving}>
              {userSaved ? <Check size={16} /> : <Save size={16} />}{userSaving ? 'Saving...' : userSaved ? 'Saved' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {/* LLM Provider Tab */}
      {tab === 'llm' && (
        <form onSubmit={handleLlmSubmit} className="character-form">
          <div className="form-group">
            <label htmlFor="provider">LLM Provider</label>
            <select
              id="provider"
              name="provider"
              value={llmForm.provider}
              onChange={handleLlmChange}
              className="settings-select"
            >
              {PROVIDERS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>

          {llmForm.provider === 'local' && (
            <>
              <div className="form-group">
                <label htmlFor="local_mode">Local LLM Mode</label>
                <select
                  id="local_mode"
                  name="local_mode"
                  value={llmForm.local_mode || 'ollama'}
                  onChange={handleLlmChange}
                  className="settings-select"
                >
                  <option value="ollama">Ollama (Recommended - Managed Models)</option>
                  <option value="custom">Custom Server (LM Studio, etc.)</option>
                </select>
              </div>

              {llmForm.local_mode === 'ollama' && (
                <>
                  <div className="form-group">
                    <label htmlFor="ollama_url">Ollama URL</label>
                    <input id="ollama_url" name="ollama_url" type="url" required value={llmForm.ollama_url || ''} onChange={handleLlmChange} placeholder="http://localhost:11434" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="ollama_model">Active model tag</label>
                    <input id="ollama_model" name="ollama_model" value={llmForm.ollama_model || ''} onChange={handleLlmChange} placeholder="qwen2.5:7b-instruct-q4_K_M" />
                  </div>
                </>
              )}

              {llmForm.local_mode === 'custom' && (
                <div className="form-group">
                  <label htmlFor="custom_server_url">Custom Server URL</label>
                  <input
                    id="custom_server_url"
                    name="custom_server_url"
                    value={llmForm.custom_server_url || 'http://localhost:1234/v1'}
                    onChange={handleLlmChange}
                    placeholder="http://localhost:1234/v1"
                  />
                  <small className="form-hint">
                    Running in Docker? Use <code>http://host.docker.internal:1234/v1</code> so the
                    backend container can reach LM Studio on your machine. Also enable
                    "Serve on Local Network" in LM Studio.
                  </small>
                </div>
              )}
            </>
          )}

          {llmForm.provider === 'openai' && (
            <>
              <div className="form-group">
                <label htmlFor="openai_api_key">OpenAI API Key</label>
                <input
                  id="openai_api_key"
                  name="openai_api_key"
                  type="password"
                  value={llmForm.openai_api_key}
                  onChange={handleLlmChange}
                  placeholder="sk-..."
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="openai_model">Model</label>
                <input
                  id="openai_model"
                  name="openai_model"
                  value={llmForm.openai_model}
                  onChange={handleLlmChange}
                  placeholder="gpt-4o"
                />
              </div>
            </>
          )}

          {llmForm.provider === 'anthropic' && (
            <>
              <div className="form-group">
                <label htmlFor="anthropic_api_key">Anthropic API Key</label>
                <input
                  id="anthropic_api_key"
                  name="anthropic_api_key"
                  type="password"
                  value={llmForm.anthropic_api_key}
                  onChange={handleLlmChange}
                  placeholder="sk-ant-..."
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="anthropic_model">Model</label>
                <input
                  id="anthropic_model"
                  name="anthropic_model"
                  value={llmForm.anthropic_model}
                  onChange={handleLlmChange}
                  placeholder="claude-sonnet-4-20250514"
                />
              </div>
            </>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Back</button>
            <button type="submit" className="btn btn-primary" disabled={llmSaving}>
              {llmSaved ? <Check size={16} /> : <Save size={16} />}{llmSaving ? 'Saving...' : llmSaved ? 'Saved' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}

      {/* Local LLM Tab - Model Installer */}
      {savedSettings?.provider === 'local' && (
        <div hidden={tab !== 'local-llm'}>
          <LLMInstaller settings={savedSettings} onSettingsChange={(settings) => {
            setSavedSettings(settings);
            setLlmForm((current) => ({ ...current, provider: settings.provider, local_mode: settings.local_mode, ollama_model: settings.ollama_model }));
          }} />
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setTab('llm')}>
              <ArrowLeft size={16} />Provider settings
            </button>
          </div>
        </div>
      )}

      {/* Danger Zone Tab */}
      {tab === 'danger' && (
        <div className="danger-zone">
          <h2>Danger Zone</h2>
          <p className="danger-zone-desc">
            Permanently delete all characters, conversations, and messages. This cannot be undone.
          </p>
          {cleared && <div className="success-banner">Database cleared.</div>}
          {!confirmingClear ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmingClear(true)}
            >
              Clear Database
            </button>
          ) : (
            <div className="confirm-clear">
              <p>Are you sure? This will delete <strong>everything</strong>.</p>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setConfirmingClear(false)}
                  disabled={clearing}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleClearDatabase}
                  disabled={clearing}
                >
                  {clearing ? 'Deleting...' : 'Yes, delete everything'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
