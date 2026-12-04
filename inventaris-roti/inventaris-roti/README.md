# 🍞 Sistem Inventaris Roti

Aplikasi web sederhana untuk mengelola stok roti (nama, harga, kategori) dengan
Google Sheets sebagai database. Dibangun dengan Google Apps Script.

```
inventaris-roti/
├── src/
│   ├── Code.gs          # backend (baca/tulis Google Sheet)
│   ├── Index.html       # tampilan
│   └── appsscript.json  # konfigurasi project
├── .clasp.json.example  # salin menjadi .clasp.json
├── package.json
└── README.md
```

> **Catatan:** aplikasi ini harus dijalankan lewat URL deployment Apps Script.
> GitHub Pages tidak bisa menjalankannya karena `google.script.run` hanya ada di Apps Script.
> GitHub dipakai untuk menyimpan kode dan versi, lalu kode di-push ke Apps Script dengan `clasp`.

## Setup

### 1. Siapkan Google Sheet
Buat Google Sheet baru, lalu salin ID dari URL-nya:
`https://docs.google.com/spreadsheets/d/<ID>/edit`

Tab `Stok Roti` dan header (`Nama Roti`, `Harga Roti`, `Kategori`) dibuat otomatis.

### 2. Install clasp dan login
```bash
npm install
npx clasp login
```
Aktifkan Apps Script API di https://script.google.com/home/usersettings

### 3. Buat project Apps Script
```bash
npx clasp create --type standalone --title "Inventaris Roti" --rootDir src
```
Perintah ini membuat `.clasp.json` (sudah di-ignore oleh git).
Jika project sudah ada, salin `.clasp.json.example` menjadi `.clasp.json` dan isi `scriptId`.

### 4. Push kode
```bash
npx clasp push
npx clasp open
```

### 5. Isi ID spreadsheet
Di editor Apps Script: **Project Settings → Script properties → Add script property**
- Property: `SPREADSHEET_ID`
- Value: ID spreadsheet dari langkah 1

### 6. Beri izin dan deploy
1. Pilih fungsi `setup` lalu klik **Run** dan setujui izin akses.
2. **Deploy → New deployment → Web app**
3. Execute as: *Me*. Who has access: sesuai kebutuhan.
4. Buka URL web app yang diberikan.

## Update kode
Setelah mengubah kode:
```bash
npx clasp push
```
Lalu buat versi deployment baru (**Deploy → Manage deployments → Edit → New version**)
agar perubahan muncul di URL yang sama.

## Keamanan
- ID spreadsheet disimpan di Script Properties, bukan di repo.
- `.clasp.json` dan `.clasprc.json` (kredensial login) ada di `.gitignore`. Jangan di-commit.
- Atur akses web app dengan hati-hati: siapa pun yang punya akses bisa mengubah stok.

## Kustomisasi
- Nama tab dan header: bagian atas `src/Code.gs` (`SHEET_NAME`, `HEADERS`)
- Pilihan kategori: `<select id="bread-category">` di `src/Index.html`
