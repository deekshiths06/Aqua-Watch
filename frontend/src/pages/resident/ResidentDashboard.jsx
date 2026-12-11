import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  PlusCircle,
  Wrench,
} from 'lucide-react';
import StatCard from '../../components/StatCard';
import MapView from '../../components/MapView';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SectionLoader } from '../../components/Loaders';
import WaterPulse from '../../components/WaterPulse';
import { complaintApi, getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { complaintCoordinates, formatDate } from '../../utils/format';

const ResidentDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const { data } = await complaintApi.mine({ limit: 100 });
        if (active) setComplaints(data.data.complaints);
      } catch (err) {
        if (active) {
          const message = getErrorMessage(err, 'Could not load your complaints.');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(
    () => ({
      total: complaints.length,
      pending: complaints.filter((item) => item.status === 'Pending').length,
      inProgress: complaints.filter((item) => item.status === 'In Progress')
        .length,
      resolved: complaints.filter((item) => item.status === 'Resolved').length,
    }),
    [complaints]
  );

  const recent = complaints.slice(0, 5);

  const duplicateReferences = complaints
    .filter((item) => item.isDuplicate)
    .map((item) =>
      item.duplicateOf && typeof item.duplicateOf === 'object'
        ? item.duplicateOf.trackingId
        : null
    )
    .filter(Boolean);

  const duplicateCount = complaints.filter((item) => item.isDuplicate).length;

  const openComplaints = complaints.filter((item) =>
    ['Pending', 'In Progress'].includes(item.status)
  );

  const markers = openComplaints
    .map((item) => {
      const coords = complaintCoordinates(item);
      if (!coords) return null;
      return {
        id: item._id,
        lat: coords.lat,
        lng: coords.lng,
        title: item.title,
        trackingId: item.trackingId,
        status: item.status,
      };
    })
    .filter(Boolean);

  if (loading) return <SectionLoader message="Loading your dashboard€¦" />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Hello, {user?.name?.split(' ')[0] || 'Resident'}</h1>
          <p>Here is an overview of your reported water issues.</p>
        </div>
        <div className="page-head-actions">
          <Link to="/app/submit" className="btn btn-primary">
            <PlusCircle size={16} /> Report an issue
          </Link>
        </div>
      </div>

      {error ? (
        <div className="notice warning">{error}</div>
      ) : null}

      {duplicateCount > 0 ? (
        <div className="notice warning">
          <AlertTriangle size={17} />
          <span>
            {duplicateCount} of your complaints may relate to a recent report
            {duplicateReferences.length
              ? ` (${duplicateReferences.slice(0, 3).join(', ')})`
              : ''}
            . Nothing has been merged or rejected €” open the complaint to view
            the related reference. Your submission remains under review.
          </span>
        </div>
      ) : null}

      <div className="grid grid-stats">
        <StatCard
          icon={ClipboardList}
          label="Total complaints"
          value={counts.total}
          tone="blue"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={counts.pending}
          tone="amber"
        />
        <StatCard
          icon={Wrench}
          label="In progress"
          value={counts.inProgress}
          tone="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={counts.resolved}
          tone="green"
        />
      </div>

      <div id="water-pulse">
        <div className="section-title-row"><div><h2 style={{fontSize:'1.05rem',fontWeight:800}}>Community Water Pulse</h2><p className="muted text-sm">Area-wise complaint activity based on real reports (not an official water-quality measurement).</p></div></div>
        <WaterPulse compact />
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Recent complaints</h2>
              <p>Your latest submissions and their current status.</p>
            </div>
            <Link to="/app/complaints" className="card-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              icon={Droplets}
              title="No complaints yet"
              message="Report your first water issue and it will appear here."
              action={
                <Link to="/app/submit" className="btn btn-primary btn-sm">
                  Report an issue
                </Link>
              }
            />
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {recent.map((complaint) => (
                <Link
                  key={complaint._id}
                  to={`/app/complaints/${complaint._id}`}
                  className="visual-row"
                  style={{ alignItems: 'flex-start' }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="strong text-sm">{complaint.title}</div>
                    <div className="text-xs muted" style={{ marginTop: 3 }}>
                      {complaint.trackingId} · {complaint.category} ·{' '}
                      {formatDate(complaint.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={complaint.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Open issues map</h2>
              <p>Locations of your active complaints.</p>
            </div>
          </div>
          {markers.length > 0 ? (
            <MapView
              markers={markers}
              center={[markers[0].lat, markers[0].lng]}
              zoom={12}
              height={300}
            />
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No open issues"
              message="You have no active complaints on the map right now."
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ResidentDashboard;

