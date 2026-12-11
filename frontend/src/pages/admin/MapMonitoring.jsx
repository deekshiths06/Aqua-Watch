import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import MapView from '../../components/MapView';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import EmptyState from '../../components/EmptyState';
import { SectionLoader } from '../../components/Loaders';
import { complaintApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { buildComplaintMarkers } from '../../utils/mapMarkers';
import {
  CATEGORIES,
  DEFAULT_MAP_CENTER,
  PRIORITIES,
  STATUSES,
  STATUS_COLORS,
} from '../../utils/constants';

const ALL = 'All';

const MapMonitoring = () => {
  const toast = useToast();
  const firstLoad = useRef(true);
  const [complaints, setComplaints] = useState([]);
  const [status, setStatus] = useState(ALL);
  const [category, setCategory] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (firstLoad.current) setLoading(true);
      else setFetching(true);
      setError('');

      const params = { limit: 100 };
      if (status !== ALL) params.status = status;
      if (category !== ALL) params.category = category;
      if (priority !== ALL) params.priority = priority;

      try {
        const { data } = await complaintApi.all(params);
        if (active) setComplaints(data.data.complaints);
      } catch (err) {
        if (active) {
          const message = getErrorMessage(err, 'Could not load the map data.');
          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) {
          setLoading(false);
          setFetching(false);
          firstLoad.current = false;
        }
      }
    };

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, category, priority]);

  const filtered = complaints;

  const { markers, skippedCount } = useMemo(
    () => buildComplaintMarkers(filtered),
    [filtered]
  );

  const center =
    markers.length > 0 ? [markers[0].lat, markers[0].lng] : DEFAULT_MAP_CENTER;

  const filtersActive =
    status !== ALL || category !== ALL || priority !== ALL;

  const resetFilters = () => {
    setStatus(ALL);
    setCategory(ALL);
    setPriority(ALL);
  };

  if (loading) return <SectionLoader message="Loading map€¦" />;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Location monitoring</h1>
          <p>Visualise reported water issues across the city on a live map.</p>
        </div>
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      <div className="card card-pad">
        <div className="map-toolbar" style={{ marginBottom: 16 }}>
          <div className="map-filters">
            <div className="map-filter">
              <label htmlFor="map-status">Status</label>
              <select
                id="map-status"
                className="select"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value={ALL}>All statuses</option>
                {STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="map-filter">
              <label htmlFor="map-category">Category</label>
              <select
                id="map-category"
                className="select"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value={ALL}>All categories</option>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="map-filter">
              <label htmlFor="map-priority">Priority</label>
              <select
                id="map-priority"
                className="select"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
              >
                <option value={ALL}>All priorities</option>
                {PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetFilters}
              disabled={!filtersActive}
            >
              Clear filters
            </button>
          </div>
          <span className="text-sm muted">
            {fetching
              ? 'Updating€¦'
              : `${markers.length} complaint${
                  markers.length === 1 ? '' : 's'
                } shown`}
          </span>
        </div>

        {complaints.length === 0 ? (
          filtersActive ? (
            <EmptyState
              icon={MapPin}
              title="No matching complaints"
              message="No complaints match the selected status, category and priority filters."
            />
          ) : (
            <EmptyState
              icon={MapPin}
              title="No complaints to map"
              message="Once residents submit complaints, their locations appear here."
            />
          )
        ) : markers.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No mapped complaints"
            message="These complaints do not have valid coordinates, so they cannot be shown on the map."
          />
        ) : (
          <>
            {skippedCount > 0 ? (
              <div className="notice warning" style={{ marginBottom: 12 }}>
                <MapPin size={16} />
                <span>
                  {skippedCount} complaint{skippedCount === 1 ? '' : 's'} without
                  coordinates {skippedCount === 1 ? 'is' : 'are'} not shown on the
                  map.
                </span>
              </div>
            ) : null}

            <MapView markers={markers} center={center} zoom={12} height={460} />
          </>
        )}

        <div className="map-legend" style={{ marginTop: 14 }}>
          {STATUSES.map((item) => (
            <span className="legend-item" key={item}>
              <span
                className="legend-dot"
                style={{ background: STATUS_COLORS[item] }}
              />
              {item}
            </span>
          ))}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Resident</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 30).map((complaint) => (
                  <tr key={complaint._id}>
                    <td>
                      <div className="cell-main">{complaint.title}</div>
                      <div className="cell-sub">{complaint.trackingId}</div>
                    </td>
                    <td>{complaint.resident?.name || '€”'}</td>
                    <td>{complaint.category}</td>
                    <td>
                      <PriorityBadge priority={complaint.priority} />
                    </td>
                    <td>
                      <StatusBadge status={complaint.status} />
                    </td>
                    <td>{formatDate(complaint.createdAt)}</td>
                    <td className="cell-actions">
                      <Link
                        to={`/admin/complaints/${complaint._id}`}
                        className="btn btn-outline btn-sm"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default MapMonitoring;

