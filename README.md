# Aplikasi Laporan Hafalan Al-Qur'an — SMPIT Amal Insani Jepara

Aplikasi Web/PWA untuk memantau progres hafalan Al-Qur'an, absensi, ketekunan setor, nilai bacaan (Kelancaran, Tajwid, Makhroj), dan e-Sertifikat tahfidz siswa **SMPIT Amal Insani Jepara**.

## Tech Stack
- **Next.js 15 (App Router, Server Actions, Route Handlers) + TypeScript**
- **Tailwind CSS v4 + Lucide React**
- **Supabase** (PostgreSQL + RLS, Auth Email/Password, Storage `school-assets` & `certificates`)
- **@react-pdf/renderer** (e-Sertifikat A4 Landscape & Laporan Rekap PDF)
- **xlsx** (Impor massal siswa & Ekspor Rekap Excel/CSV)
- **Zod** (Validasi form client & server)

## Cara Menjalankan Lokal
1. Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase serta `PARENT_SESSION_SECRET` (minimal 32 karakter acak).
2. Jalankan migrasi SQL pada Supabase SQL Editor dari file `supabase/migrations/001_initial_schema.sql`.
3. Buat akun Admin pertama di Supabase Authentication → Users, lalu masukkan barisnya ke tabel `public.users` dengan `role = 'admin'` dan `is_active = true`.
4. Jalankan server pengembangan:
   ```bash
   npm install
   npm run dev
   ```
5. Buka `http://localhost:3000`.
