import { useState } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import ComplaintDetailsPanel from '../../components/ComplaintDetailsPanel';
import { useToast } from '../../context/ToastContext';
import { complaintApi, getErrorMessage } from '../../api/client';

const TrackComplaint = () => {
  const toast = useToast();
  const [trackingId, setTrackingId] = useState('');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (event) => {
    event.preventDefault();
    setError('');
    setComplaint(null);

    const value = trackingId.trim().toUpperCase();
    if (!value) {
      setError('Please enter a tracking ID.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await complaintApi.track(value);
      setComplaint(data.data.complaint);
    } catch (err) {
      const message = getErrorMessage(
        err,
        'Could not find a complaint with that tracking ID.'
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Track a complaint</h1>
          <p>Enter the tracking ID from your complaint to see its progress.</p>
        </div>
      </div>

      <div className="card card-pad">
        <form
          className="row wrap"
          onSubmit={handleTrack}
          style={{ alignItems: 'flex-end', gap: 12 }}
        >
          <div className="field grow" style={{ flex: 1, minWidth: 220 }}>
            <label htmlFor="trackingId">Tracking ID</label>
            <input
              id="trackingId"
              className="input"
              placeholder="e.g. AW-1A2B3C4D"
              value={trackingId}
              onChange={(event) => setTrackingId(event.target.value)}
              style={{ textTransform: 'uppercase' }}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? <span className="spinner white" /> : <Search size={16} />}
            {loading ? 'Searching€¦' : 'Track'}
          </button>
        </form>

        {error ? (
          <div className="form-alert error" style={{ marginTop: 16 }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {complaint ? (
        <ComplaintDetailsPanel
          complaint={complaint}
          backTo="/app/complaints"
          backLabel="Back to my complaints"
        />
      ) : null}
    </div>
  );
};

export default TrackComplaint;

