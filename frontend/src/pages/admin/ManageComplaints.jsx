import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Filter, Search } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import { SectionLoader } from '../../components/Loaders';
import { complaintApi, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { CATEGORIES, PRIORITIES, STATUSES } from '../../utils/constants';

const ManageComplaints = () => {
  const toast = useToast();
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    priority: '',
    search: '',
  });
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ complaints: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.priority) params.priority = filters.priority;
      if (appliedSearch) params.search = appliedSearch;

      const response = await complaintApi.all(params);
      setData({
        complaints: response.data.data.complaints,
        pagination: response.data.data.pagination,
      });
    } catch (err) {
      const message = getErrorMessage(err, 'Could not load complaints.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [page, filters.status, filters.category, filters.priority, appliedSearch, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setAppliedSearch(filters.search.trim());
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ status: '', category: '', priority: '', search: '' });
    setAppliedSearch('');
    setPage(1);
  };

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Complaint management</h1>
          <p>Review, filter and manage every reported water issue.</p>
        </div>
      </div>

      <div className="card card-pad">
        <form onSubmit={handleSearch}>
          <div className="filter-bar">
            <div className="field grow">
              <label htmlFor="search">Search</label>
              <div className="input-icon-wrap">
                <Search size={16} />
                <input
                  id="search"
                  name="search"
                  className="input"
                  placeholder="Tracking ID, title, description or address"
                  value={filters.search}
                  onChange={handleFilterChange}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                className="select"
                value={filters.status}
                onChange={handleFilterChange}
              >
                <option value="">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="priority">Priority</label>
              <select
                id="priority"
                name="priority"
                className="select"
                value={filters.priority}
                onChange={handleFilterChange}
              >
                <option value="">All priorities</option>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                className="select"
                value={filters.category}
                onChange={handleFilterChange}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="row" style={{ gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Filter size={15} /> Apply
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={clearFilters}
              >
                Clear
              </button>
            </div>
          </div>
        </form>
      </div>

      {error ? <div className="notice warning">{error}</div> : null}

      <div className="card">
        {loading ? (
          <SectionLoader message="Loading complaints€¦" />
        ) : data.complaints.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No complaints found"
            message="Try adjusting the filters or search terms."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Resident</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.complaints.map((complaint) => (
                  <tr key={complaint._id}>
                    <td>
                      <div className="cell-main">{complaint.title}</div>
                      <div className="cell-sub">{complaint.trackingId}</div>
                    </td>
                    <td>
                      <div className="cell-main" style={{ fontWeight: 500 }}>
                        {complaint.resident?.name || '€”'}
                      </div>
                      <div className="cell-sub">
                        {complaint.resident?.phone ||
                          complaint.resident?.email ||
                          ''}
                      </div>
                    </td>
                    <td>{complaint.category}</td>
                    <td>
                      <PriorityBadge priority={complaint.priority} />
                    </td>
                    <td>
                      <StatusBadge status={complaint.status} />
                    </td>
                    <td>{formatDate(complaint.createdAt)}</td>
                    <td className="cell-actions">
                      <Link
                        to={`/admin/complaints/${complaint._id}`}
                        className="btn btn-outline btn-sm"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        page={data.pagination?.page || 1}
        totalPages={data.pagination?.totalPages || 1}
        total={data.pagination?.total || 0}
        onChange={setPage}
      />
    </div>
  );
};

export default ManageComplaints;

