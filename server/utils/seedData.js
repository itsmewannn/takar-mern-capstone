const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

const ensureSampleCertificate = () => {
  const uploadsDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const samplePdfPath = path.join(uploadsDir, 'sample-str-verified.pdf');
  if (!fs.existsSync(samplePdfPath)) {
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 138 >> stream
BT
/F1 18 Tf
72 700 Td
(TAKAR HEALTH - DOKUMEN VERIFIKASI STR / SIP RESMI) Tj
/F1 12 Tf
0 -32 Td
(Tenaga Kesehatan Terverifikasi oleh Admin TAKAR Health) Tj
ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000431 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
501
%%EOF`;
    fs.writeFileSync(samplePdfPath, minimalPdf, 'utf8');
  }
  return '/uploads/sample-str-verified.pdf';
};

const seedInitialData = async () => {
  try {
    const sampleCertPath = ensureSampleCertificate();

    const adminExists = await User.findOne({ email: 'admin@takar.id' });
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const adminPassword = await bcrypt.hash('admin123', salt);
      await User.create({
        name: 'Admin TAKAR',
        email: 'admin@takar.id',
        password: adminPassword,
        phone: '081200000001',
        role: 'admin',
      });
      console.log('Seeded Admin account: admin@takar.id / admin123');
    }

    const demoUserExists = await User.findOne({ email: 'user@takar.id' });
    if (!demoUserExists) {
      const salt = await bcrypt.genSalt(10);
      const userPassword = await bcrypt.hash('user123', salt);
      await User.create({
        name: 'Budi Santoso',
        email: 'user@takar.id',
        password: userPassword,
        phone: '081200000099',
        role: 'user',
        weight: 68,
        height: 172,
        gender: 'male',
        program: 'Rekomposisi',
        targetCalories: 2350,
        targetProtein: 136,
        currentStreak: 3,
      });
      console.log('Seeded Demo User account: user@takar.id / user123');
    }

    const doctorCount = await Doctor.countDocuments();
    if (doctorCount === 0) {
      const salt = await bcrypt.genSalt(10);
      const docPassword = await bcrypt.hash('dokter123', salt);

      const docUser1 = await User.create({
        name: 'dr. Sinta Larasati, Sp.GK',
        email: 'dr.sinta@takar.id',
        password: docPassword,
        phone: '081200000002',
        role: 'doctor',
      });

      const docUser2 = await User.create({
        name: 'Raka Pratama, S.Gz',
        email: 'raka.gizi@takar.id',
        password: docPassword,
        phone: '081200000003',
        role: 'doctor',
      });

      await Doctor.insertMany([
        {
          userId: docUser1._id,
          fullName: 'dr. Sinta Larasati, Sp.GK',
          specialization: 'Dokter Spesialis Gizi Klinik (Cutting & Metabolisme)',
          experience: '7 Tahun',
          fees: 120000,
          timings: '09:00 - 17:00 WIB',
          strNumber: 'STR-GK-31740922018841',
          institution: 'RSUPN Dr. Cipto Mangunkusumo (RSCM) Jakarta',
          certificateDoc: sampleCertPath,
          status: 'approved',
        },
        {
          userId: docUser2._id,
          fullName: 'Raka Pratama, S.Gz',
          specialization: 'Ahli Gizi Olahraga (Bulking & Rekomposisi)',
          experience: '5 Tahun',
          fees: 85000,
          timings: '13:00 - 20:00 WIB',
          strNumber: 'STR-GZ-32730521009412',
          institution: 'Klinik Sport & Performance Nutrition Bandung',
          certificateDoc: sampleCertPath,
          status: 'approved',
        },
      ]);
      console.log('Seeded 2 Approved Nutritionists (dr.sinta@takar.id / dokter123)');
    } else {
      // Backfill dokumen lama bila belum memiliki field verifikasi STR
      await Doctor.updateOne(
        { fullName: /Sinta Larasati/i, $or: [{ strNumber: { $exists: false } }, { strNumber: '' }] },
        {
          $set: {
            strNumber: 'STR-GK-31740922018841',
            institution: 'RSUPN Dr. Cipto Mangunkusumo (RSCM) Jakarta',
            certificateDoc: sampleCertPath,
          },
        }
      );
      await Doctor.updateOne(
        { fullName: /Raka Pratama/i, $or: [{ strNumber: { $exists: false } }, { strNumber: '' }] },
        {
          $set: {
            strNumber: 'STR-GZ-32730521009412',
            institution: 'Klinik Sport & Performance Nutrition Bandung',
            certificateDoc: sampleCertPath,
          },
        }
      );
      await Doctor.updateMany(
        { $or: [{ certificateDoc: { $exists: false } }, { certificateDoc: '' }] },
        {
          $set: {
            strNumber: 'STR-VERIFIKASI-LAMA',
            institution: 'Mitra Klinik TAKAR Health',
            certificateDoc: sampleCertPath,
          },
        }
      );
    }
  } catch (error) {
    console.error('Seeder warning:', error.message);
  }
};

module.exports = seedInitialData;
