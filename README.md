# Nuxito Haki — Bot Update & Jadwal Anime + Film Indonesia

Bot Discord otomatis untuk mengirim kabar update episode anime terbaru, jadwal tayang anime harian (WIB), serta update & jadwal rilis film/series di Indonesia.

## Fitur Utama

1. **Anime (`#🌸・anime-talk`)**
   - **Notifikasi Otomatis**: Mengecek setiap 10 menit dan mengirim embed jika ada episode anime baru yang rilis (lengkap dengan jam WIB & info platform resmi seperti Bstation, Muse Indonesia, Crunchyroll, Netflix).
   - **Jadwal Harian Otomatis**: Setiap hari jam `07:00 WIB` mengirim daftar jadwal anime yang tayang hari itu.
   - **Slash Commands**:
     - `/jadwal-anime [hari]` — Cek jadwal anime Hari Ini, Besok, atau Lusa (WIB).
     - `/update-anime` — Cek episode anime yang baru rilis dalam 6 jam terakhir.

2. **Film & Series (`#🎬・movies-and-series`)**
   - **Notifikasi Otomatis**: Mengecek rilis film & series terbaru di region Indonesia (`ID`) setiap 6 jam.
   - **Jadwal Harian Otomatis**: Setiap hari jam `09:00 WIB` mengirim daftar film *Sedang Tayang (ID)*, *Segera Tayang (ID)*, dan *Series Tayang Hari Ini*.
   - **Slash Commands**:
     - `/jadwal-film` — Cek jadwal bioskop Indonesia & series tayang hari ini.
     - `/update-film` — Cek film & series terbaru yang rilis / trending di Indonesia.

3. **Penilaian Role Seni (Admin Only)**
   - **4 Tingkatan Role Seni**: `Pemula Seni`, `Lanjutan Seni`, `Hard Seni`, dan `Profesional Seni`.
   - **Slash Commands (khusus Admin / Manage Roles)**:
     - `/setup-role-seni` — Membuat 4 role seni otomatis di server jika belum ada.
     - `/nilai-seni` — Admin menilai karya member dan menentukan apakah pantas mendapat salah satu dari 4 role seni, ditolak (`Belum Pantas / Ditolak`), atau dicabut (`Cabut Role Seni`), lengkap dengan catatan & lampiran karya.

## Cara Setup

1. **Buat Bot di Discord Developer Portal**
   - Buka https://discord.com/developers/applications -> **New Application**.
   - Masuk ke menu **Bot** -> klik **Reset Token** -> salin token ke `DISCORD_TOKEN`.
   - Masuk ke menu **OAuth2 -> URL Generator**:
     - Scopes: `bot`, `applications.commands`
     - Bot Permissions: `Send Messages`, `Embed Links`, `View Channels`, `Manage Roles`
   - Buka URL invite tersebut dan masukkan bot ke server **Nuxito Haki**.

2. **Ambil TMDB API Key (Gratis)**
   - Daftar di https://www.themoviedb.org/ -> **Settings -> API** -> salin **API Key (v3 auth)** ke `TMDB_API_KEY`.

3. **Isi `.env`**
   - Salin `.env.example` menjadi `.env`:
     ```powershell
     Copy-Item .env.example .env
     ```
   - Aktifkan **Developer Mode** di Discord (*User Settings -> Advanced -> Developer Mode*).
   - Klik kanan server -> **Copy Server ID** -> isi `DISCORD_GUILD_ID`.
   - Klik kanan channel `#anime-talk` -> **Copy Channel ID** -> isi `ANIME_CHANNEL_ID`.
   - Klik kanan channel `#movies-and-series` -> **Copy Channel ID** -> isi `MOVIE_CHANNEL_ID`.

4. **Daftarkan Slash Commands & Jalankan Bot**
   ```powershell
   npm run deploy
   npm start
   ```

## Hosting 24/7 (Supaya Bot Selalu Aktif Tanpa Laptop)

Bot ini sudah dilengkapi **HTTP Health Check** (`/health` pada `PORT` default `3000`), **auto-register slash commands** saat startup, dan `Dockerfile` + `render.yaml` + `ecosystem.config.cjs`, sehingga siap di-deploy ke cloud 24/7:

### Opsi 1: Koyeb / Railway (Paling Praktis, Tanpa Sleep)
1. Upload folder project ini ke **GitHub repository** (pastikan `.env` tidak ikut ter-upload karena sudah ada di `.gitignore`).
2. Buat project baru di **Koyeb** (ada free tier) atau **Railway**, lalu pilih repo GitHub tersebut.
3. Masukkan semua variable dari `.env.example` ke menu **Environment Variables** di dashboard.
4. Deploy — bot langsung aktif 24/7 dan slash command otomatis terdaftar saat bot nyala.

### Opsi 2: Render (Gratis + UptimeRobot)
1. Upload project ke GitHub, lalu di **Render** pilih **New -> Blueprint** (otomatis membaca `render.yaml`) atau **Web Service** (`Build: npm ci --omit=dev`, `Start: npm start`).
2. Isi semua Environment Variables di dashboard Render.
3. Karena Render Free Web Service akan *sleep* jika tidak ada traffic selama 15 menit, buat monitor gratis di **UptimeRobot** (https://uptimerobot.com) untuk ping `https://<nama-app-kamu>.onrender.com/health` setiap **5 menit**.

### Opsi 3: VPS (Ubuntu / Debian dengan PM2)
```bash
npm ci --omit=dev
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```
