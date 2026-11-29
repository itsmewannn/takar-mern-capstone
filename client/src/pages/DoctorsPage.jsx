import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  FileText,
  Upload,
  ShieldCheck,
  Building2,
  MapPin,
  Award,
  X,
  CreditCard,
  CheckCircle2,
  ClipboardCheck,
  Utensils,
} from 'lucide-react';
import api from '../api/axios';

const PAYMENT_METHODS = [
  {
    value: 'QRIS Instan',
    title: 'QRIS Instan',
    desc: 'Scan dari semua aplikasi m-Banking & dompet digital',
  },
  {
    value: 'Virtual Account Bank',
    title: 'Virtual Account Bank',
    desc: 'Transfer otomatis BCA / Mandiri / BNI Virtual Account',
  },
  {
    value: 'E-Wallet DANA/GoPay',
    title: 'E-Wallet DANA/GoPay',
    desc: 'Konfirmasi instan saldo DANA atau GoPay',
  },
];

const formatInvoiceCode = (id = '') =>
  `INV-TAKAR-${String(id).slice(-6).toUpperCase() || '001024'}`;

const formatVirtualAccount = (id = '') => {
  const digits = String(id)
    .split('')
    .map((ch) => ch.charCodeAt(0) % 10)
    .join('')
    .padEnd(8, '8')
    .slice(0, 8);
  return `8808 0812 ${digits.slice(0, 4)} ${digits.slice(4, 8)}`;
};

const getHospitalLocation = (item) =>
  item?.institution || item?.doctorId?.institution || 'Rumah Sakit Mitra TAKAR Health';

const getDoctorSchedule = (item) =>
  item?.schedule || item?.timings || item?.doctorSchedule || item?.doctorId?.timings || '09:00 - 17:00 WIB';

const getAppointmentStatusBadge = (a) => {
  if (a.status === 'rejected') {
    return { label: 'Ditolak', className: 'badge-rejected' };
  }
  if (a.status === 'completed') {
    return { label: 'Selesai', className: 'badge-approved' };
  }
  if (a.paymentStatus !== 'paid') {
    return { label: 'Menunggu Pembayaran', className: 'badge-pending' };
  }
  if (a.status === 'approved') {
    return { label: 'Disetujui', className: 'badge-approved' };
  }
  return { label: 'Menunggu Konfirmasi', className: 'badge-info' };
};

function QrisPlaceholderSvg() {
  return (
    <svg
      width="156"
      height="156"
      viewBox="0 0 156 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Kode QRIS Simulasi TAKAR"
      style={{ display: 'block', margin: '0 auto' }}
    >
      <rect x="2" y="2" width="152" height="152" rx="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <rect x="16" y="16" width="36" height="36" rx="6" stroke="#111827" strokeWidth="5" />
      <rect x="26" y="26" width="16" height="16" rx="3" fill="#111827" />
      <rect x="104" y="16" width="36" height="36" rx="6" stroke="#111827" strokeWidth="5" />
      <rect x="114" y="26" width="16" height="16" rx="3" fill="#111827" />
      <rect x="16" y="104" width="36" height="36" rx="6" stroke="#111827" strokeWidth="5" />
      <rect x="26" y="114" width="16" height="16" rx="3" fill="#111827" />

      <rect x="64" y="18" width="8" height="8" rx="2" fill="#111827" />
      <rect x="76" y="18" width="14" height="8" rx="2" fill="#111827" />
      <rect x="64" y="32" width="14" height="8" rx="2" fill="#111827" />
      <rect x="84" y="32" width="8" height="16" rx="2" fill="#111827" />
      <rect x="16" y="62" width="14" height="8" rx="2" fill="#111827" />
      <rect x="36" y="62" width="8" height="16" rx="2" fill="#111827" />
      <rect x="16" y="78" width="8" height="14" rx="2" fill="#111827" />
      <rect x="30" y="84" width="14" height="8" rx="2" fill="#111827" />
      <rect x="108" y="62" width="14" height="8" rx="2" fill="#111827" />
      <rect x="128" y="62" width="12" height="14" rx="2" fill="#111827" />
      <rect x="104" y="80" width="8" height="14" rx="2" fill="#111827" />
      <rect x="120" y="84" width="20" height="8" rx="2" fill="#111827" />
      <rect x="64" y="106" width="14" height="8" rx="2" fill="#111827" />
      <rect x="84" y="106" width="8" height="18" rx="2" fill="#111827" />
      <rect x="64" y="122" width="8" height="18" rx="2" fill="#111827" />
      <rect x="78" y="132" width="20" height="8" rx="2" fill="#111827" />
      <rect x="106" y="106" width="16" height="12" rx="2" fill="#111827" />
      <rect x="128" y="114" width="12" height="26" rx="2" fill="#111827" />
      <rect x="106" y="126" width="14" height="14" rx="2" fill="#111827" />

      <rect x="55" y="58" width="46" height="40" rx="9" fill="#166534" />
      <text
        x="78"
        y="77"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="10"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      >
        QRIS
      </text>
      <text
        x="78"
        y="89"
        textAnchor="middle"
        fill="#BBF7D0"
        fontSize="8"
        fontWeight="700"
        fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      >
        TAKAR
      </text>
    </svg>
  );
}

export default function DoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'history' ? 'history' : 'list';

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    date: '',
    time: '',
    notes: '',
    paymentMethod: 'QRIS Instan',
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal Simulasi Checkout / Invoice
  const [checkoutInvoice, setCheckoutInvoice] = useState(null);
  const [paying, setPaying] = useState(false);

  const switchTab = (nextTab) => {
    if (nextTab === 'history') {
      setSearchParams({ tab: 'history' });
    } else {
      setSearchParams({});
    }
  };

  const loadData = async () => {
    try {
      const [docRes, appRes] = await Promise.all([
        api.get('/doctors/approved'),
        api.get('/appointments/user'),
      ]);
      setDoctors(docRes.data || []);
      setAppointments(appRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('doctorId', selectedDoctor._id);
      formData.append('date', bookingForm.date);
      formData.append('time', bookingForm.time);
      formData.append('notes', bookingForm.notes);
      formData.append('paymentMethod', bookingForm.paymentMethod);
      if (file) formData.append('document', file);

      const { data } = await api.post('/appointments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const createdInvoice = {
        ...data.appointment,
        institution: data.appointment?.institution || selectedDoctor.institution,
        doctorSchedule:
          data.appointment?.doctorSchedule ||
          selectedDoctor.schedule ||
          selectedDoctor.timings,
      };

      setSelectedDoctor(null);
      setBookingForm({ date: '', time: '', notes: '', paymentMethod: 'QRIS Instan' });
      setFile(null);
      await loadData();

      setCheckoutInvoice(createdInvoice);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal melakukan booking jadwal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePay = async () => {
    if (!checkoutInvoice) return;
    setPaying(true);
    try {
      const { data } = await api.patch(`/appointments/${checkoutInvoice._id}/pay`, {
        paymentMethod: checkoutInvoice.paymentMethod,
      });

      setCheckoutInvoice({
        ...checkoutInvoice,
        ...data.appointment,
      });
      await loadData();
      switchTab('history');

      setTimeout(() => {
        setCheckoutInvoice((current) =>
          current && current._id === data.appointment._id ? null : current
        );
      }, 1400);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memproses simulasi pembayaran.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="container">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 22,
        }}
      >
        <div>
          <span
            className="badge badge-approved"
            style={{ marginBottom: 8, padding: '5px 12px', fontSize: '0.75rem' }}
          >
            <Building2 size={13} />
            <span>Konsultasi Offline • Tatap Muka RS</span>
          </span>

          <h1
            style={{
              fontSize: 'clamp(1.35rem, 2.3vw, 1.7rem)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
            }}
          >
            {activeTab === 'history'
              ? 'Riwayat Konsultasi Saya'
              : 'Pilih Ahli Gizi & Rumah Sakit Tujuan'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4 }}>
            Jadwalkan kunjungan konsultasi tatap muka langsung di Rumah Sakit atau Klinik mitra TAKAR.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'list' ? 'btn-forest' : 'btn-secondary'}`}
            onClick={() => switchTab('list')}
          >
            Daftar Ahli Gizi ({doctors.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'history' ? 'btn-forest' : 'btn-secondary'}`}
            onClick={() => switchTab('history')}
          >
            Riwayat ({appointments.length})
          </button>
        </div>
      </div>

      {activeTab === 'list' ? (
        <>
          <div className="grid-2">
            {doctors.map((doc) => {
              const hospitalName = getHospitalLocation(doc);
              const availableHours = getDoctorSchedule(doc);

              return (
                <div
                  key={doc._id}
                  className="card card-interactive"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="badge badge-approved">
                          <ShieldCheck size={13} /> STR Terverifikasi
                        </span>
                        <span className="badge badge-info">Tatap Muka RS</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                        Pengalaman {doc.experience}
                      </span>
                    </div>

                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      {doc.fullName}
                    </h2>
                    <p
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: 'var(--forest-primary)',
                        marginTop: 3,
                        marginBottom: 14,
                      }}
                    >
                      {doc.specialization}
                    </p>

                    {/* Kartu Informasi Menonjol: Lokasi RS & Jam Praktik Tersedia */}
                    <div
                      className="subcard"
                      style={{
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        padding: '13px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        marginBottom: 18,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                        <MapPin
                          size={16}
                          color="#166534"
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                        <div>
                          <div
                            style={{
                              fontSize: '0.71rem',
                              fontWeight: 700,
                              color: 'var(--text-muted)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.03em',
                            }}
                          >
                            Lokasi Rumah Sakit / Klinik
                          </div>
                          <strong style={{ fontSize: '0.86rem', color: 'var(--text-main)' }}>
                            {hospitalName}
                          </strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                        <Clock
                          size={16}
                          color="#0369A1"
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                        <div>
                          <div
                            style={{
                              fontSize: '0.71rem',
                              fontWeight: 700,
                              color: 'var(--text-muted)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.03em',
                            }}
                          >
                            Jam Praktik Tersedia
                          </div>
                          <strong
                            className="tabular-nums"
                            style={{ fontSize: '0.86rem', color: 'var(--text-main)' }}
                          >
                            {availableHours}
                          </strong>
                        </div>
                      </div>

                      {doc.strNumber && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            paddingTop: 8,
                            borderTop: '1px solid #E2E8F0',
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)',
                          }}
                        >
                          <Award size={14} color="#166534" style={{ flexShrink: 0 }} />
                          <span className="tabular-nums">No. STR: {doc.strNumber}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      paddingTop: 14,
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="tabular-nums">
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Biaya Kunjungan Sesi
                      </div>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
                        Rp {Number(doc.fees).toLocaleString('id-ID')}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="btn btn-forest"
                      onClick={() => setSelectedDoctor(doc)}
                    >
                      <Calendar size={15} /> Booking Kunjungan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="alert-banner-info"
            style={{
              marginTop: 20,
              alignItems: 'center',
              padding: '13px 16px',
              fontSize: '0.83rem',
            }}
          >
            <ShieldCheck size={19} color="#166534" style={{ flexShrink: 0 }} />
            <span>
              <strong>Jaminan Kredensial Resmi TAKAR:</strong> Seluruh mitra Dokter Gizi Klinik & Ahli
              Gizi di atas berpraktik resmi di rumah sakit/klinik tercantum dan telah melewati
              verifikasi Nomor STR/SIP oleh tim medis & Admin TAKAR.
            </span>
          </div>
        </>
      ) : (
        <div className="card">
          {appointments.length === 0 ? (
            <div
              className="subcard"
              style={{ textAlign: 'center', padding: '32px 18px', color: 'var(--text-muted)' }}
            >
              Belum ada riwayat jadwal kunjungan. Silakan pilih Ahli Gizi untuk membuat jadwal baru.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {appointments.map((a) => {
                const statusInfo = getAppointmentStatusBadge(a);
                const hospitalLocation = getHospitalLocation(a);
                const isUnpaidActive =
                  a.paymentStatus !== 'paid' &&
                  a.status !== 'rejected' &&
                  a.status !== 'completed';

                return (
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
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: '1 1 340px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                            marginBottom: 8,
                          }}
                        >
                          <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
                            {a.doctorName}
                          </strong>
                          <span
                            className="tabular-nums"
                            style={{
                              fontSize: '0.73rem',
                              fontWeight: 700,
                              color: 'var(--text-muted)',
                              background: '#F8FAFC',
                              border: '1px solid var(--border-hairline)',
                              borderRadius: 6,
                              padding: '2px 7px',
                            }}
                          >
                            {formatInvoiceCode(a._id)}
                          </span>
                          <span className="badge badge-info">Kunjungan Offline RS</span>
                        </div>

                        {/* Detail Lokasi RS & Jadwal Kunjungan Offline */}
                        <div
                          style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: 11,
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                            fontSize: '0.82rem',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <MapPin size={14} color="#166534" style={{ flexShrink: 0 }} />
                            <span>
                              <strong>Lokasi RS / Klinik:</strong> {hospitalLocation}
                            </span>
                          </div>
                          <div
                            className="tabular-nums"
                            style={{ display: 'flex', alignItems: 'center', gap: 7 }}
                          >
                            <Calendar size={14} color="#0369A1" style={{ flexShrink: 0 }} />
                            <span>
                              <strong>Jadwal Kunjungan Offline:</strong> {a.date} • Pukul {a.time}{' '}
                              WIB
                            </span>
                          </div>
                          <div
                            className="tabular-nums"
                            style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)' }}
                          >
                            <CreditCard size={14} color="#64748B" style={{ flexShrink: 0 }} />
                            <span>
                              Biaya Sesi:{' '}
                              <strong style={{ color: 'var(--text-main)' }}>
                                Rp {Number(a.amount || 0).toLocaleString('id-ID')}
                              </strong>{' '}
                              ({a.paymentMethod || 'QRIS'})
                            </span>
                          </div>
                        </div>

                        {a.notes && (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-body)', marginTop: 8 }}>
                            Keluhan / Target: {a.notes}
                          </div>
                        )}

                        {a.document && (
                          <a
                            href={`http://localhost:5000${a.document}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              marginTop: 7,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: 'var(--forest-primary)',
                              textDecoration: 'none',
                            }}
                          >
                            <FileText size={14} /> Lihat Dokumen Lampiran
                          </a>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span
                          className={`badge ${
                            a.paymentStatus === 'paid' ? 'badge-approved' : 'badge-pending'
                          }`}
                        >
                          {a.paymentStatus === 'paid' ? 'Lunas' : 'Belum Dibayar'}
                        </span>

                        <span className={`badge ${statusInfo.className}`}>{statusInfo.label}</span>

                        {isUnpaidActive && (
                          <button
                            type="button"
                            className="btn btn-forest"
                            style={{ padding: '7px 13px', fontSize: '0.8rem', borderRadius: 10 }}
                            onClick={() => setCheckoutInvoice(a)}
                          >
                            <CreditCard size={14} />
                            <span>Bayar Sekarang</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Ringkasan Medis & Resep Gizi saat Sesi Selesai */}
                    {a.status === 'completed' && (a.diagnosis || a.nutritionPlan) && (
                      <div
                        style={{
                          marginTop: 14,
                          padding: '15px 16px',
                          borderRadius: 14,
                          background: '#F0FDF4',
                          border: '1px solid #BBF7D0',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            color: '#166534',
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            marginBottom: 10,
                          }}
                        >
                          <ClipboardCheck size={16} />
                          <span>Hasil Evaluasi & Resep Gizi Dokter</span>
                        </div>

                        <div className="grid-2" style={{ gap: 12 }}>
                          <div
                            style={{
                              background: '#FFFFFF',
                              border: '1px solid #DCFCE7',
                              borderRadius: 12,
                              padding: '12px 14px',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: 'var(--text-muted)',
                                marginBottom: 4,
                              }}
                            >
                              Diagnosa / Evaluasi Kondisi Gizi
                            </div>
                            <p
                              style={{
                                fontSize: '0.84rem',
                                color: 'var(--text-main)',
                                lineHeight: 1.55,
                                whiteSpace: 'pre-line',
                              }}
                            >
                              {a.diagnosis}
                            </p>
                          </div>

                          <div
                            style={{
                              background: '#FFFFFF',
                              border: '1px solid #DCFCE7',
                              borderRadius: 12,
                              padding: '12px 14px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 5,
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                color: '#166534',
                                marginBottom: 4,
                              }}
                            >
                              <Utensils size={13} />
                              <span>Rekomendasi Menu & Target Makro (Resep Gizi)</span>
                            </div>
                            <p
                              style={{
                                fontSize: '0.84rem',
                                color: 'var(--text-main)',
                                lineHeight: 1.55,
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: FORM BOOKING KUNJUNGAN OFFLINE RS */}
      {selectedDoctor && (
        <div className="modal-backdrop" onClick={() => setSelectedDoctor(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 10,
                marginBottom: 12,
              }}
            >
              <div>
                <span className="badge badge-approved" style={{ marginBottom: 6 }}>
                  Booking Kunjungan Tatap Muka RS
                </span>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{selectedDoctor.fullName}</h3>
                <p
                  className="tabular-nums"
                  style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}
                >
                  Tarif Sesi Rp {Number(selectedDoctor.fees).toLocaleString('id-ID')}
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setSelectedDoctor(null)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Info Lokasi RS & Jam Praktik di Modal Booking */}
            <div
              style={{
                background: '#F0FDF4',
                border: '1px solid #BBF7D0',
                borderRadius: 12,
                padding: '10px 13px',
                marginBottom: 14,
                fontSize: '0.8rem',
                color: '#14532D',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={14} color="#166534" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Lokasi RS:</strong> {getHospitalLocation(selectedDoctor)}
                </span>
              </div>
              <div className="tabular-nums" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color="#166534" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Jam Praktik Tersedia:</strong> {getDoctorSchedule(selectedDoctor)}
                </span>
              </div>
            </div>

            <form onSubmit={handleBook}>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Tanggal Kunjungan *</label>
                  <input
                    type="date"
                    className="input tabular-nums"
                    required
                    value={bookingForm.date}
                    onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 11 }}>
                  <label className="form-label">Jam Kedatangan RS *</label>
                  <input
                    type="time"
                    className="input tabular-nums"
                    required
                    value={bookingForm.time}
                    onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 11 }}>
                <label className="form-label">Keluhan / Target Evaluasi</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 68 }}
                  placeholder="Contoh: Evaluasi target cutting & penyusunan menu harian tinggi protein..."
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 11 }}>
                <label className="form-label">Metode Pembayaran *</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {PAYMENT_METHODS.map((pm) => {
                    const active = bookingForm.paymentMethod === pm.value;
                    return (
                      <button
                        key={pm.value}
                        type="button"
                        className={`program-option-card ${active ? 'active' : ''}`}
                        style={{ padding: '10px 13px' }}
                        onClick={() =>
                          setBookingForm({ ...bookingForm, paymentMethod: pm.value })
                        }
                      >
                        <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{pm.title}</div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            marginTop: 1,
                            color: active ? 'rgba(255,255,255,0.84)' : 'var(--text-muted)',
                          }}
                        >
                          {pm.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 14 }}>
                <label className="form-label">Dokumen Lab / InBody (Opsional: PDF/JPG/PNG)</label>
                <label className="upload-box" style={{ padding: 12 }}>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    style={{ display: 'none' }}
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <Upload size={17} color="#166534" />
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: file ? '#166534' : 'var(--text-muted)',
                    }}
                  >
                    {file ? file.name : 'Klik untuk lampirkan dokumen pendukung'}
                  </span>
                </label>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedDoctor(null)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-forest" disabled={submitting}>
                  {submitting ? 'Membuat Invoice...' : 'Lanjut ke Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CHECKOUT / INVOICE SIMULASI PAYMENT GATEWAY */}
      {checkoutInvoice && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setCheckoutInvoice(null);
            switchTab('history');
          }}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    className="tabular-nums"
                    style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)' }}
                  >
                    {formatInvoiceCode(checkoutInvoice._id)}
                  </span>
                  <span
                    className={`badge ${
                      checkoutInvoice.paymentStatus === 'paid'
                        ? 'badge-approved'
                        : 'badge-pending'
                    }`}
                  >
                    {checkoutInvoice.paymentStatus === 'paid'
                      ? 'Pembayaran Berhasil (Lunas)'
                      : 'Menunggu Pembayaran'}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: 6 }}>
                  Invoice Kunjungan Offline TAKAR
                </h3>
              </div>

              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => {
                  setCheckoutInvoice(null);
                  switchTab('history');
                }}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Ringkasan Tagihan + Lokasi RS & Jadwal Kunjungan */}
            <div
              className="subcard tabular-nums"
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: '0.82rem',
                  marginBottom: 6,
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>Ahli Gizi</span>
                <strong style={{ color: 'var(--text-main)', textAlign: 'right' }}>
                  {checkoutInvoice.doctorName}
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: '0.82rem',
                  marginBottom: 6,
                }}
              >
                <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>Lokasi RS</span>
                <strong style={{ color: '#166534', textAlign: 'right' }}>
                  {getHospitalLocation(checkoutInvoice)}
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: '0.82rem',
                  marginBottom: 6,
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>Jadwal Kunjungan Offline</span>
                <strong style={{ textAlign: 'right' }}>
                  {checkoutInvoice.date} • Pukul {checkoutInvoice.time} WIB
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  paddingBottom: 10,
                  marginBottom: 10,
                  borderBottom: '1px dashed #CBD5E1',
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>Metode Pembayaran</span>
                <strong>{checkoutInvoice.paymentMethod || 'QRIS Instan'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Total Tagihan</span>
                <strong style={{ fontSize: '1.25rem', fontWeight: 800, color: '#166534' }}>
                  Rp {Number(checkoutInvoice.amount || 0).toLocaleString('id-ID')}
                </strong>
              </div>
            </div>

            {checkoutInvoice.paymentStatus === 'paid' ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '22px 16px',
                  borderRadius: 16,
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  marginBottom: 14,
                }}
              >
                <CheckCircle2
                  size={42}
                  color="#166534"
                  style={{ display: 'block', margin: '0 auto 10px' }}
                />
                <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#166534' }}>
                  Pembayaran Berhasil (Lunas)!
                </div>
                <p style={{ fontSize: '0.82rem', color: '#14532D', marginTop: 4 }}>
                  Jadwal kunjungan offline kamu di {getHospitalLocation(checkoutInvoice)} telah
                  tercatat. Mengarahkan ke Riwayat...
                </p>
              </div>
            ) : (
              <>
                <div
                  className="subcard tabular-nums"
                  style={{
                    textAlign: 'center',
                    padding: '16px 14px',
                    marginBottom: 16,
                    background: '#FFFFFF',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {(checkoutInvoice.paymentMethod || '').includes('Virtual Account') ? (
                    <>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                        Nomor Virtual Account (BCA / Mandiri / BNI)
                      </div>
                      <div
                        style={{
                          fontSize: '1.18rem',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          color: 'var(--text-main)',
                          padding: '10px 12px',
                          background: '#F8FAFC',
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        {formatVirtualAccount(checkoutInvoice._id)}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 8 }}>
                        a.n. PT TAKAR NUTRISI INDONESIA
                      </div>
                    </>
                  ) : (checkoutInvoice.paymentMethod || '').includes('E-Wallet') ? (
                    <>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                        Kode Referensi E-Wallet (DANA / GoPay)
                      </div>
                      <div
                        style={{
                          fontSize: '1.1rem',
                          fontWeight: 800,
                          color: '#166534',
                          padding: '10px 12px',
                          background: '#F0FDF4',
                          borderRadius: 10,
                          border: '1px solid #BBF7D0',
                        }}
                      >
                        TKR-PAY-{String(checkoutInvoice._id).slice(-6).toUpperCase()}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 8 }}>
                        Klik tombol di bawah untuk konfirmasi pembayaran instan E-Wallet.
                      </div>
                    </>
                  ) : (
                    <>
                      <QrisPlaceholderSvg />
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: 'var(--text-body)',
                          marginTop: 10,
                        }}
                      >
                        PT TAKAR NUTRISI INDONESIA • NMID ID2026009812
                      </div>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-forest"
                    style={{ width: '100%', padding: '14px 18px', borderRadius: 14 }}
                    onClick={handleSimulatePay}
                    disabled={paying}
                  >
                    {paying ? (
                      <>
                        <span className="spinner" />
                        <span>Memverifikasi Pembayaran...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard size={17} />
                        <span>Simulasi Bayar Sekarang</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', padding: '11px 16px', fontSize: '0.83rem' }}
                    onClick={() => {
                      setCheckoutInvoice(null);
                      switchTab('history');
                    }}
                  >
                    Bayar Nanti di Halaman Riwayat
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
