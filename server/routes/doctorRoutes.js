const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

const removeUploadedFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
};

// Handler Admin-Only Onboarding Ahli Gizi Resmi
const handleAdminCreateDoctor = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      if (req.file) removeUploadedFile(req.file.path);
      return res.status(403).json({
        message: 'Akses ditolak. Hanya Admin TAKAR yang dapat mendaftarkan akun Ahli Gizi resmi.',
      });
    }

    const {
      name,
      fullName,
      email,
      password,
      phone,
      strNumber,
      institution,
      specialization,
      experience,
      fee,
      fees,
      schedule,
      timings,
    } = req.body;

    const doctorName = String(name || fullName || '').trim();
    const doctorEmail = String(email || '').toLowerCase().trim();
    const rawPassword = String(password || '');
    const doctorStr = String(strNumber || '').trim();
    const doctorInst = String(institution || '').trim();
    const doctorSpec = String(specialization || '').trim();
    const doctorExp = String(experience || '').trim();
    const doctorSchedule = String(schedule || timings || '').trim();
    const rawFee = fee !== undefined && fee !== '' ? fee : fees;

    if (
      !doctorName ||
      !doctorEmail ||
      !rawPassword ||
      !doctorStr ||
      !doctorInst ||
      !doctorSpec ||
      !doctorExp ||
      rawFee === undefined ||
      rawFee === '' ||
      !doctorSchedule
    ) {
      if (req.file) removeUploadedFile(req.file.path);
      return res.status(400).json({
        message:
          'Seluruh data akun (nama, email, password) dan kredensial praktik (Nomor STR, institusi, spesialisasi, pengalaman, biaya, jadwal) wajib diisi.',
      });
    }

    if (rawPassword.length < 6) {
      if (req.file) removeUploadedFile(req.file.path);
      return res.status(400).json({
        message: 'Password awal akun Ahli Gizi minimal 6 karakter.',
      });
    }

    const existingUser = await User.findOne({ email: doctorEmail });
    if (existingUser) {
      if (req.file) removeUploadedFile(req.file.path);
      return res.status(400).json({
        message: 'Email tersebut sudah terdaftar di sistem TAKAR. Gunakan alamat email lain.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(rawPassword, salt);

    const doctorUser = await User.create({
      name: doctorName,
      email: doctorEmail,
      password: hashedPassword,
      phone: phone ? String(phone).trim() : '',
      role: 'doctor',
      notifications: [
        {
          message:
            'Selamat bergabung! Akun resmi Ahli Gizi TAKAR Anda telah diaktifkan oleh Admin.',
          type: 'doctor-onboarded',
        },
      ],
    });

    const certificateDoc = req.file ? `/uploads/${req.file.filename}` : '';

    let doctor;
    try {
      doctor = await Doctor.create({
        userId: doctorUser._id,
        fullName: doctorName,
        strNumber: doctorStr,
        institution: doctorInst,
        specialization: doctorSpec,
        experience: doctorExp,
        fees: Number(rawFee),
        timings: doctorSchedule,
        certificateDoc,
        status: 'approved',
      });
    } catch (createErr) {
      await User.findByIdAndDelete(doctorUser._id);
      throw createErr;
    }

    const populatedDoctor = await Doctor.findById(doctor._id).populate('userId', 'email phone role');

    res.status(201).json({
      message: `Akun & profil resmi ${doctor.fullName} berhasil ditambahkan dan langsung aktif.`,
      doctor: populatedDoctor,
    });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.path);
    next(error);
  }
};

// POST /api/doctors/admin-create — Khusus Admin: Tambah Akun & Profil Ahli Gizi Resmi
router.post(
  '/admin-create',
  protect,
  authorizeRoles('admin'),
  upload.single('certificate'),
  handleAdminCreateDoctor
);

// Kunci endpoint lama /apply khusus Admin (mencegah registrasi mandiri dari luar)
router.post(
  '/apply',
  protect,
  authorizeRoles('admin'),
  upload.single('certificate'),
  handleAdminCreateDoctor
);

// GET /api/doctors/approved — Daftar Ahli Gizi aktif yang sudah diverifikasi
router.get('/approved', protect, async (req, res, next) => {
  try {
    const doctors = await Doctor.find({ status: 'approved' }).sort({ createdAt: -1 });
    res.json(doctors);
  } catch (error) {
    next(error);
  }
});

// GET /api/doctors/all — Khusus Admin: semua Ahli Gizi + statistik user
router.get('/all', protect, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .populate('userId', 'email phone role')
      .sort({ createdAt: -1 });
    const usersCount = await User.countDocuments();
    res.json({ doctors, usersCount });
  } catch (error) {
    next(error);
  }
});

// PUT /api/doctors/status/:id — Khusus Admin: Aktifkan (approved) / Nonaktifkan (rejected)
router.put('/status/:id', protect, authorizeRoles('admin'), async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Hanya Admin yang dapat mengubah status Ahli Gizi.' });
    }

    const { status } = req.body; // 'approved' | 'rejected'
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid.' });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Data Ahli Gizi tidak ditemukan.' });
    }

    doctor.status = status;
    await doctor.save({ validateModifiedOnly: true });

    const linkedUser = await User.findById(doctor.userId);
    if (linkedUser && linkedUser.role !== 'admin') {
      linkedUser.role = status === 'approved' ? 'doctor' : 'user';
      linkedUser.notifications.unshift({
        message:
          status === 'approved'
            ? 'Profil praktik Ahli Gizi TAKAR Anda telah diaktifkan kembali oleh Admin.'
            : 'Profil praktik Ahli Gizi TAKAR Anda saat ini dinonaktifkan oleh Admin.',
        type: 'doctor-status',
      });
      await linkedUser.save();
    }

    res.json({ message: `Status Ahli Gizi diperbarui menjadi ${status}.`, doctor });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/doctors/:id — Khusus Admin: Hapus profil & akun Ahli Gizi
router.delete('/:id', protect, authorizeRoles('admin'), async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Hanya Admin yang dapat menghapus data Ahli Gizi.' });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Data Ahli Gizi tidak ditemukan.' });
    }

    // Hapus berkas dokumen upload jika bukan sampel bawaan seeder
    if (doctor.certificateDoc && !doctor.certificateDoc.includes('sample-str-verified.pdf')) {
      const fullCertPath = path.join(__dirname, '..', doctor.certificateDoc);
      removeUploadedFile(fullCertPath);
    }

    await Doctor.findByIdAndDelete(doctor._id);

    // Hapus akun login dokter terkait (kecuali akun admin)
    const linkedUser = await User.findById(doctor.userId);
    if (linkedUser && linkedUser.role !== 'admin') {
      await User.findByIdAndDelete(linkedUser._id);
    }

    res.json({ message: `Data Ahli Gizi ${doctor.fullName} berhasil dihapus.` });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
