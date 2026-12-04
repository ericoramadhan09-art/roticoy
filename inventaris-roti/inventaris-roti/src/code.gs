/**
 * ====== PENGATURAN ======
 *
 * ID spreadsheet TIDAK ditulis di kode supaya aman di GitHub.
 * Simpan di: Apps Script > Project Settings > Script properties
 *   Property: SPREADSHEET_ID
 *   Value   : ID dari URL sheet https://docs.google.com/spreadsheets/d/<ID_ADA_DI_SINI>/edit
 *
 * Jika property ini kosong, script memakai spreadsheet tempat script ini
 * dibuat (Extensions > Apps Script dari dalam Google Sheet).
 */
const SPREADSHEET_ID = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || '';

// Nama tab yang dipakai. Jika belum ada, akan dibuat otomatis.
// Kosongkan ('') untuk memakai tab pertama.
const SHEET_NAME = 'Stok Roti';

// Header baris 1 (harus sama persis dengan yang dipakai di Index.html)
const HEADERS = ['Nama Roti', 'Harga Roti', 'Kategori'];

/** Jalankan fungsi ini sekali dari editor untuk memberi izin & menyiapkan sheet. */
function setup() {
  const sheet = getInventorySheet_();
  Logger.log('Terhubung ke: "' + sheet.getParent().getName() + '" / tab "' + sheet.getName() + '"');
  Logger.log('URL: ' + sheet.getParent().getUrl());
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Sistem Inventaris Roti')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getBreadStock() {
  const sheet = getInventorySheet_();
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values[0].map(function (header) {
    return String(header).trim();
  });
  const columns = getInventoryColumns_(headers);

  return values.slice(1).reduce(function (rows, row, index) {
    if (columns.name >= row.length || !row[columns.name]) return rows;
    rows.push({
      row: index + 2,
      name: row[columns.name],
      price: row[columns.price],
      category: row[columns.category]
    });
    return rows;
  }, []);
}

function saveBread(payload) {
  if (!payload || !payload.data) throw new Error('Data roti tidak lengkap.');

  const name = String(payload.data['Nama Roti'] || '').trim();
  const price = Number(payload.data['Harga Roti']);
  const category = String(payload.data.Kategori || '').trim();
  if (!name || !Number.isFinite(price) || price < 1 || !category) {
    throw new Error('Nama, harga, dan kategori roti wajib diisi dengan benar.');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getInventorySheet_();
    const lastColumn = sheet.getLastColumn();
    const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0]
      .map(function (header) { return String(header).trim(); });
    const columns = getInventoryColumns_(headers);

    // Tulis satu baris utuh sekaligus (lebih cepat dari 3x setValue)
    const rowValues = new Array(lastColumn).fill('');
    rowValues[columns.name] = name;
    rowValues[columns.price] = price;
    rowValues[columns.category] = category;

    if (payload.action === 'update') {
      const row = Number(payload.row);
      if (!Number.isInteger(row) || row < 2 || row > sheet.getLastRow()) {
        throw new Error('Baris stok yang akan diedit tidak valid.');
      }
      // Hanya timpa 3 kolom milik aplikasi, kolom lain di sheet tidak disentuh
      sheet.getRange(row, columns.name + 1).setValue(name);
      sheet.getRange(row, columns.price + 1).setValue(price);
      sheet.getRange(row, columns.category + 1).setValue(category);
      return { success: true, row: row };
    }

    const newRow = Math.max(sheet.getLastRow() + 1, 2);
    sheet.getRange(newRow, 1, 1, lastColumn).setValues([rowValues]);
    return { success: true, row: newRow };
  } finally {
    lock.releaseLock();
  }
}

function deleteBread(rowNumber) {
  const row = Number(rowNumber);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getInventorySheet_();
    if (!Number.isInteger(row) || row < 2 || row > sheet.getLastRow()) {
      throw new Error('Baris stok yang akan dihapus tidak valid.');
    }
    sheet.deleteRow(row);
    return { success: true };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Helper ---------- */

function getSpreadsheet_() {
  const spreadsheet = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Spreadsheet tidak ditemukan. Isi SPREADSHEET_ID di Code.gs, ' +
      'atau buat script ini lewat Extensions > Apps Script dari Google Sheet.');
  }
  return spreadsheet;
}

function getInventorySheet_() {
  const spreadsheet = getSpreadsheet_();
  let sheet = SHEET_NAME ? spreadsheet.getSheetByName(SHEET_NAME) : spreadsheet.getSheets()[0];

  // Buat tab otomatis jika belum ada
  if (!sheet && SHEET_NAME) sheet = spreadsheet.insertSheet(SHEET_NAME);
  if (!sheet) throw new Error('Tab spreadsheet tidak ditemukan.');

  // Sheet kosong -> isi header otomatis
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getInventoryColumns_(headers) {
  const name = headers.indexOf(HEADERS[0]);
  const price = headers.indexOf(HEADERS[1]);
  const category = headers.indexOf(HEADERS[2]);
  if (name < 0 || price < 0 || category < 0) {
    throw new Error('Header baris 1 wajib: ' + HEADERS.join(', ') + '.');
  }
  return { name: name, price: price, category: category };
}
