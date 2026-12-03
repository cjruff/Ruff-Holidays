/**
 * Ruff Holiday's - Google Apps Script back end (API only)
 * Code: (c) Corey J Ruff
 *
 * The page lives on GitHub Pages. This script only reads and writes the Sheet.
 * The page talks to it through doPost().
 *
 * Setup (once):
 *   1. Make a new Google Sheet named "Ruff Holiday's", then Extensions > Apps Script.
 *   2. Replace everything in Code.gs with this file and Save.
 *   3. Pick setup in the function list, click Run, and approve the permissions.
 *      That builds the People, Gifts and Settings tabs and adds the starting people.
 *   4. (Optional) Settings tab: put a Family PIN in B2 to keep little eyes out.
 *   5. Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 *      Copy the /exec link into index.html (API_URL).
 *
 * Updating this file later: Deploy > Manage deployments > pencil icon >
 *   Version: New version > Deploy. (Keeps the same /exec link the page uses.)
 */

const CONFIG = {
  // Your GitHub Pages address. Opening the /exec link in a browser forwards here.
  SITE_URL: 'https://cjruff.github.io/Ruff-Holidays/ruff-holidays/',
  DEFAULT_PEOPLE: ['Alex', 'Jack', 'Mom M', 'Mom R', 'Dad M', 'Dad R']
};

const TABS = {
  People: ['Name', 'Order', 'ID'],
  Gifts: ['Person', 'Year', 'Item', 'Price', 'Idea', 'Updated', 'ID', 'PersonID', 'Created'],
  Settings: ['Setting', 'Value', 'Notes']
};

/* ------------------------------------------------------------------ setup */

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const hdr = TABS[name];
    sh.getRange(1, 1, 1, hdr.length).setValues([hdr]).setFontWeight('bold').setBackground('#F4EEE4');
    sh.setFrozenRows(1);
  });
  const def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);

  const settings = ss.getSheetByName('Settings');
  if (settings.getLastRow() < 2) {
    settings.getRange(2, 1, 1, 3).setValues([['Family PIN', '', 'Leave blank for no PIN. Anyone with the link + PIN can see and edit the lists.']]);
  }
  settings.getRange('B2').setNumberFormat('@');
  settings.setColumnWidth(3, 460);

  const people = ss.getSheetByName('People');
  if (people.getLastRow() < 2) {
    const rows = CONFIG.DEFAULT_PEOPLE.map((n, i) => [n, i + 1, newId_('p')]);
    people.getRange(2, 1, rows.length, 3).setValues(rows);
  }
  people.hideColumns(3);

  const gifts = ss.getSheetByName('Gifts');
  gifts.getRange('D:D').setNumberFormat('$#,##0.00');
  gifts.getRange('F:F').setNumberFormat('yyyy-mm-dd h:mm');
  gifts.getRange(2, 5, gifts.getMaxRows() - 1, 1).insertCheckboxes();
  gifts.setColumnWidth(3, 300);
  gifts.hideColumns(7, 3);
  ss.setActiveSheet(gifts);
}

/* ------------------------------------------------------------ web entry */

/** Opening the script link in a browser forwards to the real page. */
function doGet() {
  const url = CONFIG.SITE_URL.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return HtmlService.createHtmlOutput(
    '<!DOCTYPE html><html><head><base target="_top"><meta charset="utf-8"></head>' +
    '<body style="font-family:sans-serif;text-align:center;padding:40px">' +
    '<h2>Ruff Holiday\'s</h2><p><a href="' + url + '">Open the gift tracker</a></p></body></html>');
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const want = getPin_();
    if (want && String(req.pin || '') !== want) return json_({ ok: false, error: 'pin' });
    const fn = API_[req.action];
    if (!fn) return json_({ ok: false, error: 'Unknown action' });
    if (req.action === 'load') {
      out = fn(req);
    } else {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try { out = fn(req); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
    }
    return json_(Object.assign({ ok: true }, out || {}));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ API */

const API_ = {
  load: function () {
    const ss = SpreadsheetApp.getActive();
    const people = readPeople_();
    const byName = {};
    people.forEach(p => byName[p.name.toLowerCase()] = p);
    const sh = sheet_('Gifts');
    const n = sh.getLastRow() - 1;
    const gifts = [];
    if (n > 0) {
      const vals = sh.getRange(2, 1, n, 9).getValues();
      vals.forEach((r, i) => {
        if (!r[0] && !r[2] && !r[3]) return; // blank row
        let id = String(r[6] || ''), pid = String(r[7] || '');
        // Rows typed straight into the Sheet: give them IDs and match the person by name.
        if (!pid && r[0] && byName[String(r[0]).toLowerCase()]) pid = byName[String(r[0]).toLowerCase()].id;
        if (!id && pid) {
          id = newId_('g');
          sh.getRange(i + 2, 7, 1, 3).setValues([[id, pid, Date.now()]]);
        }
        if (!id || !pid) return;
        gifts.push({
          id: id, personId: pid,
          year: Number(r[1]) || new Date().getFullYear(),
          item: String(r[2] || ''),
          price: Number(r[3]) || 0,
          idea: r[4] === true || String(r[4]).toUpperCase() === 'TRUE',
          created: Number(r[8]) || 0
        });
      });
    }
    gifts.sort((a, b) => (a.created || 0) - (b.created || 0));
    return { people: people, gifts: gifts, sheetUrl: ss.getUrl() };
  },

  savePerson: function (req) {
    const p = req.person || {};
    const name = clean_(p.name, 40);
    if (!p.id || !name) throw new Error('Missing name');
    const sh = sheet_('People');
    const row = findRow_(sh, 3, p.id);
    if (row) {
      sh.getRange(row, 1, 1, 2).setValues([[name, Number(p.order) || row - 1]]);
      // Keep the readable Person column in Gifts in step with a rename.
      const g = sheet_('Gifts'), n = g.getLastRow() - 1;
      if (n > 0) {
        const pids = g.getRange(2, 8, n, 1).getValues();
        pids.forEach((r, i) => { if (String(r[0]) === p.id) g.getRange(i + 2, 1).setValue(name); });
      }
    } else {
      sh.appendRow([name, Number(p.order) || sh.getLastRow(), p.id]);
    }
    return {};
  },

  reorder: function (req) {
    const sh = sheet_('People');
    (req.ids || []).forEach((id, i) => {
      const row = findRow_(sh, 3, id);
      if (row) sh.getRange(row, 2).setValue(i + 1);
    });
    return {};
  },

  deletePerson: function (req) {
    const id = String(req.id || '');
    if (!id) throw new Error('Missing id');
    const g = sheet_('Gifts'), n = g.getLastRow() - 1;
    if (n > 0) {
      const pids = g.getRange(2, 8, n, 1).getValues();
      for (let i = pids.length - 1; i >= 0; i--) if (String(pids[i][0]) === id) g.deleteRow(i + 2);
    }
    const sh = sheet_('People');
    const row = findRow_(sh, 3, id);
    if (row) sh.deleteRow(row);
    return {};
  },

  saveGift: function (req) {
    const g = req.gift || {};
    if (!g.id || !g.personId) throw new Error('Missing gift id');
    const pRow = findRow_(sheet_('People'), 3, g.personId);
    if (!pRow) return {}; // person was deleted on another device; drop it
    const personName = sheet_('People').getRange(pRow, 1).getValue();
    const vals = [personName, Number(g.year) || new Date().getFullYear(), clean_(g.item, 200),
      Math.round((Number(g.price) || 0) * 100) / 100, !!g.idea, new Date(), g.id, g.personId, Number(g.created) || Date.now()];
    const sh = sheet_('Gifts');
    const row = findRow_(sh, 7, g.id);
    if (row) {
      vals[8] = sh.getRange(row, 9).getValue() || vals[8];
      sh.getRange(row, 1, 1, 9).setValues([vals]);
    } else {
      sh.appendRow(vals);
      sh.getRange(sh.getLastRow(), 5).insertCheckboxes().setValue(!!g.idea);
    }
    return {};
  },

  deleteGift: function (req) {
    const sh = sheet_('Gifts');
    const row = findRow_(sh, 7, String(req.id || ''));
    if (row) sh.deleteRow(row);
    return {};
  }
};

/* -------------------------------------------------------------- helpers */

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Missing "' + name + '" tab. Run setup() once.');
  return sh;
}

function readPeople_() {
  const sh = sheet_('People');
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const vals = sh.getRange(2, 1, n, 3).getValues();
  const out = [];
  vals.forEach((r, i) => {
    if (!String(r[0]).trim()) return;
    let id = String(r[2] || '');
    if (!id) { id = newId_('p'); sh.getRange(i + 2, 3).setValue(id); } // typed into the Sheet
    out.push({ id: id, name: String(r[0]).trim(), order: Number(r[1]) || i + 1 });
  });
  return out;
}

function findRow_(sh, col, id) {
  if (!id) return 0;
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const vals = sh.getRange(2, col, n, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(id)) return i + 2;
  return 0;
}

function getPin_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Settings');
  if (!sh) return '';
  const n = sh.getLastRow() - 1;
  if (n < 1) return '';
  const vals = sh.getRange(2, 1, n, 2).getValues();
  for (const r of vals) if (String(r[0]).trim().toLowerCase() === 'family pin') return String(r[1]).trim();
  return '';
}

function clean_(s, max) {
  const t = String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t; // keep it as plain text, never a formula
}
function newId_(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
