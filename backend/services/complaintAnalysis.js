const Complaint = require('../models/Complaint');

const AREA_RADIUS_METERS = 300;
const RECURRING_MIN_COMPLAINTS = 2;
const MAX_LOCATED_COMPLAINTS = 5000;
const MAX_RECURRING_AREAS = 12;
const TREND_DAYS = 30;
const LEAKAGE_CATEGORY = 'Leakage';
const SUPPLY_CATEGORIES = ['No Supply', 'Low Pressure'];

const round = (value, digits = 0) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const haversineMeters = (first, second) => {
  const earthRadius = 6371000;
  const dLat = toRadians(second.lat - first.lat);
  const dLng = toRadians(second.lng - first.lng);
  const lat1 = toRadians(first.lat);
  const lat2 = toRadians(second.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(a));
};

const coordinatesOf = (complaint) => {
  const coordinates = complaint?.location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return null;

  const [lng, lat] = coordinates;
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return { lat, lng };
};

const sortedEntries = (record) =>
  Object.entries(record)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);

const formatAreaLabel = ({ lat, lng }) =>
  `Area near ${lat.toFixed(4)}, ${lng.toFixed(4)}`;

const clusterComplaints = (complaints) => {
  const clusters = [];

  complaints.forEach((complaint) => {
    const coords = coordinatesOf(complaint);
    if (!coords) return;

    let cluster = null;
    for (const candidate of clusters) {
      if (haversineMeters(coords, candidate) <= AREA_RADIUS_METERS) {
        cluster = candidate;
        break;
      }
    }

    if (!cluster) {
      cluster = {
        lat: coords.lat,
        lng: coords.lng,
        count: 0,
        categories: {},
        statuses: {},
        addresses: new Set(),
        firstReportedAt: null,
        lastReportedAt: null,
      };
      clusters.push(cluster);
    }

    cluster.count += 1;
    cluster.categories[complaint.category] =
      (cluster.categories[complaint.category] || 0) + 1;
    cluster.statuses[complaint.status] =
      (cluster.statuses[complaint.status] || 0) + 1;

    if (complaint.address && complaint.address.trim()) {
      cluster.addresses.add(complaint.address.trim());
    }

    const created = complaint.createdAt ? new Date(complaint.createdAt) : null;
    if (created && !Number.isNaN(created.getTime())) {
      if (!cluster.firstReportedAt || created < cluster.firstReportedAt) {
        cluster.firstReportedAt = created;
      }
      if (!cluster.lastReportedAt || created > cluster.lastReportedAt) {
        cluster.lastReportedAt = created;
      }
    }

    cluster.lat += (coords.lat - cluster.lat) / cluster.count;
    cluster.lng += (coords.lng - cluster.lng) / cluster.count;
  });

  return clusters;
};

const summarizeCluster = (cluster, index) => {
  const categories = sortedEntries(cluster.categories);
  const topCategory = categories[0] || { label: 'Other', count: 0 };
  const leakageCount = cluster.categories[LEAKAGE_CATEGORY] || 0;
  const supplyCount = SUPPLY_CATEGORIES.reduce(
    (sum, category) => sum + (cluster.categories[category] || 0),
    0
  );

  return {
    id: `area-${index}`,
    label: formatAreaLabel(cluster),
    latitude: round(cluster.lat, 5),
    longitude: round(cluster.lng, 5),
    count: cluster.count,
    topCategory: topCategory.label,
    topCategoryCount: topCategory.count,
    leakageCount,
    supplyCount,
    categories,
    statuses: sortedEntries(cluster.statuses),
    addresses: Array.from(cluster.addresses).slice(0, 3),
    firstReportedAt: cluster.firstReportedAt,
    lastReportedAt: cluster.lastReportedAt,
  };
};

const buildDailyTrend = async ({ days }) => {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  const rows = await Complaint.aggregate([
    { $match: { createdAt: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const counts = new Map(rows.map((row) => [row._id, row.count]));
  const trend = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    trend.push({ date: key, count: counts.get(key) || 0 });
  }

  return trend;
};

const buildWeekComparison = async () => {
  const now = new Date();
  const currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const previousStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [currentWeek, previousWeek] = await Promise.all([
    Complaint.countDocuments({ createdAt: { $gte: currentStart } }),
    Complaint.countDocuments({
      createdAt: { $gte: previousStart, $lt: currentStart },
    }),
  ]);

  let changePercent = 0;
  if (previousWeek === 0) {
    changePercent = currentWeek > 0 ? 100 : 0;
  } else {
    changePercent = round(((currentWeek - previousWeek) / previousWeek) * 100, 1);
  }

  return {
    currentWeek,
    previousWeek,
    changePercent,
    direction:
      currentWeek === previousWeek
        ? 'flat'
        : currentWeek > previousWeek
        ? 'up'
        : 'down',
  };
};

const getIntelligentAnalysis = async () => {
  const [totalAnalyzed, possibleDuplicates, byCategory, dailyTrend, weekComparison, locatedComplaints] =
    await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ isDuplicate: true }),
      Complaint.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, label: '$_id', count: 1 } },
      ]),
      buildDailyTrend({ days: TREND_DAYS }),
      buildWeekComparison(),
      Complaint.find({ 'location.coordinates.0': { $exists: true } })
        .select('title category status address location createdAt')
        .sort({ createdAt: -1 })
        .limit(MAX_LOCATED_COMPLAINTS)
        .lean(),
    ]);

  const categoryStats = byCategory.map((item) => ({
    label: item.label,
    count: item.count,
    percentage:
      totalAnalyzed === 0 ? 0 : round((item.count / totalAnalyzed) * 100, 1),
  }));

  const clusters = clusterComplaints(locatedComplaints);
  const recurringAll = clusters
    .filter((cluster) => cluster.count >= RECURRING_MIN_COMPLAINTS)
    .map(summarizeCluster)
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return (
        new Date(b.lastReportedAt || 0) - new Date(a.lastReportedAt || 0)
      );
    });

  const recurringAreas = recurringAll.slice(0, MAX_RECURRING_AREAS);

  const leakageAreas = recurringAll
    .filter((area) => area.leakageCount >= RECURRING_MIN_COMPLAINTS)
    .slice(0, 8);

  const supplyAreas = recurringAll
    .filter((area) => area.supplyCount >= RECURRING_MIN_COMPLAINTS)
    .slice(0, 8);

  return {
    generatedAt: new Date(),
    totals: {
      analyzed: totalAnalyzed,
      possibleDuplicates,
      recurringAreas: recurringAll.length,
      categories: categoryStats.length,
    },
    mostFrequentCategory: categoryStats[0] || null,
    byCategory: categoryStats,
    recurringAreas,
    leakageAreas,
    supplyAreas,
    trend: {
      days: TREND_DAYS,
      daily: dailyTrend,
      ...weekComparison,
    },
    coordinateCoverage: {
      withCoordinates: locatedComplaints.length,
      withoutCoordinates: Math.max(totalAnalyzed - locatedComplaints.length, 0),
    },
    methodology: {
      areaRadiusMeters: AREA_RADIUS_METERS,
      recurringMinimumComplaints: RECURRING_MIN_COMPLAINTS,
      areaLabeling:
        'Areas are approximate clusters of complaints within the radius above. No place names or administrative boundaries are inferred.',
    },
  };
};

module.exports = {
  getIntelligentAnalysis,
  clusterComplaints,
  haversineMeters,
  summarizeCluster,
  AREA_RADIUS_METERS,
  RECURRING_MIN_COMPLAINTS,
};
