import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Building2,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Upload,
  FileText,
  X,
  Eye,
  EyeOff,
  AlertCircle,
  Mail,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';

const INITIAL_DOCTOR_FORM = {
  name: '',
  email: '',
  password: '',
  strNumber: '',
  institution: '',
  specialization: '',
  experience: '',
  fee: '',
  schedule: '09:00 - 17:00 WIB',
};

export default function AdminPanelPage() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [usersCount, setUsersCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [bannerMsg, setBannerMsg] = useState('');

  // Modal Tambah Ahli Gizi Resmi
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(INITIAL_DOCTOR_FORM);
  const [certificateFile, setCertificateFile] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const certInputRef = useRef(null);

  const loadAll = async () => {
    try {
      const { data } = await api.get('/doctors/all');
      setDoctors(data.doctors || []);
      setUsersCount(data.usersCount || 0);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleStatus = async (id, status) => {
    try {
      await api.put(`/doctors/status/${id}`, { status });
      loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memperbarui status Ahli Gizi.');
    }
  };

  const handleDelete = async (doc) => {
    const confirmed = window.confirm(
      `Hapus profil & akun Ahli Gizi "${doc.fullName}" secara permanen?`
    );
    if (!confirmed) return;

    try {
      const { data } = await api.delete(`/doctors/${doc._id}`);
      setBannerMsg(data.message || 'Data Ahli Gizi berhasil dihapus.');
      setTimeout(() => setBannerMsg(''), 3500);
      loadAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus data Ahli Gizi.');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('email', form.email);
      formData.append('password', form.password);
      formData.append('strNumber', form.strNumber);
      formData.append('institution', form.institution);
      formData.append('specialization', form.specialization);
      formData.append('experience', form.experience);
      formData.append('fee', form.fee);
      formData.append('schedule', form.schedule);
      if (certificateFile) {
        formData.append('certificate', certificateFile);
      }

      const { data } = await api.post('/doctors/admin-create', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setForm(INITIAL_DOCTOR_FORM);
      setCertificateFile(null);
      if (certInputRef.current) certInputRef.current.value = '';
      setShowCreateModal(false);
      setBannerMsg(data.message);
      setTimeout(() => setBannerMsg(''), 4000);
      loadAll();
    } catch (err) {
      setCreateError(
        err.response?.data?.message || 'Gagal mendaftarkan Ahli Gizi baru. Periksa kembali isian form.'
      );
    } finally {
      setCreating(false);
    }
  };

  const approvedCount = doctors.filter((d) => d.status === 'approved').length;
  const inactiveCount = doctors.filter((d) => d.status !== 'approved').length;
  const filteredDoctors =
    filter === 'all'
      ? doctors
      : filter === 'approved'
      ? doctors.filter((d) => d.status === 'approved')
      : doctors.filter((d) => d.status !== 'approved');

  return (
    <div className="container">
      {/* Header Panel Admin dengan Tombol Utama Onboarding */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <Link to="/profile" title="Ubah Profil & Foto Akun" style={{ textDecoration: 'none' }}>
            <UserAvatar user={user} size={48} border="2px solid #BBF7D0" />
          </Link>
          <div>
            <h1
              style={{
                fontSize: 'clamp(1.35rem, 2.3vw, 1.7rem)',
                fontWeight: 800,
                letterSpacing: '-0.02em',
              }}
            >
              Panel Manajemen Admin TAKAR
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
              Halo, <strong style={{ color: 'var(--forest-primary)' }}>{user?.name}</strong> • Onboarding eksklusif dan pengelolaan kredensial resmi tenaga Ahli Gizi TAKAR.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-forest"
          style={{ padding: '12px 18px', borderRadius: 14 }}
          onClick={() => {
            setCreateError('');
            setShowCreateModal(true);
          }}
        >
          <Plus size={17} />
          <span>Tambah Ahli Gizi Resmi</span>
        </button>
      </div>

      {bannerMsg && (
        <div className="alert-success" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* Ringkasan Statistik */}
      <div className="grid-4 tabular-nums" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Total Pengguna Sistem
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>{usersCount}</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Total Mitra Ahli Gizi
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>{doctors.length}</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Ahli Gizi Aktif
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4, color: '#166534' }}>
            {approvedCount}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Nonaktif / Ditangguhkan
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4, color: '#B45309' }}>
            {inactiveCount}
          </div>
        </div>
      </div>

      {/* Daftar Ahli Gizi Terdaftar */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <h2 style={{ fontSize: '1.02rem', fontWeight: 800 }}>
            Daftar Ahli Gizi & Kredensial STR
          </h2>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: `Semua (${doctors.length})` },
              { key: 'approved', label: `Aktif (${approvedCount})` },
              { key: 'inactive', label: `Nonaktif (${inactiveCount})` },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={`btn ${filter === item.key ? 'btn-charcoal' : 'btn-secondary'}`}
                style={{ padding: '7px 12px', fontSize: '0.79rem', borderRadius: 10 }}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDoctors.length === 0 ? (
          <div
            className="subcard"
            style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}
          >
            Belum ada data Ahli Gizi pada filter ini. Klik <strong>+ Tambah Ahli Gizi Resmi</strong>{' '}
            untuk mendaftarkan tenaga ahli baru.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredDoctors.map((d) => (
              <div
                key={d._id}
                className="subcard"
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--border-hairline)',
                  padding: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 16,
                }}
              >
                <div style={{ flex: '1 1 360px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
                      {d.fullName}
                    </strong>
                    <span className={`badge badge-${d.status}`}>
                      {d.status === 'approved'
                        ? 'Aktif'
                        : d.status === 'rejected'
                        ? 'Nonaktif'
                        : 'Pending'}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: 'var(--forest-primary)',
                      marginTop: 3,
                    }}
                  >
                    {d.specialization}
                  </div>

                  <div
                    className="tabular-nums"
                    style={{ fontSize: '0.81rem', color: 'var(--text-muted)', marginTop: 4 }}
                  >
                    Pengalaman: {d.experience} • Praktik: {d.timings} • Tarif: Rp{' '}
                    {Number(d.fees).toLocaleString('id-ID')}
                  </div>

                  {/* Pill Kredensial STR, Institusi & Email Login */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    <span
                      className="tabular-nums"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 10px',
                        borderRadius: 9,
                        background: '#F8FAFC',
                        border: '1px solid var(--border-hairline)',
                        fontSize: '0.79rem',
                        color: 'var(--text-body)',
                      }}
                    >
                      <Award size={14} color="#166534" />
                      <strong>No. STR/SIP:</strong> {d.strNumber || '-'}
                    </span>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 10px',
                        borderRadius: 9,
                        background: '#F8FAFC',
                        border: '1px solid var(--border-hairline)',
                        fontSize: '0.79rem',
                        color: 'var(--text-body)',
                      }}
                    >
                      <Building2 size={14} color="#475569" />
                      <strong>Institusi:</strong> {d.institution || '-'}
                    </span>

                    {d.userId?.email && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '5px 10px',
                          borderRadius: 9,
                          background: '#F8FAFC',
                          border: '1px solid var(--border-hairline)',
                          fontSize: '0.79rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <Mail size={13} color="#64748B" />
                        {d.userId.email}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tombol Lihat STR & Kontrol Status / Hapus */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    alignSelf: 'center',
                  }}
                >
                  {d.certificateDoc && (
                    <a
                      href={`http://localhost:5000${d.certificateDoc}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '8px 12px', fontSize: '0.8rem', borderRadius: 10 }}
                    >
                      <ExternalLink size={14} />
                      <span>Lihat Dokumen STR</span>
                    </a>
                  )}

                  {d.status !== 'approved' ? (
                    <button
                      type="button"
                      className="btn btn-forest"
                      style={{ padding: '8px 13px', fontSize: '0.8rem', borderRadius: 10 }}
                      onClick={() => handleStatus(d._id, 'approved')}
                    >
                      <CheckCircle2 size={14} />
                      <span>Approve</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '8px 13px', fontSize: '0.8rem', borderRadius: 10 }}
                      onClick={() => handleStatus(d._id, 'rejected')}
                    >
                      <XCircle size={14} />
                      <span>Nonaktifkan</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    style={{ padding: '8px 11px', fontSize: '0.8rem', borderRadius: 10 }}
                    onClick={() => handleDelete(d)}
                    title="Hapus Ahli Gizi"
                  >
                    <Trash2 size={14} />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL ONBOARDING TAMBAH AHLI GIZI RESMI */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div
            className="modal-sheet"
            style={{ maxWidth: 560 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <span className="badge badge-approved" style={{ marginBottom: 6 }}>
                  Admin-Only Onboarding
                </span>
                <h3 style={{ fontSize: '1.12rem', fontWeight: 800 }}>
                  Tambah Ahli Gizi Resmi TAKAR
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Akun login dokter dan profil konsultasi akan langsung aktif setelah disimpan.
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowCreateModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {createError && (
              <div className="alert-error" style={{ marginBottom: 14 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit}>
              <div className="form-group" style={{ marginBottom: 11 }}>
                <label className="form-label">Nama Lengkap & Gelar Profesi *</label>
                <input
                  className="input"
                  required
                  placeholder="Contoh: dr. Nadia Putri, Sp.GK / Dimas Arya, S.Gz, RD"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="grid-2" style={{ gap: 11 }}>
                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Email Login Ahli Gizi *</label>
                  <input
                    type="email"
                    className="input"
                    required
                    placeholder="nama.dokter@takar.id"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Password Awal Login *</label>
                  <div className="input-icon-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="input input-with-right-icon"
                      required
                      minLength={6}
                      placeholder="Minimal 6 karakter"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button
                      type="button"
                      className="input-icon-right-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Tampilkan password"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid-2" style={{ gap: 11 }}>
                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Nomor STR / SIP Resmi *</label>
                  <input
                    className="input tabular-nums"
                    required
                    placeholder="STR-GK-317409220199"
                    value={form.strNumber}
                    onChange={(e) => setForm({ ...form, strNumber: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Institusi / Tempat Praktik *</label>
                  <input
                    className="input"
                    required
                    placeholder="RS Pondok Indah / Klinik Gizi"
                    value={form.institution}
                    onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 11 }}>
                <label className="form-label">Spesialisasi *</label>
                <input
                  className="input"
                  required
                  placeholder="Contoh: Spesialis Gizi Klinik (Cutting & Metabolik)"
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                />
              </div>

              <div className="grid-3" style={{ gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Pengalaman *</label>
                  <input
                    className="input"
                    required
                    placeholder="6 Tahun"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Biaya Sesi (Rp) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    required
                    placeholder="120000"
                    value={form.fee}
                    onChange={(e) => setForm({ ...form, fee: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Jam Praktik *</label>
                  <input
                    className="input"
                    required
                    placeholder="09:00 - 17:00 WIB"
                    value={form.schedule}
                    onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">
                  Upload Berkas Scan STR / Ijazah (Opsional — PDF/JPG/PNG)
                </label>
                <label className="upload-box" style={{ padding: '14px 12px' }}>
                  <input
                    ref={certInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    style={{ display: 'none' }}
                    onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
                  />
                  {certificateFile ? (
                    <>
                      <FileText size={20} color="#166534" />
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#166534' }}>
                        {certificateFile.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload size={20} color="#64748B" />
                      <span style={{ fontSize: '0.81rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        Klik untuk melampirkan arsip scan STR / Sertifikat
                      </span>
                    </>
                  )}
                </label>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-forest" disabled={creating}>
                  {creating ? 'Menyimpan Akun...' : 'Simpan & Aktifkan Ahli Gizi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
