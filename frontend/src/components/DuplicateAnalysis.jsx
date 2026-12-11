import { AlertTriangle, GitCompareArrows, ShieldCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatDateTime } from '../utils/format';

const Signal = ({ label, value }) => (
  <div className="kv">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

const ComparisonCard = ({ title, complaint, trackingId }) => (
  <div className="dup-col">
    <div className="dup-col-head">
      <span className="text-xs muted">{title}</span>
      <span className="mono text-xs">{trackingId || '—'}</span>
    </div>
    <h4>{complaint?.title || '—'}</h4>
    <div className="row wrap" style={{ gap: 6, marginBottom: 8 }}>
      <StatusBadge status={complaint?.status || 'Pending'} />
      <PriorityBadge priority={complaint?.priority || 'Medium'} />
    </div>
    <p className="dup-col-desc">
      {complaint?.description || 'No description available.'}
    </p>
    <div className="dup-col-meta">
      <span>{complaint?.category || '—'}</span>
      <span>{formatDateTime(complaint?.createdAt)}</span>
    </div>
  </div>
);

const DuplicateAnalysis = ({ complaint, admin = false }) => {
  if (!complaint) return null;

  const analysis = complaint.duplicateAnalysis || null;
  const linked =
    complaint.duplicateOf && typeof complaint.duplicateOf === 'object'
      ? complaint.duplicateOf
      : null;
  const possibleDuplicate = Boolean(
    complaint.isDuplicate || analysis?.isPossibleDuplicate
  );

  if (!admin && !possibleDuplicate) return null;

  if (!possibleDuplicate) {
    return (
      <div className="card card-pad">
        <div className="card-head">
          <div>
            <h2>Duplicate analysis</h2>
            <p>
              Compared with recent complaints in the same category using
              description similarity and, when available, location proximity.
            </p>
          </div>
          <span className="badge badge-resolved">
            <ShieldCheck size={13} /> No duplicate found
          </span>
        </div>
        <p className="text-sm muted" style={{ marginTop: 4 }}>
          {analysis?.reason ||
            'No duplicate analysis is stored for this complaint. It may have been submitted before this feature was introduced.'}
        </p>
      </div>
    );
  }

  const linkedTrackingId = linked?.trackingId || null;

  return (
    <div className="card card-pad dup-panel">
      <div className="card-head">
        <div>
          <h2>Duplicate analysis</h2>
          <p>
            This complaint was flagged as a possible duplicate. Nothing is
            merged or rejected automatically.
          </p>
        </div>
        <span className="badge badge-dup">Possible duplicate</span>
      </div>

      <div className="notice warning">
        <AlertTriangle size={17} />
        <span>
          {admin ? (
            <>
              This complaint was flagged at submission time against related
              complaint{' '}
              <strong>{linkedTrackingId || 'reference unavailable'}</strong>.
              Both records remain separate and are reviewed independently.
            </>
          ) : (
            <>
              A recent complaint in the same category looks similar. Related
              reference:{' '}
              <strong>{linkedTrackingId || 'reference unavailable'}</strong>.
              Your complaint is still recorded and will be reviewed separately.
            </>
          )}
        </span>
      </div>

      {analysis?.reason ? <p className="dup-reason">{analysis.reason}</p> : null}

      {analysis ? (
        <div className="kv-grid dup-signals">
          <Signal
            label="Description similarity"
            value={`${Math.round((analysis.descriptionSimilarity || 0) * 100)}%`}
          />
          <Signal
            label="Distance"
            value={
              Number.isFinite(analysis.distanceMeters)
                ? `${Math.round(analysis.distanceMeters)} m`
                : 'Not available'
            }
          />
          <Signal
            label="Match score"
            value={`${Math.round((analysis.score || 0) * 100)}%`}
          />
          <Signal
            label="Checked at"
            value={formatDateTime(analysis.checkedAt)}
          />
        </div>
      ) : null}

      {admin && linked ? (
        <div style={{ marginTop: 18 }}>
          <div className="row" style={{ gap: 8, marginBottom: 10 }}>
            <GitCompareArrows size={16} style={{ color: 'var(--primary)' }} />
            <strong className="text-sm">Side-by-side comparison</strong>
          </div>
          <div className="dup-compare">
            <ComparisonCard
              title="This complaint"
              complaint={complaint}
              trackingId={complaint.trackingId}
            />
            <ComparisonCard
              title="Related complaint"
              complaint={linked}
              trackingId={linked.trackingId}
            />
          </div>
        </div>
      ) : null}

      {admin && !linked ? (
        <p className="text-sm muted" style={{ marginTop: 12 }}>
          The related complaint record could not be loaded for comparison.
        </p>
      ) : null}
    </div>
  );
};

export default DuplicateAnalysis;
