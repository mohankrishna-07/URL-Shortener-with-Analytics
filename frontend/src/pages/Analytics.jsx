import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, BarChart3, Clock, Globe, Laptop, RefreshCw, 
  ExternalLink, Calendar, HelpCircle 
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip as ChartTooltip,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899'];

const Analytics = ({ urlId, setView, showToast, baseRedirectUrl }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = `http://${window.location.hostname}:5000/api`;
  const BASE_REDIRECT_URL = baseRedirectUrl || 'http://localhost:5000/r';

  useEffect(() => {
    fetchAnalytics();
  }, [urlId]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/analytics/${urlId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const resData = await response.json();
      if (response.ok) {
        setData(resData);
      } else {
        throw new Error(resData.message || 'Failed to fetch analytics');
      }
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div className="analytics-header-section">
          <div className="skeleton" style={{ width: '150px', height: '20px' }}></div>
          <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: '50%' }}></div>
        </div>
        <div className="analytics-cards-row">
          <div className="glass-card skeleton" style={{ height: '100px' }}></div>
          <div className="glass-card skeleton" style={{ height: '100px' }}></div>
          <div className="glass-card skeleton" style={{ height: '100px' }}></div>
        </div>
        <div className="glass-card skeleton" style={{ height: '350px' }}></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-card empty-state">
        <div className="empty-state-icon">⚠️</div>
        <h4>Failed to load analytics</h4>
        <button className="btn btn-secondary" onClick={() => setView('dashboard')}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  const { 
    url, totalClicks, lastVisited, recentVisits, 
    dailyStats, deviceStats, browserStats, osStats, countryStats 
  } = data;

  const shortLink = `${BASE_REDIRECT_URL}/${url.shortCode}`;

  return (
    <div className="analytics-wrapper">
      {/* Header Navigation */}
      <div className="analytics-header-section">
        <a href="#" className="analytics-back-link" onClick={() => setView('dashboard')}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </a>
        
        <button className="btn btn-secondary btn-icon" onClick={fetchAnalytics} title="Refresh Data">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* URL Meta details card */}
      <div className="glass-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
              {url.title || 'Shortened Link Analytics'}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a href={shortLink} target="_blank" rel="noopener noreferrer" className="url-card-short" style={{ fontSize: '1.25rem' }}>
                {url.shortCode} <ExternalLink size={14} style={{ display: 'inline' }} />
              </a>
              <span style={{ color: 'var(--text-muted)' }}>&rarr;</span>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', wordBreak: 'break-all' }}>
                {url.originalUrl}
              </span>
            </div>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'right' }}>
            <div>Created: {new Date(url.createdAt).toLocaleString()}</div>
            {url.expiresAt && (
              <div style={new Date(url.expiresAt) < new Date() ? { color: 'var(--warning)' } : {}}>
                Expires: {new Date(url.expiresAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overview stats cards */}
      <div className="analytics-cards-row">
        <div className="glass-card stat-card">
          <div className="stat-icon">
            <BarChart3 size={20} />
          </div>
          <div>
            <div className="stat-value">{totalClicks}</div>
            <div className="stat-label">Total Clicks</div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon secondary">
            <Clock size={20} />
          </div>
          <div>
            <div className="stat-value" style={{ fontSize: '1.1rem' }}>
              {lastVisited ? new Date(lastVisited).toLocaleDateString() : 'Never'}
            </div>
            <div className="stat-label">
              {lastVisited ? new Date(lastVisited).toLocaleTimeString() : 'Last Click Timestamp'}
            </div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon success">
            <Globe size={20} />
          </div>
          <div>
            <div className="stat-value">
              {countryStats.length > 0 ? countryStats.sort((a,b) => b.value - a.value)[0].name : 'N/A'}
            </div>
            <div className="stat-label">Top Location</div>
          </div>
        </div>
      </div>

      {/* Main Charts: Daily click trends (Line Chart) */}
      <div className="glass-card" style={{ marginBottom: '2.5rem' }}>
        <div className="chart-title">
          <Calendar size={18} style={{ color: 'var(--primary)' }} />
          <span>Clicks Over Time (Last 7 Days)</span>
        </div>
        <div className="chart-wrapper">
          {dailyStats.length === 0 || dailyStats.reduce((sum, item) => sum + item.clicks, 0) === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              No click history recorded yet. Share your link to collect statistics!
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                <ChartTooltip 
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="clicks" 
                  stroke="url(#colorClicks)" 
                  strokeWidth={3} 
                  dot={{ r: 4, stroke: '#3b82f6', strokeWidth: 2, fill: '#0b0f19' }} 
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Breakdowns Row (Device Pie and Browser Bar) */}
      <div className="analytics-chart-row">
        {/* Device breakdown Pie Chart */}
        <div className="glass-card">
          <div className="chart-title">
            <Laptop size={18} style={{ color: 'var(--secondary)' }} />
            <span>Devices Breakdown</span>
          </div>
          <div className="chart-wrapper" style={{ height: '250px' }}>
            {deviceStats.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                No device data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deviceStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {deviceStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartTooltip 
                    contentStyle={{ backgroundColor: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc' }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Browser breakdown Bar Chart */}
        <div className="glass-card">
          <div className="chart-title">
            <Globe size={18} style={{ color: 'var(--success)' }} />
            <span>Top Browsers</span>
          </div>
          <div className="chart-wrapper" style={{ height: '250px' }}>
            {browserStats.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                No browser data
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={browserStats.slice(0, 5)} layout="vertical" margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={10} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" stroke="var(--text-muted)" fontSize={10} width={70} />
                  <ChartTooltip 
                    contentStyle={{ backgroundColor: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc' }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {browserStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Visitor Log Table */}
      <div className="glass-card">
        <h3 style={{ fontSize: '1.20rem', fontWeight: 600, marginBottom: '1.25rem' }}>Recent Visits Log</h3>
        
        {recentVisits.length === 0 ? (
          <div style={{ padding: '2rem 0', textCenter: 'center', color: 'var(--text-muted)', textAlign: 'center' }}>
            No visit logs available yet.
          </div>
        ) : (
          <div className="table-container">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>IP Address</th>
                  <th>Country</th>
                  <th>Browser</th>
                  <th>OS</th>
                  <th>Device</th>
                </tr>
              </thead>
              <tbody>
                {recentVisits.map((visit) => (
                  <tr key={visit._id}>
                    <td>{new Date(visit.timestamp).toLocaleString()}</td>
                    <td><code>{visit.ipAddress}</code></td>
                    <td>{visit.country}</td>
                    <td>{visit.browser}</td>
                    <td>{visit.os}</td>
                    <td>
                      <span className="device-badge">{visit.device}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default Analytics;
