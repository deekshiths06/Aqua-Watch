const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  descriptionSimilarity,
  scoreCandidate,
  hasValidCoordinates,
  DUPLICATE_RADIUS_METERS,
  TEXT_SIMILARITY_FLOOR,
  DUPLICATE_SCORE_THRESHOLD,
  DUPLICATE_WINDOW_DAYS,
} = require('../services/duplicateDetector');
const {
  clusterComplaints,
  summarizeCluster,
  haversineMeters,
  AREA_RADIUS_METERS,
} = require('../services/complaintAnalysis');
const Complaint = require('../models/Complaint');
const { authorize } = require('../middleware/authMiddleware');

const leakSubject = {
  category: 'Leakage',
  title: 'Major water leak',
  description: 'Large leak flooding the road near the park gate',
};

test('identical complaints have maximum description similarity', () => {
  const similarity = descriptionSimilarity(leakSubject, leakSubject);
  assert.ok(similarity > 0.99, `expected near 1, got ${similarity}`);
});

test('similar leak descriptions score above the duplicate text floor', () => {
  const similar = {
    category: 'Leakage',
    title: 'Large water leak',
    description: 'Big leak flooding road near park gate',
  };
  const similarity = descriptionSimilarity(leakSubject, similar);
  assert.ok(
    similarity > 0.6,
    `expected strong similarity, got ${similarity}`
  );
});

test('unrelated complaints in the same category have low text similarity', () => {
  const unrelated = {
    category: 'Leakage',
    title: 'Billing amount incorrect',
    description: 'Charged twice on this month bill',
  };
  const similarity = descriptionSimilarity(leakSubject, unrelated);
  assert.ok(
    similarity < TEXT_SIMILARITY_FLOOR,
    `expected below floor, got ${similarity}`
  );
});

test('same-area similar complaint passes duplicate scoring', () => {
  const similar = {
    category: 'Leakage',
    title: 'Major water leak',
    description: 'Large leak flooding the road near the park gate',
  };
  const scored = scoreCandidate({
    subject: leakSubject,
    candidate: similar,
    distanceMeters: 25,
  });

  assert.equal(scored.categoryMatch, true);
  assert.equal(scored.distanceMeters, 25);
  assert.ok(scored.descriptionSimilarity >= TEXT_SIMILARITY_FLOOR);
  assert.ok(scored.score >= DUPLICATE_SCORE_THRESHOLD, `score ${scored.score}`);
});

test('same-area unrelated complaint is rejected by the text floor', () => {
  const unrelated = {
    category: 'Leakage',
    title: 'Billing amount incorrect',
    description: 'Charged twice on this month bill',
  };
  const scored = scoreCandidate({
    subject: leakSubject,
    candidate: unrelated,
    distanceMeters: 10,
  });

  assert.ok(scored.descriptionSimilarity < TEXT_SIMILARITY_FLOOR);
  assert.equal(scored.categoryMatch, true);
});

test('invalid or missing coordinates are rejected', () => {
  assert.equal(hasValidCoordinates({ coordinates: [73.85, 18.52] }), true);
  assert.equal(hasValidCoordinates({ coordinates: [200, 18.52] }), false);
  assert.equal(hasValidCoordinates({ coordinates: [73.85] }), false);
  assert.equal(hasValidCoordinates(null), false);
});

test('haversine distance is accurate for nearby points', () => {
  const distance = haversineMeters(
    { lat: 18.5204, lng: 73.8567 },
    { lat: 18.5304, lng: 73.8567 }
  );
  assert.ok(distance > 1000 && distance < 1200, `got ${distance}m`);
  assert.equal(
    haversineMeters(
      { lat: 18.5204, lng: 73.8567 },
      { lat: 18.5204, lng: 73.8567 }
    ),
    0
  );
});

test('nearby complaints are clustered and distant ones separated', () => {
  const now = new Date();
  const complaints = [
    {
      category: 'Leakage',
      status: 'Pending',
      address: 'A road',
      createdAt: now,
      location: { coordinates: [73.85, 18.52] },
    },
    {
      category: 'Leakage',
      status: 'In Progress',
      address: 'B road',
      createdAt: now,
      location: { coordinates: [73.8503, 18.5202] },
    },
    {
      category: 'No Supply',
      status: 'Pending',
      address: 'C road',
      createdAt: now,
      location: { coordinates: [73.95, 18.62] },
    },
    {
      category: 'Low Pressure',
      status: 'Pending',
      createdAt: now,
      location: { coordinates: [] },
    },
  ];

  const clusters = clusterComplaints(complaints);
  assert.equal(clusters.length, 2, 'one nearby cluster plus one distant cluster');
  assert.equal(clusters[0].count, 2);

  const summaries = clusters.map((cluster, index) => summarizeCluster(cluster, index));
  assert.ok(summaries[0].label.startsWith('Area near '));
  assert.equal(summaries[0].leakageCount, 2);
  assert.equal(summaries[0].topCategory, 'Leakage');
  assert.equal(summaries[0].supplyCount, 0);
  assert.equal(summaries[1].supplyCount, 1);
});

test('analysis constants are sensible', () => {
  assert.ok(DUPLICATE_WINDOW_DAYS > 0);
  assert.ok(DUPLICATE_RADIUS_METERS > 0);
  assert.ok(AREA_RADIUS_METERS > 0);
  assert.ok(TEXT_SIMILARITY_FLOOR > 0 && TEXT_SIMILARITY_FLOOR < 1);
  assert.ok(DUPLICATE_SCORE_THRESHOLD > 0 && DUPLICATE_SCORE_THRESHOLD < 1);
});

test('complaint model stores duplicate analysis fields', () => {
  const doc = new Complaint({
    resident: new mongoose.Types.ObjectId(),
    title: 'Leak on main road',
    description: 'Water is leaking across the street',
    location: { type: 'Point', coordinates: [73.8567, 18.5204] },
    duplicateAnalysis: {
      isPossibleDuplicate: true,
      score: 0.81,
      reason: 'Same category (Leakage) and 70% description similarity.',
      descriptionSimilarity: 0.7,
      distanceMeters: 45,
      category: 'Leakage',
      checkedAt: new Date(),
    },
  });

  assert.equal(doc.duplicateAnalysis.isPossibleDuplicate, true);
  assert.equal(doc.duplicateAnalysis.score, 0.81);
  assert.equal(doc.duplicateAnalysis.distanceMeters, 45);
  assert.equal(doc.validateSync(), undefined);
});

test('complaint model defaults duplicate analysis to null', () => {
  const doc = new Complaint({
    resident: new mongoose.Types.ObjectId(),
    title: 'No supply',
    description: 'No water since morning',
    location: { type: 'Point', coordinates: [73.8567, 18.5204] },
  });

  assert.equal(doc.duplicateAnalysis, null);
});

test('admin-only middleware rejects residents and allows admins', () => {
  const middleware = authorize('admin');

  let residentError = null;
  middleware({ user: { role: 'resident' } }, {}, (error) => {
    residentError = error;
  });
  assert.ok(residentError, 'resident should be rejected');
  assert.equal(residentError.statusCode, 403);

  let adminAllowed = false;
  middleware({ user: { role: 'admin' } }, {}, (error) => {
    assert.equal(error, undefined);
    adminAllowed = true;
  });
  assert.equal(adminAllowed, true);
});
