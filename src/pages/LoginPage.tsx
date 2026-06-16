import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { Mail, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import '../styles/auth.css';
import logonew from "../assets/img/TANGKAK URBAN OBSERVATORY.png"

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authAPI.login(email, password);
      login(response.data.token, response.data.admin);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Emel atau kata laluan tidak sah');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* ambient animated shapes */}
      <div className="bg-shapes">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      {/* Main split frame like the reference image */}
      <div className="auth-frame">
        {/* Left visual panel */}
        <section className="auth-left">
          <div className="visual-surface">
            <div className="visual-inner-border" />
            <div className="visual-center">
              <div className="brand-logos">
                <img src="/assets/img/LOGO MDT.png" alt="Logo MDT" className="partner-logo" />
                <img src={logonew} alt="Logo TUO" className="partner-logo" />
              </div>
              <div className="visual-brand visual-brand--center">TANGKAK URBAN OBSERVATORY</div>
              <div className="visual-brand visual-brand--center visual-brand--survey">SURVEY</div>
            </div>
          </div>
        </section>

        {/* Right form panel */}
        <section className="auth-right">
          <header className="form-header">
            <h1 className="form-title">SELAMAT DATANG</h1>
            <p className="form-subtitle">Masukkan emel dan kata laluan untuk mengakses akaun anda</p>
          </header>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label><Mail size={16} /> Emel</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Masukan emel anda"
              />
            </div>

            <div className="form-group">
              <label><Lock size={16} /> Kata Laluan</label>
              <div className="input-with-action">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label="Tukar paparan kata laluan"
                  title={showPassword ? 'Sembunyikan kata laluan' : 'Tunjukkan kata laluan'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-extras">
              <label className="remember-checkbox">
                <input type="checkbox" /> Ingat saya
              </label>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner"></span>
                  <span>Memuatkan...</span>
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  <span>Log Masuk</span>
                </>
              )}
            </button>
          </form>

          <div className="auth-footer note-muted">
            <p>Maklumat anda dilindungi dengan selamat</p>
          </div>
        </section>
      </div>
    </div>
  );
}
