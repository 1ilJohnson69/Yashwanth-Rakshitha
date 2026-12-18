/**
 * RSVP → Google Sheets for the Yaswanth & Rakshitha invitation.
 *
 * Setup (about 5 minutes):
 *  1. Create a Google Sheet, e.g. "Wedding RSVPs".
 *  2. In the sheet: Extensions → Apps Script. Replace the sample code with this file and Save.
 *  3. Deploy → New deployment → type "Web app".   Execute as: Me    Who has access: Anyone
 *  4. Authorise, then copy the Web app URL (it ends in /exec).
 *  5. Paste it into content.js → rsvp.sheetUrl, and redeploy the site.
 * Every reply becomes one row in the "RSVPs" tab (created automatically).
 * After editing this script later: Deploy → Manage deployments → Edit → New version (the URL stays the same).
 */
const SHEET_NAME = 'RSVPs';
const EVENTS = [
  ['reception_kadapa', 'Reception · Kadapa (20 Feb)'],
  ['wedding', 'Wedding · Kadapa (21 Feb)'],
  ['vratham', 'Vratham · Vizag (24 Feb morning)'],
  ['reception_vizag', 'Reception · Vizag (24 Feb evening)']
];
const HEADERS = ['Submitted at', 'Name', 'Phone', 'Attending', 'Guests']
  .concat(EVENTS.map((e) => e[1]))
  .concat(['Food preferences', 'Note for the couple', 'Invited as', 'Device']);

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = (e && e.parameter) || {};
    const yes = p.attending !== 'no';
    getSheet_().appendRow([
      new Date(),
      clean_(p.name),
      clean_(p.phone),
      yes ? 'Joyfully accepts' : 'Regretfully declines',
      yes ? Number(p.guests || 1) : 0
    ].concat(EVENTS.map((ev) => (p['ev_' + ev[0]] === 'yes' ? 'Yes' : '')))
     .concat([clean_(p.food), clean_(p.message), clean_(p.invitee), clean_(p.ua).slice(0, 200)]));
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the /exec URL in a browser shows this, a quick check that it's live.
function doGet() { return json_({ ok: true, service: 'wedding-rsvp' }); }

// The Sheet this script writes to: the one it was opened from (Extensions → Apps Script), or, if the script
// was created on its own at script.google.com, a Sheet it makes the first time ("Yaswanth & Rakshitha · RSVPs").
function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { /* deleted: make a new one */ } }
  const ss = SpreadsheetApp.create('Yaswanth & Rakshitha · RSVPs');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function getSheet_() {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#f3ead8');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Stops spreadsheet formula injection and trims long input.
function clean_(v) {
  let s = String(v == null ? '' : v).trim().slice(0, 1000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
