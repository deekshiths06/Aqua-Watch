import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Droplets, MapPin, RefreshCw } from 'lucide-react';
import EmptyState from './EmptyState';
import { SectionLoader } from './Loaders';
import { analyticsApi, getErrorMessage } from '../api/client';
import { formatDateTime } from '../utils/format';

const scoreTone = (score) => (score >= 70 ? 'badge-rejected' : score >= 40 ? 'badge-pending' : 'badge-resolved');

const WaterPulse = ({ compact = false, admin = false }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ category: '', status: '', from: '', to: '' });

  const load = async (next = filters) => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: compact ? 6 : 20 };
      if (next.category) params.category = next.category;
      if (next.status) params.status = next.status;
      if (next.from) params.from = next.from;
      if (next.to) params.to = next.to;
      const res = await analyticsApi.waterPulse(params);
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load Community Water Pulse.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const onChange = (e) => setFilters((c) => ({ ...c, [e.target.name]: e.target.value }));
  const apply = (e) => { e.preventDefault(); load(filters); };
  const reset = () => { const f = { category: '', status: '', from: '', to: '' }; setFilters(f); load(f); };

  return (
    <div className="card card-pad">
      <div className="card-head">
        <div>
          <h2>Community Water Pulse</h2>
          <p>Area-level complaint activity from actual MongoDB records. Score is an indicator, not an official water-quality measurement.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => load()}><RefreshCw size={15} /> Refresh</button>
      </div>

      {admin ? (
        <form className="filter-bar" onSubmit={apply} style={{ marginBottom: 14 }}>
          <div className="field"><label>Category</label>
            <select name="category" className="select" value={filters.category} onChange={onChange}>
              <option value="">All categories</option>
              {['Leakage','No Supply','Low Pressure','Contaminated Water','Meter Issue','Billing','Other'].map((c)=><option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field"><label>Status</label>
            <select name="status" className="select" value={filters.status} onChange={onChange}>
              <option value="">All statuses</option>
              {['Pending','In Progress','Resolved','Rejected'].map((s)=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="field"><label>From</label><input type="date" name="from" className="input" value={filters.from} onChange={onChange} /></div>
          <div className="field"><label>To</label><input type="date" name="to" className="input" value={filters.to} onChange={onChange} /></div>
          <div className="row" style={{ gap: 8, alignSelf: 'flex-end' }}>
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Clear</button>
          </div>
        </form>
      ) : null}

      {error ? <div className="notice warning" style={{ marginBottom: 12 }}><AlertTriangle size={16} /><span>{error}</span></div> : null}
      {loading ? <SectionLoader message="Calculating water pulse..." /> : null}

      {!loading && data ? (
        <>
          <div className="grid grid-stats" style={{ marginBottom: 14 }}>
            <div className="stat-card"><div className="stat-icon blue"><Activity size={20} /></div><div><div className="stat-value">{data.totals.areasDetected}</div><div className="stat-label">Areas detected</div></div></div>
            <div className="stat-card"><div className="stat-icon amber"><Droplets size={20} /></div><div><div className="stat-value">{data.totals.unresolvedComplaints}</div><div className="stat-label">Unresolved complaints</div></div></div>
            <div className="stat-card"><div className="stat-icon green"><MapPin size={20} /></div><div><div className="stat-value">{data.totals.recent7DayComplaints}</div><div className="stat-label">Reports (last 7 days)</div></div></div>
            <div className="stat-card"><div className="stat-icon blue"><Activity size={20} /></div><div><div className="stat-value">{data.totals.complaintsAnalyzed}</div><div className="stat-label">Complaints analyzed</div></div></div>
          </div>

          {data.areas.length === 0 ? (
            <EmptyState icon={MapPin} title="No area data available" message="Not enough complaint location data for the selected filters. Submit/record complaints with locations to see area-level pulse." />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 720 }}>
                <thead><tr><th>Area</th><th>Issue score</th><th>Total</th><th>Unresolved</th><th>Top problem</th><th>Recent activity</th></tr></thead>
                <tbody>
                  {data.areas.map((area) => (
                    <tr key={area.id}>
                      <td>
                        <div className="cell-main">{area.label}</div>
                        <div className="cell-sub">{area.addresses?.[0] || 'Approximate cluster'}</div>
                      </td>
                      <td><span className={`badge ${scoreTone(area.issueScore)}`}>{area.issueScore} / 100 ({area.issueLevel})</span></td>
                      <td>{area.totalComplaints}</td>
                      <td>{area.unresolvedComplaints}</td>
                      <td>{area.topCategory} ({area.topCategoryCount})</td>
                      <td><div className="cell-main">{area.recent7DayComplaints} in 7 days</div><div className="cell-sub">Last: {area.lastReportedAt ? formatDateTime(area.lastReportedAt) : '—'}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="notice info" style={{ marginTop: 12 }}>
            <span><strong>How score is calculated:</strong> {data.methodology?.score} {data.methodology?.disclaimer}</span>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default WaterPulse;
