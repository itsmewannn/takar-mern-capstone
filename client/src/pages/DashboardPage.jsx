import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Camera,
  SlidersHorizontal,
  Plus,
  Minus,
  Trash2,
  Utensils,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Check,
  Search,
  BookOpen,
  BookmarkPlus,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import TakaCoachWidget from '../components/TakaCoachWidget';
import TakarMascot from '../components/TakarMascot';
import UserAvatar from '../components/UserAvatar';
import { FOOD_CATEGORIES, INDONESIAN_FOOD_CATALOG } from '../data/foodCatalog';

const QUICK_SEARCH_KEYWORDS = ['Tempe', 'Ayam', 'Telur', 'Tahu', 'Ikan', 'Sayur', 'Nasi', 'Susu'];

const PROGRAM_OPTIONS = [
  {
    value: 'Cutting',
    title: 'Diet / Cutting',
    desc: 'Defisit kalori terukur dengan protein tinggi agar massa otot terjaga.',
  },
  {
    value: 'Rekomposisi',
    title: 'Rekomposisi',
    desc: 'Kalori seimbang untuk memangkas lemak sekaligus membentuk otot.',
  },
  {
    value: 'Bulking',
    title: 'Bulking Bersih',
    desc: 'Surplus kalori bersih untuk menambah massa otot secara optimal.',
  },
];

const INITIAL_CUSTOM_FOOD = {
  name: '',
  portion: '1 Porsi',
  category: 'Lauk/Protein',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
};

const formatProgramLabel = (prog) => {
  if (prog === 'Cutting') return 'Diet / Cutting';
  if (prog === 'Bulking') return 'Bulking Bersih';
  return 'Rekomposisi';
};

const getCategoryBadgeStyle = (category) => {
  switch (category) {
    case 'Karbohidrat':
      return { background: '#FEF3C7', color: '#92400E' };
    case 'Lauk/Protein':
      return { background: '#DCFCE7', color: '#166534' };
    case 'Sayur':
      return { background: '#ECFDF5', color: '#047857' };
    case 'Buah/Snack':
      return { background: '#FFEDD5', color: '#9A3412' };
    case 'Minuman':
      return { background: '#E0F2FE', color: '#0369A1' };
    default:
      return { background: '#F1F5F9', color: '#475569' };
  }
};

// Smart Partial & Multi-Word Matcher + Skor Relevansi
const computeSearchRelevance = (item, rawQuery, tokens) => {
  if (!rawQuery || tokens.length === 0) return 1;

  const nameLower = (item.name || '').toLowerCase();
  const categoryLower = (item.category || '').toLowerCase();
  const portionLower = (item.portion || '').toLowerCase();
  const searchableBlob = `${nameLower} ${categoryLower} ${portionLower}`;

  // Semua kata kunci yang diketik harus cocok sebagian (partial match, case-insensitive)
  const allTokensMatch = tokens.every((tk) => searchableBlob.includes(tk));
  if (!allTokensMatch) return -1;

  // Skor prioritas agar hasil paling relevan selalu di urutan teratas
  let score = 10;
  if (nameLower === rawQuery) score = 100;
  else if (nameLower.startsWith(rawQuery)) score = 90;
  else if (
    nameLower
      .split(/[\s/()-]+/)
      .some((word) => word.startsWith(tokens[0]))
  ) {
    score = 80;
  } else if (nameLower.includes(rawQuery)) {
    score = 70;
  } else if (tokens.every((tk) => nameLower.includes(tk))) {
    score = 60;
  }

  // Beri sedikit bonus untuk Custom Menu milik user bila sama-sama relevan
  if (item.isCustom) score += 3;
  return score;
};

const extractMealMacros = (m) => {
  const calories = Number(m.calories) || 0;
  const protein = Number(m.protein) || 0;
  const nonProteinCal = Math.max(0, calories - protein * 4);
  const carbs =
    m.carbs !== null && m.carbs !== undefined && m.carbs !== ''
      ? Number(m.carbs) || 0
      : Math.round((nonProteinCal * 0.62) / 4);
  const fat =
    m.fat !== null && m.fat !== undefined && m.fat !== ''
      ? Number(m.fat) || 0
      : Math.round((nonProteinCal * 0.38) / 9);
  return {
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fat: Math.round(fat * 10) / 10,
  };
};

const recalculateMealsSummary = (mealsList) => {
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;

  mealsList.forEach((item) => {
    const mc = extractMealMacros(item);
    totalCalories += mc.calories;
    totalProtein += mc.protein;
    totalCarbs += mc.carbs;
    totalFat += mc.fat;
  });

  return {
    meals: mealsList,
    totalCalories: Math.round(totalCalories),
    totalProtein: Math.round(totalProtein * 10) / 10,
    totalCarbs: Math.round(totalCarbs * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
  };
};

const getBmiRecommendation = (weightInput, heightInput) => {
  const w = Number(weightInput);
  const h = Number(heightInput);
  if (!(w > 0 && h > 50)) return null;

  const bmi = w / ((h / 100) ** 2);
  const bmiFormatted = bmi.toFixed(1);

  if (bmi < 18.5) {
    return {
      bmi: bmiFormatted,
      status: 'Berat Badan Kurang',
      pillBg: '#E0F2FE',
      pillColor: '#0369A1',
      programValue: 'Bulking',
      programLabel: 'Bulking Bersih',
      reason: 'Fokus surplus kalori bersih dan protein tinggi untuk mencapai berat ideal.',
    };
  }
  if (bmi < 25) {
    return {
      bmi: bmiFormatted,
      status: 'Berat Badan Ideal',
      pillBg: '#DCFCE7',
      pillColor: '#166534',
      programValue: 'Rekomposisi',
      programLabel: 'Rekomposisi',
      reason: 'Pertahankan berat ideal sambil meningkatkan massa otot dan menurunkan lemak.',
    };
  }
  return {
    bmi: bmiFormatted,
    status: 'Berat Badan Berlebih',
    pillBg: '#FEF3C7',
    pillColor: '#92400E',
    programValue: 'Cutting',
    programLabel: 'Diet / Cutting',
    reason: 'Defisit kalori terukur dengan protein tinggi untuk memangkas lemak secara aman.',
  };
};

const getFriendlyScanError = (err) => {
  const status = err?.response?.status;
  if (status === 400) {
    return err?.response?.data?.message || 'Masukkan deskripsi atau foto makanan terlebih dahulu.';
  }
  if (status === 503 || status === 401) {
    return (
      err?.response?.data?.message ||
      'Layanan analisa AI belum aktif pada server. Pastikan GEMINI_API_KEY di server/.env sudah diisi lalu jalankan ulang server.'
    );
  }
  if (status === 429) {
    return 'Kuota analisa AI sedang sibuk. Tunggu beberapa detik lalu coba kembali, atau gunakan tombol Input Manual.';
  }
  return 'Gagal memproses analisa nutrisi makanan dengan AI. Silakan coba lagi atau gunakan Input Manual.';
};

export default function DashboardPage() {
  const { user, setUser, fetchMe } = useAuth();
  const [mealsData, setMealsData] = useState({
    meals: [],
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
  });

  // Katalog & Smart Search States
  const [customFoods, setCustomFoods] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [portionMap, setPortionMap] = useState({});
  const [addingItemId, setAddingItemId] = useState(null);
  const [catalogFeedback, setCatalogFeedback] = useState('');

  // AI Fallback Search States (ketika makanan tidak ada di katalog)
  const [aiFallbackLoading, setAiFallbackLoading] = useState(false);
  const [aiFallbackError, setAiFallbackError] = useState('');
  const [aiFallbackResult, setAiFallbackResult] = useState(null);
  const [aiFallbackPortions, setAiFallbackPortions] = useState(1);
  const [savingAiFallback, setSavingAiFallback] = useState(false);

  // Modals
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showCustomFoodModal, setShowCustomFoodModal] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);

  // Forms
  const [manualForm, setManualForm] = useState({
    foodName: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  });
  const [customFoodForm, setCustomFoodForm] = useState(INITIAL_CUSTOM_FOOD);
  const [alsoLogCustomToday, setAlsoLogCustomToday] = useState(false);
  const [savingCustomFood, setSavingCustomFood] = useState(false);
  const [customFoodError, setCustomFoodError] = useState('');

  const [profileForm, setProfileForm] = useState({
    weight: user?.weight || 65,
    height: user?.height || 170,
    gender: user?.gender || 'male',
    program: user?.program || 'Rekomposisi',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // AI Scanner states
  const [scanDesc, setScanDesc] = useState('');
  const [scanImage, setScanImage] = useState(null);
  const [scanPreview, setScanPreview] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [savingScan, setSavingScan] = useState(false);
  const fileInputRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const showToastFeedback = (msg) => {
    setCatalogFeedback(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      setCatalogFeedback('');
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({
        weight: user.weight || 65,
        height: user.height || 170,
        gender: user.gender || 'male',
        program: user.program || 'Rekomposisi',
      });
    }
  }, [user]);

  // Reset AI fallback preview setiap kali kata kunci pencarian berubah
  useEffect(() => {
    setAiFallbackResult(null);
    setAiFallbackError('');
    setAiFallbackPortions(1);
  }, [catalogSearch]);

  const loadMeals = async () => {
    try {
      const { data } = await api.get('/meals/today');
      if (data.totalCarbs !== undefined && data.totalFat !== undefined) {
        setMealsData(data);
      } else {
        setMealsData(recalculateMealsSummary(data.meals || []));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadCustomFoods = async () => {
    try {
      const { data } = await api.get('/meals/custom');
      setCustomFoods(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadMeals();
    loadCustomFoods();
  }, []);

  // Gabungkan Custom Menu user dari MongoDB dengan 99 item Katalog Bawaan Indonesia
  const combinedCatalog = useMemo(() => {
    const formattedCustom = customFoods.map((cf) => ({
      id: `custom-${cf._id}`,
      customId: cf._id,
      isCustom: true,
      name: cf.name,
      portion: cf.portion || '1 Porsi',
      category: cf.category || 'Lauk/Protein',
      calories: Number(cf.calories) || 0,
      protein: Number(cf.protein) || 0,
      carbs: Number(cf.carbs) || 0,
      fat: Number(cf.fat) || 0,
    }));
    return [...formattedCustom, ...INDONESIAN_FOOD_CATALOG];
  }, [customFoods]);

  // Real-time Smart Search (Case-Insensitive, Partial Multi-Token Match + Relevance Sort)
  const { filteredCatalog, globalSearchMatchCount } = useMemo(() => {
    const rawQuery = catalogSearch.trim().toLowerCase();
    const tokens = rawQuery ? rawQuery.split(/\s+/).filter(Boolean) : [];

    const allScored = [];
    const categoryScored = [];

    combinedCatalog.forEach((item) => {
      const score = computeSearchRelevance(item, rawQuery, tokens);
      if (score < 0) return;

      allScored.push({ item, score });

      const matchCat =
        selectedCategory === 'Semua'
          ? true
          : selectedCategory === 'Custom'
          ? Boolean(item.isCustom)
          : item.category === selectedCategory;

      if (matchCat) {
        categoryScored.push({ item, score });
      }
    });

    if (rawQuery) {
      categoryScored.sort((a, b) => b.score - a.score);
    }

    return {
      filteredCatalog: categoryScored.map((entry) => entry.item),
      globalSearchMatchCount: allScored.length,
    };
  }, [combinedCatalog, selectedCategory, catalogSearch]);

  const getPortion = (itemId) => portionMap[itemId] || 1;

  const adjustPortion = (itemId, delta) => {
    setPortionMap((prev) => {
      const current = prev[itemId] || 1;
      const next = Math.max(0.5, Math.min(20, Math.round((current + delta) * 10) / 10));
      return { ...prev, [itemId]: next };
    });
  };

  const saveMealRecord = async (payload) => {
    const wasEmpty = mealsData.meals.length === 0;
    const { data: createdMeal } = await api.post('/meals', payload);
    setMealsData((prev) => recalculateMealsSummary([createdMeal, ...prev.meals]));
    await loadMeals();
    if (wasEmpty) {
      fetchMe();
    }
  };

  const handleAddFromCatalog = async (item) => {
    const portions = getPortion(item.id);
    const scaledCalories = Math.round(item.calories * portions);
    const scaledProtein = Math.round(item.protein * portions * 10) / 10;
    const scaledCarbs = Math.round(item.carbs * portions * 10) / 10;
    const scaledFat = Math.round(item.fat * portions * 10) / 10;

    const portionLabel =
      portions === 1 ? item.portion : `${portions}x porsi (${item.portion})`;

    setAddingItemId(item.id);
    try {
      await saveMealRecord({
        foodName: `${item.name} — ${portionLabel}`,
        calories: scaledCalories,
        protein: scaledProtein,
        carbs: scaledCarbs,
        fat: scaledFat,
        portions,
        category: item.category,
      });
      setPortionMap((prev) => ({ ...prev, [item.id]: 1 }));
      showToastFeedback(
        `${item.name} (${portions} porsi • +${scaledProtein}g protein, +${scaledCalories} kkal) tercatat!`
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mencatat makanan ke riwayat harian.');
    } finally {
      setAddingItemId(null);
    }
  };

  // Handler AI Fallback Search: Estimasi nutrisi 1 porsi via Gemini AI saat tidak ada di katalog
  const handleAiFallbackEstimate = async () => {
    const queryText = catalogSearch.trim();
    if (!queryText) return;

    setAiFallbackLoading(true);
    setAiFallbackError('');
    setAiFallbackResult(null);

    try {
      const prompt = `Estimasikan nutrisi untuk 1 porsi standar makanan/minuman ini: "${queryText}". Berikan nama makanan yang rapi, ukuran 1 porsi wajar di Indonesia, kategori yang sesuai, serta angka kalori, protein, karbohidrat, dan lemak per 1 porsi.`;
      const { data } = await api.post('/meals/analyze', { description: prompt });

      setAiFallbackResult({
        name: data.foodName || queryText,
        portion: data.portion || '1 Porsi',
        category: FOOD_CATEGORIES.includes(data.category) ? data.category : 'Lauk/Protein',
        calories: Number(data.calories) || 0,
        protein: Number(data.protein) || 0,
        carbs: Number(data.carbs) || 0,
        fat: Number(data.fat) || 0,
        notes: data.notes || '',
      });
      setAiFallbackPortions(1);
    } catch (err) {
      setAiFallbackError(getFriendlyScanError(err));
    } finally {
      setAiFallbackLoading(false);
    }
  };

  // Simpan hasil estimasi AI ke Custom Menu (MongoDB) & opsional langsung catat ke log harian
  const handleSaveAiFallbackToCustom = async (alsoLogToday = true) => {
    if (!aiFallbackResult) return;
    setSavingAiFallback(true);
    setAiFallbackError('');

    try {
      const customPayload = {
        name: aiFallbackResult.name.trim(),
        portion: aiFallbackResult.portion.trim() || '1 Porsi',
        category: aiFallbackResult.category,
        calories: Math.round(Number(aiFallbackResult.calories) || 0),
        protein: Math.round((Number(aiFallbackResult.protein) || 0) * 10) / 10,
        carbs: Math.round((Number(aiFallbackResult.carbs) || 0) * 10) / 10,
        fat: Math.round((Number(aiFallbackResult.fat) || 0) * 10) / 10,
      };

      const { data: savedCustom } = await api.post('/meals/custom', customPayload);
      setCustomFoods((prev) => [savedCustom, ...prev]);

      if (alsoLogToday) {
        const p = aiFallbackPortions || 1;
        const portionText =
          p === 1 ? savedCustom.portion : `${p}x porsi (${savedCustom.portion})`;

        await saveMealRecord({
          foodName: `${savedCustom.name} — ${portionText}`,
          calories: Math.round(savedCustom.calories * p),
          protein: Math.round(savedCustom.protein * p * 10) / 10,
          carbs: Math.round(savedCustom.carbs * p * 10) / 10,
          fat: Math.round(savedCustom.fat * p * 10) / 10,
          portions: p,
          category: savedCustom.category,
          notes: aiFallbackResult.notes || 'Estimasi otomatis TAKA AI',
        });

        showToastFeedback(
          `"${savedCustom.name}" berhasil disimpan ke Custom Menu & dicatat ke Riwayat Hari Ini!`
        );
      } else {
        showToastFeedback(`"${savedCustom.name}" berhasil disimpan ke Custom Menu kamu!`);
      }

      // Pastikan filter kembali ke Semua bila sebelumnya sedang di kategori berbeda agar item baru langsung terlihat
      if (selectedCategory !== 'Semua' && selectedCategory !== 'Custom' && selectedCategory !== savedCustom.category) {
        setSelectedCategory('Semua');
      }
      setAiFallbackResult(null);
    } catch (err) {
      setAiFallbackError(
        err.response?.data?.message || 'Gagal menyimpan hasil estimasi ke Custom Menu.'
      );
    } finally {
      setSavingAiFallback(false);
    }
  };

  const openManualCustomModalWithQuery = (prefillName = '') => {
    setCustomFoodError('');
    setCustomFoodForm({
      ...INITIAL_CUSTOM_FOOD,
      name: prefillName.trim(),
      category:
        selectedCategory !== 'Semua' && selectedCategory !== 'Custom'
          ? selectedCategory
          : 'Lauk/Protein',
    });
    setAlsoLogCustomToday(Boolean(prefillName.trim()));
    setShowCustomFoodModal(true);
  };

  const handleCreateCustomFood = async (e) => {
    e.preventDefault();
    setCustomFoodError('');
    setSavingCustomFood(true);

    try {
      const payload = {
        name: customFoodForm.name.trim(),
        portion: customFoodForm.portion.trim() || '1 Porsi',
        category: customFoodForm.category,
        calories: Number(customFoodForm.calories) || 0,
        protein: Number(customFoodForm.protein) || 0,
        carbs: Number(customFoodForm.carbs) || 0,
        fat: Number(customFoodForm.fat) || 0,
      };

      const { data: created } = await api.post('/meals/custom', payload);
      setCustomFoods((prev) => [created, ...prev]);

      if (alsoLogCustomToday) {
        await saveMealRecord({
          foodName: `${created.name} — ${created.portion}`,
          calories: created.calories,
          protein: created.protein,
          carbs: created.carbs,
          fat: created.fat,
          portions: 1,
          category: created.category,
        });
        showToastFeedback(
          `Menu custom "${created.name}" disimpan ke katalog & dicatat ke riwayat hari ini!`
        );
      } else {
        showToastFeedback(`Menu custom "${created.name}" berhasil disimpan ke katalogmu!`);
      }

      setCustomFoodForm(INITIAL_CUSTOM_FOOD);
      setAlsoLogCustomToday(false);
      setShowCustomFoodModal(false);
    } catch (err) {
      setCustomFoodError(
        err.response?.data?.message || 'Gagal menyimpan menu custom. Periksa kembali isian form.'
      );
    } finally {
      setSavingCustomFood(false);
    }
  };

  const handleDeleteCustomFood = async (item) => {
    if (!item.customId) return;
    const ok = window.confirm(`Hapus menu custom "${item.name}" dari daftar katalogmu?`);
    if (!ok) return;

    try {
      await api.delete(`/meals/custom/${item.customId}`);
      setCustomFoods((prev) => prev.filter((cf) => cf._id !== item.customId));
      showToastFeedback(`Menu custom "${item.name}" telah dihapus.`);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus menu custom.');
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      await saveMealRecord({
        foodName: manualForm.foodName,
        calories: manualForm.calories,
        protein: manualForm.protein,
        carbs: manualForm.carbs !== '' ? manualForm.carbs : undefined,
        fat: manualForm.fat !== '' ? manualForm.fat : undefined,
      });
      setManualForm({ foodName: '', calories: '', protein: '', carbs: '', fat: '' });
      setShowManualModal(false);
      showToastFeedback('Catatan makanan manual berhasil ditambahkan!');
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan catatan makanan.');
    }
  };

  const handleDeleteMeal = async (id) => {
    const previousState = mealsData;
    const remaining = mealsData.meals.filter((m) => m._id !== id);
    setMealsData(recalculateMealsSummary(remaining));

    try {
      const { data } = await api.delete(`/meals/${id}`);
      if (data?.meals) {
        setMealsData({
          meals: data.meals,
          totalCalories: data.totalCalories,
          totalProtein: data.totalProtein,
          totalCarbs: data.totalCarbs,
          totalFat: data.totalFat,
        });
      } else {
        await loadMeals();
      }
      showToastFeedback('Riwayat makanan dihapus & total makro harian diperbarui.');
    } catch (err) {
      console.error(err);
      setMealsData(previousState);
      alert(err.response?.data?.message || 'Gagal menghapus riwayat makanan.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      setUser(data);
      setProfileMsg('Profil tubuh & target nutrisi berhasil diperbarui.');
      setTimeout(() => {
        setProfileMsg('');
        setShowProfileModal(false);
      }, 1100);
    } catch {
      alert('Gagal memperbarui profil tubuh.');
    } finally {
      setSavingProfile(false);
    }
  };

  // AI Scanner Handlers
  const handleSelectImage = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (scanPreview) URL.revokeObjectURL(scanPreview);
    setScanImage(selected);
    setScanPreview(URL.createObjectURL(selected));
    setScanError('');
  };

  const resetScannerImage = () => {
    if (scanPreview) URL.revokeObjectURL(scanPreview);
    setScanImage(null);
    setScanPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyzeFood = async (e) => {
    e.preventDefault();
    if (!scanDesc.trim() && !scanImage) {
      setScanError('Unggah foto makanan atau tulis deskripsi porsi makanmu terlebih dahulu.');
      return;
    }

    setScanLoading(true);
    setScanError('');
    setScanResult(null);

    try {
      const formData = new FormData();
      if (scanDesc.trim()) formData.append('description', scanDesc.trim());
      if (scanImage) formData.append('foodImage', scanImage);

      const { data } = await api.post('/meals/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setScanResult(data);
    } catch (err) {
      setScanError(getFriendlyScanError(err));
    } finally {
      setScanLoading(false);
    }
  };

  const handleSaveScanToLog = async () => {
    if (!scanResult) return;
    setSavingScan(true);
    try {
      await saveMealRecord({
        foodName: scanResult.foodName,
        calories: scanResult.calories,
        protein: scanResult.protein,
        carbs: scanResult.carbs,
        fat: scanResult.fat,
        notes: scanResult.notes,
      });
      setScanResult(null);
      setScanDesc('');
      resetScannerImage();
      setShowScannerModal(false);
      showToastFeedback('Hasil analisa AI berhasil disimpan ke riwayat hari ini!');
    } catch (err) {
      setScanError(err.response?.data?.message || 'Gagal menyimpan makanan ke log hari ini.');
    } finally {
      setSavingScan(false);
    }
  };

  // Perhitungan Target & Makro Real-Time
  const targetProtein = Number(user?.targetProtein) || 130;
  const targetCalories = Number(user?.targetCalories) || 2200;
  const totalProtein = Math.round((Number(mealsData.totalProtein) || 0) * 10) / 10;
  const totalCalories = Math.round(Number(mealsData.totalCalories) || 0);

  const remainingProtein = Math.max(0, Math.round((targetProtein - totalProtein) * 10) / 10);
  const remainingCalories = Math.max(0, targetCalories - totalCalories);
  const proteinPct = Math.min(100, Math.round((totalProtein / Math.max(1, targetProtein)) * 100));

  // Target Karbohidrat & Lemak proporsional
  const nonProteinTargetCal = Math.max(400, targetCalories - targetProtein * 4);
  const targetCarbs = Math.round((nonProteinTargetCal * 0.62) / 4);
  const targetFat = Math.round((nonProteinTargetCal * 0.38) / 9);

  const nonProteinUsedCal = Math.max(0, totalCalories - totalProtein * 4);
  const currentCarbs =
    mealsData.totalCarbs !== undefined
      ? Math.round(Number(mealsData.totalCarbs) * 10) / 10
      : Math.round((nonProteinUsedCal * 0.62) / 4);
  const currentFat =
    mealsData.totalFat !== undefined
      ? Math.round(Number(mealsData.totalFat) * 10) / 10
      : Math.round((nonProteinUsedCal * 0.38) / 9);

  const carbsPct = Math.min(100, Math.round((currentCarbs / Math.max(1, targetCarbs)) * 100));
  const fatPct = Math.min(100, Math.round((currentFat / Math.max(1, targetFat)) * 100));

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const streakDays = user?.currentStreak || 1;
  const liveBmiInfo = getBmiRecommendation(profileForm.weight, profileForm.height);
  const trimmedSearch = catalogSearch.trim();

  return (
    <div className="container">
      {/* Header Sapaan & Streak */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 12,
          marginBottom: 20,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <Link to="/profile" title="Ubah Profil & Foto Akun" style={{ textDecoration: 'none' }}>
            <UserAvatar user={user} size={48} border="2px solid #BBF7D0" />
          </Link>
          <div>
            <h1
              style={{
                fontSize: 'clamp(1.4rem, 2.4vw, 1.75rem)',
                fontWeight: 800,
                letterSpacing: '-0.025em',
                color: 'var(--text-main)',
              }}
            >
              Halo, {user?.name}
            </h1>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                marginTop: 4,
                fontSize: '0.86rem',
                color: 'var(--text-muted)',
              }}
            >
              <span>{todayFormatted}</span>
              <span>•</span>
              <strong style={{ color: 'var(--forest-primary)', fontWeight: 700 }}>
                Program {formatProgramLabel(user?.program)}
              </strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="streak-pill"
          onClick={() => setShowStreakModal(true)}
          style={{ cursor: 'pointer', padding: '8px 15px' }}
        >
          <Flame size={16} color="#F97316" fill="#F97316" />
          <span>{streakDays} Hari</span>
        </button>
      </div>

      {/* Hero Card Deep Forest Green */}
      <section className="hero-forest-card tabular-nums" style={{ marginBottom: 16 }}>
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.14)',
              color: '#ECFDF5',
              fontSize: '0.78rem',
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            {remainingProtein > 0
              ? `Sisa Target ${remainingProtein}g Protein`
              : 'Target Protein Harian Tercapai!'}
          </span>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'center',
              gap: 6,
              lineHeight: 1.05,
            }}
          >
            <span style={{ fontSize: 'clamp(2.35rem, 5vw, 3.1rem)', fontWeight: 800 }}>
              {totalProtein}g
            </span>
            <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'rgba(255, 255, 255, 0.78)' }}>
              / {targetProtein}g
            </span>
          </div>

          <div
            style={{
              fontSize: '0.86rem',
              color: 'rgba(255, 255, 255, 0.85)',
              fontWeight: 500,
              marginTop: 6,
              marginBottom: 20,
            }}
          >
            Total Protein Hari Ini
          </div>

          <div
            style={{
              width: '100%',
              height: 8,
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.2)',
              overflow: 'hidden',
              marginBottom: 16,
            }}
          >
            <div
              style={{
                width: `${proteinPct}%`,
                height: '100%',
                borderRadius: 999,
                background: '#FFFFFF',
                transition: 'width 0.4s ease',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.84rem',
              gap: 10,
            }}
          >
            <span style={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 600 }}>
              Terpakai {totalCalories.toLocaleString('id-ID')} kkal
            </span>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.79rem',
              }}
            >
              Sisa {remainingCalories.toLocaleString('id-ID')} kkal
            </span>
          </div>
        </div>
      </section>

      {/* 2 Tombol Aksi Utama (Solid Charcoal) */}
      <div className="grid-2" style={{ marginBottom: 18 }}>
        <button
          type="button"
          className="btn btn-charcoal"
          style={{ padding: '14px 18px', borderRadius: 16, fontSize: '0.92rem' }}
          onClick={() => setShowScannerModal(true)}
        >
          <Camera size={18} />
          <span>Scan Makanan</span>
        </button>

        <button
          type="button"
          className="btn btn-charcoal"
          style={{ padding: '14px 18px', borderRadius: 16, fontSize: '0.92rem' }}
          onClick={() => setShowProfileModal(true)}
        >
          <SlidersHorizontal size={18} />
          <span>Profil Tubuh</span>
        </button>
      </div>

      {/* Ringkasan Makro Real-Time (2 Kolom: Karbohidrat & Lemak) */}
      <div className="grid-2 tabular-nums" style={{ marginBottom: 18 }}>
        <div className="card" style={{ padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              Karbohidrat Harian
            </span>
            <strong style={{ fontSize: '0.98rem', color: 'var(--text-main)' }}>
              {currentCarbs}g{' '}
              <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                / {targetCarbs}g
              </span>
            </strong>
          </div>
          <div className="progress-track-light">
            <div
              className="progress-fill-light"
              style={{ width: `${carbsPct}%`, background: '#16A34A' }}
            />
          </div>
        </div>

        <div className="card" style={{ padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              Lemak Harian
            </span>
            <strong style={{ fontSize: '0.98rem', color: 'var(--text-main)' }}>
              {currentFat}g{' '}
              <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                / {targetFat}g
              </span>
            </strong>
          </div>
          <div className="progress-track-light">
            <div
              className="progress-fill-light"
              style={{ width: `${fatPct}%`, background: '#F59E0B' }}
            />
          </div>
        </div>
      </div>

      {/* Notifikasi Feedback Real-Time */}
      {catalogFeedback && (
        <div className="alert-success" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{catalogFeedback}</span>
        </div>
      )}

      {/* KATALOG MAKANAN PROFESIONAL + SMART SEARCH + AI FALLBACK */}
      <section className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <BookOpen size={18} color="#166534" />
              <h2 style={{ fontSize: '1.03rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Katalog Makanan & Menu Indonesia
              </h2>
              <span className="badge badge-approved tabular-nums">
                {combinedCatalog.length} Menu
              </span>
            </div>
            <p style={{ fontSize: '0.81rem', color: 'var(--text-muted)', marginTop: 3 }}>
              Ketik bahan makanan (misal: tempe, ayam, telur, ikan, sayur) untuk melihat semua variasi olahannya.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-forest"
            style={{ padding: '9px 14px', fontSize: '0.82rem', borderRadius: 12 }}
            onClick={() => openManualCustomModalWithQuery('')}
          >
            <BookmarkPlus size={15} />
            <span>Tambah Menu Sendiri</span>
          </button>
        </div>

        {/* Real-Time Smart Search Bar */}
        <div className="input-icon-wrap" style={{ marginBottom: 10 }}>
          <span className="input-icon-left">
            <Search size={16} />
          </span>
          <input
            type="text"
            className="input input-with-left-icon input-with-right-icon"
            placeholder="Cari makanan atau olahan... (contoh: tempe, ayam bakar, telur, tahu, sayur, atau ketik menu apa saja)"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            style={{ paddingTop: 11, paddingBottom: 11, fontSize: '0.89rem' }}
          />
          {catalogSearch && (
            <button
              type="button"
              className="input-icon-right-btn"
              onClick={() => setCatalogSearch('')}
              aria-label="Bersihkan pencarian"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Pintasan Kata Kunci Harian / Status Hasil Pencarian Real-Time */}
        {!trimmedSearch ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              Populer:
            </span>
            {QUICK_SEARCH_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setCatalogSearch(kw);
                }}
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: '1px solid var(--border-hairline)',
                  background: 'var(--bg-subtle)',
                  color: 'var(--text-body)',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {kw}
              </button>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 12,
              fontSize: '0.79rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              Ditemukan <strong style={{ color: 'var(--forest-primary)' }}>{filteredCatalog.length}</strong>{' '}
              menu untuk kata kunci <strong>"{trimmedSearch}"</strong>
              {selectedCategory !== 'Semua' ? ` pada kategori ${selectedCategory}` : ''}
            </span>

            <button
              type="button"
              onClick={() => setCatalogSearch('')}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--forest-primary)',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              Reset Pencarian
            </button>
          </div>
        )}

        {/* Filter Kategori */}
        <div className="catalog-filter-bar" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`catalog-chip ${selectedCategory === 'Semua' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('Semua')}
          >
            Semua ({combinedCatalog.length})
          </button>

          <button
            type="button"
            className={`catalog-chip ${selectedCategory === 'Custom' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('Custom')}
          >
            Menu Saya ({customFoods.length})
          </button>

          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`catalog-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Area Hasil Katalog / Empty Custom / AI Fallback Search */}
        {filteredCatalog.length === 0 ? (
          <div
            className="subcard"
            style={{
              padding: '24px 20px',
              background: trimmedSearch ? '#FAFCFB' : 'var(--bg-subtle)',
              border: trimmedSearch ? '1px solid #D1FAE5' : '1px solid var(--border-subtle)',
            }}
          >
            {/* Kasus 1: User tidak mengetik search, hanya membuka tab Menu Saya yang masih kosong */}
            {!trimmedSearch && selectedCategory === 'Custom' ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-main)' }}>
                  Belum ada menu custom yang dibuat
                </div>
                <p style={{ fontSize: '0.81rem', marginTop: 4, marginBottom: 14 }}>
                  Simpan makanan favorit atau racikan masakanmu ke database agar selalu siap dicatat kapan saja.
                </p>
                <button
                  type="button"
                  className="btn btn-forest"
                  style={{ padding: '9px 16px', fontSize: '0.82rem', borderRadius: 11 }}
                  onClick={() => openManualCustomModalWithQuery('')}
                >
                  <Plus size={15} /> Tambah Menu Sendiri
                </button>
              </div>
            ) : (
              /* Kasus 2: AI FALLBACK SEARCH — Kata kunci tidak ditemukan di katalog/custom menu */
              <div>
                {selectedCategory !== 'Semua' && globalSearchMatchCount > 0 && (
                  <div
                    className="alert-banner-info"
                    style={{
                      marginBottom: 16,
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      Ada <strong>{globalSearchMatchCount} menu</strong> yang cocok untuk{' '}
                      <strong>"{trimmedSearch}"</strong> di kategori lain.
                    </span>
                    <button
                      type="button"
                      className="btn btn-forest"
                      style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: 9 }}
                      onClick={() => setSelectedCategory('Semua')}
                    >
                      Tampilkan Semua Kategori
                    </button>
                  </div>
                )}

                <div style={{ textAlign: 'center', maxWidth: 540, margin: '0 auto' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      background: '#ECFDF5',
                      color: '#166534',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <Sparkles size={20} />
                  </div>

                  <div style={{ fontWeight: 800, fontSize: '0.98rem', color: 'var(--text-main)' }}>
                    "{trimmedSearch}" belum tersedia di katalog & menu custom kamu
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.55 }}>
                    Gunakan <strong>TAKA AI</strong> untuk mengestimasi Kalori, Protein, Karbo, dan Lemak
                    per 1 porsi secara otomatis, atau isi sendiri angka gizinya secara manual.
                  </p>

                  {/* 2 Opsi Utama AI Fallback Search */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginTop: 16,
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-forest"
                      style={{ padding: '11px 18px', fontSize: '0.85rem', borderRadius: 12 }}
                      onClick={handleAiFallbackEstimate}
                      disabled={aiFallbackLoading}
                    >
                      {aiFallbackLoading ? (
                        <>
                          <span className="spinner" />
                          <span>Mengestimasi Gizi dengan TAKA AI...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={16} />
                          <span>Estimasi Otomatis dengan TAKA AI</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '11px 18px', fontSize: '0.85rem', borderRadius: 12 }}
                      onClick={() => openManualCustomModalWithQuery(trimmedSearch)}
                    >
                      <BookmarkPlus size={16} />
                      <span>Input Manual (Tambah Menu Sendiri)</span>
                    </button>
                  </div>
                </div>

                {/* Error bila AI gagal / API key kosong */}
                {aiFallbackError && (
                  <div className="alert-error" style={{ marginTop: 16 }}>
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{aiFallbackError}</span>
                  </div>
                )}

                {/* Preview Hasil Estimasi TAKA AI (Siap Simpan ke Custom Menu MongoDB & Log Harian) */}
                {aiFallbackResult && (
                  <div
                    className="tabular-nums"
                    style={{
                      marginTop: 18,
                      padding: '18px 18px',
                      borderRadius: 16,
                      background: '#FFFFFF',
                      border: '1.5px solid #86EFAC',
                      boxShadow: '0 6px 20px rgba(22, 101, 52, 0.07)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                        flexWrap: 'wrap',
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <span className="badge badge-approved">
                            <Sparkles size={12} />
                            <span>Hasil Estimasi TAKA AI</span>
                          </span>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 999,
                              fontSize: '0.71rem',
                              fontWeight: 700,
                              ...getCategoryBadgeStyle(aiFallbackResult.category),
                            }}
                          >
                            {aiFallbackResult.category}
                          </span>
                        </div>

                        <h4
                          style={{
                            fontSize: '1.02rem',
                            fontWeight: 800,
                            color: 'var(--text-main)',
                            marginTop: 6,
                          }}
                        >
                          {aiFallbackResult.name}
                        </h4>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Takaran dasar: <strong>{aiFallbackResult.portion}</strong>
                          {aiFallbackPortions !== 1 && (
                            <strong style={{ color: 'var(--forest-primary)', marginLeft: 6 }}>
                              (Dicatat {aiFallbackPortions}x porsi)
                            </strong>
                          )}
                        </div>
                      </div>

                      {/* Pengatur Porsi untuk Log Harian */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Porsi makan:
                        </span>
                        <div className="portion-stepper">
                          <button
                            type="button"
                            className="portion-stepper-btn"
                            onClick={() =>
                              setAiFallbackPortions((p) =>
                                Math.max(0.5, Math.round((p - 0.5) * 10) / 10)
                              )
                            }
                            aria-label="Kurangi porsi"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="portion-stepper-val">{aiFallbackPortions}x</span>
                          <button
                            type="button"
                            className="portion-stepper-btn"
                            onClick={() =>
                              setAiFallbackPortions((p) =>
                                Math.min(20, Math.round((p + 0.5) * 10) / 10)
                              )
                            }
                            aria-label="Tambah porsi"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 4 Kartu Makro Lengkap */}
                    <div className="grid-4" style={{ gap: 10, marginBottom: 12 }}>
                      <div
                        style={{
                          background: '#F0FDF4',
                          border: '1px solid #DCFCE7',
                          borderRadius: 12,
                          padding: '10px 12px',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Kalori</div>
                        <strong style={{ fontSize: '1.04rem', color: 'var(--text-main)' }}>
                          {Math.round(aiFallbackResult.calories * aiFallbackPortions)} kkal
                        </strong>
                      </div>

                      <div
                        style={{
                          background: '#F0FDF4',
                          border: '1px solid #DCFCE7',
                          borderRadius: 12,
                          padding: '10px 12px',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Protein</div>
                        <strong style={{ fontSize: '1.04rem', color: '#166534' }}>
                          {Math.round(aiFallbackResult.protein * aiFallbackPortions * 10) / 10} g
                        </strong>
                      </div>

                      <div
                        style={{
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: 12,
                          padding: '10px 12px',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Karbohidrat
                        </div>
                        <strong style={{ fontSize: '1.04rem', color: 'var(--text-main)' }}>
                          {Math.round(aiFallbackResult.carbs * aiFallbackPortions * 10) / 10} g
                        </strong>
                      </div>

                      <div
                        style={{
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: 12,
                          padding: '10px 12px',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Lemak</div>
                        <strong style={{ fontSize: '1.04rem', color: 'var(--text-main)' }}>
                          {Math.round(aiFallbackResult.fat * aiFallbackPortions * 10) / 10} g
                        </strong>
                      </div>
                    </div>

                    {aiFallbackResult.notes && (
                      <p
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-body)',
                          lineHeight: 1.5,
                          marginBottom: 14,
                        }}
                      >
                        {aiFallbackResult.notes}
                      </p>
                    )}

                    <div className="grid-2" style={{ gap: 10 }}>
                      <button
                        type="button"
                        className="btn btn-forest"
                        style={{ padding: '11px 14px', fontSize: '0.83rem' }}
                        onClick={() => handleSaveAiFallbackToCustom(true)}
                        disabled={savingAiFallback}
                      >
                        <CheckCircle2 size={16} />
                        <span>
                          {savingAiFallback
                            ? 'Menyimpan...'
                            : 'Simpan ke Custom Menu & Catat Hari Ini'}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '11px 14px', fontSize: '0.83rem' }}
                        onClick={() => handleSaveAiFallbackToCustom(false)}
                        disabled={savingAiFallback}
                      >
                        <BookmarkPlus size={16} />
                        <span>Simpan ke Custom Menu Saja</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="catalog-scroll-list tabular-nums">
            {filteredCatalog.map((item) => {
              const portions = getPortion(item.id);
              const dispCal = Math.round(item.calories * portions);
              const dispProt = Math.round(item.protein * portions * 10) / 10;
              const dispCarbs = Math.round(item.carbs * portions * 10) / 10;
              const dispFat = Math.round(item.fat * portions * 10) / 10;
              const catBadgeStyle = getCategoryBadgeStyle(item.category);
              const isBusy = addingItemId === item.id;

              return (
                <div key={item.id} className="catalog-item-row">
                  <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                        marginBottom: 3,
                      }}
                    >
                      <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                        {item.name}
                      </strong>

                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          fontSize: '0.69rem',
                          fontWeight: 700,
                          ...catBadgeStyle,
                        }}
                      >
                        {item.category}
                      </span>

                      {item.isCustom && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: '0.69rem',
                            fontWeight: 800,
                            background: '#111827',
                            color: '#FFFFFF',
                          }}
                        >
                          Custom
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                      Takaran: {item.portion}
                      {portions !== 1 && (
                        <strong style={{ color: 'var(--forest-primary)', marginLeft: 6 }}>
                          ({portions}x porsi)
                        </strong>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        fontSize: '0.78rem',
                        color: 'var(--text-body)',
                      }}
                    >
                      <strong style={{ color: 'var(--forest-primary)' }}>{dispProt}g Protein</strong>
                      <span>•</span>
                      <span>
                        <strong>{dispCal}</strong> kkal
                      </span>
                      <span>•</span>
                      <span>Karbo {dispCarbs}g</span>
                      <span>•</span>
                      <span>Lemak {dispFat}g</span>
                    </div>
                  </div>

                  {/* Kontrol Porsi + Catat + Hapus Custom Menu */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      flexShrink: 0,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div className="portion-stepper" title="Atur jumlah porsi">
                      <button
                        type="button"
                        className="portion-stepper-btn"
                        onClick={() => adjustPortion(item.id, -0.5)}
                        aria-label="Kurangi porsi"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="portion-stepper-val">{portions}x</span>
                      <button
                        type="button"
                        className="portion-stepper-btn"
                        onClick={() => adjustPortion(item.id, 0.5)}
                        aria-label="Tambah porsi"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-forest"
                      style={{ padding: '7px 13px', fontSize: '0.79rem', borderRadius: 10 }}
                      onClick={() => handleAddFromCatalog(item)}
                      disabled={isBusy}
                    >
                      <Plus size={14} />
                      <span>{isBusy ? '...' : 'Catat'}</span>
                    </button>

                    {item.isCustom && (
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        style={{ padding: '7px 9px', borderRadius: 10 }}
                        onClick={() => handleDeleteCustomFood(item)}
                        title="Hapus menu custom ini"
                        aria-label={`Hapus menu custom ${item.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Kartu Riwayat Hari Ini */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Riwayat Hari Ini ({mealsData.meals.length})
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Daftar makanan & minuman yang tercatat hari ini. Hapus item kapan saja untuk koreksi makro otomatis.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '0.83rem', borderRadius: 11 }}
            onClick={() => setShowManualModal(true)}
          >
            <Plus size={15} /> Input Cepat Manual
          </button>
        </div>

        {mealsData.meals.length === 0 ? (
          <div
            className="subcard"
            style={{
              textAlign: 'center',
              padding: '32px 18px',
              color: 'var(--text-muted)',
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: '#FFFFFF',
                border: '1px solid var(--border-hairline)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}
            >
              <Utensils size={19} color="#64748B" />
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              Belum ada makanan tercatat hari ini
            </div>
            <p style={{ fontSize: '0.81rem', marginTop: 4, maxWidth: 400, marginInline: 'auto' }}>
              Pilih menu langsung dari <strong>Katalog Makanan</strong> di atas, gunakan{' '}
              <strong>Scan Makanan AI</strong>, atau klik <strong>+ Input Cepat Manual</strong>.
            </p>
          </div>
        ) : (
          <div className="tabular-nums" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mealsData.meals.map((m) => {
              const mc = extractMealMacros(m);
              return (
                <div
                  key={m._id}
                  className="subcard"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
                        {m.foodName}
                      </div>
                      {m.category && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            ...getCategoryBadgeStyle(m.category),
                          }}
                        >
                          {m.category}
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 7,
                        fontSize: '0.79rem',
                        color: 'var(--text-muted)',
                        marginTop: 4,
                      }}
                    >
                      <strong style={{ color: 'var(--forest-primary)' }}>{mc.protein}g protein</strong>
                      <span>•</span>
                      <span>{mc.calories} kkal</span>
                      <span>•</span>
                      <span>Karbo {mc.carbs}g</span>
                      <span>•</span>
                      <span>Lemak {mc.fat}g</span>
                    </div>

                    {m.notes && (
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {m.notes}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    style={{ padding: '8px 11px', fontSize: '0.78rem', borderRadius: 10, flexShrink: 0 }}
                    onClick={() => handleDeleteMeal(m._id)}
                    aria-label={`Hapus ${m.foodName}`}
                    title="Hapus riwayat makanan ini"
                  >
                    <Trash2 size={15} />
                    <span>Hapus</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL TAMBAH CUSTOM MENU SENDIRI */}
      {showCustomFoodModal && (
        <div className="modal-backdrop" onClick={() => setShowCustomFoodModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 10,
                marginBottom: 16,
              }}
            >
              <div>
                <span className="badge badge-approved" style={{ marginBottom: 6 }}>
                  Katalog Pribadi
                </span>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Tambah Menu Sendiri</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Simpan menu favoritmu ke database agar selalu muncul di katalog dan siap dipakai kapan saja.
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowCustomFoodModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            {customFoodError && (
              <div className="alert-error" style={{ marginBottom: 14 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{customFoodError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCustomFood}>
              <div className="form-group">
                <label className="form-label">Nama Makanan / Menu Custom *</label>
                <input
                  type="text"
                  className="input"
                  required
                  placeholder="Contoh: Pempek Kapal Selam / Ayam Suwir Kemangi"
                  value={customFoodForm.name}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, name: e.target.value })}
                />
              </div>

              <div className="grid-2" style={{ gap: 11 }}>
                <div className="form-group">
                  <label className="form-label">Kategori Menu *</label>
                  <select
                    className="select"
                    value={customFoodForm.category}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, category: e.target.value })
                    }
                  >
                    {FOOD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Takaran per Porsi</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Contoh: 1 Mangkuk / 150g"
                    value={customFoodForm.portion}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, portion: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 11 }}>
                <div className="form-group">
                  <label className="form-label">Kalori (kkal) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="320"
                    value={customFoodForm.calories}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, calories: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Protein (gram) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="28"
                    value={customFoodForm.protein}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, protein: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 11 }}>
                <div className="form-group">
                  <label className="form-label">Karbohidrat (gram) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="30"
                    value={customFoodForm.carbs}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, carbs: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Lemak (gram) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="8"
                    value={customFoodForm.fat}
                    onChange={(e) =>
                      setCustomFoodForm({ ...customFoodForm, fat: e.target.value })
                    }
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.82rem',
                  color: 'var(--text-body)',
                  cursor: 'pointer',
                  marginBottom: 16,
                }}
              >
                <input
                  type="checkbox"
                  checked={alsoLogCustomToday}
                  onChange={(e) => setAlsoLogCustomToday(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#166534' }}
                />
                <span>Langsung catat juga 1 porsi ke Riwayat Hari Ini</span>
              </label>

              <div className="grid-2" style={{ gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCustomFoodModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-forest" disabled={savingCustomFood}>
                  {savingCustomFood ? 'Menyimpan...' : 'Simpan Menu Custom'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1: SCAN MAKANAN AI */}
      {showScannerModal && (
        <div className="modal-backdrop" onClick={() => setShowScannerModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Scan Makanan AI</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Unggah foto piring makanmu atau tulis deskripsi porsi makanan.
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowScannerModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleAnalyzeFood}>
              <div className="form-group">
                <label className="form-label">Foto Makanan (Opsional — JPG/PNG/WEBP)</label>
                {!scanPreview ? (
                  <label className="upload-box">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: 'none' }}
                      onChange={handleSelectImage}
                    />
                    <Camera size={24} color="#166534" />
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      Pilih Foto Makanan
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      Bisa digabung dengan keterangan teks di bawah
                    </span>
                  </label>
                ) : (
                  <div
                    className="subcard"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <img
                        src={scanPreview}
                        alt="Preview makanan"
                        style={{ width: 54, height: 54, borderRadius: 10, objectFit: 'cover' }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '0.83rem',
                            fontWeight: 700,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {scanImage?.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--forest-primary)' }}>
                          Siap dianalisa
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      style={{ padding: 7, borderRadius: 9 }}
                      onClick={resetScannerImage}
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Deskripsi Makanan / Porsi</label>
                <textarea
                  className="textarea"
                  placeholder="Contoh: Nasi putih 1 centong, dada ayam bakar, tempe 2 potong, sayur asem..."
                  value={scanDesc}
                  onChange={(e) => setScanDesc(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-forest"
                style={{ width: '100%', padding: '13px 18px' }}
                disabled={scanLoading}
              >
                {scanLoading ? (
                  <>
                    <span className="spinner" />
                    <span>Menghitung Estimasi Nutrisi...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={17} />
                    <span>Analisa Nutrisi Sekarang</span>
                  </>
                )}
              </button>
            </form>

            {scanError && (
              <div className="alert-error" style={{ marginTop: 14 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{scanError}</span>
              </div>
            )}

            {scanResult && (
              <div
                className="tabular-nums"
                style={{
                  marginTop: 16,
                  padding: 16,
                  borderRadius: 16,
                  background: '#F0FDF4',
                  border: '1px solid #BBF7D0',
                }}
              >
                <span className="badge badge-approved" style={{ marginBottom: 8 }}>
                  Hasil Estimasi Nutrisi
                </span>
                <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {scanResult.foodName}
                </h4>

                <div className="grid-2" style={{ gap: 8, marginTop: 10, marginBottom: 10 }}>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 12, border: '1px solid #DCFCE7' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Protein</div>
                    <strong style={{ fontSize: '1.05rem', color: '#166534' }}>{scanResult.protein} g</strong>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 12, border: '1px solid #DCFCE7' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Kalori</div>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--text-main)' }}>{scanResult.calories} kkal</strong>
                  </div>
                  {scanResult.carbs !== undefined && (
                    <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 12, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Karbohidrat</div>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--text-main)' }}>{scanResult.carbs} g</strong>
                    </div>
                  )}
                  {scanResult.fat !== undefined && (
                    <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 12, border: '1px solid #DCFCE7' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Lemak</div>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--text-main)' }}>{scanResult.fat} g</strong>
                    </div>
                  )}
                </div>

                {scanResult.notes && (
                  <p style={{ fontSize: '0.81rem', color: '#334155', lineHeight: 1.5, marginBottom: 12 }}>
                    {scanResult.notes}
                  </p>
                )}

                <button
                  type="button"
                  className="btn btn-charcoal"
                  style={{ width: '100%' }}
                  onClick={handleSaveScanToLog}
                  disabled={savingScan}
                >
                  <CheckCircle2 size={16} />
                  <span>{savingScan ? 'Menyimpan...' : 'Simpan ke Log Hari Ini'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: PROFIL TUBUH & PILIHAN PROGRAM */}
      {showProfileModal && (
        <div className="modal-backdrop" onClick={() => setShowProfileModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Profil Tubuh & Program</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Target kalori & protein dihitung otomatis sesuai data tubuhmu.
                </p>
              </div>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowProfileModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group" style={{ marginBottom: 10 }}>
                  <label className="form-label">Berat Badan (kg)</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="1"
                    max="250"
                    step="any"
                    required
                    value={profileForm.weight}
                    onChange={(e) => setProfileForm({ ...profileForm, weight: e.target.value })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 10 }}>
                  <label className="form-label">Tinggi Badan (cm)</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="51"
                    max="240"
                    step="any"
                    required
                    value={profileForm.height}
                    onChange={(e) => setProfileForm({ ...profileForm, height: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 12 }}>
                <label className="form-label">Jenis Kelamin</label>
                <select
                  className="select"
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                >
                  <option value="male">Laki-laki</option>
                  <option value="female">Perempuan</option>
                </select>
              </div>

              {liveBmiInfo && (
                <div
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: 14,
                    padding: '11px 13px',
                    marginBottom: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <span
                        className="tabular-nums"
                        style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)' }}
                      >
                        BMI {liveBmiInfo.bmi}
                      </span>
                      <span
                        style={{
                          padding: '2px 9px',
                          borderRadius: 999,
                          fontSize: '0.71rem',
                          fontWeight: 700,
                          background: liveBmiInfo.pillBg,
                          color: liveBmiInfo.pillColor,
                        }}
                      >
                        {liveBmiInfo.status}
                      </span>
                    </div>

                    {profileForm.program !== liveBmiInfo.programValue && (
                      <button
                        type="button"
                        onClick={() =>
                          setProfileForm({ ...profileForm, program: liveBmiInfo.programValue })
                        }
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: '1px solid #BBF7D0',
                          background: '#ECFDF5',
                          color: '#166534',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Pilih Otomatis
                      </button>
                    )}
                  </div>

                  <p style={{ fontSize: '0.78rem', color: 'var(--text-body)', lineHeight: 1.45 }}>
                    Rekomendasi: <strong style={{ color: '#166534' }}>{liveBmiInfo.programLabel}</strong> —{' '}
                    {liveBmiInfo.reason}
                  </p>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 12 }}>
                <label className="form-label">Pilih Fokus Program</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {PROGRAM_OPTIONS.map((opt) => {
                    const active = profileForm.program === opt.value;
                    const isRecommended = liveBmiInfo?.programValue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`program-option-card ${active ? 'active' : ''}`}
                        style={{ padding: '11px 14px' }}
                        onClick={() => setProfileForm({ ...profileForm, program: opt.value })}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: '0.88rem' }}>{opt.title}</strong>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {isRecommended && (
                              <span
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                  fontSize: '0.69rem',
                                  fontWeight: 700,
                                  background: active ? 'rgba(255, 255, 255, 0.2)' : '#ECFDF5',
                                  color: active ? '#FFFFFF' : '#065F46',
                                }}
                              >
                                Direkomendasikan
                              </span>
                            )}
                            {active && <Check size={15} />}
                          </div>
                        </div>
                        <div
                          style={{
                            fontSize: '0.76rem',
                            marginTop: 2,
                            color: active ? 'rgba(255,255,255,0.85)' : 'var(--text-muted)',
                          }}
                        >
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profileMsg && (
                <div className="alert-success" style={{ marginBottom: 12 }}>
                  <CheckCircle2 size={16} />
                  <span>{profileMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-forest"
                style={{ width: '100%', padding: '13px 18px' }}
                disabled={savingProfile}
              >
                {savingProfile ? 'Menyimpan...' : 'Simpan & Hitung Target Otomatis'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CATAT MAKANAN MANUAL */}
      {showManualModal && (
        <div className="modal-backdrop" onClick={() => setShowManualModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>Input Cepat Makanan Manual</h3>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowManualModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleManualSubmit}>
              <div className="form-group">
                <label className="form-label">Nama Makanan & Porsi *</label>
                <input
                  className="input"
                  required
                  placeholder="Contoh: Dada Ayam + Nasi Putih + Telur Rebus"
                  value={manualForm.foodName}
                  onChange={(e) => setManualForm({ ...manualForm, foodName: e.target.value })}
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Protein (gram) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="35"
                    value={manualForm.protein}
                    onChange={(e) => setManualForm({ ...manualForm, protein: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Kalori (kkal) *</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    required
                    placeholder="480"
                    value={manualForm.calories}
                    onChange={(e) => setManualForm({ ...manualForm, calories: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Karbohidrat (g — Opsional)</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    placeholder="45"
                    value={manualForm.carbs}
                    onChange={(e) => setManualForm({ ...manualForm, carbs: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lemak (g — Opsional)</label>
                  <input
                    type="number"
                    className="input tabular-nums"
                    min="0"
                    step="any"
                    placeholder="12"
                    value={manualForm.fat}
                    onChange={(e) => setManualForm({ ...manualForm, fat: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-forest" style={{ width: '100%', marginTop: 4 }}>
                <Plus size={16} /> Simpan ke Riwayat Hari Ini
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: INFO STREAK HARIAN */}
      {showStreakModal && (
        <div className="modal-backdrop" onClick={() => setShowStreakModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div className="modal-handle" />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setShowStreakModal(false)}
                style={{ background: '#F1F5F9', border: 'none' }}
              >
                <X size={17} />
              </button>
            </div>

            <div style={{ margin: '4px auto 12px' }}>
              <TakarMascot size={76} variant="mint-halo" />
            </div>

            <div className="tabular-nums" style={{ fontSize: '2.6rem', fontWeight: 800, color: '#EA580C', lineHeight: 1 }}>
              {streakDays}
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: 4, marginBottom: 16 }}>
              Hari Streak Konsisten
            </div>

            <div className="subcard" style={{ marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 10 }}>
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day, idx) => {
                  const active = idx < Math.min(7, streakDays);
                  return (
                    <div key={day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{day}</span>
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: active ? '#166534' : '#E2E8F0',
                          color: active ? '#FFFFFF' : '#94A3B8',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={14} />
                      </span>
                    </div>
                  );
                })}
              </div>
              <p style={{ fontSize: '0.79rem', color: 'var(--text-muted)' }}>
                Catat minimal 1 makanan setiap hari untuk menjaga api streak tetap menyala!
              </p>
            </div>

            <button
              type="button"
              className="btn btn-forest"
              style={{ width: '100%' }}
              onClick={() => setShowStreakModal(false)}
            >
              Lanjutkan Konsistensi
            </button>
          </div>
        </div>
      )}

      {/* Floating TAKA AI Coach Widget */}
      <TakaCoachWidget
        user={user}
        totalProtein={totalProtein}
        totalCalories={totalCalories}
        onOpenScanner={() => setShowScannerModal(true)}
        onSaveSuggestedMeal={saveMealRecord}
      />
    </div>
  );
}
