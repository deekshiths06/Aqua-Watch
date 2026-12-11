import { Check } from 'lucide-react';
import Logo from './Logo';

const points = [
  'Report water issues with map location',
  'Track your complaint status in real time',
  'Get notified on every update',
];

const AuthBrand = () => (
  <section className="auth-brand">
    <div style={{ position: 'relative', zIndex: 1 }}>
      <Logo variant="light" />
    </div>
    <div className="auth-brand-content">
      <h1>Smart water issue monitoring for your community.</h1>
      <p>
        One platform for residents and administrators to report, monitor and
        resolve water problems with clarity and accountability.
      </p>
      <div className="auth-brand-points">
        {points.map((point) => (
          <div className="auth-brand-point" key={point}>
            <span className="tick">
              <Check size={13} />
            </span>
            {point}
          </div>
        ))}
      </div>
    </div>
    <div className="auth-brand-foot">
      AquaWatch · Smart Water Issue Monitoring &amp; Management System
    </div>
  </section>
);

export default AuthBrand;
