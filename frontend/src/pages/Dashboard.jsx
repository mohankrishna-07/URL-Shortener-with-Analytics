import React, { useState, useEffect } from 'react';
import { 
  Link2, Calendar, ShieldAlert, BarChart3, Copy, Trash2, 
  Edit3, QrCode, ChevronDown, ChevronUp, FileSpreadsheet, 
  Upload, HelpCircle, Download, Check
} from 'lucide-react';
import { toDataURL } from 'qrcode';

const Dashboard = ({ user, setView, setSelectedUrlId, showToast, baseRedirectUrl }) => {
  const [urls, setUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Single URL inputs
  const [originalUrl, setOriginalUrl] = useState('');
  const [title, setTitle] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shortening, setShortening] = useState(false);

  // Modals state
  const [editUrl, setEditUrl] = useState(null); // URL object being edited
  const [deleteId, setDeleteId] = useState(null); // URL ID to delete
  const [qrCodeData, setQrCodeData] = useState({ visible: false, url: '', title: '', dataUrl: '' });
  const [copiedId, setCopiedId] = useState(null);

  // Bulk CSV state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkResults, setBulkResults] = useState(null);

  const API_URL = `http://${window.location.hostname}:5000/api`;
  const BASE_REDIRECT_URL = baseRedirectUrl || 'http://localhost:5000/r';

  // Fetch URLs on mount
  useEffect(() => {
    fetchUrls();
  }, []);

  const fetchUrls = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/url/my-urls`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setUrls(data);
      } else {
        throw new Error(data.message || 'Failed to fetch URLs');
      }
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  const handleShorten = async (e) => {
    e.preventDefault();
    if (!originalUrl) {
      showToast('Please enter a URL', true);
      return;
    }

    setShortening(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/url/shorten`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          originalUrl,
          title: title || undefined,
          customAlias: customAlias || undefined,
          expiresAt: expiresAt || undefined
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to shorten URL');
      }

      showToast('URL shortened successfully!');
      // Reset inputs
      setOriginalUrl('');
      setTitle('');
      setCustomAlias('');
      setExpiresAt('');
      setShowAdvanced(false);
      
      // Update list
      setUrls([data, ...urls]);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setShortening(false);
    }
  };

  const handleCopy = (code, id) => {
    const shortLink = `${BASE_REDIRECT_URL}/${code}`;
    navigator.clipboard.writeText(shortLink);
    setCopiedId(id);
    showToast('Copied short link to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const generateQRCode = async (urlObj) => {
    const shortLink = `${BASE_REDIRECT_URL}/${urlObj.shortCode}`;
    try {
      const dataUrl = await toDataURL(shortLink, {
        width: 250,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff'
        }
      });
      setQrCodeData({
        visible: true,
        url: shortLink,
        title: urlObj.title || 'Shortened Link',
        dataUrl
      });
    } catch (err) {
      showToast('Failed to generate QR Code', true);
    }
  };

  // Edit Handlers
  const handleOpenEdit = (urlObj) => {
    setEditUrl({
      ...urlObj,
      // Format expiresAt for HTML datetime-local
      expiresAt: urlObj.expiresAt ? new Date(urlObj.expiresAt).toISOString().substring(0, 16) : ''
    });
  };

  const handleSaveEdit = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/url/${editUrl._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          originalUrl: editUrl.originalUrl,
          title: editUrl.title,
          expiresAt: editUrl.expiresAt ? new Date(editUrl.expiresAt).toISOString() : null
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update URL');
      }

      showToast('URL updated successfully!');
      setUrls(urls.map(u => u._id === editUrl._id ? data : u));
      setEditUrl(null);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  // Delete Handlers
  const handleDelete = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/url/${deleteId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete URL');
      }

      showToast('URL deleted successfully!');
      setUrls(urls.filter(u => u._id !== deleteId));
      setDeleteId(null);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  // Bulk CSV Handlers
  const parseCSV = (csvText) => {
    const lines = csvText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 0) return [];
    
    let headers = ['originalurl', 'title', 'customalias', 'expiresat'];
    let startIdx = 0;
    
    const firstLine = lines[0].toLowerCase();
    if (firstLine.includes('url') || firstLine.includes('original') || firstLine.includes('alias')) {
      headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
      startIdx = 1;
    }
    
    const parsedUrls = [];
    for (let i = startIdx; i < lines.length; i++) {
      const values = [];
      let currentVal = '';
      let inQuotes = false;
      const line = lines[i];
      
      for (let charIdx = 0; charIdx < line.length; charIdx++) {
        const char = line[charIdx];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(currentVal.trim());
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim());
      
      const item = {};
      headers.forEach((header, idx) => {
        const val = values[idx] ? values[idx].replace(/['"]/g, '') : '';
        if (header.includes('original') || header === 'url') {
          item.originalUrl = val;
        } else if (header.includes('title')) {
          item.title = val;
        } else if (header.includes('alias')) {
          item.customAlias = val;
        } else if (header.includes('expire') || header.includes('date')) {
          item.expiresAt = val;
        }
      });
      
      if (item.originalUrl) {
        parsedUrls.push(item);
      }
    }
    return parsedUrls;
  };

  const handleBulkSubmit = async () => {
    if (!csvText.trim()) {
      showToast('Please enter CSV data', true);
      return;
    }

    setBulkProcessing(true);
    setBulkResults(null);

    try {
      const parsed = parseCSV(csvText);
      if (parsed.length === 0) {
        throw new Error('No valid URLs found in CSV input');
      }

      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/url/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ urls: parsed })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to process bulk URLs');
      }

      setBulkResults(data);
      showToast(`Processed bulk URLs: ${data.success.length} succeeded, ${data.failed.length} failed`);
      
      // Reload url list
      fetchUrls();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setBulkProcessing(false);
    }
  };

  // Stats summaries
  const totalUrls = urls.length;
  const totalClicks = urls.reduce((sum, u) => sum + u.clicks, 0);
  const mostPopular = urls.length > 0 ? [...urls].sort((a,b) => b.clicks - a.clicks)[0] : null;

  return (
    <div className="dashboard-wrapper">
      
      {/* Stats Summary Panel */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon">
            <Link2 size={24} />
          </div>
          <div>
            <div className="stat-value">{totalUrls}</div>
            <div className="stat-label">Total Links</div>
          </div>
        </div>
        
        <div className="glass-card stat-card">
          <div className="stat-icon secondary">
            <BarChart3 size={24} />
          </div>
          <div>
            <div className="stat-value">{totalClicks}</div>
            <div className="stat-label">Total Clicks</div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon success">
            <Calendar size={24} />
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: '1.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '170px' }}>
              {mostPopular && mostPopular.clicks > 0 ? mostPopular.title : 'N/A'}
            </div>
            <div className="stat-label">
              {mostPopular && mostPopular.clicks > 0 ? `Top Link (${mostPopular.clicks} clicks)` : 'Top Link'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Action Block: Shortener Form */}
      <div className="glass-card shortener-section">
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Create Short Link</h2>
        
        <form onSubmit={handleShorten} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="shortener-form-row">
            <input 
              type="text" 
              placeholder="Paste your long URL here... (e.g. https://github.com/facebook/react)" 
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              className="input-field"
              required
            />
            <input 
              type="text" 
              placeholder="Title / Name (Optional)" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn btn-primary" disabled={shortening}>
              {shortening ? 'Creating...' : 'Shorten'}
            </button>
          </div>

          <div 
            className="advanced-options-trigger" 
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            <span>Advanced Options (Custom Alias, Expiration)</span>
          </div>

          {showAdvanced && (
            <div className="advanced-options-panel">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Custom Alias (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. react-docs" 
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Link Expiration (Optional)</label>
                <input 
                  type="datetime-local" 
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="input-field"
                  min={new Date().toISOString().substring(0, 16)}
                />
              </div>
            </div>
          )}
        </form>
      </div>

      {/* URLs Listing Header & Actions */}
      <div className="urls-header">
        <h3 style={{ fontSize: '1.2rem', fontWeight: 600 }}>My Shortened Links</h3>
        <button 
          className="btn btn-secondary" 
          onClick={() => {
            setShowBulkModal(true);
            setBulkResults(null);
            setCsvText('');
          }}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          <FileSpreadsheet size={16} />
          <span>Bulk Shorten CSV</span>
        </button>
      </div>

      {/* URL list view */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="glass-card skeleton" style={{ height: '80px' }}></div>
          <div className="glass-card skeleton" style={{ height: '80px' }}></div>
        </div>
      ) : urls.length === 0 ? (
        <div className="glass-card empty-state">
          <div className="empty-state-icon">🔗</div>
          <h4>No shortened URLs yet</h4>
          <p style={{ color: 'var(--text-muted)' }}>Enter a long link above to generate your first clean short URL.</p>
        </div>
      ) : (
        <div className="urls-list">
          {urls.map((url) => {
            const isExpired = url.expiresAt && new Date(url.expiresAt) < new Date();
            const formattedExpiry = url.expiresAt ? new Date(url.expiresAt).toLocaleDateString() : '';
            return (
              <div key={url._id} className="glass-card url-card" style={isExpired ? { borderColor: 'rgba(245, 158, 11, 0.3)' } : {}}>
                <div className="url-card-info">
                  <div className="url-card-title">{url.title || 'Shortened Link'}</div>
                  <a 
                    href={`${BASE_REDIRECT_URL}/${url.shortCode}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="url-card-short"
                  >
                    {url.shortCode}
                  </a>
                  <div className="url-card-original" title={url.originalUrl}>
                    {url.originalUrl}
                  </div>
                  
                  <div className="url-card-meta">
                    <span>📅 Created: {new Date(url.createdAt).toLocaleDateString()}</span>
                    {url.expiresAt && (
                      <span style={isExpired ? { color: 'var(--warning)' } : {}}>
                        ⏳ {isExpired ? 'Expired' : 'Expires'}: {formattedExpiry}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div className="url-card-clicks">
                    <span className="clicks-number">{url.clicks}</span>
                    <span className="clicks-label">clicks</span>
                  </div>

                  <div className="url-card-actions">
                    <button 
                      className="btn btn-secondary btn-icon"
                      onClick={() => handleCopy(url.shortCode, url._id)}
                      title="Copy short link"
                    >
                      {copiedId === url._id ? <Check size={16} style={{ color: 'var(--success)' }} /> : <Copy size={16} />}
                    </button>

                    <button 
                      className="btn btn-secondary btn-icon"
                      onClick={() => generateQRCode(url)}
                      title="Show QR Code"
                    >
                      <QrCode size={16} />
                    </button>

                    <button 
                      className="btn btn-secondary btn-icon"
                      onClick={() => {
                        setSelectedUrlId(url._id);
                        setView('analytics');
                      }}
                      title="View Analytics"
                    >
                      <BarChart3 size={16} />
                    </button>

                    <button 
                      className="btn btn-secondary btn-icon"
                      onClick={() => handleOpenEdit(url)}
                      title="Edit Link"
                    >
                      <Edit3 size={16} />
                    </button>

                    <button 
                      className="btn btn-secondary btn-icon"
                      onClick={() => setDeleteId(url._id)}
                      style={{ color: 'var(--danger)' }}
                      title="Delete Link"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= EDIT MODAL ================= */}
      {editUrl && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit Shortened URL</h4>
              <button className="btn btn-secondary btn-icon" onClick={() => setEditUrl(null)}>&times;</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Original URL</label>
                <input 
                  type="text" 
                  value={editUrl.originalUrl}
                  onChange={(e) => setEditUrl({ ...editUrl, originalUrl: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="form-group">
                <label>Title</label>
                <input 
                  type="text" 
                  value={editUrl.title}
                  onChange={(e) => setEditUrl({ ...editUrl, title: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="form-group">
                <label>Link Expiration</label>
                <input 
                  type="datetime-local" 
                  value={editUrl.expiresAt}
                  onChange={(e) => setEditUrl({ ...editUrl, expiresAt: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditUrl(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {deleteId && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title" style={{ color: 'var(--danger)' }}>Confirm Deletion</h4>
              <button className="btn btn-secondary btn-icon" onClick={() => setDeleteId(null)}>&times;</button>
            </div>
            
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>
                Are you sure you want to delete this shortened URL? This action will permanently delete this link and all associated visit logs. This action cannot be undone.
              </p>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn btn-danger" style={{ background: 'var(--danger)', color: '#fff' }} onClick={handleDelete}>Delete Permanently</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= QR CODE MODAL ================= */}
      {qrCodeData.visible && (
        <div className="modal-overlay" onClick={() => setQrCodeData({ ...qrCodeData, visible: false })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h4 className="modal-title">QR Code</h4>
              <button className="btn btn-secondary btn-icon" onClick={() => setQrCodeData({ ...qrCodeData, visible: false })}>&times;</button>
            </div>

            <div className="modal-body qr-container">
              <div className="qr-image-wrapper">
                <img src={qrCodeData.dataUrl} alt="QR Code" />
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', wordBreak: 'break-all' }}>
                {qrCodeData.url}
              </p>
            </div>

            <div className="modal-footer">
              <a 
                href={qrCodeData.dataUrl} 
                download={`qrcode_${qrCodeData.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.png`}
                className="btn btn-primary"
              >
                <Download size={16} />
                <span>Download PNG</span>
              </a>
              <button className="btn btn-secondary" onClick={() => setQrCodeData({ ...qrCodeData, visible: false })}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= BULK CSV MODAL ================= */}
      {showBulkModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h4 className="modal-title">Bulk URL Shortener</h4>
              <button className="btn btn-secondary btn-icon" onClick={() => setShowBulkModal(false)}>&times;</button>
            </div>

            <div className="modal-body">
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Input comma-separated data to shorten multiple URLs at once. You can include headers: <code>originalUrl,title,customAlias,expiresAt</code>.
              </p>

              <div className="form-group">
                <label>CSV Data Input</label>
                <textarea 
                  rows="6"
                  placeholder="originalUrl,title,customAlias&#10;https://google.com,Google Search,google-search&#10;https://github.com,GitHub Portal,github-dev"
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="input-field"
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem', resize: 'vertical' }}
                />
              </div>

              {bulkProcessing && (
                <div style={{ margin: '1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="skeleton" style={{ width: '20px', height: '20px', borderRadius: '50%' }}></div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Processing URLs bulk list...</span>
                </div>
              )}

              {bulkResults && (
                <div style={{ marginTop: '1.25rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>Results Log:</div>
                  <div className="bulk-results-list">
                    {bulkResults.success.map((u, idx) => (
                      <div key={idx} className="bulk-result-item success">
                        <div>
                          <strong>Success:</strong> {u.title} &rarr; <code>{u.shortCode}</code>
                        </div>
                      </div>
                    ))}
                    {bulkResults.failed.map((f, idx) => (
                      <div key={idx} className="bulk-result-item failed">
                        <div>
                          <strong>Fail Line {f.index + 1}:</strong> <span style={{ wordBreak: 'break-all' }}>{f.url}</span>
                          <div className="bulk-result-error">{f.error}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Close</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={bulkProcessing}>
                Start Bulk Processing
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;
