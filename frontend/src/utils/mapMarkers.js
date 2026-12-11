import { complaintCoordinates } from './format.js';

export const isValidMapPosition = (lat, lng) =>
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  lat >= -90 &&
  lat <= 90 &&
  lng >= -180 &&
  lng <= 180;

export const buildComplaintMarkers = (complaints = []) =>
  complaints.reduce(
    (result, item) => {
      const coords = complaintCoordinates(item);
      if (!coords || !isValidMapPosition(coords.lat, coords.lng)) {
        result.skippedCount += 1;
        return result;
      }

      result.markers.push({
        id: item._id || item.trackingId,
        lat: coords.lat,
        lng: coords.lng,
        title: item.title || 'Complaint',
        trackingId: item.trackingId || '',
        description: item.description || '',
        status: item.status || 'Pending',
        priority: item.priority || 'Medium',
        category: item.category || 'Other',
        address: item.address || '',
        reportedAt: item.createdAt,
        details: true,
      });
      return result;
    },
    { markers: [], skippedCount: 0 }
  );
