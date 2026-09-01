import { useState, useEffect } from 'react';

const VRAM_OPTIONS = [4, 8, 12, 16, 24];

export default function LLMInstaller() {
  const [selectedVram, setSelectedVram] = useState(8);
  const [models, setModels] = useState([]);
  const [installedModels, setInstalledModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const [ollama_status, setOllamaStatus] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadModels(selectedVram);
    checkOllamaStatus();
  }, [selectedVram]);

  async function loadModels(vram) {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/llm/models/by-vram/${vram}`);
      if (!response.ok) throw new Error('Failed to load models');
      const data = await response.json();
      setModels(data.models);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function checkOllamaStatus() {
    try {
      const response = await fetch('/api/llm/status');
      const data = await response.json();
      setOllamaStatus(data);
      
      if (data.running) {
        loadInstalledModels();
      }
    } catch (err) {
      setOllamaStatus({ running: false });
    }
  }

  async function loadInstalledModels() {
    try {
      const response = await fetch('/api/llm/installed');
      if (!response.ok) throw new Error('Failed to load installed models');
      const data = await response.json();
      setInstalledModels(data.models || []);
    } catch (err) {
      console.error('Error loading installed models:', err);
    }
  }

  async function handleInstall(modelPullName, displayName) {
    setDownloading(modelPullName);
    setError('');
    try {
      const response = await fetch('/api/llm/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelPullName }),
      });
      
      if (!response.ok) {
        const error_data = await response.json();
        throw new Error(error_data.detail || 'Failed to download model');
      }
      
      setError(`✓ ${displayName} downloaded successfully!`);
      setTimeout(() => {
        loadInstalledModels();
        checkOllamaStatus();
      }, 1000);
    } catch (err) {
      setError(`Error downloading ${displayName}: ${err.message}`);
    } finally {
      setDownloading(null);
    }
  }

  async function handleDelete(modelName) {
    if (!confirm(`Delete ${modelName}? This cannot be undone.`)) return;
    
    setError('');
    try {
      const response = await fetch(`/api/llm/delete/${encodeURIComponent(modelName)}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const error_data = await response.json();
        throw new Error(error_data.detail || 'Failed to delete model');
      }
      
      loadInstalledModels();
      setError(`✓ ${modelName} deleted`);
    } catch (err) {
      setError(`Error deleting model: ${err.message}`);
    }
  }

  return (
    <div className="llm-installer">
      <div className="llm-section">
        <h3>🤖 Ollama Local LLM</h3>
        
        {ollama_status?.running ? (
          <div className="status-indicator success">✓ Ollama is running</div>
        ) : (
          <div className="status-indicator warning">⚠ Ollama is not running. Make sure Docker is running and containers are started.</div>
        )}

        {error && <div className={`status-message ${error.includes('✓') ? 'success' : 'error'}`}>{error}</div>}

        {/* VRAM Selection */}
        <div className="vram-selector">
          <label>Your GPU VRAM:</label>
          <div className="vram-buttons">
            {VRAM_OPTIONS.map(vram => (
              <button
                key={vram}
                className={`vram-button ${selectedVram === vram ? 'active' : ''}`}
                onClick={() => setSelectedVram(vram)}
              >
                {vram}GB
              </button>
            ))}
          </div>
        </div>

        {/* Available Models */}
        <div className="models-grid">
          <h4>Available Models for {selectedVram}GB VRAM:</h4>
          {loading ? (
            <p>Loading models...</p>
          ) : models.length === 0 ? (
            <p>No models available for this VRAM tier.</p>
          ) : (
            <div className="model-cards">
              {models.map(model => {
                const isInstalled = installedModels.some(m => m.name.includes(model.name));
                const isDownloading = downloading === model.pull_name;

                return (
                  <div key={model.pull_name} className="model-card">
                    <div className="model-header">
                      <h5>{model.display_name}</h5>
                      {isInstalled && <span className="installed-badge">✓ Installed</span>}
                    </div>
                    <p className="model-meta">{model.size_gb}GB • {model.speed}</p>
                    <p className="model-description">{model.quality}</p>
                    
                    <div className="model-actions">
                      {!isInstalled && (
                        <button
                          className="btn-download"
                          onClick={() => handleInstall(model.pull_name, model.display_name)}
                          disabled={isDownloading || !ollama_status?.running}
                        >
                          {isDownloading ? '⟳ Downloading...' : 'Download'}
                        </button>
                      )}
                      {isInstalled && (
                        <button
                          className="btn-delete"
                          onClick={() => handleDelete(model.pull_name)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Installed Models */}
        {installedModels.length > 0 && (
          <div className="installed-models">
            <h4>Your Installed Models:</h4>
            <ul className="model-list">
              {installedModels.map(model => (
                <li key={model.name}>
                  <span className="model-name">{model.name}</span>
                  <span className="model-size">({(model.size / 1024 / 1024 / 1024).toFixed(2)}GB)</span>
                  <button
                    className="btn-delete-small"
                    onClick={() => handleDelete(model.name)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <style jsx>{`
        .llm-installer {
          padding: 20px;
          color: #ddd;
        }

        .llm-section h3 {
          margin-bottom: 20px;
          font-size: 18px;
          color: #fff;
        }

        .status-indicator {
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 15px;
          font-weight: 500;
        }

        .status-indicator.success {
          background-color: rgba(40, 167, 69, 0.2);
          color: #66bb6a;
          border: 1px solid rgba(40, 167, 69, 0.4);
        }

        .status-indicator.warning {
          background-color: rgba(255, 193, 7, 0.15);
          color: #fbc02d;
          border: 1px solid rgba(255, 193, 7, 0.3);
        }

        .status-message {
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 15px;
          font-weight: 500;
        }

        .status-message.success {
          background-color: rgba(40, 167, 69, 0.2);
          color: #66bb6a;
          border: 1px solid rgba(40, 167, 69, 0.4);
        }

        .status-message.error {
          background-color: rgba(244, 67, 54, 0.2);
          color: #ef5350;
          border: 1px solid rgba(244, 67, 54, 0.4);
        }

        .vram-selector {
          margin-bottom: 30px;
        }

        .vram-selector label {
          display: block;
          margin-bottom: 12px;
          font-weight: 600;
          color: #fff;
        }

        .vram-buttons {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .vram-button {
          padding: 10px 16px;
          border: 2px solid #444;
          background: #2a2a2a;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
          color: #ddd;
          transition: all 0.2s;
        }

        .vram-button:hover {
          border-color: #007bff;
          color: #007bff;
        }

        .vram-button.active {
          background: #007bff;
          color: white;
          border-color: #007bff;
        }

        .models-grid {
          margin-bottom: 30px;
        }

        .models-grid h4 {
          margin: 20px 0 15px 0;
          font-size: 16px;
          color: #fff;
        }

        .model-cards {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 15px;
        }

        .model-card {
          border: 1px solid #444;
          border-radius: 8px;
          padding: 16px;
          background: #2a2a2a;
          transition: all 0.2s;
        }

        .model-card:hover {
          border-color: #007bff;
          box-shadow: 0 2px 8px rgba(0, 123, 255, 0.2);
        }

        .model-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .model-header h5 {
          margin: 0;
          font-size: 15px;
          color: #fff;
        }

        .installed-badge {
          background: #28a745;
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
        }

        .model-meta {
          font-size: 13px;
          color: #999;
          margin: 0 0 8px 0;
        }

        .model-description {
          font-size: 13px;
          color: #bbb;
          margin: 0 0 12px 0;
          line-height: 1.4;
        }

        .model-actions {
          display: flex;
          gap: 8px;
        }

        .btn-download,
        .btn-delete {
          flex: 1;
          padding: 10px;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-download {
          background: #007bff;
          color: white;
        }

        .btn-download:hover:not(:disabled) {
          background: #0056b3;
        }

        .btn-download:disabled {
          background: #555;
          cursor: not-allowed;
          color: #999;
        }

        .btn-delete {
          background: #dc3545;
          color: white;
        }

        .btn-delete:hover {
          background: #c82333;
        }

        .installed-models {
          margin-top: 30px;
          padding: 16px;
          background: #2a2a2a;
          border-radius: 8px;
          border: 1px solid #444;
        }

        .installed-models h4 {
          margin-top: 0;
          color: #fff;
        }

        .model-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .model-list li {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          border-bottom: 1px solid #444;
          font-size: 14px;
        }

        .model-list li:last-child {
          border-bottom: none;
        }

        .model-name {
          font-weight: 600;
          color: #fff;
          flex: 1;
        }

        .model-size {
          color: #999;
          font-size: 13px;
          margin: 0 12px;
        }

        .btn-delete-small {
          padding: 6px 12px;
          background: #dc3545;
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-delete-small:hover {
          background: #c82333;
        }
      `}</style>
    </div>
  );
}
