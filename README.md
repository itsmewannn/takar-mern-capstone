# TAKAR — Asisten Nutrisi & Konsultasi Ahli Gizi (MERN Capstone)

Aplikasi Full-Stack **MERN (MongoDB, Express.js, React.js, Node.js)** untuk proyek Capstone Healthcare (*Book a Doctor App* terintegrasi dengan **TAKAR Nutrition Tracker**).

## Fitur Utama
1. **Autentikasi & Role-Based Access Control (JWT + bcrypt):**
   - Role `user` (Pasien), `doctor` (Ahli Gizi / Dokter), dan `admin`.
2. **TAKAR Nutrition Tracker (Dashboard User):**
   - Pengaturan Profil Tubuh (Berat Badan, Tinggi Badan, Gender, Program: *Cutting / Bulking / Rekomposisi*) dengan kalkulasi otomatis target kalori & protein harian.
   - Pencatatan makanan harian (*Meals CRUD*) + Progress Bar Kalori & Protein.
   - Lencana **Streak Api Dinamis**.
3. **Booking Konsultasi Ahli Gizi (Fitur Wajib Capstone):**
   - Jelajahi daftar Ahli Gizi yang telah disetujui (`approved`).
   - Booking jadwal konsultasi lengkap dengan **Upload Dokumen Pendukung** (hasil lab/foto progres) via `multer`.
   - Notifikasi in-app real-time saat pengajuan disetujui/ditolak.
4. **Apply as Ahli Gizi & Panel Admin/Dokter:**
   - User dapat mengajukan diri sebagai Ahli Gizi (*Apply as Doctor*).
   - **Admin Panel:** Menyetujui (*Approve*) atau menolak (*Reject*) pendaftaran Ahli Gizi baru.
   - **Doctor Panel:** Melihat daftar pasien yang booking, membuka dokumen pasien, dan klik *Approve / Reject*.

---

## Cara Menjalankan di Laptop (Lokal)

### 1. Isi Password MongoDB Atlas
Buka file `server/.env`, lalu ganti `<GANTI_PASSWORD_LO>` dengan password database MongoDB Atlas kamu:
```env
PORT=5000
MONGO_URI=mongodb+srv://wanscnd_db_user:<GANTI_PASSWORD_LO>@cluster0.btkmrex.mongodb.net/takar_capstone?retryWrites=true&w=majority
JWT_SECRET=takar_capstone_secret_key_2026
```

### 2. Jalankan Backend (`server`)
Buka Terminal 1 di VS Code:
```bash
cd server
npm install
npm run dev
```
Pastikan muncul pesan:
`MongoDB Connected` dan `Server running on port 5000`.
*(Saat pertama kali jalan, sistem otomatis membuat akun demo Admin & 2 Ahli Gizi siap pakai).*

### 3. Jalankan Frontend (`client`)
Buka Terminal 2 di VS Code:
```bash
cd client
npm install
npm run dev
```
Buka link `http://localhost:5173` di browser!

---

## Akun Demo Otomatis (Seeder)
- **Admin:** `admin@takar.id` / `admin123`
- **Ahli Gizi (Doctor):** `dr.sinta@takar.id` / `dokter123`
- **User Baru:** Langsung klik tab **Daftar** di halaman login.
