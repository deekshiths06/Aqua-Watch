import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, MapPin, PlusCircle } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { SectionLoader } from '../../components/Loaders';
import { complaintApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { STATUSES } from '../../utils/constants';

const FILTERS = ['All', ...STATUSES];

const MyComplaints = () => {
  const toast = useToast();
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ complaints: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 8 };
      if (filter !== 'All') params.status = filter;
      const response = await complaintApi.mine(params);
      setData({
        complaints: response.data.data.complaints,
        pagination: response.data.data.pagination,
      });
    } catch (err) {
      const message = getErrorMessage(err, 'Could not load your complaints.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [filter, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilter = (value) => {
    setFilter(value);
    setPage(1);
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>My complaints</h1>
          <p>Track the status of every water issue you have reported.</p>
        </div>
        <div className="page-head-actions">
          <Link to="/app/submit" className="btn btn-primary">
            <PlusCircle size={16} /> Report an issue
          </Link>
        </div>
      </div>

      <div className="tabs">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            className={`tab${filter === option ? ' active' : ''}`}
            onClick={() => handleFilter(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      {loading ? (
        <SectionLoader message="Loading complaints…" />
      ) : data.complaints.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title={
              filter === 'All'
                ? 'No complaints yet'
                : `No ${filter.toLowerCase()} complaints`
            }
            message="When you report a water issue it will show up here with live status updates."
            action={
              <Link to="/app/submit" className="btn btn-primary btn-sm">
                Report an issue
              </Link>
            }
          />
        </div>
      ) : (
        <div className="stack" style={{ gap: 12 }}>
          {data.complaints.map((complaint) => (
            <div className="card card-pad" key={complaint._id}>
              <div
                className="row-between wrap"
                style={{ alignItems: 'flex-start' }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="row wrap" style={{ gap: 8, marginBottom: 8 }}>
                    <span className="badge badge-neutral">
                      {complaint.trackingId}
                    </span>
                    <StatusBadge status={complaint.status} />
                    <PriorityBadge priority={complaint.priority} />
                  </div>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 700 }}>
                    {complaint.title}
                  </h3>
                  <p
                    className="text-sm muted"
                    style={{ marginTop: 5, maxWidth: 620 }}
                  >
                    {complaint.description.length > 160
                      ? `${complaint.description.slice(0, 160)}…`
                      : complaint.description}
                  </p>
                  <div
                    className="row wrap text-xs muted"
                    style={{ marginTop: 12, gap: 16 }}
                  >
                    <span>{complaint.category}</span>
                    <span className="row" style={{ gap: 5 }}>
                      <MapPin size={13} />
                      {complaint.address || 'Location pinned on map'}
                    </span>
                    <span>{formatDate(complaint.createdAt)}</span>
                  </div>
                </div>
                <Link
                  to={`/app/complaints/${complaint._id}`}
                  className="btn btn-outline btn-sm"
                >
                  View details <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}

          <Pagination
            page={data.pagination?.page || 1}
            totalPages={data.pagination?.totalPages || 1}
            total={data.pagination?.total || 0}
            onChange={setPage}
          />
        </div>
      )}
    </div>
  );
};

export default MyComplaints;
