import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  ImagePlus,
  MapPin,
  Send,
  Trash2,
} from 'lucide-react';
import MapView from '../../components/MapView';
import { useToast } from '../../context/ToastContext';
import { complaintApi, getErrorMessage } from '../../api/client';
import { CATEGORIES, DEFAULT_MAP_CENTER } from '../../utils/constants';
import { fileToCompressedDataUrl } from '../../utils/image';

const initialForm = {
  title: '',
  category: 'Leakage',
  description: '',
  address: '',
};

const SubmitComplaint = () => {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [coords, setCoords] = useState(null);
  const [recenterTo, setRecenterTo] = useState(null);
  const [image, setImage] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProcessingImage(true);
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setImage(dataUrl);
    } catch (err) {
      toast.error(err.message || 'Could not process the image.');
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCoords(next);
        setRecenterTo([next.lat, next.lng]);
        toast.info('Location captured from your device.');
      },
      () => {
        toast.error(
          'Could not access your location. Please pin it on the map instead.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapClick = (lat, lng) => {
    setCoords({ lat, lng });
  };

  const handleMarkerDragEnd = (lat, lng) => {
    setCoords({ lat, lng });
  };

  const handleClearLocation = () => {
    setCoords(null);
    setRecenterTo(null);
  };

  const resetForm = () => {
    setForm(initialForm);
    setCoords(null);
    setRecenterTo(null);
    setImage('');
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Please enter a title for the issue.');
      return;
    }
    if (!form.description.trim()) {
      setError('Please describe the issue.');
      return;
    }
    if (!coords) {
      setError('Please pin the issue location on the map.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await complaintApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        address: form.address.trim(),
        latitude: coords.lat,
        longitude: coords.lng,
        images: image ? [image] : [],
      });

      setCreated(data.data);
      toast.success('Complaint submitted successfully.');
      resetForm();
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not submit your complaint. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const markers = coords
    ? [
        {
          id: 'selected',
          lat: coords.lat,
          lng: coords.lng,
          title: 'Selected location',
          status: 'Pending',
        },
      ]
    : [];

  if (created) {
    const complaint = created.complaint;
    return (
      <div className="stack">
        <div className="page-head">
          <div>
            <h1>Complaint submitted</h1>
            <p>Your report has been recorded and is pending review.</p>
          </div>
        </div>

        <div className="card card-pad" style={{ textAlign: 'center' }}>
          <div
            className="empty-icon"
            style={{
              margin: '0 auto 16px',
              background: 'var(--success-soft)',
              color: 'var(--success)',
            }}
          >
            <CheckCircle2 size={26} />
          </div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
            Thank you for reporting
          </h2>
          <p className="muted text-sm" style={{ marginTop: 6 }}>
            Keep this tracking ID safe to follow the progress of your complaint.
          </p>
          <div
            className="mono strong"
            style={{
              display: 'inline-block',
              marginTop: 18,
              fontSize: '1.4rem',
              letterSpacing: '0.04em',
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              padding: '10px 20px',
              borderRadius: 12,
            }}
          >
            {complaint.trackingId}
          </div>

          {created.possibleDuplicate ? (
            <div
              className="notice warning"
              style={{ marginTop: 20, textAlign: 'left' }}
            >
              <AlertCircle size={17} />
              <span>
                <strong>Possible related complaint.</strong> A recent complaint
                (
                <strong>{created.possibleDuplicate.trackingId}</strong>) looks
                similar
                {created.possibleDuplicate.distanceMeters !== null &&
                created.possibleDuplicate.distanceMeters !== undefined
                  ? ` and is about ${created.possibleDuplicate.distanceMeters}m away`
                  : ''}
                .{created.possibleDuplicate.reason
                  ? ` ${created.possibleDuplicate.reason}`
                  : ''}{' '}
                Your complaint is still recorded and will be reviewed
                separately €” nothing has been merged or rejected. If this is a
                different issue, no further action is needed.
              </span>
            </div>
          ) : null}

          <div
            className="row"
            style={{ justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}
          >
            <Link
              to={`/app/complaints/${complaint._id}`}
              className="btn btn-primary"
            >
              View complaint
            </Link>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setCreated(null)}
            >
              Report another issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Submit a complaint</h1>
          <p>Describe the water issue and pin its location on the map.</p>
        </div>
        <div className="page-head-actions">
          <Link to="/app/complaints" className="btn btn-outline">
            My complaints
          </Link>
        </div>
      </div>

      {error ? (
        <div className="form-alert error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      ) : null}

      <form className="stack" onSubmit={handleSubmit} noValidate>
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Issue details</h2>
              <p>Tell us what is happening and how urgent it is.</p>
            </div>
          </div>

          <div className="form">
            <div className="field">
              <label htmlFor="title">
                Title <span className="required">*</span>
              </label>
              <input
                id="title"
                name="title"
                className="input"
                placeholder="e.g. Major water leak near the park gate"
                value={form.title}
                onChange={handleChange}
                maxLength={120}
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="category">
                  Category <span className="required">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  className="select"
                  value={form.category}
                  onChange={handleChange}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <span className="hint">
                  Priority is assigned by the admin team after review.
                </span>
              </div>

              <div className="field">
                <label htmlFor="address">Address / landmark</label>
                <input
                  id="address"
                  name="address"
                  className="input"
                  placeholder="Street, area or nearby landmark"
                  value={form.address}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="description">
                Description <span className="required">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                className="textarea"
                placeholder="Describe the issue, when it started and any visible impact."
                value={form.description}
                onChange={handleChange}
                maxLength={2000}
                required
              />
            </div>

            <div className="field">
              <label>Photo (optional)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                id="complaint-image"
              />
              {image ? (
                <div className="image-preview">
                  <img src={image} alt="Complaint preview" />
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    aria-label="Remove image"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={processingImage}
                >
                  {processingImage ? (
                    <span className="spinner" />
                  ) : (
                    <ImagePlus size={16} />
                  )}
                  {processingImage ? 'Processing€¦' : 'Attach a photo'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h2>Location</h2>
              <p>Click the map or drag the pin to adjust the exact location.</p>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleUseMyLocation}
              >
                <Crosshair size={15} /> Use my location
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleClearLocation}
                disabled={!coords}
              >
                <Trash2 size={15} /> Clear pin
              </button>
            </div>
          </div>

          <MapView
            markers={markers}
            center={DEFAULT_MAP_CENTER}
            zoom={12}
            height={340}
            onMapClick={handleMapClick}
            recenterTo={recenterTo}
            scrollWheelZoom
            markerDraggable={Boolean(coords)}
            onMarkerDragEnd={handleMarkerDragEnd}
          />

          <div
            className="location-readout"
            style={{ marginTop: 12, alignItems: 'center' }}
          >
            <MapPin size={15} />
            {coords ? (
              <>
                <span className="chip">Lat {coords.lat.toFixed(5)}</span>
                <span className="chip">Lng {coords.lng.toFixed(5)}</span>
              </>
            ) : (
              <span>No location selected yet.</span>
            )}
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={resetForm}
            disabled={submitting}
          >
            Reset
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || processingImage}
          >
            {submitting ? <span className="spinner white" /> : <Send size={16} />}
            {submitting ? 'Submitting€¦' : 'Submit complaint'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SubmitComplaint;

