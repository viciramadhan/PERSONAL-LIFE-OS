# LIFORA — Panduan Build Android & Rilis Google Play Store

Dokumen ini menjelaskan langkah teknis lengkap untuk membangun **APK Debug** (pengujian perangkat langsung) dan **Android App Bundle (`.aab`)** bertanda tangan rilis untuk unggahan Google Play Console.

---

## Prasyarat Lingkungan Build
- **Node.js 22 LTS** (atau 20 LTS) + `npm`
- **JDK 21** (OpenJDK 21 / Temurin 21)
- **Android Studio / Android SDK** dengan:
  - Android SDK Platform **36** (Android 16)
  - Android SDK Build-Tools **36.0.0**
  - Android SDK Command-line Tools

---

## Langkah 1 — Konfigurasi Firebase Console (Wajib Sebelum Uji Login Android)
1. Buka Firebase Console proyek **`rapid-glazing-plvvl`**.
2. **Authentication → Sign-in method**:
   - Pastikan **Email/Password** diaktifkan (*Enable*).
   - Pastikan **Google** diaktifkan (*Enable*).
3. **Authentication → Settings → Authorized domains**:
   - Pastikan domain backend HTTPS produksi Anda dan `localhost` terdaftar.
4. **Project Settings → Your apps → Add Android app** (jika menggunakan native Google Sign-In / FCM di masa mendatang):
   - Android package name: `com.lifora.app`
   - Daftarkan SHA-1 & SHA-256 dari keystore debug dan keystore rilis (serta sertifikat *Play App Signing* setelah unggahan pertama).
   - Unduh `google-services.json` ke `android/app/google-services.json` (file ini otomatis diabaikan oleh `.gitignore`).

---

## Langkah 2 — Membuat & Mencadangkan Release Keystore Secara Aman
Jalankan perintah berikut **di mesin lokal yang aman** (di luar folder publik, dan **JANGAN PERNAH** commit ke GitHub):

```bash
keytool -genkeypair -v \
  -keystore lifora-release-key.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias lifora-release
```

### Aturan Backup Keystore (KRITIS)
- Simpan salinan `lifora-release-key.jks`, `storePassword`, `keyAlias`, dan `keyPassword` di **minimal 2 tempat offline/terenkripsi terpisah** (misalnya Password Manager perusahaan + drive terenkripsi).
- Aktifkan **Play App Signing** di Google Play Console agar Google menyimpan kunci rilis utama dan Anda tetap dapat melakukan reset upload key bila diperlukan.
- Salin `android/keystore.properties.example` menjadi `android/keystore.properties` lalu isi nilai sebenarnya. File `android/keystore.properties` dan `*.jks` sudah dilindungi oleh `.gitignore`.

---

## Langkah 3 — Build Web Produksi & Sinkronisasi ke Proyek Android
Pastikan `VITE_API_BASE_URL` diarahkan ke server backend **HTTPS produksi** (bukan `localhost` atau server dev):

```bash
export VITE_API_BASE_URL="https://<DOMAIN_BACKEND_HTTPS_ANDA>"
npm install
npm run lint
npm run test:audit
npm run cap:sync
```

Perintah `npm run cap:sync` menjalankan `vite build` lalu `npx cap sync android` untuk menyalin aset produksi ke `android/app/src/main/assets/public`.

---

## Langkah 4 — Build Debug APK & Signed Release AAB

### 1. Debug APK (Untuk Pengujian Instalasi Langsung di Android)
```bash
cd android
./gradlew assembleDebug
```
- **Lokasi output APK Debug:** `android/app/build/outputs/apk/debug/app-debug.apk`
- Instal via USB/ADB: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`

### 2. Signed Release Android App Bundle (`.aab` untuk Google Play Console)
Pastikan `android/keystore.properties` sudah terisi (atau env var `LIFORA_KEYSTORE_PATH`, `LIFORA_KEYSTORE_PASSWORD`, `LIFORA_KEY_ALIAS`, `LIFORA_KEY_PASSWORD` sudah disetel):

```bash
cd android
./gradlew bundleRelease
```
- **Lokasi output Release AAB:** `android/app/build/outputs/bundle/release/app-release.aab`
- Verifikasi tanda tangan AAB:
  ```bash
  jarsigner -verify -verbose -certs android/app/build/outputs/bundle/release/app-release.aab
  ```

---

## Langkah 5 — Otomatisasi Build via GitHub Actions
Workflow `.github/workflows/android-release.yml` telah disiapkan. Tambahkan Secrets berikut di GitHub Repository Settings → Secrets and variables → Actions:
- `VITE_API_BASE_URL` (contoh: `https://lifora.example.com`)
- `LIFORA_KEYSTORE_BASE64` (hasil `base64 -w0 lifora-release-key.jks`)
- `LIFORA_KEYSTORE_PASSWORD`
- `LIFORA_KEY_ALIAS`
- `LIFORA_KEY_PASSWORD`

---

## Langkah 6 — Daftar Pekerjaan Manual di Google Play Console
1. Buat aplikasi baru di Google Play Console (`LIFORA — Life Balance & Planner`, Package ID `com.lifora.app`).
2. Unggah **App Icon** (`docs/google-play/assets/play-store-icon-512x512.png`), **Feature Graphic** (`docs/google-play/assets/feature-graphic-1024x500.png`), dan 4–6 screenshot nyata dari perangkat Android.
3. Isi **Short Description** dan **Long Description** dari `docs/google-play/STORE_LISTING.md`.
4. Isi **App Content**:
   - **Privacy Policy URL:** `https://<DOMAIN_PRODUKSI_ANDA>/privacy`
   - **Data Safety:** salin jawaban akurat dari `docs/google-play/DATA_SAFETY.md` beserta URL penghapusan akun `https://<DOMAIN_PRODUKSI_ANDA>/account-deletion`.
   - **App Access:** masukkan kredensial akun demo reviewer sesuai `docs/google-play/REVIEWER_GUIDE.md`.
   - **Ads:** pilih *No, my app does not contain ads*.
   - **Content Rating (IARC)** & **Target Audience (18+)**.
5. Unggah `app-release.aab` ke jalur **Internal Testing** terlebih dahulu, uji seluruh skenario `AND-01` s.d. `AND-10` di perangkat Android fisik, lalu lanjutkan ke **Closed Testing** / **Production**.
