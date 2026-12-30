# Panduan Pasang — Catatan Kas Sungai Melayu Selatan

Aplikasi terdiri dari dua bagian: **backend** (Google Apps Script, 6 berkas) dan **frontend** (halaman web di GitHub Pages, isi ZIP ini). Waktu pengerjaan sekitar 25 menit di laptop.

## A. Backend (Google Apps Script)

1. Masuk ke akun Google yang akan menjadi pemilik data. Buka https://script.google.com/home/projects/create.
2. Ganti nama proyek menjadi **Kas Sungai Melayu Selatan Backend**.
3. Klik ikon roda gigi **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor**.
4. Tempel enam berkas yang dikirim terpisah di chat:
   - `appsscript.json` → buka berkas yang sudah ada, ganti seluruh isinya.
   - `Config.gs` → ubah nama `Kode.gs` bawaan menjadi `Config`, ganti isinya.
   - `Core.gs`, `Logika.gs`, `Impor.gs`, `Sistem.gs` → tombol **+** → **Skrip**, beri nama persis (tanpa `.gs`), tempel isinya.
   - Tiap berkas: Ctrl+A, Ctrl+V, Ctrl+S.
5. Buka `Sistem.gs`, pilih fungsi **setupAppEnvironment** → **Jalankan**. Izinkan akses (Lanjutan → Buka … (tidak aman) → Izinkan). Fungsi ini hanya perlu sekali dan aman diulang.
6. Di **Log eksekusi**, **catat PIN admin 6 digit** (hanya tampil sekali). Username: `admin`.
7. **Deploy → Deployment baru → Aplikasi web**: *Jalankan sebagai* **Saya**, *Yang memiliki akses* **Siapa saja** → Deploy → salin URL berakhiran `/exec`.
8. Tes: tempel `URL/exec` di browser; harus tampil `{"ok":true…`.

## B. Frontend (GitHub Pages)

> **Folder yang di-`git init` adalah folder `kas-sungai-melayu-selatan`** (yang berisi `index.html`, `css`, `js`). Bukan folder di atasnya.

1. Ekstrak ZIP. Buka `js/config.js` dengan Notepad, ganti `GANTI_DENGAN_ID_DEPLOYMENT/exec` dengan URL `/exec` lengkap dari langkah A7. Simpan.
2. Buat akun di github.com, pasang Git (git-scm.com), lalu sekali saja:
   ```
   git config --global user.name "Nama Anda"
   git config --global user.email "email@akun-github"
   ```
3. Di github.com/new buat repository **kas-sungai-melayu-selatan**, **Public**, jangan centang README.
4. Buka folder `kas-sungai-melayu-selatan` di File Explorer → klik kolom alamat → ketik `powershell` → Enter. Pastikan `dir` menampilkan `index.html`, `css`, `js`. Lalu satu per satu:
   ```
   git init
   git add .
   git commit -m "Kas Sungai Melayu Selatan v1.0.0"
   git branch -M main
   git remote add origin https://github.com/USERNAME/kas-sungai-melayu-selatan.git
   git push -u origin main
   ```
   Bila diminta password, buat *Personal Access Token* (centang **repo**) di github.com/settings/tokens dan tempel sebagai password (layar tidak menampilkan apa pun, itu normal).
5. Di repository: **Settings → Pages** → *Deploy from a branch* → **main** / **(root)** → Save. Centang **Enforce HTTPS**. Tunggu 1–2 menit; alamat: `https://USERNAME.github.io/kas-sungai-melayu-selatan/`.

## C. Setelan awal

1. Buka alamat situs → masuk `admin` + PIN dari log.
2. Klik avatar → **Ganti PIN** (PIN 6 digit pilihan Anda).
3. **Kelola Pengguna** → **Pengaturan Laporan**: isi nama kelompok, alamat, nama & jabatan penandatangan.
4. **Kelola Pengguna → Tambah Pengguna**: buat akun **KU Kelompok** dan **Pengurus Masjid** (hanya melihat). PIN otomatis tampil sekali — sampaikan langsung.
5. Coba **Input Transaksi** (Pemasukan / Pengeluaran, nominal, tanggal, keterangan, foto bukti opsional), lalu cek di **Laporan Harian**.

| Peran | Akses |
|---|---|
| Pengurus | Semua, termasuk pengguna, ubah/hapus transaksi, Log |
| KU Kelompok | Input transaksi + bukti, lihat daftar & laporan; tidak bisa hapus/kelola pengguna |
| Pengurus Masjid | Hanya melihat dashboard, transaksi, laporan (PDF/Excel) |

## D. Impor data dari spreadsheet lain (khusus Pengurus)

Menu **Impor Data** menambahkan catatan lama (mis. buku kas di Google Sheets atau Excel) ke aplikasi.

1. **Google Sheets:** tempel tautan/ID spreadsheet lalu klik **Baca**. Spreadsheet harus bisa dibuka oleh akun Google pemilik aplikasi (cukup akses *Lihat*). Isi tidak pernah diubah.
2. **Excel / berkas lain:** simpan sebagai **CSV** (Excel: *Simpan Sebagai → CSV*), lalu pilih tab **Berkas CSV**.
3. Judul kolom dikenali otomatis (Tanggal, Keterangan/Uraian, Masuk, Keluar, atau Nominal + Jenis). Periksa pemetaan; ubah lewat pilihan bila salah.
4. Lihat ringkasan **Akan ditambahkan / Sudah ada / Tidak valid**, lalu klik **Impor**. Mengulang impor yang sama tidak membuat data ganda. Baris tidak valid (tanggal rusak, nominal kosong) dilewati dan dilaporkan.
5. Maksimal 5.000 baris sekali impor; pecah per tahun bila lebih. Hasil tercatat di menu **Log**.

## D2. Rekap Sambung (menu baru)
Menu **Rekap Sambung** mencatat setoran infaq jamaah per tanggal, lalu menampilkan rekap per bulan: Infaq, 5% dari IR (otomatis), Jatah (otomatis), 12 kolom pembagian (diisi manual per jamaah), dan Total per jamaah.
1. **Pengurus & KU** klik **Kelola Jamaah**: ketik nama jamaah lalu **Tambah**. Nama inilah yang nanti dipilih di setoran.
2. **Pengurus & KU** klik **Input Setoran**: pilih tanggal, pilih nama jamaah dari daftar, isi Infaq (Rp), lalu **Simpan**. Satu setoran = satu baris; jamaah yang sama boleh setor beberapa kali.
3. Di tabel, tombol pensil pada baris jamaah membuka **Pembagian**: isi nominal tiap pos (kosong dianggap 0), lalu **Simpan**.
4. **Pengurus** klik **Atur Kolom** untuk mengganti nama pos pembagian, menyembunyikan, atau menambah pos baru. Tidak ada persen.
5. Total Infaq bulan itu **otomatis menjadi satu transaksi Pemasukan di Kas** ("Infaq Sambung ...", tanggal akhir bulan). Jangan ubah transaksi itu manual; akan ditimpa otomatis.
6. Pengurus Masjid hanya bisa melihat. Tombol **Unduh Excel** menyimpan tabel (CSV).
Pembagian ke pos **tidak** membuat transaksi Pengeluaran.
Saat memperbarui: tempel `Config.gs`, `Logika.gs`, dan `Rekap.gs` (versi baru), lalu Deploy → Kelola deployment → pensil → Versi baru. Tab baru (RekapJamaah, RekapSetoran) terbuat otomatis, tidak perlu setup ulang.

## E. Pasang di HP (tanpa Play Store)

Buka alamat situs di HP:
- **Android (Chrome):** tombol **Pasang aplikasi di HP** di halaman masuk, atau menu ⋮ → **Instal aplikasi**.
- **iPhone (Safari):** tombol **Bagikan** → **Tambahkan ke Layar Utama**.

Ikon *Kas SMS* muncul di layar HP dan terbuka layar penuh. Setelah dibuka sekali, tampilan aplikasi langsung muncul bahkan tanpa sinyal; data tetap diambil dari server saat online. Versi baru terpasang otomatis: tutup lalu buka lagi aplikasi.

## F. Keamanan & perawatan

- **Jangan bagikan spreadsheet database** dan jangan menambah editor proyek Apps Script sembarangan (editor bisa melihat Script Properties).
- Semua rahasia (kunci sesi, hash PIN) tersimpan di Script Properties, bukan di kode/Sheets/frontend. Lupa PIN admin: jalankan **resetAksesAdmin** di editor, lihat log.
- Keluarkan semua pengguna sekaligus: jalankan **rotasiSecretSesi**.
- Setelah mengedit data langsung di Google Sheets: jalankan **bersihkanCache** agar tampilan segar.
- Pemicu 5 menit (`pemicuHangat`) memanaskan cache; terpasang otomatis oleh setup. Log menumpuk? Jalankan **arsipkanLog**.
- Ubah kode backend → **Deploy → Kelola deployment → pensil → Versi baru → Deploy** (URL tetap).
- Ubah frontend → `git add .` → `git commit -m "ubah"` → `git push`; tekan Ctrl+Shift+R.
- **Memperbarui dari versi sebelumnya:** (1) di Apps Script ganti isi berkas yang berubah dan tambahkan `Impor.gs`, lalu **Deploy → Kelola deployment → pensil → Versi baru → Deploy**; (2) di folder repo Anda hapus `index.html`, `css/`, `js/` lama, salin isi ZIP baru, **kembalikan isi `js/config.js` Anda** (URL `/exec`), lalu `git add .` / `git commit` / `git push`.
- Folder `sumber/` berisi kode terbaca (tidak diperkecil). Aplikasi yang berjalan memakai `js/app.min.js` dan `css/style.min.css`.

## G. Masalah umum

| Gejala | Solusi |
|---|---|
| "Konfigurasi belum lengkap" | `js/config.js` masih contoh; isi URL `/exec`, push ulang |
| 404 di GitHub Pages | Folder salah di-`git init`; repo harus menampilkan `index.html` di root. Ulangi dari folder `kas-sungai-melayu-selatan` dengan `git push -u origin main --force` |
| Tombol Impor/Pasang tidak muncul | Muat ulang keras (Ctrl+Shift+R); di HP tutup aplikasi lalu buka lagi agar versi baru terpakai |
| "Server sibuk" | Otomatis diulang; tunggu beberapa detik |
| Diblokir 5× salah PIN | Tunggu 15 menit atau Pengurus reset PIN |
| Laporan PDF | Tombol **Unduh PDF** → pilih *Simpan sebagai PDF* di dialog cetak |
