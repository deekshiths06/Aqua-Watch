import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Copy,
  Droplets,
  Info,
  Layers,
  MapPin,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from './StatCard';
import EmptyState from './EmptyState';
import { SectionLoader } from './Loaders';
import { analyticsApi, getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid #e1ebf5',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(15,39,64,0.12)',
};

const formatShortDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });

const TrendBadge = ({ trend }) => {
  const direction = trend?.direction || 'flat';
  const Icon =
    direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus;
  const change = trend?.changePercent ?? 0;

  return (
    <span className={`trend-badge ${direction}`}>
      <Icon size={14} />
      {change > 0 ? '+' : ''}
      {change}% vs previous 7 days
    </span>
  );
};

const FocusList = ({ areas, countKey, emptyMessage }) => {
  if (!areas.length) {
    return <p className="text-sm muted">{emptyMessage}</p>;
  }

  return (
    <div className="focus-list">
      {areas.map((area) => (
        <div className="focus-item" key={area.id}>
          <div>
            <strong className="text-sm">{area.label}</strong>
            <div className="text-xs muted">
              {area.count} total complaints · last{' '}
              {area.lastReportedAt
                ? new Date(area.lastReportedAt).toLocaleDateString('en-IN')
                : 'unknown'}
            </div>
          </div>
          <span className="badge badge-neutral">{area[countKey]}</span>
        </div>
      ))}
    </div>
  );
};

const IntelligentAnalysis = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await analyticsApi.intelligent();
      setData(response.data.data);
    } catch (err) {
      const message = getErrorMessage(err, 'Could not load intelligent analysis.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <SectionLoader message="Analysing complaint records€¦" />;

  if (error && !data) {
    return (
      <div className="card card-pad">
        <div className="notice warning">
          <AlertTriangle size={17} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { totals, mostFrequentCategory, byCategory, recurringAreas = [] } = data;
  const categoryData = byCategory || [];
  const leakageAreas = data.leakageAreas || [];
  const supplyAreas = data.supplyAreas || [];
  const trendData = (data.trend?.daily || []).map((item) => ({
    label: formatShortDate(item.date),
    count: item.count,
  }));

  const hasComplaints = totals.analyzed > 0;

  return (
    <div className="stack">
      <div className="analysis-head row-between wrap">
        <div>
          <h2 className="analysis-title">Intelligent complaint analysis</h2>
          <p>
            Duplicate signals and recurring-issue patterns calculated from
            complaint records stored in MongoDB.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={load}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      <div className="grid grid-stats">
        <StatCard
          icon={BarChart3}
          label="Complaints analysed"
          value={totals.analyzed}
          tone="blue"
        />
        <StatCard
          icon={Copy}
          label="Possible duplicates"
          value={totals.possibleDuplicates}
          tone="amber"
        />
        <div className="stat-card analysis-highlight">
          <div className="stat-icon green">
            <Layers size={22} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="analysis-highlight-value">
              {mostFrequentCategory?.label || '€”'}
            </div>
            <div className="stat-label">
              Most reported category
              {mostFrequentCategory
                ? ` · ${mostFrequentCategory.count} reports`
                : ''}
            </div>
          </div>
        </div>
        <StatCard
          icon={MapPin}
          label="Recurring areas"
          value={totals.recurringAreas}
          tone="green"
        />
      </div>

      <div className="notice info">
        <Info size={16} />
        <span>
          A complaint is flagged as a possible duplicate when it shares a
          category with a recent complaint, has a similar description, and €” when
          both records have coordinates €” is within{' '}
          {data.methodology.areaRadiusMeters} m. Flags are informational only;
          complaints are never merged or rejected automatically. Area labels are
          coordinate-based clusters, not official place names.
        </span>
      </div>

      {!hasComplaints ? (
        <div className="card">
          <EmptyState
            icon={BarChart3}
            title="No complaints to analyse yet"
            message="Recurring-issue patterns and duplicate signals will appear as residents submit complaints."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-2">
            <div className="card card-pad">
              <div className="card-head">
                <div>
                  <h2>Category-wise complaints</h2>
                  <p>Number of complaints and share of the total.</p>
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
                        height={54}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value, name, item) => [
                          `${value} complaints (${item?.payload?.percentage ?? 0}%)`,
                          'Count',
                        ]}
                      />
                      <Bar
                        dataKey="count"
                        fill="#0a66c2"
                        radius={[6, 6, 0, 0]}
                        barSize={34}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No category data"
                  message="Category statistics appear once complaints exist."
                />
              )}
            </div>

            <div className="card card-pad">
              <div className="card-head">
                <div>
                  <h2>Complaint frequency trend</h2>
                  <p>Daily submissions over the last {data.trend?.days || 30} days.</p>
                </div>
                <TrendBadge trend={data.trend} />
              </div>
              {trendData.length ? (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <defs>
                        <linearGradient
                          id="intelligentTrend"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#0a66c2"
                            stopOpacity={0.28}
                          />
                          <stop
                            offset="100%"
                            stopColor="#0a66c2"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e1ebf5"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10 }}
                        interval="preserveStartEnd"
                        minTickGap={18}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#0a66c2"
                        strokeWidth={2}
                        fill="url(#intelligentTrend)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon={BarChart3}
                  title="No recent activity"
                  message="No complaints were submitted in this period."
                />
              )}
            </div>
          </div>

          <div className="card card-pad">
            <div className="card-head">
              <div>
                <h2>Areas with recurring complaints</h2>
                <p>{data.methodology.areaLabeling}</p>
              </div>
              <span className="badge badge-neutral">
                {recurringAreas.length} area
                {recurringAreas.length === 1 ? '' : 's'}
              </span>
            </div>

            {recurringAreas.length ? (
              <div className="recurring-list">
                {recurringAreas.map((area) => (
                  <div className="recurring-area" key={area.id}>
                    <div className="area-head">
                      <div>
                        <strong>{area.label}</strong>
                        <div className="area-meta">
                          {area.count} complaints · most common:{' '}
                          {area.topCategory} · last{' '}
                          {area.lastReportedAt
                            ? new Date(area.lastReportedAt).toLocaleDateString(
                                'en-IN'
                              )
                            : 'unknown'}
                        </div>
                      </div>
                      <span className="badge badge-neutral">{area.count}</span>
                    </div>
                    <div className="area-tags">
                      {area.categories.slice(0, 4).map((category) => (
                        <span className="area-tag" key={category.label}>
                          {category.label} · {category.count}
                        </span>
                      ))}
                    </div>
                    {area.addresses.length ? (
                      <div className="text-xs muted">
                        Reference addresses:{' '}
                        {area.addresses.join(' · ')}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={MapPin}
                title="No recurring areas yet"
                message="Two or more complaints need to be close together before an area is shown."
              />
            )}
          </div>

          <div className="grid grid-2">
            <div className="card card-pad">
              <div className="card-head">
                <div>
                  <h2>Repeated pipeline leakage</h2>
                  <p>Areas with two or more leakage reports.</p>
                </div>
                <Wrench size={18} style={{ color: 'var(--muted)' }} />
              </div>
              <FocusList
                areas={leakageAreas}
                countKey="leakageCount"
                emptyMessage="No area has repeated pipeline leakage reports yet."
              />
            </div>

            <div className="card card-pad">
              <div className="card-head">
                <div>
                  <h2>Repeated supply interruptions</h2>
                  <p>Areas with repeated no-supply or low-pressure reports.</p>
                </div>
                <Droplets size={18} style={{ color: 'var(--muted)' }} />
              </div>
              <FocusList
                areas={supplyAreas}
                countKey="supplyCount"
                emptyMessage="No area has repeated supply-interruption reports yet."
              />
            </div>
          </div>

          <p className="text-xs muted">
            {data.coordinateCoverage.withCoordinates} complaint
            {data.coordinateCoverage.withCoordinates === 1 ? '' : 's'} include
            coordinates and {data.coordinateCoverage.withoutCoordinates} do not.
            Category and description analysis still includes complaints without
            coordinates.
          </p>
        </>
      )}
    </div>
  );
};

export default IntelligentAnalysis;

