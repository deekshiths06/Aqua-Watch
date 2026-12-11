import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Layers,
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
import EmptyState from '../../components/EmptyState';
import IntelligentAnalysis from '../../components/IntelligentAnalysis';
import { SectionLoader } from '../../components/Loaders';
import WaterPulse from '../../components/WaterPulse';
import { analyticsApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { STATUS_COLORS } from '../../utils/constants';

const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid #e1ebf5',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(15,39,64,0.12)',
};

const Analytics = () => {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const { data } = await analyticsApi.get();
        if (active) setAnalytics(data.data);
      } catch (err) {
        if (active) {
          const message = getErrorMessage(err, 'Could not load analytics.');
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

  if (loading) return <SectionLoader message="Loading analytics€¦" />;

  const statusData = (analytics?.byStatus || []).map((item) => ({
    label: item.label,
    count: item.count,
  }));
  const categoryData = analytics?.byCategory || [];
  const priorityData = analytics?.byPriority || [];
  const trendData = (analytics?.lastSevenDays || []).map((item) => ({
    label: new Date(item.date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    }),
    count: item.count,
  }));

  const statusCount = (label) =>
    statusData.find((item) => item.label === label)?.count || 0;

  const total = analytics?.totalComplaints || 0;
  const openCount = statusCount('Pending') + statusCount('In Progress');
  const resolvedCount = statusCount('Resolved');
  const categoryCount = categoryData.length;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <p>Live insights calculated from complaint records in MongoDB.</p>
        </div>
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      <div className="grid grid-stats">
        <StatCard
          icon={ClipboardList}
          label="Total complaints"
          value={total}
          tone="blue"
        />
        <StatCard icon={Activity} label="Open complaints" value={openCount} tone="amber" />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={resolvedCount}
          tone="green"
        />
        <StatCard
          icon={Layers}
          label="Issue categories"
          value={categoryCount}
          tone="blue"
        />
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Complaint status</h2>
              <p>Current distribution of all reports.</p>
            </div>
          </div>
          {statusData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={65}
                    outerRadius={100}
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
              message="Status analytics will appear once complaints are submitted."
            />
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Complaints by category</h2>
              <p>Which water issues are reported most often.</p>
            </div>
          </div>
          {categoryData.length ? (
            <div className="chart-box">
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
                    height={52}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    fill="#0a66c2"
                    radius={[6, 6, 0, 0]}
                    barSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No data yet"
              message="Category analytics will appear here."
            />
          )}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Priority distribution</h2>
              <p>Urgency assigned by the admin team.</p>
            </div>
          </div>
          {priorityData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#e1ebf5"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    width={70}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    fill="#0aa2c0"
                    radius={[0, 6, 6, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No data yet"
              message="Priority analytics will appear here."
            />
          )}
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Submission trend</h2>
              <p>Complaints received in the last seven days.</p>
            </div>
          </div>
          {trendData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="analyticsTrend" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#analyticsTrend)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Activity}
              title="No recent activity"
              message="No complaints were submitted in the last seven days."
            />
          )}
        </div>
      </div>

      <div id="water-pulse">
        <div className="section-title-row" style={{marginBottom:10}}><div><h2 style={{fontSize:'1.05rem',fontWeight:800}}>Area-wise Community Water Pulse</h2><p className="muted text-sm">Complaint-activity indicator by area, calculated from real complaint records (not an official water-quality measurement).</p></div></div>
        <WaterPulse admin />
      </div>

      <IntelligentAnalysis />
    </div>
  );
};

export default Analytics;

