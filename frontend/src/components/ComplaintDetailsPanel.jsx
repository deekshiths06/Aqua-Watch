import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, User } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import MapView from './MapView';
import { complaintCoordinates, formatDateTime } from '../utils/format';

const ComplaintDetailsPanel = ({
  complaint,
  backTo,
  backLabel = 'Back',
  actions,
}) => {
  if (!complaint) return null;

  const coords = complaintCoordinates(complaint);
  const resident = complaint.resident;

  return (
    <div className="stack">
      <div className="card card-pad">
        <div className="row-between wrap" style={{ marginBottom: 16 }}>
          <div style={{ minWidth: 0 }}>
            {backTo ? (
              <Link
                to={backTo}
                className="card-link"
                style={{ marginBottom: 10 }}
              >
                <ArrowLeft size={15} /> {backLabel}
              </Link>
            ) : null}
            <h1
              style={{
                fontSize: '1.35rem',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                marginTop: 8,
              }}
            >
              {complaint.title}
            </h1>
            <div className="row wrap" style={{ marginTop: 10, gap: 8 }}>
              <span className="badge badge-neutral">
                {complaint.trackingId}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              {complaint.isDuplicate ? (
                <span className="badge badge-dup">Possible duplicate</span>
              ) : null}
            </div>
          </div>
          {actions ? <div className="row wrap">{actions}</div> : null}
        </div>

        <p
          style={{
            color: 'var(--ink-soft)',
            fontSize: '0.92rem',
            lineHeight: 1.7,
            whiteSpace: 'pre-wrap',
          }}
        >
          {complaint.description}
        </p>

        {complaint.images && complaint.images.length > 0 ? (
          <div style={{ marginTop: 18 }}>
            <img
              src={complaint.images[0]}
              alt="Complaint attachment"
              className="detail-image"
            />
          </div>
        ) : null}

        <div className="kv-grid" style={{ marginTop: 22 }}>
          <div className="kv">
            <span>Category</span>
            <strong>{complaint.category}</strong>
          </div>
          <div className="kv">
            <span>Priority</span>
            <strong>{complaint.priority}</strong>
          </div>
          <div className="kv">
            <span>Submitted</span>
            <strong>{formatDateTime(complaint.createdAt)}</strong>
          </div>
          <div className="kv">
            <span>Last updated</span>
            <strong>{formatDateTime(complaint.updatedAt)}</strong>
          </div>
          {resident && resident.name ? (
            <div className="kv">
              <span>Reported by</span>
              <strong>{resident.name}</strong>
            </div>
          ) : null}
          {complaint.address ? (
            <div className="kv">
              <span>Address</span>
              <strong>{complaint.address}</strong>
            </div>
          ) : null}
        </div>

        {coords ? (
          <div style={{ marginTop: 22 }}>
            <div className="row" style={{ marginBottom: 10, gap: 8 }}>
              <MapPin size={16} style={{ color: 'var(--primary)' }} />
              <strong className="text-sm">Location</strong>
              <span className="text-xs muted mono">
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            </div>
            <MapView
              markers={[
                {
                  id: complaint._id,
                  lat: coords.lat,
                  lng: coords.lng,
                  title: complaint.title,
                  trackingId: complaint.trackingId,
                  status: complaint.status,
                },
              ]}
              center={[coords.lat, coords.lng]}
              zoom={15}
              height={280}
            />
          </div>
        ) : null}
      </div>

      <div className="card card-pad">
        <div className="card-head">
          <div>
            <h2>Progress timeline</h2>
            <p>Every status and priority update is recorded here.</p>
          </div>
          <Clock size={18} style={{ color: 'var(--muted)' }} />
        </div>

        {complaint.history && complaint.history.length > 0 ? (
          <div className="timeline">
            {[...complaint.history].reverse().map((item, index) => (
              <div className="timeline-item" key={`${item.status}-${index}`}>
                <span className="timeline-dot" />
                <div className="timeline-body">
                  <strong>{item.status}</strong>
                  <p>{item.note || 'Status updated'}</p>
                  <time>{formatDateTime(item.changedAt)}</time>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted text-sm">No progress updates yet.</p>
        )}
      </div>

      {resident && (resident.email || resident.phone) ? (
        <div className="card card-pad">
          <div className="row" style={{ gap: 10 }}>
            <div className="notif-icon">
              <User size={18} />
            </div>
            <div>
              <strong className="text-sm">{resident.name}</strong>
              <p className="text-sm muted">
                {[resident.email, resident.phone].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ComplaintDetailsPanel;

