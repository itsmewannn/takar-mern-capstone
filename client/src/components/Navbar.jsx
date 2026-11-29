import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  ShieldCheck,
  Stethoscope,
  Utensils,
  History,
  Flame,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import TakarMascot from './TakarMascot';
import UserAvatar from './UserAvatar';

export default function Navbar() {
  const { user, setUser, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);

  if (!user) return null;

  const isProfilePage = location.pathname === '/profile';
  const shortName = (user.name || '').trim().split(' ').slice(0, 2).join(' ');

  const handleLogout = () => {
    setShowNotif(false);
    logout();
    navigate('/login');
  };

  // 1. NAVBAR TERISOLASI KHUSUS ADMIN
  if (user.role === 'admin') {
    return (
      <header className="navbar-top">
        <div className="navbar-inner">
          <Link to="/admin-panel" className="nav-brand">
            <TakarMascot size={36} variant="mint-halo" />
            <span>TAKAR Admin</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Link
              to="/admin-panel"
              className={`nav-item ${location.pathname === '/admin-panel' ? 'active' : ''}`}
            >
              <ShieldCheck size={15} />
              <span>Panel Admin</span>
            </Link>

            <Link
              to="/profile"
              className={`nav-item ${isProfilePage ? 'active' : ''}`}
              title={`Pengaturan Akun (${user.name})`}
              style={{ padding: '5px 11px' }}
            >
              <UserAvatar user={user} size={26} border="1.5px solid #86EFAC" />
              <span>Profil{shortName ? ` • ${shortName}` : ''}</span>
            </Link>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 13px', fontSize: '0.82rem', borderRadius: 10 }}
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // 2. NAVBAR TERISOLASI KHUSUS DOKTER / AHLI GIZI
  if (user.role === 'doctor') {
    return (
      <header className="navbar-top">
        <div className="navbar-inner">
          <Link to="/doctor-panel" className="nav-brand">
            <TakarMascot size={36} variant="mint-halo" />
            <span>TAKAR Dokter</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Link
              to="/doctor-panel"
              className={`nav-item ${location.pathname === '/doctor-panel' ? 'active' : ''}`}
            >
              <Stethoscope size={15} />
              <span>Panel Dokter</span>
            </Link>

            <Link
              to="/profile"
              className={`nav-item ${isProfilePage ? 'active' : ''}`}
              title={`Pengaturan Akun (${user.name})`}
              style={{ padding: '5px 11px' }}
            >
              <UserAvatar user={user} size={26} border="1.5px solid #86EFAC" />
              <span>Profil{shortName ? ` • ${shortName}` : ''}</span>
            </Link>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 13px', fontSize: '0.82rem', borderRadius: 10 }}
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // 3. NAVBAR LENGKAP KHUSUS PENGGUNA UMUM (USER)
  const unreadCount = (user.notifications || []).filter((n) => !n.isRead).length;
  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';
  const isHistoryTab =
    location.pathname === '/doctors' && location.search.includes('tab=history');
  const isDoctorsList = location.pathname === '/doctors' && !isHistoryTab;

  const handleOpenNotif = async () => {
    const next = !showNotif;
    setShowNotif(next);
    if (next && unreadCount > 0) {
      try {
        const { data } = await api.put('/auth/notifications/read');
        setUser({ ...user, notifications: data.notifications });
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <>
      <header className="navbar-top">
        <div className="navbar-inner">
          <Link to="/dashboard" className="nav-brand">
            <TakarMascot size={36} variant="mint-halo" />
            <span>TAKAR</span>
          </Link>

          <nav className="nav-links-desktop" aria-label="Navigasi Utama">
            <Link to="/dashboard" className={`nav-item ${isDashboard ? 'active' : ''}`}>
              <Utensils size={15} />
              <span>Dashboard</span>
            </Link>

            <Link to="/doctors" className={`nav-item ${isDoctorsList ? 'active' : ''}`}>
              <Stethoscope size={15} />
              <span>Ahli Gizi</span>
            </Link>

            <Link to="/doctors?tab=history" className={`nav-item ${isHistoryTab ? 'active' : ''}`}>
              <History size={15} />
              <span>Riwayat</span>
            </Link>

            <Link to="/profile" className={`nav-item ${isProfilePage ? 'active' : ''}`}>
              <UserCog size={15} />
              <span>Profil{shortName ? ` • ${shortName.split(' ')[0]}` : ''}</span>
            </Link>
          </nav>

          <div className="nav-actions">
            <div className="streak-pill" title="Streak konsistensi harian">
              <Flame size={15} color="#F97316" fill="#F97316" />
              <span>{user.currentStreak || 1} Hari</span>
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={handleOpenNotif}
                aria-label="Notifikasi"
                style={{ position: 'relative' }}
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span
                    className="tabular-nums"
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
                      minWidth: 18,
                      height: 18,
                      borderRadius: 999,
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '0.66rem',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                      border: '2px solid #FFFFFF',
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotif && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 46,
                    width: 'min(320px, 88vw)',
                    maxHeight: 340,
                    overflowY: 'auto',
                    padding: 16,
                    zIndex: 100,
                    boxShadow: '0 14px 34px rgba(15, 23, 42, 0.12)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>Notifikasi</strong>
                    <button
                      type="button"
                      onClick={() => setShowNotif(false)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-muted)',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      Tutup
                    </button>
                  </div>

                  {(!user.notifications || user.notifications.length === 0) ? (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '8px 0' }}>
                      Belum ada pemberitahuan baru.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {user.notifications.map((n, idx) => (
                        <div
                          key={idx}
                          className="subcard"
                          style={{ padding: '10px 12px', fontSize: '0.81rem', lineHeight: 1.45 }}
                        >
                          {n.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/profile"
              title={`Profil & Pengaturan Akun (${user.name})`}
              aria-label="Profil & Pengaturan Akun"
              style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
            >
              <UserAvatar
                user={user}
                size={36}
                border={isProfilePage ? '2px solid #166534' : '1.5px solid #CBD5E1'}
              />
            </Link>

            <button
              type="button"
              className="icon-circle-btn"
              onClick={handleLogout}
              title="Keluar akun"
              aria-label="Keluar akun"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Navigasi Mobile">
        <Link to="/dashboard" className={`mobile-nav-item ${isDashboard ? 'active' : ''}`}>
          <Utensils size={18} />
          <span>Dashboard</span>
        </Link>

        <Link to="/doctors" className={`mobile-nav-item ${isDoctorsList ? 'active' : ''}`}>
          <Stethoscope size={18} />
          <span>Ahli Gizi</span>
        </Link>

        <Link
          to="/doctors?tab=history"
          className={`mobile-nav-item ${isHistoryTab ? 'active' : ''}`}
        >
          <History size={18} />
          <span>Riwayat</span>
        </Link>

        <Link to="/profile" className={`mobile-nav-item ${isProfilePage ? 'active' : ''}`}>
          <UserAvatar user={user} size={20} border="1.5px solid #86EFAC" />
          <span>Profil</span>
        </Link>
      </nav>
    </>
  );
}
