import { useEffect, useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { SectionLoader } from '../../components/Loaders';
import { announcementApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';

const CATEGORIES = [
  'Water Supply Interruption',
  'Pipeline Leakage',
  'Maintenance Notice',
  'Emergency Alert',
  'Supply Restoration',
  'General Announcement',
];
const PRIORITIES = ['Low','Medium','High','Critical'];

const SendAnnouncements = () => {
  const toast = useToast();
  const [form, setForm] = useState({ title:'', message:'', category:'General Announcement', priority:'Medium', recipientType:'all', area:'' });
  const [areas, setAreas] = useState([]);
  const [loadingAreas, setLoadingAreas] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState({ announcements: [], pagination: null });
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const loadAreas = async () => {
    setLoadingAreas(true);
    try { const r = await announcementApi.areas(); setAreas(r.data.data.areas || []); }
    catch { setAreas([]); }
    finally { setLoadingAreas(false); }
  };
  const loadHistory = async (p = page) => {
    setLoadingHistory(true);
    try { const r = await announcementApi.list({ page: p, limit: 8 }); setHistory({ announcements: r.data.data.announcements, pagination: r.data.data.pagination }); }
    catch (err) { toast.error(getErrorMessage(err, 'Could not load announcement history.')); }
    finally { setLoadingHistory(false); }
  };

  useEffect(() => { loadAreas(); }, []);
  useEffect(() => { loadHistory(page); /* eslint-disable-next-line */ }, [page]);

  const onChange = (e) => setForm((c) => ({ ...c, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Announcement title is required.');
    if (!form.message.trim()) return setError('Announcement message is required.');
    if (form.recipientType === 'area' && !form.area) return setError('Select an area for area-based announcements.');
    setSubmitting(true);
    try {
      const payload = { ...form, title: form.title.trim(), message: form.message.trim() };
      if (payload.recipientType !== 'area') delete payload.area;
      const r = await announcementApi.create(payload);
      toast.success(`Announcement sent to ${r.data.data.announcement.recipientCount} resident(s).`);
      setForm({ title:'', message:'', category:'General Announcement', priority:'Medium', recipientType:'all', area:'' });
      setPage(1);
      loadHistory(1);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send announcement.'));
    } finally { setSubmitting(false); }
  };

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Admin Announcement Centre</h1><p>Create and send in-app announcements to all residents or a selected area. Residents receive these in their Notification Centre.</p></div></div>

      <div className="card card-pad">
        <div className="card-head"><div><h2>Create announcement</h2><p>Fill in the details and send. The announcement is saved in MongoDB and delivered as in-app notifications to the selected residents.</p></div></div>
        {error ? <div className="notice warning" style={{ marginBottom: 12 }}>{error}</div> : null}
        <form className="form" onSubmit={submit}>
          <div className="grid grid-2">
            <div className="field"><label htmlFor="title">Announcement title</label><input id="title" name="title" className="input" value={form.title} onChange={onChange} maxLength={160} placeholder="e.g. Scheduled maintenance in your area" required /></div>
            <div className="field"><label htmlFor="category">Category</label>
              <select id="category" name="category" className="select" value={form.category} onChange={onChange}>{CATEGORIES.map((c)=><option key={c} value={c}>{c}</option>)}</select>
            </div>
          </div>
          <div className="field"><label htmlFor="message">Message</label><textarea id="message" name="message" className="textarea" rows={4} value={form.message} onChange={onChange} maxLength={4000} placeholder="Write a clear announcement for residents..." required /></div>
          <div className="grid grid-3">
            <div className="field"><label htmlFor="priority">Priority</label><select id="priority" name="priority" className="select" value={form.priority} onChange={onChange}>{PRIORITIES.map((p)=><option key={p} value={p}>{p}</option>)}</select></div>
            <div className="field"><label htmlFor="recipientType">Recipients</label>
              <select id="recipientType" name="recipientType" className="select" value={form.recipientType} onChange={onChange}>
                <option value="all">All registered residents</option>
                <option value="area">Residents in a selected area</option>
              </select>
            </div>
            <div className="field"><label htmlFor="area">Area/locality {form.recipientType==='area' ? '(required)' : '(optional)'}</label>
              <select id="area" name="area" className="select" value={form.area} onChange={onChange} disabled={form.recipientType!=='area' || loadingAreas}>
                <option value="">{loadingAreas ? 'Loading areas...' : 'Select area'}</option>
                {areas.map((a)=><option key={a} value={a}>{a}</option>)}
              </select>
              <div className="hint">Area targeting uses resident profile locality (set by residents in Profile). If no areas appear, ask residents to set locality.</div>
            </div>
          </div>
          <div><button type="submit" className="btn btn-primary" disabled={submitting}><Send size={16} /> {submitting ? 'Sending...' : 'Send announcement'}</button></div>
        </form>
      </div>

      <div className="card card-pad">
        <div className="card-head"><div><h2>Announcement history</h2><p>Previously sent admin announcements.</p></div></div>
        {loadingHistory ? <SectionLoader message="Loading announcements..." /> : history.announcements.length === 0 ? (
          <EmptyState icon={Megaphone} title="No announcements sent yet" message="Announcements you send will appear here with recipient counts." />
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ minWidth: 760 }}>
              <thead><tr><th>Title</th><th>Category</th><th>Priority</th><th>Recipients</th><th>Count</th><th>Sent</th><th>Sender</th></tr></thead>
              <tbody>
                {history.announcements.map((a) => (
                  <tr key={a._id}>
                    <td><div className="cell-main">{a.title}</div><div className="cell-sub">{a.message.length > 80 ? `${a.message.slice(0,80)}...` : a.message}</div></td>
                    <td>{a.category}</td>
                    <td><span className={`badge ${a.priority==='Critical'?'badge-rejected':a.priority==='High'?'badge-pending':a.priority==='Medium'?'badge-progress':'badge-resolved'}`}>{a.priority}</span></td>
                    <td>{a.recipientType === 'all' ? 'All residents' : `Area: ${a.area || '—'}`}</td>
                    <td>{a.recipientCount}</td>
                    <td>{formatDateTime(a.createdAt)}</td>
                    <td>{a.sender?.name || 'Admin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={history.pagination?.page || 1} totalPages={history.pagination?.totalPages || 1} total={history.pagination?.total || 0} onChange={setPage} />
      </div>
    </div>
  );
};

export default SendAnnouncements;

