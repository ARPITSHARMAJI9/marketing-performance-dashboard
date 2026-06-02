/*
  PulseCRM Google Sheets Backend

  Sheets required in the spreadsheet containing this script:
  1. Master: Email | Name | Team | TL
  2. Submissions: automatically receives its header row when the first report arrives.

  Before deploying, run setupAdminCredentials() once after changing the values below.
  Then deploy as a Web App with execute access for the deployment owner.
*/

const MASTER_SHEET = "Master";
const SUBMISSIONS_SHEET = "Submissions";
const SUBMISSION_HEADERS = [
  "Date", "Time", "Timestamp", "Email", "Counsellor", "Team", "TL", "Source",
  "Leads", "Connectivity", "Lead Intent", "Positive", "Won", "Revenue",
  "Follow-ups", "Pending", "Conversion %", "Custom Metric", "Comment"
];

function doGet(event) {
  const action = String(event.parameter.action || "");

  if (action === "login") {
    return jsonResponse(findCounsellor(event.parameter.email || ""));
  }

  if (action === "submissions") {
    if (!isAdminTokenValid(event.parameter.token || "")) {
      return jsonResponse({ success: false, message: "Admin session is not authorized or has expired." });
    }
    return jsonResponse({ success: true, rows: readSubmissions() });
  }

  return jsonResponse({ success: false, message: "Unknown request." });
}

function doPost(event) {
  try {
    const payload = JSON.parse(event.postData.contents || "{}");

    if (payload.action === "adminLogin") {
      return jsonResponse(authenticateAdmin(payload.id, payload.password));
    }

    if (payload.action === "submit") {
      appendSubmissions(payload.rows || []);
      return jsonResponse({ success: true });
    }

    return jsonResponse({ success: false, message: "Unknown request." });
  } catch (error) {
    return jsonResponse({ success: false, message: error.message });
  }
}

function findCounsellor(email) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const sheet = SpreadsheetApp.getActive().getSheetByName(MASTER_SHEET);
  if (!sheet) throw new Error("Master sheet is missing.");

  const values = sheet.getDataRange().getDisplayValues();
  for (let index = 1; index < values.length; index += 1) {
    const row = values[index];
    if (String(row[0]).trim().toLowerCase() === normalizedEmail) {
      return {
        authorized: true,
        user: { email: row[0], name: row[1], team: row[2], tl: row[3] }
      };
    }
  }
  return { authorized: false };
}

function appendSubmissions(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("No submission rows received.");
  }

  const spreadsheet = SpreadsheetApp.getActive();
  const sheet = spreadsheet.getSheetByName(SUBMISSIONS_SHEET) ||
    spreadsheet.insertSheet(SUBMISSIONS_SHEET);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SUBMISSION_HEADERS);
    sheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }

  const records = rows.map(row => {
    const identity = findCounsellor(row.email);
    if (!identity.authorized) throw new Error("Submission email is not in the Master sheet.");
    const user = identity.user;
    return [
    row.date, row.time, row.timestamp, user.email, user.name, user.team, user.tl, row.source,
    toNumber(row.leads), toNumber(row.connectivity), toNumber(row.intent), toNumber(row.positive),
    toNumber(row.won), toNumber(row.revenue), toNumber(row.followups), toNumber(row.pending),
    toNumber(row.conversion), row.customMetric || "", row.comment || ""
    ];
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.getRange(sheet.getLastRow() + 1, 1, records.length, SUBMISSION_HEADERS.length).setValues(records);
  } finally {
    lock.releaseLock();
  }
}

function readSubmissions() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SUBMISSIONS_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, SUBMISSION_HEADERS.length).getValues()
    .map(row => ({
      date: formatSheetDate(row[0]),
      time: row[1],
      timestamp: row[2] instanceof Date ? row[2].toISOString() : String(row[2]),
      email: row[3],
      counsellor: row[4],
      team: row[5],
      tl: row[6],
      source: row[7],
      leads: toNumber(row[8]),
      connectivity: toNumber(row[9]),
      intent: toNumber(row[10]),
      positive: toNumber(row[11]),
      won: toNumber(row[12]),
      revenue: toNumber(row[13]),
      followups: toNumber(row[14]),
      pending: toNumber(row[15]),
      conversion: toNumber(row[16]),
      customMetric: row[17],
      comment: row[18]
    }));
}

function setupAdminCredentials() {
  PropertiesService.getScriptProperties().setProperties({
    ADMIN_ID: "admin",
    ADMIN_PASSWORD: "CHANGE_THIS_PASSWORD_BEFORE_DEPLOYMENT"
  });
}

function authenticateAdmin(id, password) {
  const properties = PropertiesService.getScriptProperties();
  const valid = String(id) === properties.getProperty("ADMIN_ID") &&
    String(password) === properties.getProperty("ADMIN_PASSWORD");
  if (!valid) return { authorized: false };
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put("admin_" + token, "authorized", 21600);
  return { authorized: true, token: token };
}

function isAdminTokenValid(token) {
  return Boolean(token) &&
    CacheService.getScriptCache().get("admin_" + String(token)) === "authorized";
}

function toNumber(value) {
  return Number(value) || 0;
}

function formatSheetDate(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value);
}

function jsonResponse(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
