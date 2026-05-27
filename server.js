const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());

// index.html ugyanebben a könyvtárban van mint a server.js
app.use(express.static(__dirname));

// ============ STATE ============
let parties = [
  { id: 1, name: 'Demokraták Pártja',  color: '#0055AA', symbol: '★' },
  { id: 2, name: 'Zöld Jövő Mozgalom', color: '#007744', symbol: '☘' },
  { id: 3, name: 'Együtt Haladunk',     color: '#CC4400', symbol: '⚡' },
  { id: 4, name: 'Diák Szövetség',      color: '#7700CC', symbol: '✦' },
];
let nextId = 5;
const votes = {};
const usedOMs = new Set();
parties.forEach(p => votes[p.id] = 0);

// ============ OM VALIDÁCIÓ ============
// sum( i * digit[i-1] ) % 11 == digit[10], i=1..10; maradék 10 tiltott
function validateOM(s) {
  if (!/^7\d{10}$/.test(s)) return false;
  const d = s.split('').map(Number);
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += (i + 1) * d[i];
  const c = sum % 11;
  return c !== 10 && c === d[10];
}

// ============ API ============
app.get('/api/parties', (req, res) => {
  res.json({ parties: parties.map(p => ({ ...p, votes: votes[p.id] ?? 0 })), total: Object.values(votes).reduce((a,b) => a+b, 0) });
});

app.post('/api/parties', (req, res) => {
  const { name, color, symbol } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'A párt neve kötelező!' });
  const p = { id: nextId++, name: name.trim(), color: color || '#555555', symbol: symbol || '◆' };
  parties.push(p); votes[p.id] = 0;
  res.json(p);
});

app.put('/api/parties/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const idx = parties.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Párt nem található!' });
  const { name, color, symbol } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'A párt neve kötelező!' });
  parties[idx] = { ...parties[idx], name: name.trim(), color: color || parties[idx].color, symbol: symbol || parties[idx].symbol };
  res.json(parties[idx]);
});

app.delete('/api/parties/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const idx = parties.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Párt nem található!' });
  parties.splice(idx, 1); delete votes[id];
  res.json({ success: true });
});

app.post('/api/vote', (req, res) => {
  const { omId, partyId } = req.body;
  if (!omId || !partyId) return res.status(400).json({ error: 'Hiányzó adatok!' });
  const om = String(omId).trim();
  if (!validateOM(om)) return res.status(400).json({ error: 'Érvénytelen OM azonosító!' });
  const pid = parseInt(partyId);
  if (!parties.find(p => p.id === pid)) return res.status(400).json({ error: 'Ismeretlen párt!' });
  if (usedOMs.has(om)) return res.status(409).json({ error: 'Ezzel az OM azonosítóval már szavaztak!' });
  usedOMs.add(om); votes[pid] = (votes[pid] ?? 0) + 1;
  res.json({ success: true, parties: parties.map(p => ({ ...p, votes: votes[p.id] ?? 0 })), total: Object.values(votes).reduce((a,b) => a+b, 0) });
});

// ============ START ============
app.listen(3000, () => {
  console.log('✔ Szerver fut: http://localhost:3000');
  console.log('\nTeszt OM azonosítók:');
  const out = []; let n = 70700000;
  while (out.length < 10) {
    const pre = '7' + String(n).padStart(9,'0');
    const d = pre.split('').map(Number);
    let s = 0; for (let i = 0; i < 10; i++) s += (i+1)*d[i];
    const c = s % 11;
    if (c !== 10) out.push(pre + c);
    n++;
  }
  out.forEach(o => console.log(' ', o));
});
