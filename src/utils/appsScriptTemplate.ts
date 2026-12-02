export const GOOGLE_APPS_SCRIPT_CODE = `// মোল্লা ভ্যারাইটিজ ষ্টোর — Google Sheets ব্যাকএন্ড (Google Apps Script)
// এই কোডটি আপনার Google Sheet-এর Extensions > Apps Script এ পেস্ট করে Web App হিসেবে Deploy করুন।

const CUSTOMERS_SHEET = 'Customers';
const TRANSACTIONS_SHEET = 'Transactions';

const CUSTOMER_HEADERS = ['customerId', 'name', 'phone', 'createdAt'];
const TRANSACTION_HEADERS = ['entryId', 'customerId', 'customerName', 'type', 'amount', 'note', 'date'];

function getOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function sheetToObjects_(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values
    .filter(function(row) {
      return row.some(function(cell) { return cell !== '' && cell !== null; });
    })
    .map(function(row) {
      const obj = {};
      headers.forEach(function(key, idx) {
        obj[key] = row[idx] !== undefined && row[idx] !== null ? row[idx] : '';
      });
      return obj;
    });
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const customersSheet = getOrCreateSheet_(ss, CUSTOMERS_SHEET, CUSTOMER_HEADERS);
    const transactionsSheet = getOrCreateSheet_(ss, TRANSACTIONS_SHEET, TRANSACTION_HEADERS);

    const customers = sheetToObjects_(customersSheet, CUSTOMER_HEADERS);
    const transactions = sheetToObjects_(transactionsSheet, TRANSACTION_HEADERS).map(function(tx) {
      return {
        entryId: String(tx.entryId),
        customerId: String(tx.customerId),
        customerName: String(tx.customerName),
        type: String(tx.type) === 'PAID' ? 'PAID' : 'DUE',
        amount: Number(tx.amount) || 0,
        note: String(tx.note || ''),
        date: tx.date ? String(tx.date) : ''
      };
    });

    return jsonResponse_({
      ok: true,
      customers: customers,
      transactions: transactions
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    const action = body.action || '';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const customersSheet = getOrCreateSheet_(ss, CUSTOMERS_SHEET, CUSTOMER_HEADERS);
    const transactionsSheet = getOrCreateSheet_(ss, TRANSACTIONS_SHEET, TRANSACTION_HEADERS);

    if (action === 'addCustomer') {
      const c = body.customer || {};
      const existing = sheetToObjects_(customersSheet, CUSTOMER_HEADERS);
      const duplicate = existing.some(function(item) {
        return String(item.customerId).trim() === String(c.customerId).trim();
      });
      if (duplicate) {
        return jsonResponse_({ ok: false, error: 'এই কাস্টমার আইডি ইতিমধ্যে আছে' });
      }
      customersSheet.appendRow([
        String(c.customerId || ''),
        String(c.name || ''),
        String(c.phone || ''),
        String(c.createdAt || new Date().toISOString())
      ]);
      return jsonResponse_({ ok: true, action: 'addCustomer' });
    }

    if (action === 'addTransaction') {
      const t = body.transaction || {};
      transactionsSheet.appendRow([
        String(t.entryId || ''),
        String(t.customerId || ''),
        String(t.customerName || ''),
        String(t.type === 'PAID' ? 'PAID' : 'DUE'),
        Number(t.amount) || 0,
        String(t.note || ''),
        t.date ? String(t.date) : ''
      ]);
      return jsonResponse_({ ok: true, action: 'addTransaction' });
    }

    if (action === 'updateCustomer') {
      const oldId = String(body.oldCustomerId || '');
      const c = body.customer || {};
      const newId = String(c.customerId || '').trim();
      const existing = sheetToObjects_(customersSheet, CUSTOMER_HEADERS);

      if (newId !== oldId) {
        const duplicate = existing.some(function(item) {
          return String(item.customerId).trim() === newId;
        });
        if (duplicate) {
          return jsonResponse_({ ok: false, error: 'এই কাস্টমার আইডি ইতিমধ্যে অন্য কাস্টমারের নামে আছে' });
        }
      }

      const cLast = customersSheet.getLastRow();
      if (cLast > 1) {
        const cIds = customersSheet.getRange(2, 1, cLast - 1, 1).getValues();
        for (var u = 0; u < cIds.length; u++) {
          if (String(cIds[u][0]) === oldId) {
            customersSheet.getRange(u + 2, 1, 1, 4).setValues([[
              newId,
              String(c.name || ''),
              String(c.phone || ''),
              String(c.createdAt || new Date().toISOString())
            ]]);
            break;
          }
        }
      }

      const tLastUpd = transactionsSheet.getLastRow();
      if (tLastUpd > 1) {
        const tRows = transactionsSheet.getRange(2, 1, tLastUpd - 1, TRANSACTION_HEADERS.length).getValues();
        for (var r = 0; r < tRows.length; r++) {
          if (String(tRows[r][1]) === oldId) {
            transactionsSheet.getRange(r + 2, 2, 1, 2).setValues([[
              newId,
              String(c.name || '')
            ]]);
          }
        }
      }
      return jsonResponse_({ ok: true, action: 'updateCustomer' });
    }

    if (action === 'updateTransaction') {
      const t = body.transaction || {};
      const entryId = String(t.entryId || '');
      const tLastEdit = transactionsSheet.getLastRow();
      if (tLastEdit > 1) {
        const ids = transactionsSheet.getRange(2, 1, tLastEdit - 1, 1).getValues();
        for (var m = 0; m < ids.length; m++) {
          if (String(ids[m][0]) === entryId) {
            transactionsSheet.getRange(m + 2, 1, 1, 7).setValues([[
              entryId,
              String(t.customerId || ''),
              String(t.customerName || ''),
              String(t.type === 'PAID' ? 'PAID' : 'DUE'),
              Number(t.amount) || 0,
              String(t.note || ''),
              t.date ? String(t.date) : ''
            ]]);
            break;
          }
        }
      }
      return jsonResponse_({ ok: true, action: 'updateTransaction' });
    }

    if (action === 'deleteTransaction') {
      const entryId = String(body.entryId || '');
      const lastRow = transactionsSheet.getLastRow();
      if (lastRow > 1) {
        const ids = transactionsSheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (var i = ids.length - 1; i >= 0; i--) {
          if (String(ids[i][0]) === entryId) {
            transactionsSheet.deleteRow(i + 2);
          }
        }
      }
      return jsonResponse_({ ok: true, action: 'deleteTransaction' });
    }

    if (action === 'deleteCustomer') {
      const customerId = String(body.customerId || '');
      const cLast = customersSheet.getLastRow();
      if (cLast > 1) {
        const cIds = customersSheet.getRange(2, 1, cLast - 1, 1).getValues();
        for (var j = cIds.length - 1; j >= 0; j--) {
          if (String(cIds[j][0]) === customerId) {
            customersSheet.deleteRow(j + 2);
          }
        }
      }
      const tLast = transactionsSheet.getLastRow();
      if (tLast > 1) {
        const tIds = transactionsSheet.getRange(2, 2, tLast - 1, 1).getValues();
        for (var k = tIds.length - 1; k >= 0; k--) {
          if (String(tIds[k][0]) === customerId) {
            transactionsSheet.deleteRow(k + 2);
          }
        }
      }
      return jsonResponse_({ ok: true, action: 'deleteCustomer' });
    }

    if (action === 'syncAll') {
      const incomingCustomers = Array.isArray(body.customers) ? body.customers : [];
      const incomingTx = Array.isArray(body.transactions) ? body.transactions : [];

      const existingCustomers = sheetToObjects_(customersSheet, CUSTOMER_HEADERS);
      const existingCustomerIds = {};
      existingCustomers.forEach(function(item) { existingCustomerIds[String(item.customerId)] = true; });

      incomingCustomers.forEach(function(c) {
        if (c.customerId && !existingCustomerIds[String(c.customerId)]) {
          customersSheet.appendRow([
            String(c.customerId),
            String(c.name || ''),
            String(c.phone || ''),
            String(c.createdAt || new Date().toISOString())
          ]);
          existingCustomerIds[String(c.customerId)] = true;
        }
      });

      const existingTx = sheetToObjects_(transactionsSheet, TRANSACTION_HEADERS);
      const existingTxIds = {};
      existingTx.forEach(function(item) { existingTxIds[String(item.entryId)] = true; });

      incomingTx.forEach(function(t) {
        if (t.entryId && !existingTxIds[String(t.entryId)]) {
          transactionsSheet.appendRow([
            String(t.entryId),
            String(t.customerId || ''),
            String(t.customerName || ''),
            String(t.type === 'PAID' ? 'PAID' : 'DUE'),
            Number(t.amount) || 0,
            String(t.note || ''),
            t.date ? String(t.date) : ''
          ]);
          existingTxIds[String(t.entryId)] = true;
        }
      });

      return jsonResponse_({ ok: true, action: 'syncAll' });
    }

    return jsonResponse_({ ok: false, error: 'অজানা অ্যাকশন' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}
`;
