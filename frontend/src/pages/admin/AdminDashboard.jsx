import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/StatCard';
import MapView from '../../components/MapView';
import IntelligentAnalysis from '../../components/IntelligentAnalysis';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import EmptyState from '../../components/EmptyState';
import { SectionLoader } from '../../components/Loaders';
import WaterPulse from '../../components/WaterPulse';
import { analyticsApi, complaintApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { buildComplaintMarkers } from '../../utils/mapMarkers';
import { DEFAULT_MAP_CENTER, STATUSES, STATUS_COLORS } from '../../utils/constants';

const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid #e1ebf5',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(15,39,64,0.12)',
};

const AdminDashboard = () => {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [analyticsResponse, complaintsResponse] = await Promise.all([
          analyticsApi.get(),
          complaintApi.all({ limit: 100 }),
        ]);
        if (!active) return;
        setAnalytics(analyticsResponse.data.data);
        setComplaints(complaintsResponse.data.data.complaints);
      } catch (err) {
        if (active) {
          toast.error(getErrorMessage(err, 'Could not load the dashboard.'));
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

  const recent = complaints.slice(0, 5);
  const { markers, skippedCount } = buildComplaintMarkers(complaints);
  const mapCenter =
    markers.length > 0 ? [markers[0].lat, markers[0].lng] : DEFAULT_MAP_CENTER;

  if (loading) return <SectionLoader message="Loading admin dashboard€¦" />;

  const statusCount = (label) =>
    analytics?.byStatus?.find((item) => item.label === label)?.count || 0;

  const statusData = (analytics?.byStatus || []).map((item) => ({
    label: item.label,
    count: item.count,
  }));

  const categoryData = (analytics?.byCategory || []).slice(0, 6);
  const priorityData = analytics?.byPriority || [];

  const trendData = (analytics?.lastSevenDays || []).map((item) => ({
    label: new Date(item.date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    }),
    count: item.count,
  }));

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Admin dashboard</h1>
          <p>Monitor complaints, workload and resolution performance.</p>
        </div>
        <div className="page-head-actions">
          <Link to="/admin/announcements" className="btn btn-outline">
            Announcement Centre <ArrowRight size={16} />
          </Link>
          <Link to="/admin/complaints" className="btn btn-primary">
            Manage complaints <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className="grid grid-stats">
        <StatCard
          icon={ClipboardList}
          label="Total complaints"
          value={analytics?.totalComplaints ?? 0}
          tone="blue"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={statusCount('Pending')}
          tone="amber"
        />
        <StatCard
          icon={Wrench}
          label="In progress"
          value={statusCount('In Progress')}
          tone="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={statusCount('Resolved')}
          tone="green"
        />
      </div>

      <div className="grid grid-3">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Status breakdown</h2>
              <p>Distribution of all complaints.</p>
            </div>
          </div>
          {statusData.length ? (
            <div className="chart-box sm">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {statusData.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={STATUS_COLORS[entry.label] || '#0a66c2'}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12, color: '#5f7590' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No data yet"
              message="Analytics will appear once complaints are submitted."
            />
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>By category</h2>
              <p>Most reported issue types.</p>
            </div>
          </div>
          {categoryData.length ? (
            <div className="chart-box sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e1ebf5"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                    height={48}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#0a66c2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No data yet"
              message="Category insights will appear here."
            />
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Priority mix</h2>
              <p>Urgency across all complaints.</p>
            </div>
          </div>
          {priorityData.length ? (
            <div className="chart-box sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e1ebf5"
                  />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    width={64}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#0aa2c0" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No data yet"
              message="Priority insights will appear here."
            />
          )}
        </div>
      </div>

      <div className="card card-pad">
        <div className="card-head">
          <div>
            <h2>Location monitoring</h2>
            <p>Reported issues with coordinates from live complaint data.</p>
          </div>
          <Link to="/admin/map" className="card-link">
            Open map <ArrowRight size={14} />
          </Link>
        </div>
        {markers.length > 0 ? (
          <>
            <MapView
              markers={markers}
              center={mapCenter}
              zoom={12}
              height={300}
            />
            <div className="map-legend" style={{ marginTop: 12 }}>
              {STATUSES.map((status) => (
                <span className="legend-item" key={status}>
                  <span
                    className="legend-dot"
                    style={{ background: STATUS_COLORS[status] }}
                  />
                  {status}
                </span>
              ))}
            </div>
            {skippedCount > 0 ? (
              <div className="notice warning" style={{ marginTop: 10 }}>
                <MapPin size={16} />
                <span>
                  {skippedCount} complaint{skippedCount === 1 ? '' : 's'} without
                  coordinates are not shown on the map.
                </span>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={MapPin}
            title="No mapped complaints yet"
            message="Complaints with a pinned location will appear here."
          />
        )}
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Recent complaints</h2>
              <p>Latest reports submitted by residents.</p>
            </div>
            <Link to="/admin/complaints" className="card-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints yet"
              message="New resident complaints will show up here."
            />
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th>Complaint</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {recent.map((complaint) => (
                    <tr key={complaint._id}>
                      <td>
                        <div className="cell-main">{complaint.title}</div>
                        <div className="cell-sub">
                          {complaint.trackingId} ·{' '}
                          {complaint.resident?.name || 'Resident'} ·{' '}
                          {formatDate(complaint.createdAt)}
                        </div>
                      </td>
                      <td>
                        <PriorityBadge priority={complaint.priority} />
                      </td>
                      <td>
                        <StatusBadge status={complaint.status} />
                      </td>
                      <td className="cell-actions">
                        <Link
                          to={`/admin/complaints/${complaint._id}`}
                          className="btn btn-outline btn-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Complaints · last 7 days</h2>
              <p>Daily submission volume.</p>
            </div>
          </div>
          {trendData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="adminTrend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0a66c2" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#0a66c2" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e1ebf5"
                  />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0a66c2"
                    strokeWidth={2}
                    fill="url(#adminTrend)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No recent activity"
              message="Complaints from the last seven days will be charted here."
            />
          )}
        </div>
      </div>

      <div id="water-pulse">
        <div className="section-title-row" style={{marginBottom:10}}><div><h2 style={{fontSize:'1.05rem',fontWeight:800}}>Area-wise Community Water Pulse</h2><p className="muted text-sm">Area-wise complaint activity analysis from real MongoDB complaint records.</p></div></div>
        <WaterPulse admin />
      </div>

      <IntelligentAnalysis />
    </div>
  );
};

export default AdminDashboard;

