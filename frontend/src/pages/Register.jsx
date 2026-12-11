import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import AuthBrand from '../components/AuthBrand';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s-]{7,15}$/;

const Register = () => {
  const { register, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(isAdmin ? '/admin' : '/app', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const validate = () => {
    if (!form.name.trim()) return 'Please enter your full name.';
    if (!EMAIL_REGEX.test(form.email.trim()))
      return 'Please enter a valid email address.';
    if (!PHONE_REGEX.test(form.phone.trim()))
      return 'Please enter a valid phone number.';
    if (form.password.length < 6)
      return 'Password must be at least 6 characters long.';
    if (form.password !== form.confirmPassword)
      return 'Passwords do not match.';
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast.success('Account created successfully. Welcome to AquaWatch!');
      navigate('/app', { replace: true });
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to create your account. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthBrand />

      <section className="auth-panel">
        <div className="auth-form">
          <h2>Create your account</h2>
          <p className="sub">
            Register as a resident to report and track water issues.
          </p>

          {error ? (
            <div className="form-alert error" style={{ marginBottom: 18 }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="name">Full name</label>
              <div className="input-icon-wrap">
                <User size={16} />
                <input
                  id="name"
                  name="name"
                  type="text"
                  className="input"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="email">Email address</label>
                <div className="input-icon-wrap">
                  <Mail size={16} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <div className="input-icon-wrap">
                  <Phone size={16} />
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="input"
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="password">Password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input has-pw-toggle"
                    placeholder="Min. 6 characters"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="confirmPassword">Confirm password</label>
                <div className="input-icon-wrap">
                  <Lock size={16} />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? <span className="spinner white" /> : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
          <p className="auth-switch" style={{ marginTop: 8 }}>
            <Link to="/">Back to home</Link>
          </p>
        </div>
      </section>
    </div>
  );
};

export default Register;
