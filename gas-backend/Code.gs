/**
 * ============================================================================
 * Google Apps Script Full Backend — Laporan Hafalan SMPIT Amal Insani Jepara
 * 1) Database Google Sheets (6 Tabel + LockService + CacheService)
 * 2) Storage Google Drive Otomatis + Direct Link lh3.googleusercontent.com
 * ============================================================================
 *
 * Script Properties (Project Settings -> Script Properties):
 * - GAS_API_SECRET       : String acak rahasia (harus sama dengan Vercel Env)
 * - SPREADSHEET_ID       : (Opsional) Dibuat otomatis oleh setupAll() jika kosong
 * - DRIVE_ROOT_FOLDER_ID : (Opsional) Dibuat otomatis oleh setupAll() jika kosong
 */

var ROOT_FOLDER_NAME = "SMPIT-Amal-Insani-Hafalan";
var SPREADSHEET_NAME = "DB-Laporan-Hafalan-SMPIT-Amal-Insani";

var TABLE_SCHEMAS = {
  schools: [
    "id",
    "name",
    "address",
    "logo_url",
    "logo_file_id",
    "leader_name",
    "signature_url",
    "signature_file_id",
    "coordinator_name",
    "coordinator_signature_url",
    "coordinator_signature_file_id",
    "banner_url",
    "banner_file_id",
    "grading_mode",
    "updated_at",
  ],
  users: [
    "id",
    "name",
    "username",
    "password_hash",
    "role",
    "is_active",
    "avatar_url",
    "avatar_file_id",
    "created_at",
  ],
  groups: ["id", "name", "teacher_id", "academic_year", "created_at"],
  students: [
    "id",
    "nis",
    "pin_hash",
    "full_name",
    "gender",
    "parent_name",
    "group_id",
    "status",
    "photo_url",
    "photo_file_id",
    "created_at",
  ],
  memorization_logs: [
    "id",
    "student_id",
    "teacher_id",
    "log_date",
    "attendance_status",
    "punctuality_status",
    "log_type",
    "juz",
    "surah",
    "ayah_start",
    "ayah_end",
    "target_met",
    "score_fluency",
    "score_tajwid",
    "score_makhroj",
    "notes",
    "created_at",
  ],
  certificates: [
    "id",
    "certificate_number",
    "student_id",
    "title",
    "achievement_type",
    "predicate_or_score",
    "issued_date",
    "status",
    "requested_by",
    "approved_by",
    "pdf_url",
    "pdf_file_id",
    "created_at",
  ],
};

var CATEGORY_PATHS = {
  school_logo: ["Gambar", "Sekolah"],
  school_signature: ["Gambar", "Sekolah"],
  school_coordinator_signature: ["Gambar", "Sekolah"],
  school_banner: ["Gambar", "Sekolah"],
  student_photo: ["Gambar", "Siswa"],
  teacher_avatar: ["Gambar", "Guru"],
  import_students: ["Dokumen", "Impor-Siswa", "MONTH"],
  certificate_pdf: ["Dokumen", "Sertifikat", "YEAR"],
};

var IMAGE_CATEGORIES = {
  school_logo: true,
  school_signature: true,
  school_coordinator_signature: true,
  school_banner: true,
  student_photo: true,
  teacher_avatar: true,
};

var ALLOWED_MIMES = {
  "image/jpeg": { ext: "jpg", maxBytes: 1.5 * 1024 * 1024 },
  "image/png": { ext: "png", maxBytes: 2 * 1024 * 1024 },
  "image/webp": { ext: "webp", maxBytes: 1.5 * 1024 * 1024 },
  "application/pdf": { ext: "pdf", maxBytes: 5 * 1024 * 1024 },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
    ext: "xlsx",
    maxBytes: 5 * 1024 * 1024,
  },
  "application/vnd.ms-excel": { ext: "xls", maxBytes: 5 * 1024 * 1024 },
  "text/csv": { ext: "csv", maxBytes: 5 * 1024 * 1024 },
};

function doGet() {
  return jsonOut({ ok: true });
}

function doPost(e) {
  try {
    var raw =
      e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var body = JSON.parse(raw);

    if (!verifySecret(body.secret)) {
      return jsonOut({
        ok: false,
        message: "Unauthorized: secret tidak valid.",
      });
    }

    var action = String(body.action || "");
    if (action === "uploadFile") return jsonOut(handleUploadFile(body));
    if (action === "deleteFile") return jsonOut(handleDeleteFile(body));
    if (action === "getPrivateFile") return jsonOut(handleGetPrivateFile(body));

    if (action === "db_read") return jsonOut(handleDbRead(body));
    if (action === "db_insert") return jsonOut(handleDbInsert(body));
    if (action === "db_update") return jsonOut(handleDbUpdate(body));
    if (action === "db_delete") return jsonOut(handleDbDelete(body));

    return jsonOut({ ok: false, message: "Action tidak dikenali: " + action });
  } catch (err) {
    return jsonOut({
      ok: false,
      message:
        "Kesalahan server GAS: " +
        (err && err.message ? err.message : String(err)),
    });
  }
}

function verifySecret(incoming) {
  var expected =
    PropertiesService.getScriptProperties().getProperty("GAS_API_SECRET");
  // Fail-closed: wajib set GAS_API_SECRET di Script Properties & Vercel Env
  if (!expected) return false;
  return String(incoming || "") === String(expected);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ============================================================================
// GOOGLE SHEETS DATABASE ENGINE (ULTRA-FAST HOT PATH — ZERO DRIVEAPP OVERHEAD)
// ============================================================================

var MEMO_SS = null;

function getOrCreateSpreadsheet() {
  if (MEMO_SS) return MEMO_SS;

  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty("SPREADSHEET_ID");
  var dbReady = props.getProperty("DB_READY") === "1";

  // FAST PATH (~100ms): Buka langsung Spreadsheet tanpa panggil DriveApp/moveTo/ensureAllSheets!
  if (ssId && dbReady) {
    try {
      MEMO_SS = SpreadsheetApp.openById(ssId);
      return MEMO_SS;
    } catch (_e) {
      // Lanjut fallback inisialisasi jika ID berubah
    }
  }

  // Jika container-bound script dan sudah diinisialisasi sebelumnya
  if (dbReady) {
    try {
      var activeFast = SpreadsheetApp.getActiveSpreadsheet();
      if (activeFast) {
        MEMO_SS = activeFast;
        return MEMO_SS;
      }
    } catch (_e) {}
  }

  // COLD INIT (Hanya berjalan SEKALI seumur hidup saat database pertama kali disiapkan)
  var rootFolder = getOrCreateRootFolder();

  try {
    var boundSs = SpreadsheetApp.getActiveSpreadsheet();
    if (boundSs) {
      if (
        boundSs.getName().indexOf("tanpa judul") !== -1 ||
        boundSs.getName().indexOf("Untitled") !== -1
      ) {
        boundSs.rename(SPREADSHEET_NAME);
      }
      moveSpreadsheetIntoRoot(boundSs.getId(), rootFolder);
      ensureAllSheets(boundSs);
      props.setProperties({
        SPREADSHEET_ID: boundSs.getId(),
        DB_READY: "1",
      });
      MEMO_SS = boundSs;
      return boundSs;
    }
  } catch (_e) {
    // Bukan container-bound script
  }

  if (ssId) {
    try {
      var existingSs = SpreadsheetApp.openById(ssId);
      ensureAllSheets(existingSs);
      props.setProperty("DB_READY", "1");
      MEMO_SS = existingSs;
      return existingSs;
    } catch (_e) {}
  }

  var ss = SpreadsheetApp.create(SPREADSHEET_NAME);
  moveSpreadsheetIntoRoot(ss.getId(), rootFolder);
  ensureAllSheets(ss);
  props.setProperties({
    SPREADSHEET_ID: ss.getId(),
    DB_READY: "1",
  });
  MEMO_SS = ss;
  return ss;
}

function moveSpreadsheetIntoRoot(ssId, rootFolder) {
  try {
    var file = DriveApp.getFileById(ssId);
    file.moveTo(rootFolder);
  } catch (_e) {
    // Abaikan jika sudah berada di folder target
  }
}

function ensureAllSheets(ss) {
  var tableNames = Object.keys(TABLE_SCHEMAS);
  for (var i = 0; i < tableNames.length; i++) {
    var name = tableNames[i];
    var headers = TABLE_SCHEMAS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }

  // Isi 1 baris default schools jika masih kosong
  var schoolSheet = ss.getSheetByName("schools");
  if (schoolSheet && schoolSheet.getLastRow() < 2) {
    schoolSheet.appendRow([
      "school-1",
      "SMPIT Amal Insani Jepara",
      "Jl. KH. Moliki No. 3, Pengkol, Kec. Jepara, Kabupaten Jepara, Jawa Tengah",
      "",
      "",
      "H. Ahmad Sholihin, S.Pd.I",
      "",
      "",
      "Koordinator Tahfidz",
      "",
      "",
      "",
      "",
      "numeric",
      new Date().toISOString(),
    ]);
  }

  // Hapus Sheet1 kosong bawaan jika 6 tabel utama sudah dibuat
  var defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && ss.getSheets().length > 1) {
    try {
      ss.deleteSheet(defaultSheet);
    } catch (_e) {}
  }

  // Isi 1 akun Admin bawaan (username: admin, pass: admin123) jika sheet users masih kosong
  var userSheet = ss.getSheetByName("users");
  if (userSheet && userSheet.getLastRow() < 2) {
    userSheet.appendRow([
      "00000000-0000-4000-8000-000000000001",
      "Admin Tahfidz",
      "admin",
      "plain:admin123",
      "admin",
      true,
      "",
      "",
      new Date().toISOString(),
    ]);
  }
}

function readSheetRows(table) {
  if (!TABLE_SCHEMAS[table]) {
    throw new Error("Tabel tidak valid: " + table);
  }
  var cache = CacheService.getScriptCache();
  var cacheKey = "SHEET_ROWS_" + table;
  var cached = cache.get(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (_e) {
      // Abaikan cache korup
    }
  }

  var ss = getOrCreateSpreadsheet();
  var sheet = ss.getSheetByName(table);
  if (!sheet) {
    ensureAllSheets(ss);
    sheet = ss.getSheetByName(table);
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];

  for (var r = 1; r < values.length; r++) {
    var rowObj = {};
    var empty = true;
    for (var c = 0; c < headers.length; c++) {
      var key = String(headers[c]);
      var val = values[r][c];
      if (val !== "" && val !== null && val !== undefined) empty = false;
      rowObj[key] = normalizeCellOut(key, val);
    }
    if (!empty) rows.push(rowObj);
  }

  var serialized = JSON.stringify(rows);
  if (serialized.length < 95000) {
    cache.put(cacheKey, serialized, 600);
  }
  return rows;
}

function normalizeCellOut(key, val) {
  if (val === "" || val === null || val === undefined) return null;
  if (key === "is_active" || key === "target_met") {
    return val === true || String(val).toLowerCase() === "true";
  }
  if (
    key === "juz" ||
    key === "ayah_start" ||
    key === "ayah_end" ||
    key === "score_fluency" ||
    key === "score_tajwid" ||
    key === "score_makhroj"
  ) {
    var n = Number(val);
    return isNaN(n) ? null : n;
  }
  if (val instanceof Date) {
    if (key === "log_date" || key === "issued_date") {
      return Utilities.formatDate(val, "Asia/Jakarta", "yyyy-MM-dd");
    }
    return val.toISOString();
  }
  return String(val);
}

function invalidateTableCache(table) {
  CacheService.getScriptCache().remove("SHEET_ROWS_" + table);
}

function handleDbRead(body) {
  var tables = body.tables || (body.table ? [body.table] : []);
  var result = {};
  if (!tables.length) return { ok: true, data: result };

  // 1-call batch CacheService lookup untuk semua tabel sekaligus
  var cache = CacheService.getScriptCache();
  var cacheKeys = [];
  for (var k = 0; k < tables.length; k++) {
    cacheKeys.push("SHEET_ROWS_" + String(tables[k]));
  }
  var cachedMap = cache.getAll(cacheKeys) || {};

  for (var i = 0; i < tables.length; i++) {
    var t = String(tables[i]);
    var ck = "SHEET_ROWS_" + t;
    if (cachedMap[ck]) {
      try {
        result[t] = JSON.parse(cachedMap[ck]);
        continue;
      } catch (_e) {}
    }
    result[t] = readSheetRows(t);
  }
  return { ok: true, data: result };
}

function handleDbInsert(body) {
  var table = String(body.table || "");
  var rows = Array.isArray(body.rows) ? body.rows : [body.row];
  var headers = TABLE_SCHEMAS[table];
  if (!headers) return { ok: false, message: "Tabel tidak valid." };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet) {
      ensureAllSheets(ss);
      sheet = ss.getSheetByName(table);
    }

    var valuesToAppend = [];
    for (var i = 0; i < rows.length; i++) {
      var item = rows[i] || {};
      if (!item.id) item.id = Utilities.getUuid();
      if (!item.created_at && headers.indexOf("created_at") !== -1) {
        item.created_at = new Date().toISOString();
      }
      var rowArr = [];
      for (var c = 0; c < headers.length; c++) {
        var h = headers[c];
        var v = item[h];
        rowArr.push(v === null || v === undefined ? "" : v);
      }
      valuesToAppend.push(rowArr);
    }

    if (valuesToAppend.length > 0) {
      var startRow = sheet.getLastRow() + 1;
      sheet
        .getRange(startRow, 1, valuesToAppend.length, headers.length)
        .setValues(valuesToAppend);
    }

    invalidateTableCache(table);
    return { ok: true, inserted: valuesToAppend.length };
  } finally {
    lock.releaseLock();
  }
}

function handleDbUpdate(body) {
  var table = String(body.table || "");
  var id = String(body.id || "");
  var updates = body.updates || {};
  var headers = TABLE_SCHEMAS[table];
  if (!headers || !id) {
    return { ok: false, message: "Parameter update tidak lengkap." };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName(table);
    var lastRow = sheet ? sheet.getLastRow() : 0;
    if (!sheet || lastRow < 2) {
      return { ok: false, message: "Data tidak ditemukan." };
    }

    var lastCol = sheet.getLastColumn();
    var sheetHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var idCol = sheetHeaders.indexOf("id");
    if (idCol === -1) idCol = 0;

    // Hanya baca 1 kolom ID untuk mencari baris target secara instan
    var idValues = sheet.getRange(2, idCol + 1, lastRow - 1, 1).getValues();
    var targetRowIndex = -1;
    for (var i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0]) === id) {
        targetRowIndex = i + 2; // 1-indexed di Sheets (+ header row)
        break;
      }
    }

    if (targetRowIndex === -1) {
      return { ok: false, message: "ID tidak ditemukan." };
    }

    var rowValues = sheet.getRange(targetRowIndex, 1, 1, lastCol).getValues()[0];
    for (var c = 0; c < sheetHeaders.length; c++) {
      var colName = String(sheetHeaders[c]);
      if (updates.hasOwnProperty(colName)) {
        var val = updates[colName];
        rowValues[c] = val === null || val === undefined ? "" : val;
      }
    }
    sheet.getRange(targetRowIndex, 1, 1, lastCol).setValues([rowValues]);

    invalidateTableCache(table);
    return {
      ok: true,
      message: "Berhasil diperbarui.",
    };
  } finally {
    lock.releaseLock();
  }
}

function handleDbDelete(body) {
  var table = String(body.table || "");
  var id = String(body.id || "");
  if (!TABLE_SCHEMAS[table] || !id) {
    return { ok: false, message: "Parameter delete tidak lengkap." };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getOrCreateSpreadsheet();
    var sheet = ss.getSheetByName(table);
    if (!sheet || sheet.getLastRow() < 2) return { ok: true };

    var values = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues();
    for (var r = values.length - 1; r >= 1; r--) {
      if (String(values[r][0]) === id) {
        sheet.deleteRow(r + 1);
      }
    }

    invalidateTableCache(table);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// GOOGLE DRIVE AUTO-FOLDER + LH3.GOOGLEUSERCONTENT ENGINE
// ============================================================================

function getOrCreateFolderByPath(segments) {
  var cache = CacheService.getScriptCache();
  var cacheKey = "FOLDER_" + segments.join("_");
  var cachedId = cache.get(cacheKey);
  if (cachedId) {
    try {
      var existing = DriveApp.getFolderById(cachedId);
      if (!existing.isTrashed()) return existing;
    } catch (_e) {}
  }

  var current = getOrCreateRootFolder();
  for (var i = 0; i < segments.length; i++) {
    var seg = segments[i];
    if (seg === "YEAR") {
      seg = String(new Date().getFullYear());
    } else if (seg === "MONTH") {
      var now = new Date();
      var m = String(now.getMonth() + 1);
      if (m.length < 2) m = "0" + m;
      seg = now.getFullYear() + "-" + m;
    }
    var iter = current.getFoldersByName(seg);
    current = iter.hasNext() ? iter.next() : current.createFolder(seg);
  }

  cache.put(cacheKey, current.getId(), 21600);
  return current;
}

function getOrCreateRootFolder() {
  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty("DRIVE_ROOT_FOLDER_ID");
  if (savedId) {
    try {
      var f = DriveApp.getFolderById(savedId);
      if (!f.isTrashed()) return f;
    } catch (_e) {}
  }

  var iter = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  var folder = iter.hasNext()
    ? iter.next()
    : DriveApp.createFolder(ROOT_FOLDER_NAME);
  props.setProperty("DRIVE_ROOT_FOLDER_ID", folder.getId());
  return folder;
}

function validateMagicBytes(bytes, mimeType) {
  if (!bytes || bytes.length < 4) return false;
  var b0 = bytes[0] & 0xff;
  var b1 = bytes[1] & 0xff;
  var b2 = bytes[2] & 0xff;
  var b3 = bytes[3] & 0xff;

  if (mimeType === "image/jpeg") return b0 === 0xff && b1 === 0xd8 && b2 === 0xff;
  if (mimeType === "image/png")
    return b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47;
  if (mimeType === "image/webp")
    return b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46;
  if (mimeType === "application/pdf")
    return b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46;
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    return b0 === 0x50 && b1 === 0x4b;
  }
  return true;
}

function handleUploadFile(body) {
  var category = String(body.category || "");
  var mimeType = String(body.mimeType || "").toLowerCase();
  var base64Data = String(body.base64Data || "");
  var originalName = String(body.fileName || "file");
  var oldFileId = body.oldFileId ? String(body.oldFileId) : "";

  var pathSegments = CATEGORY_PATHS[category];
  if (!pathSegments) return { ok: false, message: "Kategori upload tidak valid." };
  var mimeRule = ALLOWED_MIMES[mimeType];
  if (!mimeRule) return { ok: false, message: "Tipe file tidak diizinkan." };
  if (!base64Data) return { ok: false, message: "Data file kosong." };

  var bytes = Utilities.base64Decode(base64Data);
  if (bytes.length > mimeRule.maxBytes) {
    return { ok: false, message: "Ukuran file melebihi batas." };
  }
  if (!validateMagicBytes(bytes, mimeType)) {
    return { ok: false, message: "Header file tidak sesuai format." };
  }

  var safeBase = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .substring(0, 40);
  var stamp = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd-HHmmss");
  var finalName = (safeBase || category) + "-" + stamp + "." + mimeRule.ext;

  var folder = getOrCreateFolderByPath(pathSegments);
  var file = folder.createFile(Utilities.newBlob(bytes, mimeType, finalName));
  var fileId = file.getId();

  var isImage = Boolean(IMAGE_CATEGORIES[category]);
  var directUrl;
  if (isImage) {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    var w =
      category === "student_photo" || category === "teacher_avatar"
        ? "w600"
        : "w1000";
    directUrl = "https://lh3.googleusercontent.com/d/" + fileId + "=" + w;
  } else {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    directUrl = "https://drive.google.com/file/d/" + fileId + "/view";
  }

  if (oldFileId) trashFileSafely(oldFileId);

  return {
    ok: true,
    fileId: fileId,
    fileName: finalName,
    url: directUrl,
    sizeBytes: bytes.length,
    isPublicImage: isImage,
  };
}

function handleDeleteFile(body) {
  var fileId = String(body.fileId || "");
  if (!fileId) return { ok: false, message: "fileId wajib diisi." };
  var deleted = trashFileSafely(fileId);
  return { ok: true, deleted: deleted };
}

function handleGetPrivateFile(body) {
  var fileId = String(body.fileId || "");
  if (!fileId) return { ok: false, message: "fileId wajib diisi." };
  var file = DriveApp.getFileById(fileId);
  var blob = file.getBlob();
  return {
    ok: true,
    fileName: file.getName(),
    mimeType: blob.getContentType(),
    base64Data: Utilities.base64Encode(blob.getBytes()),
  };
}

function trashFileSafely(fileId) {
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
    return true;
  } catch (_e) {
    return false;
  }
}

/**
 * Jalankan fungsi ini SEKALI dari editor Apps Script untuk otomatis membuat:
 * 1) Google Spreadsheet database dengan 6 sheet + akun admin awal (admin / admin123)
 * 2) Struktur folder Google Drive SMPIT-Amal-Insani-Hafalan
 */
function setupAll() {
  var ss = getOrCreateSpreadsheet();
  ensureAllSheets(ss);
  getOrCreateFolderByPath(["Gambar", "Sekolah"]);
  getOrCreateFolderByPath(["Gambar", "Siswa"]);
  getOrCreateFolderByPath(["Gambar", "Guru"]);
  getOrCreateFolderByPath(["Dokumen", "Impor-Siswa", "MONTH"]);
  getOrCreateFolderByPath(["Dokumen", "Sertifikat", "YEAR"]);
  Logger.log("Database Spreadsheet siap: " + ss.getUrl());
  Logger.log("Folder Google Drive siap: " + ROOT_FOLDER_NAME);
}
