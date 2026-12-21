/**
 * RSVP → Google Sheets for the Yaswanth & Rakshitha invitation.
 *
 * Setup (about 5 minutes):
 *  1. Create a Google Sheet, e.g. "Wedding RSVPs".
 *  2. In the sheet: Extensions → Apps Script. Replace the sample code with this file and Save.
 *  3. Deploy → New deployment → type "Web app".   Execute as: Me    Who has access: Anyone
 *  4. Authorise, then copy the Web app URL (it ends in /exec).
 *  5. Paste it into content.js → rsvp.sheetUrl, and redeploy the site.
 * After editing this script later: Deploy → Manage deployments → Edit → Version: New version → Deploy
 * (the URL stays the same).
 *
 * The Sheet gets two tabs:
 *  • "RSVPs": one row per reply. Name, phone, response, number of attendees, which celebrations, then one
 *    column per celebration holding that reply's number of attendees (so each column adds up to that day's
 *    headcount), food preferences and the note for the couple.
 *  • "Summary": live totals, worked out from the RSVPs tab: replies, attending, declined, and attendees per
 *    celebration.
 * Optional: run setup() once from the editor (select it, then Run) to build and format both tabs straight away;
 * otherwise they are built with the first reply.
 */
const SHEET_NAME = 'RSVPs';
const SUMMARY_NAME = 'Summary';
const EVENTS = [ // in date order, as on the invitation
  ['reception_kadapa', 'Reception · Kadapa', 'Sat 20 Feb · 7 PM · Meda Convention'],
  ['wedding', 'Wedding · Kadapa', 'Sun 21 Feb · Muhurtham 10:15 – 11:15 AM · Madhavi Convention'],
  ['vratham', 'Vratham · Vizag', 'Wed 24 Feb · 8:30 AM · At residence'],
  ['reception_vizag', 'Reception · Vizag', 'Wed 24 Feb · 7 PM · Radisson Blu Resort']
];
const HEADERS = ['Submitted at', 'Name', 'Phone', 'Response', 'No. of attendees', 'Celebrations']
  .concat(EVENTS.map((e) => e[1]))
  .concat(['Food preferences', 'Note for the couple']);
const FIRST_EV_COL = 7; // column G
const COLOURS = { head: '#3B2350', headText: '#FFF8EA', band: '#FAF6EE', yes: '#E7F1E3', no: '#F6E3E3', gold: '#B8913A' };

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const p = (e && e.parameter) || {};
    const yes = p.attending !== 'no';
    const n = yes ? Math.max(1, Number(p.guests || 1)) : 0;
    const sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      clean_(p.name),
      clean_(p.phone),
      yes ? 'Attending' : "Can't make it",
      n,
      clean_(p.events) || (yes ? '' : "Sorry, can't make it")
    ].concat(EVENTS.map((ev) => (yes && p['ev_' + ev[0]] === 'yes' ? n : '')))
     .concat([clean_(p.food), clean_(p.message)]));
    styleRow_(sheet, sheet.getLastRow(), yes);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the /exec URL in a browser shows this, a quick check that it's live.
function doGet() { return json_({ ok: true, service: 'wedding-rsvp' }); }

// Run once from the editor to build and format the tabs before any reply arrives (optional).
function setup() { getSheet_(); }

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
  // an RSVPs tab from an older version of this script, with other columns: keep it, start a fresh one
  if (sheet && sheet.getLastRow() > 0) {
    const head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    if (head.join('|') !== HEADERS.join('|')) {
      if (sheet.getLastRow() === 1) sheet.clear();
      else { sheet.setName(SHEET_NAME + ' (old ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'd MMM HH:mm') + ')'); sheet = null; }
    }
  }
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME, 0);
  if (sheet.getLastRow() === 0) formatSheet_(sheet);
  if (!ss.getSheetByName(SUMMARY_NAME)) buildSummary_(ss);
  // the blank first tab a new spreadsheet comes with
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  return sheet;
}

function formatSheet_(sheet) {
  sheet.appendRow(HEADERS);
  const cols = HEADERS.length;
  sheet.getRange(1, 1, 1, cols)
    .setFontWeight('bold').setFontColor(COLOURS.headText).setBackground(COLOURS.head)
    .setVerticalAlignment('middle').setHorizontalAlignment('center').setWrap(true);
  // each celebration's header carries its day, time and venue as a note
  EVENTS.forEach((ev, i) => sheet.getRange(1, FIRST_EV_COL + i).setNote(ev[2]));
  sheet.setRowHeight(1, 42);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(2);
  const widths = [150, 180, 130, 115, 120, 260].concat(EVENTS.map(() => 130)).concat([220, 300]);
  widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  const rows = sheet.getMaxRows() - 1;
  sheet.getRange(2, 1, rows, 1).setNumberFormat('d mmm yyyy, h:mm am/pm');
  sheet.getRange(2, 3, rows, 1).setNumberFormat('@'); // phone numbers as text (keeps the + and spaces)
  sheet.getRange(2, 4, rows, 2).setHorizontalAlignment('center');
  sheet.getRange(2, FIRST_EV_COL, rows, EVENTS.length).setHorizontalAlignment('center').setNumberFormat('0');
  sheet.getRange(2, 6, rows, 1).setWrap(true);
  sheet.getRange(2, cols - 1, rows, 2).setWrap(true);
  sheet.getRange(1, 1, sheet.getMaxRows(), cols).setVerticalAlignment('top');
  sheet.getRange(1, 1, 1, cols).setVerticalAlignment('middle');
}

function styleRow_(sheet, r, yes) {
  const cols = HEADERS.length;
  if (r % 2 === 1) sheet.getRange(r, 1, 1, cols).setBackground(COLOURS.band);
  sheet.getRange(r, 4).setBackground(yes ? COLOURS.yes : COLOURS.no).setFontWeight('bold');
}

function buildSummary_(ss) {
  const s = ss.insertSheet(SUMMARY_NAME);
  const R = "'" + SHEET_NAME + "'!";
  const rows = [
    ['Yaswanth & Rakshitha · RSVP summary', ''],
    ['', ''],
    ['Replies received', '=COUNTA(' + R + 'B2:B)'],
    ['Attending (replies)', '=COUNTIF(' + R + 'D2:D,"Attending")'],
    ["Can't make it (replies)", '=COUNTIF(' + R + 'D2:D,"Can\'t make it")'],
    ['Total attendees (people)', '=SUM(' + R + 'E2:E)'],
    ['', ''],
    ['Attendees per celebration', 'People']
  ];
  EVENTS.forEach((ev, i) => {
    const col = String.fromCharCode(64 + FIRST_EV_COL + i);
    rows.push([ev[1] + '  (' + ev[2] + ')', '=SUM(' + R + col + '2:' + col + ')']);
  });
  s.getRange(1, 1, rows.length, 2).setValues(rows);
  s.getRange('A1').setFontSize(14).setFontWeight('bold').setFontColor(COLOURS.head);
  s.getRange(3, 1, 4, 1).setFontWeight('bold');
  s.getRange(8, 1, 1, 2).setFontWeight('bold').setFontColor(COLOURS.headText).setBackground(COLOURS.head);
  s.getRange(3, 2, rows.length - 2, 1).setHorizontalAlignment('center').setFontWeight('bold');
  s.setColumnWidth(1, 420); s.setColumnWidth(2, 110);
  s.setFrozenRows(1);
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
