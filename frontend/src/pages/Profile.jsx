import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { LogOut, Mail, MapPin, Phone, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, initials } from '../utils/format';

const Profile = () => {
  const { user, logout, updateProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    locality: user?.locality || '',
  });

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  };

  const onChange = (e) => setForm((c) => ({ ...c, [e.target.name]: e.target.value }));

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>My profile</h1>
          <p>Your account details registered with AquaWatch.</p>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <div className="row" style={{ gap: 16, marginBottom: 22 }}>
            <div className="avatar lg">{initials(user?.name)}</div>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
                {user?.name}
              </h2>
              <span
                className={`badge ${user?.role === 'admin' ? 'badge-progress' : 'badge-resolved'}`}
                style={{ marginTop: 8 }}
              >
                {user?.role === 'admin' ? 'Administrator' : 'Resident'}
              </span>
            </div>
          </div>

          <hr className="divider" style={{ marginBottom: 18 }} />

          <div className="stack" style={{ gap: 18 }}>
            <div className="row" style={{ gap: 12 }}>
              <div className="notif-icon"><Mail size={17} /></div>
              <div className="kv"><span>Email address</span><strong>{user?.email}</strong></div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="notif-icon"><Phone size={17} /></div>
              <div className="kv"><span>Phone number</span><strong>{user?.phone || 'Not provided'}</strong></div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="notif-icon"><MapPin size={17} /></div>
              <div className="kv"><span>Locality / area</span><strong>{user?.locality || 'Not set'}</strong></div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="notif-icon"><UserRound size={17} /></div>
              <div className="kv"><span>Member since</span><strong>{formatDate(user?.createdAt)}</strong></div>
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card card-pad">
            <div className="card-head"><div><h2>Update profile</h2><p>Set your locality to receive area-based admin announcements (optional).</p></div></div>
            <form className="form" onSubmit={onSave}>
              <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" className="input" value={form.name} onChange={onChange} /></div>
              <div className="field"><label htmlFor="phone">Phone number</label><input id="phone" name="phone" className="input" value={form.phone} onChange={onChange} /></div>
              <div className="field"><label htmlFor="locality">Locality / area (optional)</label><input id="locality" name="locality" className="input" value={form.locality} onChange={onChange} placeholder="e.g. Shivaji Nagar" /><div className="hint">Used only for targeted admin announcements. You can leave this blank.</div></div>
              <button type="submit" className="btn btn-primary" disabled={saving}><Save size={16} /> {saving ? 'Saving...' : 'Save profile'}</button>
            </form>
          </div>

          <div className="card card-pad">
            <div className="row" style={{ gap: 10, marginBottom: 10 }}>
              <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Account security</h2>
            </div>
            <p className="text-sm muted" style={{ lineHeight: 1.7 }}>
              Your password is securely hashed with bcrypt and is never stored or displayed in plain text. Sessions are protected with a signed JWT and automatically cleared when you sign out.
            </p>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>Session</h2>
            <p className="text-sm muted" style={{ marginBottom: 16 }}>Sign out of your AquaWatch account on this device.</p>
            <button type="button" className="btn btn-danger" onClick={handleLogout}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
