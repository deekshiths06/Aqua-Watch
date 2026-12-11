export const PageLoader = ({ message = 'Loading AquaWatch…' }) => (
  <div className="page-loading">
    <span className="spinner lg" />
    <span>{message}</span>
  </div>
);

export const SectionLoader = ({ message = 'Loading…' }) => (
  <div className="full-loader">
    <span className="spinner lg" />
    <span>{message}</span>
  </div>
);

export const InlineSpinner = ({ white = false }) => (
  <span className={`spinner${white ? ' white' : ''}`} />
);
