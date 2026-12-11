const EmptyState = ({ icon: Icon, title, message, action }) => (
  <div className="empty-state">
    {Icon ? (
      <div className="empty-icon">
        <Icon size={24} />
      </div>
    ) : null}
    <h3>{title}</h3>
    {message ? <p>{message}</p> : null}
    {action}
  </div>
);

export default EmptyState;
