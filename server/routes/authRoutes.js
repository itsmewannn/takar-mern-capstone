const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const calculateTargets = (weight, height, gender, program) => {
  // Rumus estimasi BMR Mifflin-St Jeor (asumsi usia rata-rata 22 thn & aktivitas sedang)
  const bmr =
    gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * 22 + 5
      : 10 * weight + 6.25 * height - 5 * 22 - 161;
  let tdee = Math.round(bmr * 1.45);

  if (program === 'Cutting') tdee -= 400;
  else if (program === 'Bulking') tdee += 350;

  const targetProtein = Math.round(weight * 2); // 2g protein per kg BB
  return { targetCalories: Math.max(1400, tdee), targetProtein };
};

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar || '',
  role: user.role,
  weight: user.weight,
  height: user.height,
  gender: user.gender,
  program: user.program,
  targetCalories: user.targetCalories,
  targetProtein: user.targetProtein,
  currentStreak: user.currentStreak,
  notifications: user.notifications,
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan password wajib diisi.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || '',
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    res.json({
      token: generateToken(user._id),
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// PUT /api/auth/profile — Update Nama Lengkap, Avatar, Info Dasar & Profil Nutrisi (Semua Role)
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, phone, avatar, weight, height, gender, program } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: 'Nama lengkap tidak boleh kosong.' });
      }
      user.name = trimmedName;
    }

    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }

    if (avatar !== undefined) {
      user.avatar = avatar ? String(avatar).trim() : '';
    }

    const hasBodyMetrics =
      weight !== undefined ||
      height !== undefined ||
      gender !== undefined ||
      program !== undefined;

    if (weight !== undefined && weight !== '') user.weight = Number(weight);
    if (height !== undefined && height !== '') user.height = Number(height);
    if (gender) user.gender = gender;
    if (program) user.program = program;

    if (hasBodyMetrics) {
      const { targetCalories, targetProtein } = calculateTargets(
        user.weight,
        user.height,
        user.gender,
        user.program
      );
      user.targetCalories = targetCalories;
      user.targetProtein = targetProtein;
    }

    await user.save();

    // Sinkronkan juga nama profil praktik jika role yang login adalah dokter
    if (user.role === 'doctor' && name !== undefined) {
      await Doctor.updateOne({ userId: user._id }, { $set: { fullName: user.name } });
    }

    res.json(formatUserResponse(user));
  } catch (error) {
    next(error);
  }
});

// PUT /api/auth/change-password — Ganti Password dengan Verifikasi bcrypt (Semua Role)
router.put('/change-password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Password lama dan password baru wajib diisi.',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: 'Password baru minimal harus terdiri dari 6 karakter.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(String(currentPassword), user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: 'Password lama yang Anda masukkan salah.',
      });
    }

    const isSamePassword = await bcrypt.compare(String(newPassword), user.password);
    if (isSamePassword) {
      return res.status(400).json({
        message: 'Password baru harus berbeda dengan password lama.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(String(newPassword), salt);
    await user.save();

    res.json({ message: 'Password akun Anda berhasil diperbarui.' });
  } catch (error) {
    next(error);
  }
});

// PUT /api/auth/notifications/read
router.put('/notifications/read', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.notifications.forEach((n) => (n.isRead = true));
    await user.save();
    res.json({ notifications: user.notifications });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
