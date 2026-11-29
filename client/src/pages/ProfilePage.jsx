import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  Save,
  KeyRound,
  Camera,
  Trash2,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../App';
import UserAvatar, { compressImageToBase64 } from '../components/UserAvatar';

const getRoleBadgeInfo = (role) => {
  if (role === 'admin') {
    return { label: 'Administrator TAKAR', className: 'badge-approved' };
  }
  if (role === 'doctor') {
    return { label: 'Ahli Gizi / Dokter Resmi', className: 'badge-info' };
  }
  return { label: 'Pengguna TAKAR', className: 'badge-approved' };
};

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const avatarInputRef = useRef(null);

  // State Form 1: Edit Profil + Avatar Base64
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    avatar: user?.avatar || '',
  });
  const [compressingAvatar, setCompressingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // State Form 2: Ganti Password
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        avatar: user.avatar || '',
      });
    }
  }, [user]);

  const handleSelectAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileError('');
    setProfileSuccess('');
    setCompressingAvatar(true);

    try {
      const base64Avatar = await compressImageToBase64(file, 300, 0.8);
      setProfileForm((prev) => ({ ...prev, avatar: base64Avatar }));
    } catch (err) {
      setProfileError(err.message || 'Gagal memproses gambar profil.');
    } finally {
      setCompressingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAvatar = () => {
    setProfileError('');
    setProfileSuccess('');
    setProfileForm((prev) => ({ ...prev, avatar: '' }));
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');

    const trimmedName = profileForm.name.trim();
    if (!trimmedName) {
      setProfileError('Nama lengkap tidak boleh kosong.');
      return;
    }

    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: trimmedName,
        phone: profileForm.phone.trim(),
        avatar: profileForm.avatar,
      });

      // Langsung perbarui state AuthContext & localStorage tanpa perlu refresh/login ulang
      setUser(data);
      setProfileSuccess(
        'Profil & foto akun berhasil disimpan! Tampilan di header dan dashboard sudah diperbarui.'
      );
    } catch (err) {
      setProfileError(
        err.response?.data?.message || 'Gagal memperbarui profil akun. Silakan coba kembali.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordSuccess('');
    setPasswordError('');

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Seluruh kolom password wajib diisi.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Password baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi password baru tidak cocok dengan password baru.');
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError('Password baru harus berbeda dari password lama.');
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordSuccess(data?.message || 'Password berhasil diperbarui!');
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || 'Gagal mengubah password. Periksa kembali password lama Anda.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const roleBadge = getRoleBadgeInfo(user?.role);
  const homePath = getRoleHomePath(user?.role);
  const avatarChanged = profileForm.avatar !== (user?.avatar || '');

  return (
    <div className="container">
      {/* Header Halaman Profil */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 14,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(1.35rem, 2.3vw, 1.7rem)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-main)',
            }}
          >
            Profil & Pengaturan Akun
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
            Kelola foto profil, informasi identitas akun, dan keamanan kata sandi Anda di TAKAR.
          </p>
        </div>

        <Link to={homePath} className="btn btn-secondary" style={{ borderRadius: 12 }}>
          <ArrowLeft size={16} />
          <span>Kembali ke Panel Utama</span>
        </Link>
      </div>

      {/* Ringkasan Identitas Akun Aktif */}
      <section
        className="card"
        style={{
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <UserAvatar user={user} size={58} border="2.5px solid #86EFAC" />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.12rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {user?.name}
              </strong>
              <span className={`badge ${roleBadge.className}`}>
                <ShieldCheck size={13} />
                <span>{roleBadge.label}</span>
              </span>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 3 }}>
              {user?.email}
              {user?.phone ? ` • ${user.phone}` : ''}
            </div>
          </div>
        </div>
      </section>

      {/* 2 Kartu Utama: Edit Profil & Ganti Password */}
      <div className="grid-2" style={{ alignItems: 'start', gap: 18 }}>
        {/* KARTU 1: EDIT PROFIL & FOTO AVATAR */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: 'var(--forest-soft)',
                color: 'var(--forest-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Edit Profil & Foto Akun
              </h2>
              <p style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                Perubahan foto & nama langsung tampil di header tanpa login ulang.
              </p>
            </div>
          </div>

          <hr
            style={{
              border: 'none',
              borderTop: '1px solid var(--border-subtle)',
              margin: '14px 0 16px',
            }}
          />

          {profileError && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{profileError}</span>
            </div>
          )}

          {profileSuccess && (
            <div className="alert-success" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{profileSuccess}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile}>
            {/* Area Foto Profil (Avatar) + Live Preview + Ubah / Hapus Foto */}
            <div
              className="subcard"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
                padding: '15px 16px',
                marginBottom: 16,
                background: '#F8FAFC',
              }}
            >
              <UserAvatar
                src={profileForm.avatar}
                name={profileForm.name || user?.name}
                size={76}
                border="3px solid #BBF7D0"
                style={{ boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)' }}
              />

              <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.86rem', color: 'var(--text-main)' }}>
                    Foto Profil
                  </strong>
                  {avatarChanged && (
                    <span className="badge badge-pending" style={{ fontSize: '0.68rem' }}>
                      Belum Disimpan
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2, marginBottom: 10 }}>
                  Format JPG, PNG, atau WEBP. Dikompresi otomatis (maks 300×300px) agar ringan & tajam.
                </p>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSelectAvatarFile}
                  style={{ display: 'none' }}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 13px', fontSize: '0.79rem', borderRadius: 10 }}
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={compressingAvatar}
                  >
                    <Camera size={14} color="#166534" />
                    <span>{compressingAvatar ? 'Memproses...' : 'Ubah Foto'}</span>
                  </button>

                  {profileForm.avatar && (
                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      style={{ padding: '7px 12px', fontSize: '0.79rem', borderRadius: 10 }}
                      onClick={handleRemoveAvatar}
                    >
                      <Trash2 size={14} />
                      <span>Hapus Foto</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Alamat Email (Terdaftar)</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  className="input input-with-left-icon"
                  value={user?.email || ''}
                  disabled
                  style={{ opacity: 0.72, cursor: 'not-allowed' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Nama Lengkap *</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  className="input input-with-left-icon"
                  required
                  placeholder="Masukkan nama lengkap Anda"
                  value={profileForm.name}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, name: e.target.value });
                    if (profileSuccess) setProfileSuccess('');
                  }}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 18 }}>
              <label className="form-label">Nomor WhatsApp / Telepon (Opsional)</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <Phone size={16} />
                </span>
                <input
                  type="tel"
                  className="input input-with-left-icon"
                  placeholder="Contoh: 081234567890"
                  value={profileForm.phone}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, phone: e.target.value });
                    if (profileSuccess) setProfileSuccess('');
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-forest"
              style={{ width: '100%', padding: '12px 18px' }}
              disabled={savingProfile || compressingAvatar}
            >
              <Save size={16} />
              <span>{savingProfile ? 'Menyimpan Perubahan...' : 'Simpan Perubahan Profil'}</span>
            </button>
          </form>
        </section>

        {/* KARTU 2: GANTI PASSWORD */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 11,
                background: '#FEF3C7',
                color: '#92400E',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <KeyRound size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Ganti Password
              </h2>
              <p style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                Pastikan menggunakan kata sandi yang kuat (minimal 6 karakter).
              </p>
            </div>
          </div>

          <hr
            style={{
              border: 'none',
              borderTop: '1px solid var(--border-subtle)',
              margin: '14px 0 16px',
            }}
          />

          {passwordError && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{passwordError}</span>
            </div>
          )}

          {passwordSuccess && (
            <div className="alert-success" style={{ marginBottom: 14 }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label className="form-label">Password Lama *</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  className="input input-with-left-icon input-with-right-icon"
                  required
                  placeholder="Masukkan password saat ini"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="input-icon-right-btn"
                  onClick={() => setShowCurrentPw((prev) => !prev)}
                  aria-label="Tampilkan password lama"
                >
                  {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password Baru *</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  type={showNewPw ? 'text' : 'password'}
                  className="input input-with-left-icon input-with-right-icon"
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="input-icon-right-btn"
                  onClick={() => setShowNewPw((prev) => !prev)}
                  aria-label="Tampilkan password baru"
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 18 }}>
              <label className="form-label">Konfirmasi Password Baru *</label>
              <div className="input-icon-wrap">
                <span className="input-icon-left">
                  <Lock size={16} />
                </span>
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  className="input input-with-left-icon input-with-right-icon"
                  required
                  minLength={6}
                  placeholder="Ulangi password baru"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="input-icon-right-btn"
                  onClick={() => setShowConfirmPw((prev) => !prev)}
                  aria-label="Tampilkan konfirmasi password baru"
                >
                  {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-charcoal"
              style={{ width: '100%', padding: '12px 18px' }}
              disabled={savingPassword}
            >
              <KeyRound size={16} />
              <span>{savingPassword ? 'Memperbarui Password...' : 'Perbarui Password'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
