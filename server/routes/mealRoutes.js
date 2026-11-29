const express = require('express');
const fs = require('fs');
const Meal = require('../models/Meal');
const CustomFood = require('../models/CustomFood');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

const ALLOWED_FOOD_CATEGORIES = [
  'Karbohidrat',
  'Lauk/Protein',
  'Sayur',
  'Buah/Snack',
  'Minuman',
];

const getTodayStr = () => new Date().toISOString().split('T')[0];

const cleanupUploadedFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
};

const computeMealMacros = (m) => {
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
  return { calories, protein, carbs, fat };
};

const summarizeMeals = (meals) => {
  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;

  meals.forEach((m) => {
    const macros = computeMealMacros(m);
    totalCalories += macros.calories;
    totalProtein += macros.protein;
    totalCarbs += macros.carbs;
    totalFat += macros.fat;
  });

  return {
    totalCalories: Math.round(totalCalories),
    totalProtein: Math.round(totalProtein * 10) / 10,
    totalCarbs: Math.round(totalCarbs * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
  };
};

// GET /api/meals/today
router.get('/today', protect, async (req, res, next) => {
  try {
    const today = getTodayStr();
    const meals = await Meal.find({ userId: req.user._id, date: today }).sort({ createdAt: -1 });
    const totals = summarizeMeals(meals);

    res.json({ meals, ...totals, date: today });
  } catch (error) {
    next(error);
  }
});

// GET /api/meals/custom — Daftar custom menu milik user yang sedang login
router.get('/custom', protect, async (req, res, next) => {
  try {
    const customFoods = await CustomFood.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(customFoods);
  } catch (error) {
    next(error);
  }
});

// POST /api/meals/custom — Tambah custom menu baru milik user ke MongoDB
router.post('/custom', protect, async (req, res, next) => {
  try {
    const { name, portion, category, calories, protein, carbs, fat } = req.body;

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ message: 'Nama makanan custom wajib diisi.' });
    }

    if (calories === undefined || calories === '' || protein === undefined || protein === '') {
      return res.status(400).json({ message: 'Kalori dan protein wajib diisi.' });
    }

    const selectedCategory = ALLOWED_FOOD_CATEGORIES.includes(category)
      ? category
      : 'Lauk/Protein';

    const numCal = Math.max(0, Math.round(Number(calories) || 0));
    const numProt = Math.max(0, Math.round((Number(protein) || 0) * 10) / 10);
    const numCarbs = Math.max(0, Math.round((Number(carbs) || 0) * 10) / 10);
    const numFat = Math.max(0, Math.round((Number(fat) || 0) * 10) / 10);

    const customFood = await CustomFood.create({
      userId: req.user._id,
      name: cleanName,
      portion: portion ? String(portion).trim() : '1 Porsi',
      category: selectedCategory,
      calories: numCal,
      protein: numProt,
      carbs: numCarbs,
      fat: numFat,
    });

    res.status(201).json(customFood);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/meals/custom/:id — Hapus custom menu milik user
router.delete('/custom/:id', protect, async (req, res, next) => {
  try {
    const deleted = await CustomFood.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Menu custom tidak ditemukan.' });
    }

    res.json({
      message: `Menu custom "${deleted.name}" berhasil dihapus.`,
      deletedId: deleted._id,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/meals/analyze — Analisa nutrisi makanan via Gemini 2.5 Flash (Teks &/atau Foto)
router.post('/analyze', protect, upload.single('foodImage'), async (req, res) => {
  const uploadedPath = req.file ? req.file.path : null;
  try {
    const description = (req.body.description || req.body.prompt || req.body.foodName || '').trim();

    if (!description && !req.file) {
      return res.status(400).json({
        message: 'Masukkan deskripsi makanan atau unggah foto makanan terlebih dahulu untuk dianalisa AI.',
      });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (
      !apiKey ||
      apiKey === 'TEMPEL_GEMINI_API_KEY_LO_DISINI' ||
      apiKey.startsWith('TEMPEL_') ||
      apiKey === 'YOUR_GEMINI_API_KEY'
    ) {
      cleanupUploadedFile(uploadedPath);
      return res.status(503).json({
        message:
          'GEMINI_API_KEY belum dikonfigurasi di server/.env. Silakan tempel API Key Gemini kamu dari Google AI Studio ke variabel GEMINI_API_KEY di server/.env lalu jalankan ulang server.',
      });
    }

    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `Kamu adalah ahli gizi klinis Indonesia untuk aplikasi TAKAR Health.
Tugasmu adalah mengestimasi kandungan nutrisi seporsi makanan (terutama kuliner Indonesia, warteg, jajanan, maupun makanan harian) dari foto makanan dan/atau deskripsi teks pengguna.
Kembalikan HANYA objek JSON murni yang valid tanpa markdown dengan struktur persis berikut:
{
  "foodName": "Nama hidangan singkat dalam Bahasa Indonesia",
  "portion": "1 Porsi (misal: 1 Mangkuk / 1 Potong 100g / 1 Gelas)",
  "category": "Salah satu dari: Karbohidrat | Lauk/Protein | Sayur | Buah/Snack | Minuman",
  "calories": 550,
  "protein": 32,
  "carbs": 58,
  "fat": 16,
  "notes": "Catatan gizi singkat 1-2 kalimat dalam Bahasa Indonesia (evaluasi makro & tips sehat)."
}
Pastikan "calories" (kkal), "protein" (gram), "carbs" (gram), dan "fat" (gram) berupa angka realistis (number, bukan string).`;

    const contents = [];

    if (req.file) {
      const imageBuffer = fs.readFileSync(req.file.path);
      contents.push({
        inlineData: {
          data: imageBuffer.toString('base64'),
          mimeType: req.file.mimetype,
        },
      });
    }

    const userPrompt = description
      ? `Analisa estimasi nutrisi makanan berikut: "${description}". ${
          req.file ? 'Gunakan juga foto terlampir untuk memperkirakan ukuran porsi dan lauknya.' : ''
        }`
      : 'Identifikasi makanan dan ukuran porsi pada foto ini, lalu estimasikan kalori, protein, karbohidrat, dan lemaknya secara akurat.';

    contents.push({ text: userPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    cleanupUploadedFile(uploadedPath);

    const rawText = typeof response.text === 'function' ? response.text() : response.text;
    const cleanedJson = String(rawText || '')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      return res.status(502).json({
        message: 'Respons AI tidak dapat diproses. Coba deskripsikan makanan lebih jelas atau unggah foto lain.',
      });
    }

    const calories = Math.max(0, Math.round(Number(parsed.calories) || 0));
    const protein = Math.max(0, Math.round(Number(parsed.protein) || 0));
    const nonProteinCal = Math.max(0, calories - protein * 4);
    const carbs =
      parsed.carbs !== undefined
        ? Math.max(0, Math.round(Number(parsed.carbs) || 0))
        : Math.round((nonProteinCal * 0.62) / 4);
    const fat =
      parsed.fat !== undefined
        ? Math.max(0, Math.round(Number(parsed.fat) || 0))
        : Math.round((nonProteinCal * 0.38) / 9);

    const parsedCategory = ALLOWED_FOOD_CATEGORIES.includes(parsed.category)
      ? parsed.category
      : 'Lauk/Protein';

    const result = {
      foodName: String(parsed.foodName || description || 'Hidangan Terdeteksi AI').trim(),
      portion: String(parsed.portion || '1 Porsi').trim(),
      category: parsedCategory,
      calories,
      protein,
      carbs,
      fat,
      notes: String(
        parsed.notes || 'Estimasi otomatis berdasarkan porsi standar kuliner Indonesia.'
      ).trim(),
    };

    res.json(result);
  } catch (error) {
    cleanupUploadedFile(uploadedPath);
    console.error('Gemini Analyze Error:', error.message);

    const errMsg = String(error.message || '');
    if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid') || errMsg.includes('400')) {
      return res.status(401).json({
        message: 'GEMINI_API_KEY tidak valid. Pastikan API Key di server/.env benar dan aktif.',
      });
    }
    if (errMsg.includes('429') || errMsg.includes('quota') || errMsg.includes('RESOURCE_EXHAUSTED')) {
      return res.status(429).json({
        message: 'Kuota request Gemini AI sedang penuh. Tunggu beberapa detik lalu coba lagi.',
      });
    }

    res.status(500).json({
      message: error.message || 'Gagal menganalisa makanan dengan TAKAR AI Scanner.',
    });
  }
});

// POST /api/meals — Simpan makanan ke riwayat hari ini
router.post('/', protect, async (req, res, next) => {
  try {
    const { foodName, calories, protein, carbs, fat, portions, category, notes } = req.body;
    if (!foodName || calories === undefined || protein === undefined) {
      return res.status(400).json({ message: 'Nama makanan, kalori, dan protein wajib diisi.' });
    }

    const today = getTodayStr();
    const existingToday = await Meal.countDocuments({ userId: req.user._id, date: today });

    const hasCarbs = carbs !== undefined && carbs !== null && carbs !== '';
    const hasFat = fat !== undefined && fat !== null && fat !== '';

    const meal = await Meal.create({
      userId: req.user._id,
      foodName: String(foodName).trim(),
      calories: Math.max(0, Math.round(Number(calories) || 0)),
      protein: Math.max(0, Math.round((Number(protein) || 0) * 10) / 10),
      carbs: hasCarbs ? Math.max(0, Math.round((Number(carbs) || 0) * 10) / 10) : null,
      fat: hasFat ? Math.max(0, Math.round((Number(fat) || 0) * 10) / 10) : null,
      portions: Math.max(0.25, Number(portions) || 1),
      category: category ? String(category).trim() : '',
      notes: notes ? String(notes).trim() : '',
      date: today,
    });

    // Jika ini catatan pertama hari ini, naikkan streak user
    if (existingToday === 0) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { currentStreak: 1 } });
    }

    res.status(201).json(meal);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/meals/:id — Hapus riwayat makanan harian & kembalikan total terbaru
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const meal = await Meal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!meal) {
      return res.status(404).json({ message: 'Catatan makanan tidak ditemukan.' });
    }

    const today = getTodayStr();
    const remainingMeals = await Meal.find({ userId: req.user._id, date: today }).sort({
      createdAt: -1,
    });
    const totals = summarizeMeals(remainingMeals);

    res.json({
      message: 'Catatan makanan berhasil dihapus.',
      deletedId: meal._id,
      meals: remainingMeals,
      ...totals,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
