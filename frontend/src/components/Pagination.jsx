import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, totalPages, total, onChange }) => {
  if (!totalPages || totalPages <= 1) {
    return total ? (
      <div className="pagination">
        <span>{total} record{total === 1 ? '' : 's'}</span>
      </div>
    ) : null;
  }

  return (
    <div className="pagination">
      <span>
        Page {page} of {totalPages} · {total} record{total === 1 ? '' : 's'}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={15} /> Previous
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
