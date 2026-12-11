import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import ComplaintDetailsPanel from '../../components/ComplaintDetailsPanel';
import DuplicateAnalysis from '../../components/DuplicateAnalysis';
import EmptyState from '../../components/EmptyState';
import { SectionLoader } from '../../components/Loaders';
import { complaintApi, getErrorMessage } from '../../api/client';

const ComplaintDetail = () => {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await complaintApi.byId(id);
        if (active) setComplaint(data.data.complaint);
      } catch (err) {
        if (active) {
          setError(
            getErrorMessage(err, 'Could not load this complaint.')
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <SectionLoader message="Loading complaint…" />;

  if (error) {
    return (
      <div className="card">
        <EmptyState
          icon={FileQuestion}
          title="Complaint unavailable"
          message={error}
        />
      </div>
    );
  }

  return (
    <div className="stack">
      <DuplicateAnalysis complaint={complaint} />
      <ComplaintDetailsPanel
        complaint={complaint}
        backTo="/app/complaints"
        backLabel="Back to my complaints"
      />
    </div>
  );
};

export default ComplaintDetail;
