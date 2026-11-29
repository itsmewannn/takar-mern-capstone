const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

// Handler pembuatan booking konsultasi offline baru + invoice simulasi pembayaran
const handleCreateBooking = async (req, res, next) => {
  try {
    const { doctorId, date, time, notes, paymentMethod } = req.body;
    if (!doctorId || !date || !time) {
      return res.status(400).json({ message: 'Dokter, tanggal, dan jam kunjungan wajib diisi.' });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || doctor.status !== 'approved') {
      return res.status(404).json({ message: 'Ahli Gizi tidak ditemukan atau belum aktif.' });
    }

    const documentPath = req.file ? `/uploads/${req.file.filename}` : '';

    const appointment = await Appointment.create({
      userId: req.user._id,
      doctorId: doctor._id,
      doctorName: doctor.fullName,
      institution: doctor.institution || '',
      doctorSchedule: doctor.timings || '',
      userName: req.user.name,
      date,
      time,
      notes: notes || '',
      document: documentPath,
      status: 'pending',
      amount: Number(doctor.fees) || 0,
      paymentMethod: paymentMethod ? String(paymentMethod).trim() : 'QRIS',
      paymentStatus: 'unpaid',
    });

    // Kirim notifikasi ke Ahli Gizi
    const doctorUser = await User.findById(doctor.userId);
    if (doctorUser) {
      doctorUser.notifications.unshift({
        message: `Jadwal kunjungan offline baru dari ${req.user.name} pada ${date} (${time} WIB).`,
        type: 'appointment-new',
      });
      await doctorUser.save();
    }

    res.status(201).json({
      message: 'Jadwal kunjungan konsultasi berhasil dibuat. Silakan selesaikan pembayaran.',
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/appointments & POST /api/appointments/book
router.post('/', protect, upload.single('document'), handleCreateBooking);
router.post('/book', protect, upload.single('document'), handleCreateBooking);

// PATCH /api/appointments/:id/pay — Simulasi pelunasan pembayaran oleh User
router.patch('/:id/pay', protect, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'institution timings specialization'
    );
    if (!appointment) {
      return res.status(404).json({ message: 'Data tagihan konsultasi tidak ditemukan.' });
    }

    if (
      String(appointment.userId) !== String(req.user._id) &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Kamu tidak memiliki akses ke tagihan ini.' });
    }

    if (req.body.paymentMethod) {
      appointment.paymentMethod = String(req.body.paymentMethod).trim();
    }

    appointment.paymentStatus = 'paid';
    appointment.paidAt = new Date();
    await appointment.save();

    const doctor = await Doctor.findById(appointment.doctorId?._id || appointment.doctorId);
    if (doctor) {
      const doctorUser = await User.findById(doctor.userId);
      if (doctorUser) {
        doctorUser.notifications.unshift({
          message: `Pembayaran konsultasi pasien ${appointment.userName} (${appointment.date}) telah LUNAS via ${appointment.paymentMethod}.`,
          type: 'appointment-paid',
        });
        await doctorUser.save();
      }
    }

    res.json({
      message: 'Pembayaran berhasil dikonfirmasi (Lunas)!',
      appointment,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/appointments/user — Riwayat konsultasi offline milik user
router.get('/user', protect, async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ userId: req.user._id })
      .populate('doctorId', 'institution timings specialization strNumber')
      .sort({ createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    next(error);
  }
});

// GET /api/appointments/doctor — Daftar pasien yang booking ke dokter yang login
router.get('/doctor', protect, authorizeRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const doctorProfile = await Doctor.findOne({ userId: req.user._id });
    if (!doctorProfile) {
      return res.json([]);
    }
    const appointments = await Appointment.find({ doctorId: doctorProfile._id })
      .populate('userId', 'name email phone gender weight height program')
      .sort({ createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    next(error);
  }
});

// GET /api/appointments/doctor/patient-history/:patientId — Rekam medis / riwayat kunjungan pasien bersama dokter ini
router.get(
  '/doctor/patient-history/:patientId',
  protect,
  authorizeRoles('doctor', 'admin'),
  async (req, res, next) => {
    try {
      const { patientId } = req.params;
      let query = { userId: patientId };

      if (req.user.role === 'doctor') {
        const doctorProfile = await Doctor.findOne({ userId: req.user._id });
        if (!doctorProfile) {
          return res.json({ patient: null, history: [] });
        }
        query.doctorId = doctorProfile._id;
      }

      const [patient, history] = await Promise.all([
        User.findById(patientId).select('name email phone gender weight height program'),
        Appointment.find(query).sort({ createdAt: -1 }),
      ]);

      res.json({
        patient,
        history,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Handler update status (approved | rejected | completed + diagnosa & resep gizi)
const handleDoctorUpdateAppointment = async (req, res, next) => {
  try {
    const { status, diagnosis, nutritionPlan } = req.body;
    const nextStatus = status || 'completed';

    if (!['approved', 'rejected', 'completed'].includes(nextStatus)) {
      return res.status(400).json({ message: 'Status konsultasi tidak valid.' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Data konsultasi tidak ditemukan.' });
    }

    if (nextStatus === 'completed') {
      if (!diagnosis || !String(diagnosis).trim() || !nutritionPlan || !String(nutritionPlan).trim()) {
        return res.status(400).json({
          message:
            'Diagnosa evaluasi gizi dan rekomendasi menu (resep gizi) wajib diisi sebelum menyelesaikan sesi.',
        });
      }
      appointment.diagnosis = String(diagnosis).trim();
      appointment.nutritionPlan = String(nutritionPlan).trim();
      appointment.completedAt = new Date();
    }

    appointment.status = nextStatus;
    await appointment.save();

    // Kirim notifikasi ke pasien
    const patient = await User.findById(appointment.userId);
    if (patient) {
      let notifText = '';
      if (nextStatus === 'approved') {
        notifText = `Jadwal kunjungan offline kamu bersama ${appointment.doctorName} (${appointment.date} • ${appointment.time} WIB) telah DISETUJUI.`;
      } else if (nextStatus === 'rejected') {
        notifText = `Maaf, jadwal kunjungan kamu bersama ${appointment.doctorName} (${appointment.date}) belum dapat disetujui.`;
      } else if (nextStatus === 'completed') {
        notifText = `Kunjungan selesai! Hasil diagnosa & resep gizi dari ${appointment.doctorName} sudah tersedia di menu Riwayat.`;
      }

      if (notifText) {
        patient.notifications.unshift({
          message: notifText,
          type: 'appointment-status',
        });
        await patient.save();
      }
    }

    res.json({
      message:
        nextStatus === 'completed'
          ? 'Rekam medis & resep gizi berhasil disimpan. Sesi selesai!'
          : `Status jadwal diperbarui menjadi ${nextStatus}.`,
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

router.patch('/:id/status', protect, authorizeRoles('doctor', 'admin'), handleDoctorUpdateAppointment);
router.patch('/:id/complete', protect, authorizeRoles('doctor', 'admin'), (req, res, next) => {
  req.body.status = 'completed';
  return handleDoctorUpdateAppointment(req, res, next);
});
router.put('/status/:id', protect, authorizeRoles('doctor', 'admin'), handleDoctorUpdateAppointment);

module.exports = router;
