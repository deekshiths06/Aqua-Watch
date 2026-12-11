import { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { STATUS_COLORS, DEFAULT_MAP_CENTER } from '../utils/constants';
import { formatDate } from '../utils/format';
import { isValidMapPosition } from '../utils/mapMarkers';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';

const createMarkerIcon = (status) =>
  L.divIcon({
    className: 'aw-marker',
    html: `<span style="background:${STATUS_COLORS[status] || '#0a66c2'}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });

const ClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click(event) {
      if (onMapClick) {
        onMapClick(event.latlng.lat, event.latlng.lng);
      }
    },
  });

  return null;
};

const Recenter = ({ position }) => {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom(), { animate: true });
    }
  }, [map, position]);

  return null;
};

const DetailRow = ({ label, children }) => (
  <div className="map-popup-row">
    <span>{label}</span>
    <div>{children}</div>
  </div>
);

const ComplaintPopup = ({ marker }) => (
  <div className="map-popup">
    <div className="map-popup-title">{marker.title}</div>
    <DetailRow label="Complaint ID">
      <span className="mono">{marker.trackingId || '—'}</span>
    </DetailRow>
    <DetailRow label="Category">{marker.category || '—'}</DetailRow>
    <DetailRow label="Description">
      <span className="map-popup-desc">{marker.description || '—'}</span>
    </DetailRow>
    <DetailRow label="Location">
      {marker.address ? <div>{marker.address}</div> : null}
      <span className="mono">
        {marker.lat.toFixed(5)}, {marker.lng.toFixed(5)}
      </span>
    </DetailRow>
    <DetailRow label="Status">
      <StatusBadge status={marker.status} />
    </DetailRow>
    <DetailRow label="Priority">
      <PriorityBadge priority={marker.priority} />
    </DetailRow>
    <DetailRow label="Date reported">{formatDate(marker.reportedAt)}</DetailRow>
  </div>
);

const MapView = ({
  markers = [],
  center = DEFAULT_MAP_CENTER,
  zoom = 12,
  height = 380,
  onMapClick,
  recenterTo,
  scrollWheelZoom = false,
  markerDraggable = false,
  onMarkerDragEnd,
}) => {
  const [tileError, setTileError] = useState(false);

  const visibleMarkers = markers.filter((marker) =>
    isValidMapPosition(marker?.lat, marker?.lng)
  );

  return (
    <div className="map-wrap" style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={scrollWheelZoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileerror: () => setTileError(true),
            load: () => setTileError(false),
          }}
        />
        {onMapClick ? <ClickHandler onMapClick={onMapClick} /> : null}
        {recenterTo ? <Recenter position={recenterTo} /> : null}
        {visibleMarkers.map((marker) => (
          <Marker
            key={marker.id || `${marker.lat}-${marker.lng}`}
            position={[marker.lat, marker.lng]}
            icon={createMarkerIcon(marker.status)}
            draggable={markerDraggable}
            eventHandlers={
              markerDraggable && onMarkerDragEnd
                ? {
                    dragend: (event) => {
                      const { lat, lng } = event.target.getLatLng();
                      onMarkerDragEnd(lat, lng);
                    },
                  }
                : undefined
            }
          >
            {marker.title ? (
              <Popup minWidth={220} maxWidth={300}>
                {marker.details ? (
                  <ComplaintPopup marker={marker} />
                ) : (
                  <>
                    <strong>{marker.title}</strong>
                    <div style={{ marginTop: 4 }}>
                      {marker.trackingId ? (
                        <span style={{ color: '#5f7590' }}>
                          {marker.trackingId}
                        </span>
                      ) : null}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <StatusBadge status={marker.status} />
                    </div>
                  </>
                )}
              </Popup>
            ) : null}
          </Marker>
        ))}
      </MapContainer>
      {tileError ? (
        <div className="map-load-notice" role="status">
          Map tiles could not be loaded. Check your internet connection and the
          OpenStreetMap service, then refresh. Any markers already on the map are
          still accurate.
        </div>
      ) : null}
    </div>
  );
};

export default MapView;
