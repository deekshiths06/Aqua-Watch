import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileQuestion, RefreshCw } from 'lucide-react';
import ComplaintDetailsPanel from '../../components/ComplaintDetailsPanel';
import DuplicateAnalysis from '../../components/DuplicateAnalysis';
import EmptyState from '../../components/EmptyState';
import { SectionLoader } from '../../components/Loaders';
import { complaintApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { PRIORITIES, STATUSES } from '../../utils/constants';

const AdminComplaintDetail = () => {
  const { id } = useParams();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusValue, setStatusValue] = useState('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [priorityValue, setPriorityValue] = useState('Medium');
  const [priorityNote, setPriorityNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingPriority, setUpdatingPriority] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await complaintApi.byId(id);
      const next = data.data.complaint;
      setComplaint(next);
      setStatusValue(next.status);
      setPriorityValue(next.priority);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this complaint.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusSubmit = async (event) => {
    event.preventDefault();
    setUpdatingStatus(true);
    try {
      await complaintApi.updateStatus(id, {
        status: statusValue,
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      });
      setStatusNote('');
      toast.success('Status updated. The resident has been notified.');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePrioritySubmit = async (event) => {
    event.preventDefault();
    setUpdatingPriority(true);
    try {
      await complaintApi.updatePriority(id, {
        priority: priorityValue,
        ...(priorityNote.trim() ? { note: priorityNote.trim() } : {}),
      });
      setPriorityNote('');
      toast.success('Priority updated. The resident has been notified.');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update priority.'));
    } finally {
      setUpdatingPriority(false);
    }
  };

  if (loading) return <SectionLoader message="Loading complaint…" />;

  if (error || !complaint) {
    return (
      <div className="card">
        <EmptyState
          icon={FileQuestion}
          title="Complaint unavailable"
          message={error || 'This complaint could not be found.'}
          action={
            <button type="button" className="btn btn-outline" onClick={load}>
              <RefreshCw size={15} /> Try again
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="card card-pad">
        <div className="card-head">
          <div>
            <h2>Update this complaint</h2>
            <p>
              Status changes automatically notify the resident who reported it.
            </p>
          </div>
          <span className="badge badge-neutral">{complaint.trackingId}</span>
        </div>

        <div className="grid grid-2">
          <form className="form" onSubmit={handleStatusSubmit}>
            <div className="field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                className="select"
                value={statusValue}
                onChange={(event) => setStatusValue(event.target.value)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="statusNote">Note to resident (optional)</label>
              <input
                id="statusNote"
                className="input"
                placeholder="e.g. Field team dispatched"
                value={statusNote}
                onChange={(event) => setStatusNote(event.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={updatingStatus}
              style={{ alignSelf: 'flex-start' }}
            >
              {updatingStatus ? (
                <span className="spinner white" />
              ) : null}
              {updatingStatus ? 'Updating…' : 'Update status'}
            </button>
          </form>

          <form className="form" onSubmit={handlePrioritySubmit}>
            <div className="field">
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                className="select"
                value={priorityValue}
                onChange={(event) => setPriorityValue(event.target.value)}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="priorityNote">Note to resident (optional)</label>
              <input
                id="priorityNote"
                className="input"
                placeholder="e.g. Escalated due to public safety risk"
                value={priorityNote}
                onChange={(event) => setPriorityNote(event.target.value)}
              />
            </div>
            <div className="notice info">
              <span>
                Assign urgency based on impact and affected residents. Priority changes and
                optional admin notes notify the resident.
              </span>
            </div>
            <button
              type="submit"
              className="btn btn-outline"
              disabled={updatingPriority}
              style={{ alignSelf: 'flex-start' }}
            >
              {updatingPriority ? <span className="spinner" /> : null}
              {updatingPriority ? 'Updating…' : 'Update priority'}
            </button>
          </form>
        </div>
      </div>

      <DuplicateAnalysis complaint={complaint} admin />

      <ComplaintDetailsPanel
        complaint={complaint}
        backTo="/admin/complaints"
        backLabel="Back to complaints"
      />
    </div>
  );
};

export default AdminComplaintDetail;
