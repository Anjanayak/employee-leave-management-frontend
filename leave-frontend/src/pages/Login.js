
import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export const Login = () => {
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;

    setCredentials((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const user = await login(
        credentials.username.trim(),
        credentials.password
      );

      // Redirect according to the authenticated user's role.
      switch (user.role) {
        case 'ADMIN':
          navigate('/admin/dashboard', { replace: true });
          break;

        case 'MANAGER':
          navigate('/manager/dashboard', { replace: true });
          break;

        case 'EMPLOYEE':
          navigate('/employee/dashboard', { replace: true });
          break;

        default:
          setError(
            'Your account has an invalid role. Please contact administrator.'
          );
          break;
      }

    } catch (err) {
      console.error('Login error:', err);

      const status = err.response?.status;

      if (status === 401) {
        setError(
          'Invalid email or password, or your account is not authorized.'
        );
      } else if (status === 403) {
        setError(
          'Access denied. You do not have permission to log in.'
        );
      } else if (status >= 500) {
        setError('Server error. Please try again later.');
      } else {
        setError(
          err.response?.data?.message ||
          err.message ||
          'Authentication failed. Please verify your credentials.'
        );
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="container d-flex justify-content-center align-items-center"
      style={{ minHeight: '85vh' }}
    >
      <div
        className="card shadow border-0 p-4"
        style={{
          width: '100%',
          maxWidth: '420px',
          borderRadius: '12px'
        }}
      >
        {/* Header */}
        <div className="text-center mb-4">
          <div className="bg-primary text-white rounded-circle d-inline-flex p-3 mb-3 shadow-sm">
            <i className="bi bi-shield-lock fs-2"></i>
          </div>

          <h4 className="fw-bold mb-1">
            Leave Management Portal
          </h4>

          <p className="text-muted small mb-0">
            One Login. Three Role-Based Dashboards.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            className="alert alert-danger py-2 small"
            role="alert"
          >
            <i className="bi bi-exclamation-circle me-2"></i>
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label
              htmlFor="username"
              className="form-label small fw-semibold"
            >
              Username / Email
            </label>

            <input
              id="username"
              name="username"
              type="text"
              className="form-control"
              required
              autoComplete="username"
              placeholder="Enter your email"
              value={credentials.username}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="mb-4">
            <label
              htmlFor="password"
              className="form-label small fw-semibold"
            >
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              className="form-control"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={credentials.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 fw-semibold"
            disabled={loading}
          >
            {loading ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                ></span>
                Signing in...
              </>
            ) : (
              <>
                <i className="bi bi-box-arrow-in-right me-2"></i>
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-4">
          <small className="text-muted">
            Secure access for Admin, Manager and Employee
          </small>
        </div>
      </div>
    </div>
  );
};
