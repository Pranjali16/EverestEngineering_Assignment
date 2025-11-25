// utils/csvReader.js
const fs = require('fs');
const path = require('path');

/**
 * Read a CSV of "Title, Quantity" lines and return array of { title, qty }
 * @param {string} csvPath
 */
function readBookList(csvPath) {
  const abs = path.resolve(csvPath);
  if (!fs.existsSync(abs)) throw new Error(`CSV file not found: ${abs}`);
  const raw = fs.readFileSync(abs, 'utf-8');
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const rows = lines.map(line => {
    const parts = line.split(',');
    const title = parts.slice(0, parts.length - 1).join(',').trim() || parts[0].trim();
    const qtyStr = parts[parts.length - 1].trim();
    const qty = parseInt(qtyStr, 10) || 1;
    return { title, qty };
  });
  return rows;
}

module.exports = { readBookList };
