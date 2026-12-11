const StatCard = ({ icon: Icon, label, value, tone = 'blue' }) => (
  <div className="stat-card">
    <div className={`stat-icon ${tone}`}>
      {Icon ? <Icon size={22} /> : null}
    </div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  </div>
);

export default StatCard;
