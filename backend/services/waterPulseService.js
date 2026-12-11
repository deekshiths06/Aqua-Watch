const Complaint = require('../models/Complaint');
const { clusterComplaints, haversineMeters, AREA_RADIUS_METERS } = require('./complaintAnalysis');

const round = (v, d = 0) => { const f = 10 ** d; return Math.round(v * f) / f; };

const buildMatch = ({ from, to, category, status }) => {
  const match = {};
  if (category) match.category = category;
  if (status) match.status = status;
  if (from || to) {
    match.createdAt = {};
    if (from) { const d = new Date(from); if (!Number.isNaN(d.getTime())) { d.setHours(0,0,0,0); match.createdAt.$gte = d; } }
    if (to) { const d = new Date(to); if (!Number.isNaN(d.getTime())) { d.setHours(23,59,59,999); match.createdAt.$lte = d; } }
    if (Object.keys(match.createdAt).length === 0) delete match.createdAt;
  }
  return match;
};

const scoreArea = ({ total, unresolved, recent7, recent24, categoryCounts }) => {
  // Transparent documented formula (0-100). Not an official water-quality measurement.
  // Components:
  //  - complaint volume: min(40, total * 4)            (more reports => more concern)
  //  - unresolved burden: min(30, unresolved * 8)        (open issues matter more)
  //  - recent activity (7d): min(20, recent7 * 5)        (recent spike)
  //  - very recent activity (24h): min(10, recent24 * 5) (urgent freshness)
  // Total capped at 100.
  const volumeScore = Math.min(40, total * 4);
  const unresolvedScore = Math.min(30, unresolved * 8);
  const recent7Score = Math.min(20, recent7 * 5);
  const recent24Score = Math.min(10, recent24 * 5);
  const score = Math.min(100, Math.round(volumeScore + unresolvedScore + recent7Score + recent24Score));
  const topCategory = Object.entries(categoryCounts).sort((a,b)=>b[1]-a[1])[0];
  return {
    score,
    level: score >= 70 ? 'High' : score >= 40 ? 'Moderate' : 'Low',
    formula: {
      volumeScore: round(volumeScore,1),
      unresolvedScore: round(unresolvedScore,1),
      recent7Score: round(recent7Score,1),
      recent24Score: round(recent24Score,1),
      weights: {
        volume: 'min(40, total complaints * 4)',
        unresolved: 'min(30, unresolved complaints * 8)',
        recent7Days: 'min(20, complaints in last 7 days * 5)',
        recent24Hours: 'min(10, complaints in last 24 hours * 5)',
      },
      note: 'Area issue score is a transparent complaint-activity indicator based on MongoDB complaint records. It is not an official water-quality or water-supply measurement.',
    },
    topCategory: topCategory ? { label: topCategory[0], count: topCategory[1] } : null,
  };
};

const summarizePulseCluster = (cluster, index) => {
  const now = Date.now();
  const items = cluster.items || [];
  const total = items.length;
  const unresolved = items.filter((c) => ['Pending', 'In Progress'].includes(c.status)).length;
  const recent7 = items.filter((c) => now - new Date(c.createdAt).getTime() <= 7*24*60*60*1000).length;
  const recent24 = items.filter((c) => now - new Date(c.createdAt).getTime() <= 24*60*60*1000).length;
  const categoryCounts = {};
  const statusCounts = {};
  items.forEach((c) => {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
    statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
  });
  const scored = scoreArea({ total, unresolved, recent7, recent24, categoryCounts });
  const categories = Object.entries(categoryCounts).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count);
  const statuses = Object.entries(statusCounts).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count);
  const lastReportedAt = items.reduce((max,c)=>{ const t=new Date(c.createdAt).getTime(); return t>max?t:max; }, 0);
  const addresses = [...new Set(items.map((c)=> (c.address||'').trim()).filter(Boolean))].slice(0,3);
  return {
    id: `pulse-area-${index}`,
    label: `Area near ${cluster.lat.toFixed(4)}, ${cluster.lng.toFixed(4)}`,
    latitude: round(cluster.lat,5),
    longitude: round(cluster.lng,5),
    totalComplaints: total,
    unresolvedComplaints: unresolved,
    recent7DayComplaints: recent7,
    recent24HourComplaints: recent24,
    topCategory: scored.topCategory?.label || '—',
    topCategoryCount: scored.topCategory?.count || 0,
    issueScore: scored.score,
    issueLevel: scored.level,
    scoreBreakdown: scored.formula,
    categories,
    statuses,
    addresses,
    lastReportedAt: lastReportedAt ? new Date(lastReportedAt).toISOString() : null,
  };
};

const getCommunityWaterPulse = async ({ from, to, category, status, limit = 20, includeUnlocated = false } = {}) => {
  const match = buildMatch({ from, to, category, status });
  const complaints = await Complaint.find(match)
    .select('title category status address location createdAt')
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  // cluster with items attached
  const clusters = [];
  complaints.forEach((complaint) => {
    const coords = complaint?.location?.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2) return;
    const [lng, lat] = coords;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
    let cluster = null;
    for (const c of clusters) {
      if (haversineMeters({ lat, lng }, c) <= AREA_RADIUS_METERS) { cluster = c; break; }
    }
    if (!cluster) {
      cluster = { lat, lng, count: 0, items: [] };
      clusters.push(cluster);
    }
    cluster.items.push(complaint);
    cluster.count += 1;
    cluster.lat += (lat - cluster.lat) / cluster.count;
    cluster.lng += (lng - cluster.lng) / cluster.count;
  });

  const areas = clusters
    .map(summarizePulseCluster)
    .sort((a,b) => b.issueScore - a.issueScore || b.totalComplaints - a.totalComplaints || new Date(b.lastReportedAt||0) - new Date(a.lastReportedAt||0))
    .slice(0, Math.min(Math.max(Number(limit) || 20, 1), 100));

  const totals = {
    complaintsAnalyzed: complaints.length,
    areasDetected: clusters.length,
    areasReturned: areas.length,
    unresolvedComplaints: complaints.filter((c)=>['Pending','In Progress'].includes(c.status)).length,
    recent7DayComplaints: complaints.filter((c)=>Date.now() - new Date(c.createdAt).getTime() <= 7*24*60*60*1000).length,
  };

  const categoryDistribution = Object.entries(complaints.reduce((acc,c)=>{ acc[c.category]=(acc[c.category]||0)+1; return acc; }, {}))
    .map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count);

  return {
    generatedAt: new Date().toISOString(),
    filters: { from: from || null, to: to || null, category: category || null, status: status || null },
    totals,
    areas,
    categoryDistribution,
    coordinateCoverage: {
      withCoordinates: complaints.filter((c)=>Array.isArray(c?.location?.coordinates) && c.location.coordinates.length===2).length,
      withoutCoordinates: complaints.filter((c)=>!(Array.isArray(c?.location?.coordinates) && c.location.coordinates.length===2)).length,
    },
    methodology: {
      clustering: `Complaints are grouped into approximate areas when they fall within ${AREA_RADIUS_METERS}m of an area center (same clustering radius used by AquaWatch analysis).`,
      areaLabel: 'Area labels are coordinate-based approximations, not official place names.',
      score: 'Issue Score (0-100) = min(40, total*4) + min(30, unresolved*8) + min(20, recent7days*5) + min(10, recent24hours*5), capped at 100.',
      disclaimer: 'This is a complaint-activity indicator based on reported issues in MongoDB. It is not an official water-quality or water-supply measurement.',
    },
  };
};

module.exports = { getCommunityWaterPulse, scoreArea };
