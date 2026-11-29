import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, User, Phone, ArrowRight, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../App';
import TakarMascot from '../components/TakarMascot';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const { data } = await api.post(endpoint, form);
      login(data.token, data.user);
      navigate(getRoleHomePath(data.user?.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Terjadi kesalahan, silakan periksa kembali data kamu.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    setError('');
  };

  return (
    <div className="auth-mint-canvas">
      {/* Dekorasi lingkaran mint lembut khas TAKAR */}
      <div className="mint-orb mint-orb-1" />
      <div className="mint-orb mint-orb-2" />
      <div className="mint-orb mint-orb-3" />

      <div className="auth-card" style={{ marginTop: 28 }}>
        {/* Maskot TAKAR di puncak kartu */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginTop: -74,
            marginBottom: 16,
          }}
        >
          <TakarMascot size={82} variant="mint-halo" />
        </div>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1
            style={{
              fontSize: '1.55rem',
              fontWeight: 800,
              color: 'var(--text-main)',
              letterSpacing: '-0.025em',
              marginBottom: 8,
            }}
          >
            {isRegister ? 'Daftar Akun TAKAR' : 'Masuk ke TAKAR'}
          </h1>
          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.88rem',
              lineHeight: 1.55,
              maxWidth: 310,
              margin: '0 auto',
            }}
          >
            {isRegister
              ? 'Mulai pantau target protein & kalorimu setiap hari dengan lebih terukur.'
              : 'Selamat datang kembali! Yuk pantau protein & kalorimu hari ini.'}
          </p>
        </div>

        {error && (
          <div className="alert-error" style={{ marginBottom: 16 }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <div className="input-icon-wrap">
                  <span className="input-icon-left">
                    <User size={17} />
                  </span>
                  <input
                    type="text"
                    className="input input-with-left-icon"
                    required
                    placeholder="Nama Lengkap"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="input-icon-wrap">
                  <span className="input-icon-left">
                    <Phone size={17} />
                  </span>
                  <input
                    type="tel"
                    className="input input-with-left-icon"
                    placeholder="Nomor WhatsApp (Opsional)"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <div className="input-icon-wrap">
              <span className="input-icon-left">
                <Mail size={17} />
              </span>
              <input
                type="email"
                className="input input-with-left-icon"
                required
                placeholder="Alamat Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <div className="input-icon-wrap">
              <span className="input-icon-left">
                <Lock size={17} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input input-with-left-icon input-with-right-icon"
                required
                placeholder="Kata Sandi"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="input-icon-right-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-emerald-pill" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <span>{isRegister ? 'Daftar Akun TAKAR' : 'Masuk ke TAKAR'}</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div
          style={{
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid #F1F5F9',
            textAlign: 'center',
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
          }}
        >
          {isRegister ? 'Sudah punya akun? ' : 'Belum punya akun? '}
          <button
            type="button"
            onClick={toggleMode}
            style={{
              background: 'none',
              border: 'none',
              color: '#059669',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            {isRegister ? 'Masuk ke TAKAR' : 'Daftar Akun TAKAR'}
          </button>
        </div>

        {/* Tombol Akses Cepat Demo Multi-Role */}
        {!isRegister && (
          <div
            style={{
              marginTop: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 6,
              fontSize: '0.74rem',
              color: '#94A3B8',
            }}
          >
            {[
              { label: 'Demo User', email: 'user@takar.id', password: 'user123' },
              { label: 'Demo Dokter', email: 'dr.sinta@takar.id', password: 'dokter123' },
              { label: 'Demo Admin', email: 'admin@takar.id', password: 'admin123' },
            ].map((demo) => (
              <button
                key={demo.label}
                type="button"
                onClick={() =>
                  setForm({ ...form, email: demo.email, password: demo.password })
                }
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E5E7EB',
                  borderRadius: 999,
                  padding: '4px 11px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  color: '#475569',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
              >
                {demo.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
