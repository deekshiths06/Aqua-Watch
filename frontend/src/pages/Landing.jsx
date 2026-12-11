import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Droplets,
  MapPin,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: ClipboardList,
    title: 'Report issues in seconds',
    text: 'Submit leaks, low pressure, contamination and billing issues with a precise map location and photo.',
  },
  {
    icon: MapPin,
    title: 'Live issue map',
    text: 'Every complaint is plotted geographically so teams can see hotspots and dispatch crews faster.',
  },
  {
    icon: Workflow,
    title: 'Transparent tracking',
    text: 'Residents follow a full status timeline from submission through resolution with a unique tracking ID.',
  },
  {
    icon: BellRing,
    title: 'Instant notifications',
    text: 'Automatic alerts keep residents informed the moment a complaint status or priority changes.',
  },
  {
    icon: BarChart3,
    title: 'Operational analytics',
    text: 'Admins get category, status and trend insights to plan resources and reduce repeat complaints.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based security',
    text: 'Hashed passwords, JWT sessions and separate resident and administrator workspaces.',
  },
];

const steps = [
  {
    number: '1',
    title: 'Create your account',
    text: 'Register as a resident with your name, email and phone number to get started.',
  },
  {
    number: '2',
    title: 'Report the water issue',
    text: 'Describe the problem, pick a category and pin the exact location on the map.',
  },
  {
    number: '3',
    title: 'Track until resolved',
    text: 'Follow live status updates and notifications while the admin team manages your complaint.',
  },
];

const Landing = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const dashboardPath = isAdmin ? '/admin' : '/app';

  return (
    <div className="landing">
      <nav className="public-nav">
        <Logo />
        <div className="nav-spacer" />
        <div className="public-nav-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#analytics">Analytics</a>
        </div>
        {isAuthenticated ? (
          <Link to={dashboardPath} className="btn btn-primary">
            Open dashboard
          </Link>
        ) : (
          <>
            <Link to="/login" className="btn btn-ghost">
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary">
              Get started
            </Link>
          </>
        )}
      </nav>

      <header className="hero">
        <div className="hero-inner">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} /> Smart water issue management
            </span>
            <h1>
              Report water issues.
              <br />
              Track every <span className="accent">drop</span> of progress.
            </h1>
            <p className="hero-sub">
              AquaWatch connects residents and administrators on one platform to
              report, monitor and resolve water problems transparently — with
              live maps, notifications and analytics.
            </p>
            <div className="hero-actions">
              <Link
                to={isAuthenticated ? dashboardPath : '/register'}
                className="btn btn-primary btn-lg"
              >
                {isAuthenticated ? 'Go to dashboard' : 'Report an issue'}
                <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="btn btn-outline btn-lg">
                Sign in
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>Live</strong>
                <span>Geo-tagged issue map</span>
              </div>
              <div className="hero-stat">
                <strong>Real-time</strong>
                <span>Status notifications</span>
              </div>
              <div className="hero-stat">
                <strong>2 portals</strong>
                <span>Resident &amp; admin</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-card">
              <div className="visual-card-head">
                <div className="visual-dots">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="title">AquaWatch · Operations overview</span>
              </div>
              <div className="visual-body">
                <div className="visual-kpis">
                  <div className="visual-kpi">
                    <span>Total</span>
                    <strong>128</strong>
                  </div>
                  <div className="visual-kpi">
                    <span>In progress</span>
                    <strong>34</strong>
                  </div>
                  <div className="visual-kpi">
                    <span>Resolved</span>
                    <strong>86</strong>
                  </div>
                </div>
                <div className="visual-map">
                  <span className="pin p1" />
                  <span className="pin p2" />
                  <span className="pin p3" />
                </div>
                <div className="visual-row">
                  <span className="row" style={{ gap: 8 }}>
                    <Droplets size={15} style={{ color: '#0a66c2' }} />
                    Leakage · Main Street
                  </span>
                  <span className="badge badge-progress">In Progress</span>
                </div>
                <div className="visual-row">
                  <span className="row" style={{ gap: 8 }}>
                    <CheckCircle2 size={15} style={{ color: '#14875c' }} />
                    Low pressure · Sector 7
                  </span>
                  <span className="badge badge-resolved">Resolved</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="section" id="features">
        <div className="section-inner">
          <div className="section-head">
            <h2>Everything needed to manage water issues</h2>
            <p>
              A complete workflow for residents and administrators — from the
              first report to the final resolution.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div className="feature-card" key={feature.title}>
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ background: '#f8fbfe' }}>
        <div className="section-inner">
          <div className="section-head">
            <h2>How AquaWatch works</h2>
            <p>Three simple steps from reporting to resolution.</p>
          </div>
          <div className="steps">
            {steps.map((step) => (
              <div className="step" key={step.number}>
                <div className="step-num">{step.number}</div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="analytics">
        <div className="cta-band">
          <div>
            <h2>Ready to make water issues visible?</h2>
            <p>
              Join AquaWatch and help your community resolve water problems
              faster with transparency and data.
            </p>
          </div>
          <div className="row wrap">
            <Link
              to={isAuthenticated ? dashboardPath : '/register'}
              className="btn btn-primary btn-lg"
            >
              {isAuthenticated ? 'Open dashboard' : 'Create free account'}
            </Link>
            <Link to="/login" className="btn btn-outline btn-lg">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="footer">
        <Logo />
        <span>
          © {new Date().getFullYear()} AquaWatch · Smart Water Issue Monitoring
          and Management System
        </span>
      </footer>
    </div>
  );
};

export default Landing;
