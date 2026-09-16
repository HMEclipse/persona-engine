import { useState, useEffect, useRef } from 'react';
import { Cpu, Download, Check, Trash2, RefreshCw, HardDrive, Zap, Loader2, CircleAlert, ExternalLink } from 'lucide-react';
import { getModelsByVram, getOllamaStatus, getInstalledModels, pullModel, deleteModel, updateSettings } from '../api/client';

const VRAM_OPTIONS = [4, 8, 12, 16, 24];

export default function LLMInstaller({ settings, onSettingsChange }) {
  const [selectedVram, setSelectedVram] = useState(8);
  const [models, setModels] = useState([]);
  const [installedModels, setInstalledModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState('');
  const [download, setDownload] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [notice, setNotice] = useState('');
  const [catalogRetry, setCatalogRetry] = useState(0);
  const downloadController = useRef(null);
  const mutationLock = useRef(false);
  const activeModel = settings.provider === 'local' && settings.local_mode === 'ollama' ? settings.ollama_model : '';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setModels([]);
    setCatalogError('');
    getModelsByVram(selectedVram, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setModels(data.models);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setCatalogError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selectedVram, catalogRetry]);

  useEffect(() => {
    refreshConnection();
  }, [settings.ollama_url]);

  useEffect(() => () => downloadController.current?.abort(), []);

  async function refreshConnection() {
    setRefreshing(true);
    setError('');
    try {
      const connection = await getOllamaStatus();
      setStatus(connection);
      if (connection.running) {
        const installed = await getInstalledModels();
        setInstalledModels(installed.models || []);
      } else {
        setInstalledModels([]);
      }
    } catch (failure) {
      setError(failure.message);
      setStatus({ running: false });
      setInstalledModels([]);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleInstall(model) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    const controller = new AbortController();
    downloadController.current = controller;
    setBusy(model.pull_name);
    setError('');
    setNotice('');
    setDownload({ model, status: 'Connecting to Ollama', completed: 0, total: 0 });
    try {
      for await (const event of pullModel(model.pull_name, controller.signal)) {
        setDownload({ ...event, model });
      }
      setNotice(`${model.display_name} downloaded.`);
      await refreshConnection();
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure.message);
        setDownload((current) => ({ ...current, failed: true }));
      }
    } finally {
      setBusy('');
      mutationLock.current = false;
      downloadController.current = null;
    }
  }

  async function handleUse(modelName) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(modelName);
    setError('');
    setNotice('');
    try {
      const saved = await updateSettings({ ollama_model: modelName, provider: 'local', local_mode: 'ollama' });
      onSettingsChange(saved);
      setNotice(`${modelName} is now active for chats.`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
      mutationLock.current = false;
    }
  }

  async function handleDelete(modelName) {
    if (mutationLock.current || !window.confirm(`Delete ${modelName}? This removes its downloaded files.`)) return;
    mutationLock.current = true;
    setBusy(modelName);
    setError('');
    setNotice('');
    try {
      await deleteModel(modelName);
      setInstalledModels((current) => current.filter((model) => model.name !== modelName));
      setNotice(`${modelName} deleted.`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
      mutationLock.current = false;
    }
  }

  const progress = download?.total > 0 ? Math.min(100, Math.round((download.completed || 0) / download.total * 100)) : null;

  return (
    <section className="llm-installer" aria-label="Local models">
      <div className="model-workspace-heading">
        <div className="section-heading"><Cpu size={22} /><h2>Local models</h2></div>
        <button className="btn btn-icon" onClick={refreshConnection} disabled={refreshing || !!busy} title="Refresh Ollama connection" aria-label="Refresh Ollama connection">
          <RefreshCw size={18} className={refreshing ? 'spin' : ''} />
        </button>
      </div>
      <div className={`connection-strip ${status?.running ? 'connected' : ''}`} role="status">
        <span className="connection-dot" />
        <strong>{refreshing ? 'Checking Ollama' : status?.running ? 'Ollama connected' : 'Ollama unavailable'}</strong>
        <span className="connection-url">{settings.ollama_url}</span>
      </div>
      {status && !status.running && <div className="model-warning"><CircleAlert size={17} /><span>{status.detail || 'Check the saved Ollama URL in Provider settings and that Ollama is running.'}</span></div>}
      {error && <div className="error-banner" role="alert">{error}</div>}
      {notice && <div className="success-banner" role="status"><Check size={16} /> {notice}</div>}
      {download && download.status !== 'success' && (
        <div className="download-status" role="status" aria-live="polite">
          <div className="download-heading">
            {download.failed ? <CircleAlert size={18} /> : <Loader2 size={18} className="spin" />}
            <strong>{download.model.display_name}</strong>
            <span>{download.failed ? 'Interrupted' : progress === null ? 'Preparing' : `${progress}% of layer`}</span>
          </div>
          <progress aria-label="Model layer download progress" max="100" value={progress ?? undefined} />
          <div className="download-detail"><span>{download.failed ? 'Download incomplete' : download.status}</span>
            {download.failed && <button className="btn btn-secondary" disabled={!!busy} onClick={() => handleInstall(download.model)}><RefreshCw size={14} />Retry download</button>}
          </div>
        </div>
      )}
      <div className="model-filter-bar">
        <span className="filter-label"><Cpu size={16} />GPU memory</span>
        <div className="vram-buttons" role="group" aria-label="GPU memory">
          {VRAM_OPTIONS.map((vram) => <button key={vram} className={`vram-button ${selectedVram === vram ? 'active' : ''}`} aria-pressed={selectedVram === vram} onClick={() => setSelectedVram(vram)}>{vram} GB</button>)}
        </div>
      </div>
      <div className="model-list-heading"><h3>Recommended for {selectedVram} GB</h3><span>{loading ? 'Loading' : `${models.length} options`} / Q4_K_M</span></div>
      {catalogError ? <div className="error-banner" role="alert">{catalogError} <button className="btn btn-secondary" onClick={() => setCatalogRetry((current) => current + 1)}><RefreshCw size={14} />Retry</button></div> : loading ? <div className="loading">Finding models...</div> : (
        <div className="model-cards">
          {models.map((model, index) => {
            const installed = installedModels.some((item) => item.name === model.pull_name);
            const active = activeModel === model.pull_name;
            const downloading = busy === model.pull_name && download?.model.pull_name === model.pull_name && !download.failed && download.status !== 'success';
            return (
              <article className={`model-card ${index === 0 ? 'recommended-model' : ''}`} key={model.pull_name}>
                <div className="model-card-top"><span className="model-icon"><Cpu size={22} /></span><span className="model-specialty">{model.specialty}</span></div>
                <div className="model-header"><h4>{model.display_name}</h4>{active ? <span className="model-badge"><Check size={12} />Active</span> : index === 0 ? <span className="model-badge pick">Our pick</span> : null}</div>
                <p className="model-description">{model.quality}</p>
                <div className="model-specs"><span><HardDrive size={14} />{model.size_gb} GB disk</span><span><Cpu size={14} />{model.min_vram_gb} GB+ VRAM</span></div>
                <div className="model-card-footer">
                  {installed ? <button className={`btn ${active ? 'btn-secondary' : 'btn-primary'}`} disabled={active || !!busy || !status?.running} onClick={() => handleUse(model.pull_name)}>{active ? <Check size={15} /> : <Zap size={15} />}{active ? 'Active for chats' : 'Use for chats'}</button> : <button className="btn btn-primary" onClick={() => handleInstall(model)} disabled={!!busy || !status?.running}>{downloading ? <Loader2 size={15} className="spin" /> : <Download size={15} />}{downloading ? 'Downloading' : 'Download'}</button>}
                  <a className="btn btn-icon" href={`https://ollama.com/library/${model.pull_name}`} target="_blank" rel="noreferrer" title={`${model.display_name} model card`} aria-label={`${model.display_name} model card`}><ExternalLink size={16} /></a>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="memory-note">VRAM estimates include headroom for roughly 4K context. Longer chats and other GPU apps need more memory; fit and speed vary by hardware.</p>
      <div className="installed-models">
        <div className="model-list-heading"><h3><HardDrive size={17} />Installed models</h3><span>{installedModels.length} on this Ollama server</span></div>
        {installedModels.length === 0 ? <div className="installed-empty">No installed models{status?.running ? ' yet.' : ' available.'}</div> : <ul className="model-list">{installedModels.map((model) => (
          <li key={model.name}>
            <div className="installed-model-info"><strong>{model.name}</strong><span>{(model.size / 1e9).toFixed(1)} GB{activeModel === model.name ? ' / Active for chats' : ''}</span></div>
            <div className="installed-model-actions">
              <button className="btn btn-icon" title={activeModel === model.name ? 'Active for chats' : 'Use for chats'} aria-label={`Use ${model.name} for chats`} disabled={!!busy || activeModel === model.name} onClick={() => handleUse(model.name)}>{activeModel === model.name ? <Check size={17} /> : <Zap size={17} />}</button>
              <button className="btn btn-icon btn-danger" title={activeModel === model.name ? 'Select another model before deleting the active model' : 'Delete model'} aria-label={`Delete ${model.name}`} disabled={!!busy || activeModel === model.name} onClick={() => handleDelete(model.name)}><Trash2 size={17} /></button>
            </div>
          </li>
        ))}</ul>}
      </div>
    </section>
  );
}