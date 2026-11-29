import React, { useState } from 'react';
import { Sparkles, Camera, X, Plus, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import TakarMascot from './TakarMascot';

const LOCAL_MENU_FALLBACKS = [
  {
    foodName: 'Dada Ayam Bakar 150g + Nasi Putih + Lalapan',
    calories: 460,
    protein: 42,
    notes: 'Tinggi protein tanpa lemak berlebih, ideal untuk menutup kekurangan protein harianmu.',
  },
  {
    foodName: 'Pepes Ikan Tongkol + Tempe Bacem + Sayur Bening',
    calories: 410,
    protein: 36,
    notes: 'Kombinasi protein hewani dan nabati lokal yang ramah lambung dan mengenyangkan.',
  },
  {
    foodName: 'Telur Rebus 3 Butir + Tahu Kukus + Nasi Merah',
    calories: 430,
    protein: 28,
    notes: 'Menu praktis tinggi asam amino esensial dengan karbohidrat kompleks.',
  },
];

export default function TakaCoachWidget({
  user,
  totalProtein = 0,
  totalCalories = 0,
  onOpenScanner,
  onSaveSuggestedMeal,
}) {
  const [openModal, setOpenModal] = useState(false);
  const [showBubble, setShowBubble] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [suggestedMeal, setSuggestedMeal] = useState(null);
  const [savedNotice, setSavedNotice] = useState('');
  const [fallbackIdx, setFallbackIdx] = useState(0);

  if (!user || user.role !== 'user') {
    return null;
  }

  const targetProtein = Number(user?.targetProtein) || 130;
  const targetCalories = Number(user?.targetCalories) || 2200;
  const remainingProtein = Math.max(0, Math.round((targetProtein - totalProtein) * 10) / 10);
  const remainingCalories = Math.max(0, Math.round(targetCalories - totalCalories));
  const proteinRatio = totalProtein / Math.max(1, targetProtein);

  const firstName = (user?.name || 'Teman').split(' ')[0];
  const streak = user?.currentStreak || 1;
  const program = user?.program || 'Rekomposisi';

  let statusLabel = 'Protein Masih Rendah';
  let statusClass = 'badge-info';
  let mascotMood = 'focused';
  let coachingText = `Proteinmu baru ${totalProtein}g nih (kurang ${remainingProtein}g lagi). Yuk tambah dada ayam, ikan, telur, atau tempe biar otot nggak kekurangan bahan bakar!`;

  if (proteinRatio >= 1) {
    statusLabel = 'Target Tercapai';
    statusClass = 'badge-approved';
    mascotMood = 'happy';
    coachingText = `Mantap ${firstName}! Target protein ${targetProtein}g hari ini sudah tercapai. Jaga sisa kalorimu (${remainingCalories.toLocaleString('id-ID')} kkal) tetap rapi ya!`;
  } else if (proteinRatio >= 0.65) {
    statusLabel = 'Hampir Tercapai';
    statusClass = 'badge-approved';
    mascotMood = 'happy';
    coachingText = `Progres bagus ${firstName}! Tinggal ${remainingProtein}g protein lagi untuk menembus target harianmu. Satu porsi lauk tinggi protein lagi sudah cukup!`;
  }

  const bubbleGreeting =
    proteinRatio >= 1
      ? `Target proteinmu tembus ${totalProtein}g hari ini, keren!`
      : `Halo ${firstName}! Sisa targetmu ${remainingProtein}g protein lagi hari ini.`;

  const handleAskMenuSuggestion = async () => {
    setLoadingMenu(true);
    setSavedNotice('');
    try {
      const prompt = `Sarankan 1 menu makanan harian khas Indonesia untuk program ${program} yang membantu memenuhi sisa ${
        remainingProtein || 30
      }g protein dan sekitar ${Math.min(700, Math.max(300, remainingCalories || 450))} kkal.`;

      const { data } = await api.post('/meals/analyze', { description: prompt });
      setSuggestedMeal({
        foodName: data.foodName,
        calories: data.calories,
        protein: data.protein,
        notes: data.notes,
      });
    } catch {
      const pick = LOCAL_MENU_FALLBACKS[fallbackIdx % LOCAL_MENU_FALLBACKS.length];
      setFallbackIdx((i) => i + 1);
      setSuggestedMeal(pick);
    } finally {
      setLoadingMenu(false);
    }
  };

  const handleAddSuggested = async () => {
    if (!suggestedMeal || !onSaveSuggestedMeal) return;
    await onSaveSuggestedMeal(suggestedMeal);
    setSavedNotice('Menu rekomendasi berhasil ditambahkan ke Riwayat Hari Ini!');
    setSuggestedMeal(null);
  };

  return (
    <>
      <div className="taka-floating-root">
        {showBubble && !openModal && (
          <div className="taka-speech-bubble" onClick={() => setOpenModal(true)}>
            <button
              type="button"
              className="taka-speech-close"
              aria-label="Tutup pesan"
              onClick={(e) => {
                e.stopPropagation();
                setShowBubble(false);
              }}
            >
              ×
            </button>
            <span className="taka-speech-label">TAKA COACH</span>
            <span>{bubbleGreeting}</span>
          </div>
        )}

        <button
          type="button"
          className="taka-fab-btn"
          onClick={() => setOpenModal(true)}
          aria-label="Buka TAKA AI Coach"
        >
          <TakarMascot size={46} variant="plain" mood={mascotMood} />
          <span className="taka-online-dot" />
        </button>
      </div>

      {openModal && (
        <div className="modal-backdrop" onClick={() => setOpenModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />

            {/* Header TAKA AI Coach */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    background: '#F8FAFC',
                    border: '1px solid #EEF2F6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <TakarMascot size={42} variant="plain" mood={mascotMood} />
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      TAKA AI Coach
                    </h3>
                    <span className={`badge ${statusClass}`}>{statusLabel}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Mode {program} • Streak {streak} Hari
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setOpenModal(false)}
                aria-label="Tutup modal"
                style={{ background: '#F1F5F9', border: 'none', flexShrink: 0 }}
              >
                <X size={17} />
              </button>
            </div>

            {/* 3 Mini Statistik */}
            <div
              className="tabular-nums"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  background: '#F8FAFC',
                  borderRadius: 15,
                  padding: '12px 10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Protein
                </div>
                <strong style={{ fontSize: '0.94rem', color: '#166534', fontWeight: 800 }}>
                  {totalProtein}/{targetProtein}g
                </strong>
              </div>

              <div
                style={{
                  background: '#F8FAFC',
                  borderRadius: 15,
                  padding: '12px 10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Kalori
                </div>
                <strong style={{ fontSize: '0.94rem', color: 'var(--text-main)', fontWeight: 800 }}>
                  {totalCalories.toLocaleString('id-ID')}/{targetCalories.toLocaleString('id-ID')}
                </strong>
              </div>

              <div
                style={{
                  background: '#F8FAFC',
                  borderRadius: 15,
                  padding: '12px 10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                  Sisa Kalori
                </div>
                <strong style={{ fontSize: '0.94rem', color: '#EA580C', fontWeight: 800 }}>
                  {remainingCalories.toLocaleString('id-ID')} kkal
                </strong>
              </div>
            </div>

            {/* Pesan Coaching Dinamis */}
            <div
              style={{
                background: '#F8FAFC',
                borderRadius: 16,
                padding: '15px 16px',
                fontSize: '0.88rem',
                color: '#1E293B',
                lineHeight: 1.6,
                marginBottom: 16,
              }}
            >
              {coachingText}
            </div>

            {savedNotice && (
              <div className="alert-success" style={{ marginBottom: 14 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{savedNotice}</span>
              </div>
            )}

            {/* Rekomendasi Menu bila Diminta */}
            {suggestedMeal && (
              <div
                style={{
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                  borderRadius: 16,
                  padding: '14px 16px',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#15803D', marginBottom: 3 }}>
                  REKOMENDASI MENU TAKA AI
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#111827' }}>
                  {suggestedMeal.foodName}
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534', marginTop: 4 }}
                >
                  {suggestedMeal.protein}g Protein • {suggestedMeal.calories} kkal
                </div>
                {suggestedMeal.notes && (
                  <p style={{ fontSize: '0.8rem', color: '#334155', marginTop: 5, lineHeight: 1.45 }}>
                    {suggestedMeal.notes}
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-forest"
                  style={{ width: '100%', marginTop: 10, padding: '9px 14px', fontSize: '0.82rem' }}
                  onClick={handleAddSuggested}
                >
                  <Plus size={15} /> Catat Menu Ini ke Hari Ini
                </button>
              </div>
            )}

            {/* 2 Tombol Aksi Utama Vertikal */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-forest"
                style={{ width: '100%', padding: '14px 18px', borderRadius: 15 }}
                onClick={handleAskMenuSuggestion}
                disabled={loadingMenu}
              >
                {loadingMenu ? (
                  <>
                    <span className="spinner" />
                    <span>Menyusun Saran Menu...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={17} />
                    <span>Minta Saran Menu AI</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-charcoal"
                style={{ width: '100%', padding: '14px 18px', borderRadius: 15 }}
                onClick={() => {
                  setOpenModal(false);
                  if (onOpenScanner) onOpenScanner();
                }}
              >
                <Camera size={17} />
                <span>Scan Makanan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
