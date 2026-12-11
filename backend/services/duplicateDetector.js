const Complaint = require('../models/Complaint');

const DUPLICATE_RADIUS_METERS = 500;
const DUPLICATE_WINDOW_DAYS = 30;
const MAX_DISTANCE_CANDIDATES = 50;
const MAX_TEXT_ONLY_CANDIDATES = 100;
const TEXT_SIMILARITY_FLOOR = 0.28;
const DUPLICATE_SCORE_THRESHOLD = 0.55;
const ACTIVE_STATUSES_EXCLUDED = ['Resolved', 'Rejected'];

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'but',
  'not',
  'you',
  'all',
  'any',
  'can',
  'had',
  'has',
  'have',
  'her',
  'his',
  'our',
  'out',
  'was',
  'were',
  'with',
  'this',
  'that',
  'from',
  'they',
  'them',
  'there',
  'here',
  'near',
  'into',
  'over',
  'very',
  'just',
  'also',
  'some',
  'such',
  'than',
  'then',
  'when',
  'what',
  'which',
  'while',
  'about',
  'after',
  'before',
  'being',
  'would',
  'could',
  'should',
  'water',
]);

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value) =>
  normalizeText(value)
    .split(' ')
    .filter((token) => token.length > 2 && !STOPWORDS.has(token));

const tokenSet = (value) => new Set(tokenize(value));

const buildComparableText = ({ title, description }) =>
  [title, title, description].filter(Boolean).join(' ');

/**
 * Token-overlap similarity (0..1) that combines Jaccard similarity with a
 * containment score. Containment prevents short but highly specific
 * descriptions from being penalised too heavily.
 */
const descriptionSimilarity = (first, second) => {
  const a = tokenSet(buildComparableText(first));
  const b = tokenSet(buildComparableText(second));

  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  a.forEach((token) => {
    if (b.has(token)) intersection += 1;
  });

  const union = a.size + b.size - intersection;
  const jaccard = intersection / union;
  const containment = intersection / Math.min(a.size, b.size);

  return 0.6 * jaccard + 0.4 * containment;
};

const hasValidCoordinates = (location) => {
  const coordinates = location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2) return false;

  const [lng, lat] = coordinates;
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

const round = (value) => Math.round(value * 1000) / 1000;

const buildReason = ({ category, similarity, distanceMeters }) => {
  const similarityText = `${Math.round(similarity * 100)}% description similarity`;

  if (Number.isFinite(distanceMeters)) {
    return `Same category (${category}) and ${similarityText}, with reports about ${Math.round(
      distanceMeters
    )} m apart.`;
  }

  return `Same category (${category}) and ${similarityText}. Distance could not be compared because a location is unavailable.`;
};

const scoreCandidate = ({ subject, candidate, distanceMeters }) => {
  const similarity = descriptionSimilarity(subject, candidate);
  const categoryMatch = subject.category === candidate.category;

  const signals = {
    categoryMatch,
    descriptionSimilarity: round(similarity),
    distanceMeters: Number.isFinite(distanceMeters) ? Math.round(distanceMeters) : null,
  };

  if (Number.isFinite(distanceMeters)) {
    const proximity = Math.max(
      0,
      1 - distanceMeters / DUPLICATE_RADIUS_METERS
    );
    return {
      score: round(
        0.6 * similarity + 0.25 * proximity + 0.15 * Number(categoryMatch)
      ),
      similarity,
      ...signals,
    };
  }

  return {
    score: round(0.75 * similarity + 0.25 * Number(categoryMatch)),
    similarity,
    ...signals,
  };
};

const fetchCandidates = async ({ matchQuery, location, hasCoordinates }) => {
  if (hasCoordinates) {
    try {
      return await Complaint.aggregate([
        {
          $geoNear: {
            near: location,
            distanceField: 'distanceMeters',
            maxDistance: DUPLICATE_RADIUS_METERS,
            spherical: true,
            query: matchQuery,
          },
        },
        { $limit: MAX_DISTANCE_CANDIDATES },
        {
          $project: {
            title: 1,
            description: 1,
            category: 1,
            status: 1,
            trackingId: 1,
            createdAt: 1,
            distanceMeters: 1,
          },
        },
      ]);
    } catch {
      // If the geospatial index is unavailable, degrade gracefully to a
      // text/category comparison instead of failing complaint submission.
    }
  }

  return Complaint.find(matchQuery)
    .sort({ createdAt: -1 })
    .limit(MAX_TEXT_ONLY_CANDIDATES)
    .select('title description category status trackingId createdAt')
    .lean();
};

/**
 * Analyse a complaint (new or existing) against recent, active complaints in
 * the same category. Duplicates are only *flagged* – nothing is merged or
 * deleted. Category is always required to match; description similarity is
 * always compared; distance is only compared when both records have valid
 * coordinates.
 */
const analyzeComplaint = async ({ complaint, excludeId }) => {
  const checkedAt = new Date();
  const subject = {
    title: complaint.title || '',
    description: complaint.description || '',
    category: complaint.category || 'Other',
  };

  const recentSince = new Date(
    Date.now() - DUPLICATE_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const matchQuery = {
    createdAt: { $gte: recentSince },
    status: { $nin: ACTIVE_STATUSES_EXCLUDED },
    category: subject.category,
  };

  if (excludeId) {
    matchQuery._id = { $ne: excludeId };
  }

  const hasCoordinates = hasValidCoordinates(complaint.location);
  const candidates = await fetchCandidates({
    matchQuery,
    location: toGeoJsonLocation(complaint.location),
    hasCoordinates,
  });

  let best = null;

  candidates.forEach((candidate) => {
    const distanceMeters = Number.isFinite(candidate.distanceMeters)
      ? candidate.distanceMeters
      : null;
    const scored = scoreCandidate({ subject, candidate, distanceMeters });

    if (scored.similarity < TEXT_SIMILARITY_FLOOR) return;
    if (scored.score < DUPLICATE_SCORE_THRESHOLD) return;

    if (!best || scored.score > best.score) {
      best = { candidate, ...scored };
    }
  });

  if (!best) {
    return {
      isPossibleDuplicate: false,
      checkedAt,
      score: 0,
      descriptionSimilarity: 0,
      distanceMeters: null,
      category: subject.category,
      comparedWith: null,
      trackingId: null,
      reason:
        'No recent complaint with a similar category and description was found.',
    };
  }

  return {
    isPossibleDuplicate: true,
    checkedAt,
    score: best.score,
    descriptionSimilarity: best.descriptionSimilarity,
    distanceMeters: best.distanceMeters,
    category: best.candidate.category,
    comparedWith: best.candidate._id,
    trackingId: best.candidate.trackingId,
    reason: buildReason({
      category: best.candidate.category,
      similarity: best.similarity,
      distanceMeters: best.distanceMeters,
    }),
  };
};

function toGeoJsonLocation(location) {
  if (!hasValidCoordinates(location)) return null;
  return { type: 'Point', coordinates: location.coordinates };
}

/**
 * Backwards-compatible helper used by older callers. Returns the raw duplicate
 * complaint (with distance) when one is found, otherwise null.
 */
const findDuplicateComplaint = async ({ category, title, description, location }) => {
  const analysis = await analyzeComplaint({
    complaint: { category, title, description, location },
  });

  if (!analysis.isPossibleDuplicate) return null;

  const duplicate = await Complaint.findById(analysis.comparedWith).lean();
  if (!duplicate) return null;

  duplicate.distanceMeters = analysis.distanceMeters;
  duplicate.analysis = analysis;
  return duplicate;
};

module.exports = {
  analyzeComplaint,
  findDuplicateComplaint,
  descriptionSimilarity,
  scoreCandidate,
  hasValidCoordinates,
  DUPLICATE_RADIUS_METERS,
  DUPLICATE_WINDOW_DAYS,
  TEXT_SIMILARITY_FLOOR,
  DUPLICATE_SCORE_THRESHOLD,
};
