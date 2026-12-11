import { Link } from 'react-router-dom';

const Logo = ({ to = '/', variant = 'default' }) => {
  const isLight = variant === 'light';

  return (
    <Link
      to={to}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
      }}
      aria-label="AquaWatch home"
    >
      <span
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          display: 'grid',
          placeItems: 'center',
          background: isLight ? 'rgba(255,255,255,0.16)' : '#0a66c2',
          color: '#fff',
          flexShrink: 0,
        }}
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.5S5 10.2 5 14.6a7 7 0 0 0 14 0C19 10.2 12 2.5 12 2.5Z"
            fill="currentColor"
            opacity="0.95"
          />
          <path
            d="M9.4 14.6a2.6 2.6 0 0 0 2.6 2.6"
            stroke="#0a66c2"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span style={{ lineHeight: 1 }}>
        <span
          style={{
            display: 'block',
            fontSize: '1.02rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: isLight ? '#fff' : '#0f2740',
          }}
        >
          AquaWatch
        </span>
        <span
          style={{
            display: 'block',
            fontSize: '0.62rem',
            fontWeight: 600,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: isLight ? 'rgba(255,255,255,0.7)' : '#5f7590',
            marginTop: 3,
          }}
        >
          Water Issue Monitor
        </span>
      </span>
    </Link>
  );
};

export default Logo;
