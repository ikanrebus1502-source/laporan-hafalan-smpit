# Panduan Deploy Penuh: Google Apps Script (Database + Drive) → GitHub → Vercel

Aplikasi ini berjalan **100% tanpa Supabase** — cukup **Next.js di Vercel** + **Google Apps Script** (Google Sheets untuk database 6 tabel + Google Drive untuk gambar `lh3.googleusercontent.com` & dokumen).

---

## Langkah 1 — Deploy Backend Google Apps Script (3 Menit)
1. Buka [https://script.google.com](https://script.google.com) → klik **Proyek Baru** (beri nama `SMPIT Amal Insani - Tahfidz API`).
2. Salin seluruh isi [Code.gs](./Code.gs) ke editor Apps Script → simpan (`Cmd+S` / `Ctrl+S`).
3. Buka **Project Settings** (ikon gerigi) → **Script Properties** → tambahkan:
   - `GAS_API_SECRET` = string acak rahasia (contoh: `aij-tahfidz-secret-2026-aman`).
4. Kembali ke **Editor**, pilih fungsi `setupAll` di toolbar atas → klik **Run** (izinkan akses Google Sheets & Google Drive saat diminta).
   - Otomatis membuat **Google Spreadsheet** `DB-Laporan-Hafalan-SMPIT-Amal-Insani` (6 sheet lengkap + akun Admin awal `username: admin`, `password: admin123`).
   - Otomatis membuat **Folder Google Drive** `SMPIT-Amal-Insani-Hafalan/Gambar/...` & `Dokumen/...`.
5. Klik **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(tetap aman karena setiap request wajib membawa `GAS_API_SECRET` dari server Vercel)*
6. Salin **Web app URL** (`https://script.google.com/macros/s/.../exec`).

---

## Langkah 2 — Push ke GitHub & Deploy ke Vercel (2 Menit)
1. Push folder proyek ini ke repository GitHub Anda:
   ```bash
   git add .
   git commit -m "feat: aplikasi laporan hafalan SMPIT Amal Insani (Apps Script + Vercel)"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<NAMA-REPO>.git
   git push -u origin main
   ```
2. Buka [https://vercel.com/new](https://vercel.com/new) → **Import** repository GitHub tersebut.
3. Di bagian **Environment Variables** Vercel, cukup tambahkan **3 variabel** ini:
   - `GAS_WEBAPP_URL` = *(Web app URL dari Langkah 1)*
   - `GAS_API_SECRET` = *(harus sama dengan Script Properties di Langkah 1)*
   - `PARENT_SESSION_SECRET` = *(string acak bebas minimal 32 karakter)*
4. Klik **Deploy** → selesai!

---

## Login Awal Setelah Live di Vercel
- **Admin:** Username `admin`, Password `admin123` *(segera ganti lewat menu Pengaturan → Ganti Password!)*
- **Guru Tahfidz:** Dibuat oleh Admin di menu **Guru Tahfidz** (pakai **Username + Password**, tanpa email).
- **Orang Tua / Wali:** Masuk pakai **NIS + PIN 6 digit** (PIN dibuat otomatis saat Admin tambah/impor siswa).
