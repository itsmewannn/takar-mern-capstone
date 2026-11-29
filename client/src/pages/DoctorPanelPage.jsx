import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  Utensils,
  X,
  AlertCircle,
  History,
  Users,
  Calendar,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import UserAvatar from '../components/UserAvatar';

export default function DoctorPanelPage() {
  const { user } = useAuth();
  const [mainTab, setMainTab] = useState('schedule'); // 'schedule' | 'records'
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');

  // Modal Penyelesaian Konsultasi & Resep Gizi
  const [activeConsult, setActiveConsult] = useState(null);
  const [consultForm, setConsultForm] = useState({ diagnosis: '', nutritionPlan: '' });
  const [consultError, setConsultError] = useState('');
  const [savingConsult, setSavingConsult] = useState(false);

  // Modal Timeline Riwayat / Rekam Medis Pasien
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedPatientMeta, setSelectedPatientMeta] = useState(null);
  const [patientTimeline, setPatientTimeline] = useState([]);

  const loadAppointments = async () => {
    try {
      const { data } = await api.get('/appointments/doctor');
      setAppointments(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      setNotice(
        status === 'approved'
          ? 'Jadwal kunjungan pasien berhasil disetujui.'
          : 'Jadwal kunjungan pasien telah ditolak.'
      );
      setTimeout(() => setNotice(''), 3200);
      loadAppointments();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memperbarui status konsultasi.');
    }
  };

  const openCompleteModal = (appointment) => {
    setActiveConsult(appointment);
    setConsultForm({
      diagnosis: appointment.diagnosis || '',
      nutritionPlan: appointment.nutritionPlan || '',
    });
    setConsultError('');
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!activeConsult) return;
    setConsultError('');
    setSavingConsult(true);

    try {
      const { data } = await api.patch(`/appointments/${activeConsult._id}/complete`, {
        diagnosis: consultForm.diagnosis,
        nutritionPlan: consultForm.nutritionPlan,
      });

      setActiveConsult(null);
      setConsultForm({ diagnosis: '', nutritionPlan: '' });
      setNotice(data.message || 'Rekam medis & resep gizi berhasil disimpan.');
      setTimeout(() => setNotice(''), 3800);
      loadAppointments();
    } catch (err) {
      setConsultError(
        err.response?.data?.message || 'Pastikan diagnosa dan resep gizi terisi lengkap.'
      );
    } finally {
      setSavingConsult(false);
    }
  };

  const openPatientHistory = async (patientIdObjOrStr, fallbackName = 'Pasien') => {
    const patientId =
      typeof patientIdObjOrStr === 'object' && patientIdObjOrStr !== null
        ? patientIdObjOrStr._id
        : patientIdObjOrStr;

    if (!patientId) return;

    setHistoryModalOpen(true);
    setHistoryLoading(true);
    setSelectedPatientMeta({ name: fallbackName });
    setPatientTimeline([]);

    try {
      const { data } = await api.get(`/appointments/doctor/patient-history/${patientId}`);
      setSelectedPatientMeta(data.patient || { name: fallbackName });
      setPatientTimeline(data.history || []);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Daftar unik pasien yang pernah berkonsultasi dengan dokter ini
  const uniquePatients = useMemo(() => {
    const map = new Map();
    appointments.forEach((a) => {
      const pId = String(a.userId?._id || a.userId || '');
      if (!pId) return;

      if (!map.has(pId)) {
        map.set(pId, {
          patientId: pId,
          userName: a.userId?.name || a.userName || 'Pasien',
          email: a.userId?.email || '',
          weight: a.userId?.weight,
          height: a.userId?.height,
          program: a.userId?.program,
          totalVisits: 0,
          completedVisits: 0,
          lastVisitDate: a.date,
          lastVisitTime: a.time,
          lastDiagnosis: '',
        });
      }

      const entry = map.get(pId);
      entry.totalVisits += 1;
      if (a.status === 'completed') {
        entry.completedVisits += 1;
        if (!entry.lastDiagnosis && a.diagnosis) {
          entry.lastDiagnosis = a.diagnosis;
        }
      }
    });
    return Array.from(map.values());
  }, [appointments]);

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const approvedCount = appointments.filter((a) => a.status === 'approved').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  const filteredAppointments =
    filter === 'all' ? appointments : appointments.filter((a) => a.status === filter);

  return (
    <div className="container">
      {/* Header Panel Dokter + Navigasi Tab Jadwal vs Rekam Medis */}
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
              Panel Praktik & Rekam Medis Dokter
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
              Selamat bertugas, <strong style={{ color: 'var(--forest-primary)' }}>{user?.name}</strong> • Kelola jadwal kunjungan pasien tatap muka, rekam medis, dan resep menu gizi.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${mainTab === 'schedule' ? 'btn-forest' : 'btn-secondary'}`}
            onClick={() => setMainTab('schedule')}
          >
            <Calendar size={15} />
            <span>Jadwal Pasien ({appointments.length})</span>
          </button>
          <button
            type="button"
            className={`btn ${mainTab === 'records' ? 'btn-forest' : 'btn-secondary'}`}
            onClick={() => setMainTab('records')}
          >
            <Users size={15} />
            <span>Rekam Medis Pasien ({uniquePatients.length})</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="alert-success" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{notice}</span>
        </div>
      )}

      {/* Statistik Ringkas */}
      <div className="grid-4 tabular-nums" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Total Jadwal Masuk
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4 }}>
            {appointments.length}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Menunggu Konfirmasi
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4, color: '#B45309' }}>
            {pendingCount}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Siap Konsultasi RS
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4, color: '#0369A1' }}>
            {approvedCount}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            Pasien Terdaftar
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: 4, color: '#166534' }}>
            {uniquePatients.length}
          </div>
        </div>
      </div>

      {mainTab === 'schedule' ? (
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
            <h2 style={{ fontSize: '1.02rem', fontWeight: 800 }}>Antrean Jadwal Kunjungan Pasien</h2>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: `Semua (${appointments.length})` },
                { key: 'pending', label: `Pending (${pendingCount})` },
                { key: 'approved', label: `Disetujui (${approvedCount})` },
                { key: 'completed', label: `Selesai (${completedCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`btn ${filter === tab.key ? 'btn-charcoal' : 'btn-secondary'}`}
                  style={{ padding: '7px 12px', fontSize: '0.79rem', borderRadius: 10 }}
                  onClick={() => setFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div
              className="subcard"
              style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}
            >
              Belum ada jadwal pasien pada kategori ini.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {filteredAppointments.map((a) => (
                <div
                  key={a._id}
                  className="subcard"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--border-hairline)',
                    padding: 18,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 14,
                    }}
                  >
                    <div style={{ flex: '1 1 320px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: 4,
                        }}
                      >
                        <strong style={{ fontSize: '0.98rem', color: 'var(--text-main)' }}>
                          Pasien: {a.userName}
                        </strong>
                        <span
                          className={`badge ${
                            a.paymentStatus === 'paid' ? 'badge-approved' : 'badge-pending'
                          }`}
                        >
                          {a.paymentStatus === 'paid'
                            ? `Lunas (${a.paymentMethod || 'QRIS'})`
                            : 'Belum Bayar'}
                        </span>
                      </div>

                      <div
                        className="tabular-nums"
                        style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 3 }}
                      >
                        <Clock size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                        Jadwal Kunjungan: <strong>{a.date}</strong> • <strong>{a.time} WIB</strong> •
                        Tarif Rp {Number(a.amount || 0).toLocaleString('id-ID')}
                      </div>

                      {a.notes && (
                        <div style={{ fontSize: '0.83rem', color: 'var(--text-body)', marginTop: 6 }}>
                          Keluhan / Target Pasien: {a.notes}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: 10 }}
                          onClick={() => openPatientHistory(a.userId, a.userName)}
                        >
                          <History size={14} color="#166534" />
                          <span>Riwayat Pasien (Rekam Medis)</span>
                        </button>

                        {a.document && (
                          <a
                            href={`http://localhost:5000${a.document}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: 10 }}
                          >
                            <FileText size={14} />
                            <span>Buka Dokumen Pasien</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Aksi Status sesuai Tahap Konsultasi */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        alignSelf: 'center',
                      }}
                    >
                      <span
                        className={`badge ${
                          a.status === 'completed' || a.status === 'approved'
                            ? 'badge-approved'
                            : a.status === 'rejected'
                            ? 'badge-rejected'
                            : 'badge-info'
                        }`}
                      >
                        {a.status === 'completed'
                          ? 'Selesai'
                          : a.status === 'approved'
                          ? 'Disetujui'
                          : a.status === 'rejected'
                          ? 'Ditolak'
                          : 'Pending'}
                      </span>

                      {a.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-forest"
                            style={{ padding: '8px 14px', fontSize: '0.82rem', borderRadius: 10 }}
                            onClick={() => updateStatus(a._id, 'approved')}
                          >
                            <CheckCircle2 size={15} /> Setujui Jadwal
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft"
                            style={{ padding: '8px 14px', fontSize: '0.82rem', borderRadius: 10 }}
                            onClick={() => updateStatus(a._id, 'rejected')}
                          >
                            <XCircle size={15} /> Tolak
                          </button>
                        </>
                      )}

                      {a.status === 'approved' && (
                        <button
                          type="button"
                          className="btn btn-forest"
                          style={{ padding: '9px 15px', fontSize: '0.82rem', borderRadius: 11 }}
                          onClick={() => openCompleteModal(a)}
                        >
                          <ClipboardCheck size={15} />
                          <span>Selesaikan & Tulis Hasil Konsultasi</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Preview Hasil Evaluasi pada Sesi yang Sudah Selesai */}
                  {a.status === 'completed' && (a.diagnosis || a.nutritionPlan) && (
                    <div
                      style={{
                        marginTop: 14,
                        padding: '13px 15px',
                        borderRadius: 12,
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                      }}
                    >
                      <div className="grid-2" style={{ gap: 12 }}>
                        <div>
                          <div
                            style={{
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              color: 'var(--text-muted)',
                              marginBottom: 3,
                            }}
                          >
                            Diagnosa / Evaluasi Kondisi Gizi
                          </div>
                          <p
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--text-main)',
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {a.diagnosis}
                          </p>
                        </div>
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              color: '#166534',
                              marginBottom: 3,
                            }}
                          >
                            <Utensils size={12} />
                            <span>Resep Gizi & Rekomendasi Menu</span>
                          </div>
                          <p
                            style={{
                              fontSize: '0.82rem',
                              color: 'var(--text-main)',
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {a.nutritionPlan}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: DAFTAR PASIEN & REKAM MEDIS */
        <div className="card">
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 800 }}>
              Direktori Rekam Medis Pasien Saya
            </h2>
            <p style={{ fontSize: '0.81rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Daftar seluruh pasien yang pernah berkonsultasi dengan Anda beserta riwayat kunjungan kronologisnya.
            </p>
          </div>

          {uniquePatients.length === 0 ? (
            <div
              className="subcard"
              style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}
            >
              Belum ada data rekam medis pasien yang tercatat.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {uniquePatients.map((p) => (
                <div
                  key={p.patientId}
                  className="subcard"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--border-hairline)',
                    padding: 18,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                  }}
                >
                  <div style={{ flex: '1 1 300px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.98rem', color: 'var(--text-main)' }}>
                        {p.userName}
                      </strong>
                      <span className="badge badge-approved tabular-nums">
                        {p.totalVisits}x Kunjungan ({p.completedVisits} Selesai)
                      </span>
                    </div>

                    <div
                      className="tabular-nums"
                      style={{ fontSize: '0.81rem', color: 'var(--text-muted)', marginTop: 4 }}
                    >
                      Kunjungan Terakhir: <strong>{p.lastVisitDate}</strong> ({p.lastVisitTime} WIB)
                      {p.weight && p.height ? ` • BB ${p.weight}kg / TB ${p.height}cm` : ''}
                      {p.program ? ` • Program ${p.program}` : ''}
                    </div>

                    {p.lastDiagnosis && (
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-body)',
                          marginTop: 6,
                          background: '#F8FAFC',
                          padding: '7px 10px',
                          borderRadius: 9,
                          border: '1px solid #EEF2F6',
                        }}
                      >
                        <strong>Diagnosa Terakhir:</strong> {p.lastDiagnosis}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-forest"
                    style={{ padding: '9px 15px', fontSize: '0.82rem', borderRadius: 11 }}
                    onClick={() => openPatientHistory(p.patientId, p.userName)}
                  >
                    <History size={15} />
                    <span>Buka Timeline Rekam Medis</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: INPUT DIAGNOSA & RESEP GIZI (SELESAIKAN SESI) */}
      {activeConsult && (
        <div className="modal-backdrop" onClick={() => setActiveConsult(null)}>
          <div
            className="modal-sheet"
            style={{ maxWidth: 530 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div>
                <span className="badge badge-approved" style={{ marginBottom: 6 }}>
                  Catatan Medis & Resep Gizi
                </span>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>
                  Pasien: {activeConsult.userName}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Jadwal {activeConsult.date} • {activeConsult.time} WIB
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setActiveConsult(null)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {activeConsult.notes && (
              <div
                className="subcard"
                style={{
                  marginBottom: 14,
                  fontSize: '0.81rem',
                  color: 'var(--text-body)',
                  padding: '10px 13px',
                }}
              >
                <strong>Keluhan Pasien:</strong> {activeConsult.notes}
              </div>
            )}

            {consultError && (
              <div className="alert-error" style={{ marginBottom: 14 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{consultError}</span>
              </div>
            )}

            <form onSubmit={handleCompleteSubmit}>
              <div className="form-group">
                <label className="form-label">1. Diagnosa / Evaluasi Kondisi Gizi *</label>
                <textarea
                  className="textarea"
                  required
                  style={{ minHeight: 92 }}
                  placeholder="Contoh: IMT 25.8 (Overweight ringan), asupan protein harian masih di bawah 1.2g/kgBB dengan distribusi kalori malam berlebih."
                  value={consultForm.diagnosis}
                  onChange={(e) =>
                    setConsultForm({ ...consultForm, diagnosis: e.target.value })
                  }
                />
              </div>

              <div className="form-group" style={{ marginBottom: 18 }}>
                <label className="form-label">
                  2. Rekomendasi Menu & Target Makro (Resep Gizi) *
                </label>
                <textarea
                  className="textarea"
                  required
                  style={{ minHeight: 112 }}
                  placeholder="Contoh: Target 1.850 kkal & 135g protein/hari. Sarapan: 3 putih + 1 kuning telur rebus & oatmeal. Siang: Dada ayam panggang 150g + nasi merah 120g + sayur bening. Malam: Ikan bakar/pepes 150g + tahu kukus."
                  value={consultForm.nutritionPlan}
                  onChange={(e) =>
                    setConsultForm({ ...consultForm, nutritionPlan: e.target.value })
                  }
                />
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setActiveConsult(null)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-forest" disabled={savingConsult}>
                  {savingConsult ? 'Menyimpan...' : 'Simpan & Selesaikan Sesi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: TIMELINE RIWAYAT / REKAM MEDIS KRONOLOGIS PASIEN */}
      {historyModalOpen && (
        <div className="modal-backdrop" onClick={() => setHistoryModalOpen(false)}>
          <div
            className="modal-sheet"
            style={{ maxWidth: 600 }}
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
                  Rekam Medis Konsultasi Pasien
                </span>
                <h3 style={{ fontSize: '1.14rem', fontWeight: 800 }}>
                  {selectedPatientMeta?.name || 'Riwayat Pasien'}
                </h3>
                {selectedPatientMeta && (selectedPatientMeta.weight || selectedPatientMeta.program) && (
                  <p
                    className="tabular-nums"
                    style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 3 }}
                  >
                    {selectedPatientMeta.weight ? `BB: ${selectedPatientMeta.weight} kg` : ''}
                    {selectedPatientMeta.height ? ` • TB: ${selectedPatientMeta.height} cm` : ''}
                    {selectedPatientMeta.program ? ` • Program Aktif: ${selectedPatientMeta.program}` : ''}
                  </p>
                )}
              </div>

              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setHistoryModalOpen(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {historyLoading ? (
              <div
                className="subcard"
                style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}
              >
                Memuat riwayat rekam medis pasien...
              </div>
            ) : patientTimeline.length === 0 ? (
              <div
                className="subcard"
                style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}
              >
                Belum ada riwayat kunjungan tercatat untuk pasien ini.
              </div>
            ) : (
              <div
                style={{
                  position: 'relative',
                  paddingLeft: 20,
                  borderLeft: '2px solid #E2E8F0',
                  marginLeft: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {patientTimeline.map((visit, index) => {
                  const isCompleted = visit.status === 'completed';
                  return (
                    <div
                      key={visit._id || index}
                      style={{
                        position: 'relative',
                        background: isCompleted ? '#F8FAFC' : '#FFFFFF',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: 14,
                        padding: '14px 16px',
                      }}
                    >
                      {/* Titik Timeline */}
                      <span
                        style={{
                          position: 'absolute',
                          left: -27,
                          top: 18,
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: isCompleted ? '#166534' : '#94A3B8',
                          border: '2px solid #FFFFFF',
                          boxShadow: '0 0 0 2px #E2E8F0',
                        }}
                      />

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <strong
                          className="tabular-nums"
                          style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}
                        >
                          Kunjungan {visit.date} • {visit.time} WIB
                        </strong>
                        <span
                          className={`badge ${
                            visit.status === 'completed' || visit.status === 'approved'
                              ? 'badge-approved'
                              : visit.status === 'rejected'
                              ? 'badge-rejected'
                              : 'badge-info'
                          }`}
                        >
                          {visit.status === 'completed'
                            ? 'Selesai'
                            : visit.status === 'approved'
                            ? 'Disetujui'
                            : visit.status === 'rejected'
                            ? 'Ditolak'
                            : 'Pending'}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', marginBottom: 6 }}>
                        <strong>Keluhan Awal:</strong>{' '}
                        {visit.notes || 'Tidak ada catatan keluhan awal.'}
                      </div>

                      {visit.document && (
                        <a
                          href={`http://localhost:5000${visit.document}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: 'var(--forest-primary)',
                            textDecoration: 'none',
                            marginBottom: 8,
                          }}
                        >
                          <FileText size={13} /> Dokumen Lampiran Kunjungan
                        </a>
                      )}

                      {(visit.diagnosis || visit.nutritionPlan) && (
                        <div
                          style={{
                            marginTop: 8,
                            padding: '11px 13px',
                            borderRadius: 11,
                            background: '#F0FDF4',
                            border: '1px solid #BBF7D0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {visit.diagnosis && (
                            <div>
                              <div
                                style={{
                                  fontSize: '0.73rem',
                                  fontWeight: 800,
                                  color: '#166534',
                                  marginBottom: 2,
                                }}
                              >
                                Diagnosa / Evaluasi Terdahulu:
                              </div>
                              <p
                                style={{
                                  fontSize: '0.81rem',
                                  color: 'var(--text-main)',
                                  whiteSpace: 'pre-line',
                                  lineHeight: 1.5,
                                }}
                              >
                                {visit.diagnosis}
                              </p>
                            </div>
                          )}

                          {visit.nutritionPlan && (
                            <div>
                              <div
                                style={{
                                  fontSize: '0.73rem',
                                  fontWeight: 800,
                                  color: '#166534',
                                  marginBottom: 2,
                                }}
                              >
                                Resep Gizi / Rekomendasi Menu Sebelumnya:
                              </div>
                              <p
                                style={{
                                  fontSize: '0.81rem',
                                  color: 'var(--text-main)',
                                  whiteSpace: 'pre-line',
                                  lineHeight: 1.5,
                                }}
                              >
                                {visit.nutritionPlan}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: 18 }}
              onClick={() => setHistoryModalOpen(false)}
            >
              Tutup Rekam Medis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
