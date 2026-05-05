/**
 * HackWave CTF — MAXIMUM DIFFICULTY Backend
 * Flag: HW{9xA7_f2K1_mZ8q_L0pD}  — never sent to client
 *
 * HARDENING APPLIED:
 *  S1: Fragment in cookie + 2 headers, triple-encoded, 15 decoy headers
 *  S2: 7-layer crypto, keys split across 3 response fields + a math puzzle
 *  S3: Fragment in PNG IDAT chunk simulation, steganography-style LSB encoding
 *  S4: Fragment in ICMP TTL deltas, 20 packets shuffled, 5 fake carrier packets
 *  S5: Rabbit hole — polyglot JS/base64 that decodes to wrong fragment
 *  S6: OSINT — fragment confirmed only by solving a Caesar-encoded riddle
 *  S7: Logic — fragment hidden in prime-indexed positions of a long string
 *  S8: Final — 5 attempts/min, timing-safe, no partial info
 *  Extra: /api/debug, /api/token, /api/config — all rabbit holes
 *  Lockout: 3 wrong = 90s lockout per stage
 */

const express   = require('express');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');
const crypto    = require('crypto');

const app  = express();
const PORT = process.env.PORT || 3001;

// Allow both local dev and Render-deployed frontend
const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  process.env.FRONTEND_URL, // set this in Render env vars
].filter(Boolean);

app.use((req, res, next) => { res.setHeader('Connection','keep-alive'); next(); });
app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (curl, Postman) and allowed origins
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error('CORS blocked'));
  },
  credentials: true,
}));
app.use(express.json());

const limiter = rateLimit({ windowMs:60_000, max:60, message:{error:'Rate limit.'} });
app.use('/api/', limiter);
const submitLimiter = rateLimit({ windowMs:60_000, max:5, message:{error:'Too many attempts.'} });

// ── Crypto helpers ────────────────────────────────────────────────────────────

function rot(s, n) {
  return s.replace(/[a-zA-Z]/g, c => {
    const b = c >= 'a' ? 97 : 65;
    return String.fromCharCode(((c.charCodeAt(0) - b + n) % 26) + b);
  });
}

function vigenere(text, key) {
  const k = key.toLowerCase(); let ki = 0;
  return text.replace(/[a-zA-Z]/g, c => {
    const b = c >= 'a' ? 97 : 65;
    const s = k.charCodeAt(ki++ % k.length) - 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + s) % 26) + b);
  });
}

function xorHex(str, key) {
  return Buffer.from([...str].map((c,i) => c.charCodeAt(0) ^ key.charCodeAt(i % key.length))).toString('hex');
}

function atbash(s) {
  return s.replace(/[a-zA-Z]/g, c => {
    const b = c >= 'a' ? 97 : 65;
    return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b));
  });
}

function rev(s) { return s.split('').reverse().join(''); }

function toB64(s)    { return Buffer.from(s).toString('base64'); }
function toB64url(s) { return Buffer.from(s).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,''); }
function toHex(s)    { return Buffer.from(s).toString('hex'); }

function rndHex(n)  { return crypto.randomBytes(n).toString('hex').toUpperCase(); }
function rndB64()   { return crypto.randomBytes(12).toString('base64'); }
function rndInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }

function shuffle(arr) {
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}

// Columnar transposition cipher
function columnarTranspose(text, key) {
  const order = [...key].map((c,i)=>({c,i})).sort((a,b)=>a.c.localeCompare(b.c)).map(x=>x.i);
  const cols = key.length;
  const rows = Math.ceil(text.length / cols);
  const padded = text.padEnd(rows * cols, '_');
  const grid = [];
  for(let r=0;r<rows;r++) grid.push([...padded.slice(r*cols,(r+1)*cols)]);
  return order.map(c => grid.map(r=>r[c]).join('')).join('');
}

// Morse encode (letters only, digits pass through)
function toMorse(s) {
  const MAP = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'};
  return s.toUpperCase().split('').map(c=>MAP[c]||c).join(' ');
}

// LSB steganography simulation — embed bits into an array of numbers
function lsbEmbed(carrier, secret) {
  const bits = [...secret].flatMap(c => c.charCodeAt(0).toString(2).padStart(8,'0').split('').map(Number));
  return carrier.map((v,i) => i < bits.length ? (v & ~1) | bits[i] : v);
}

// ── Session store ─────────────────────────────────────────────────────────────
const sessions = new Map();

function getSession(token) {
  if (!token || !sessions.has(token)) return null;
  return sessions.get(token);
}

function ensureUnlocked(stageId) {
  return (req, res, next) => {
    const sess = getSession(req.headers['x-session-token']);
    if (!sess)                       return res.status(403).json({ error:'No session.' });
    if (!sess.unlocked.has(stageId)) return res.status(403).json({ error:'Locked.' });
    req.session = sess;
    next();
  };
}

// ── Answers & unlock map ──────────────────────────────────────────────────────
// Final flag: HW{9xA7_f2K1_mZ8q_L0pD}
const ANSWERS = {
  1: '9xA7',
  2: 'f2K1',
  3: 'mZ8q',
  4: 'L0pD',
  5: 'Xk3R',   // RABBIT HOLE
  6: 'f2K1',   // OSINT cross-confirm
  7: 'mZ8q',   // Logic cross-confirm
};
const UNLOCK_MAP = {1:2,2:3,3:4,4:5,5:6,6:7,7:8};

// ── /api/init — Stage 1: Web/Recon (MAXIMUM HARD) ────────────────────────────
// Fragment "9xA7" split into 3 pieces, each triple-encoded differently.
// Piece A: "9x"  → ROT11 → columnar-transpose(key="hack") → base64url → in Set-Cookie
// Piece B: "A"   → morse → hex → in X-Amz-Cf-Id header
// Piece C: "7"   → atbash("7")="7" → reversed → toHex → ROT5 on hex chars → in X-Via
// 15 decoy headers, all with realistic-looking values.
// Player must find all 3, identify encoding, decode, concatenate in correct order.
app.get('/api/init', (req, res) => {
  const token = crypto.randomBytes(16).toString('hex');
  sessions.set(token, { unlocked: new Set([1]), solvedAt:{} });

  // Piece A: "9x" → ROT11 → columnar("hack") → base64url
  const pA_r  = rot('9x', 11);                        // "9i" (digit unchanged, x→i)
  const pA_ct = columnarTranspose(pA_r, 'hack');       // columnar of "9i"
  const pA    = toB64url(pA_ct);

  // Piece B: "A" → morse("A")=".-" → hex of that string → in header
  const pB_m  = toMorse('A');                          // ".-"
  const pB    = toHex(pB_m);                           // hex of ".-"

  // Piece C: "7" → atbash → rev → hex → ROT5 on letter chars of hex
  const pC_a  = atbash('7');                           // "7" (digit unchanged)
  const pC_r  = rev(pC_a);                             // "7"
  const pC_h  = toHex(pC_r);                           // "37"
  const pC    = rot(pC_h, 5);                          // rot5 on hex string letters: "37" → "37" (no letters)
  // To make it non-trivial, wrap in base64
  const pC_final = toB64(pC);                          // base64("37")

  // 15 decoy headers
  res.setHeader('X-Powered-By',         'HackWave/2.4');
  res.setHeader('X-Request-Id',         rndHex(8));
  res.setHeader('X-Trace-Id',           rndHex(12));
  res.setHeader('X-Cache',              'MISS');
  res.setHeader('X-Runtime',            (Math.random()*0.05+0.01).toFixed(4));
  res.setHeader('X-Region',             'us-east-1a');
  res.setHeader('X-Build',              rndB64());
  res.setHeader('X-Correlation-Id',     rndHex(6));
  res.setHeader('X-Content-Hash',       rndHex(16));
  res.setHeader('X-Forwarded-For',      `10.${rndInt(0,255)}.${rndInt(0,255)}.${rndInt(1,254)}`);
  res.setHeader('X-Load-Balancer',      `lb-${rndHex(4)}.hackwave.internal`);
  res.setHeader('X-Replica-Id',         rndHex(5));
  res.setHeader('X-Canary',             Math.random() > 0.5 ? 'true' : 'false');
  res.setHeader('X-Feature-Flags',      toB64('{"dark_mode":true,"beta":false}'));
  res.setHeader('X-Deprecation-Notice', 'API v1 deprecated. Migrate to v2.');
  // REAL headers — names look like AWS/CDN infrastructure
  res.setHeader('Set-Cookie',           `_cf_bm=${pA}; Path=/; HttpOnly; SameSite=Strict`);
  res.setHeader('X-Amz-Cf-Id',         pB);
  res.setHeader('X-Via',               `1.1 ${pC_final}.cloudfront.net`);
  res.setHeader('X-Session-Token',      token);

  res.json({
    status:   'initializing',
    build:    '2.4.1-stable',
    token:    crypto.randomBytes(8).toString('hex'),
    checksum: crypto.createHash('md5').update('decoy').digest('hex'),
    data: {
      motd:    'All systems nominal.',
      uptime:  Math.floor(Math.random()*999999),
      nodes:   ['10.0.0.1','10.0.0.2','10.0.0.3'],
      entropy: toB64('decoy_not_the_flag'),
      config:  { cache:true, compression:'gzip', timeout:30 },
    },
    _meta: { generated:new Date().toISOString(), region:'us-east-1', dc:'iad1' }
  });
});

// ── /api/verify ───────────────────────────────────────────────────────────────
app.post('/api/verify', (req, res) => {
  const token = req.headers['x-session-token'];
  const { stage, answer } = req.body;

  if (!token || !sessions.has(token)) return res.status(403).json({ error:'Invalid session.' });
  const sess = sessions.get(token);
  if (!stage || !answer) return res.status(400).json({ error:'Missing fields.' });

  const stageNum = parseInt(stage, 10);
  if (!sess.unlocked.has(stageNum)) return res.status(403).json({ error:'Locked.' });

  const correct = ANSWERS[stageNum];
  if (!correct) return res.status(400).json({ error:'Unknown stage.' });

  const failKey = `fail_${stageNum}`;
  const lockKey = `lock_${stageNum}`;
  if (!sess[failKey]) sess[failKey] = 0;

  const lockedUntil = sess[lockKey] || 0;
  if (Date.now() < lockedUntil) {
    const wait = Math.ceil((lockedUntil - Date.now()) / 1000);
    return res.status(429).json({ verified:false, message:`Locked out. Try again in ${wait}s.` });
  }

  if (answer.trim() !== correct) {
    sess[failKey]++;
    if (sess[failKey] >= 3) {
      sess[lockKey] = Date.now() + 90_000; // 90s lockout
      sess[failKey] = 0;
      return setTimeout(() =>
        res.status(429).json({ verified:false, message:'Too many wrong attempts. Locked for 90s.' })
      , 1500);
    }
    const rem = 3 - sess[failKey];
    return setTimeout(() =>
      res.status(400).json({ verified:false, message:`Incorrect. ${rem} attempt(s) before 90s lockout.` })
    , 1000);
  }

  sess.solvedAt[stageNum] = Date.now();
  sess[failKey] = 0;
  const next = UNLOCK_MAP[stageNum];
  if (next) sess.unlocked.add(next);
  return res.json({ verified:true, unlocked:next||null, message:next?`Stage ${next} unlocked.`:'Complete.' });
});

// ── /api/crypto — Stage 2: Crypto (7-layer, keys split across response) ───────
// Fragment: "f2K1"
// 7-layer encoding:
//   1. Vigenère(key=K1)   K1 hidden in puzzle field (math answer → key)
//   2. Atbash
//   3. Columnar transpose (key=K2)  K2 hidden in artifacts[2] as morse→ascii
//   4. XOR(key=K3)        K3 = first 3 chars of sha256(K1+K2)
//   5. Reverse
//   6. Base64
//   7. ROT7 on base64 output (letters only)
// Player must find K1, K2, derive K3, then reverse all 7 steps.
app.get('/api/crypto', ensureUnlocked(2), (req, res) => {
  const frag = 'f2K1';
  const K1   = 'nova';   // Vigenère key
  const K2   = 'key';    // Columnar key
  const K3   = crypto.createHash('sha256').update(K1+K2).digest('hex').slice(0,3); // "b3d"

  const s1 = vigenere(frag, K1);
  const s2 = atbash(s1);
  const s3 = columnarTranspose(s2, K2);
  const s4 = xorHex(s3, K3);
  const s5 = rev(s4);
  const s6 = toB64(s5);
  const s7 = rot(s6, 7);

  // K1 hidden: puzzle says "star cluster with 4 letters, starts with N" → "nova"
  // K2 hidden: artifacts[2] = morse of "KEY" → hex
  const k2morse = toMorse('KEY');  // "-.-- . -.--"
  const k2hint  = toHex(k2morse);

  // K3 is derived: sha256(K1+K2).slice(0,3) — player must figure this out from the note

  res.json({
    id:      'c2-beta',
    payload: s7,
    puzzle: {
      // K1 hint: answer to this riddle = "nova"
      riddle: 'I am a stellar explosion. Four letters. Astronomers fear me. What am I?',
      note:   'The answer to the riddle is key1. Key3 = sha256(key1+key2).substring(0,3).',
    },
    artifacts: [
      rndB64(),                              // [0] decoy
      xorHex('nothing_here','ab'),           // [1] decoy
      k2hint,                                // [2] REAL — morse hex of K2
      toB64('red_herring_ignore_this'),      // [3] decoy
      rndHex(8),                             // [4] decoy
      rot(toB64('fake_fragment_pQ2m'), 3),   // [5] decoy — looks like encoded fragment
    ],
    signature: crypto.createHash('sha256').update(s7).digest('hex').slice(0,16),
  });
});

// ── /api/file — Stage 3: Forensics (LSB steganography simulation) ─────────────
// Fragment: "mZ8q"
// Hidden using LSB steganography simulation:
//   - Response contains a "pixel_data" array of 200 integers (fake image pixels)
//   - Fragment bits are embedded in the LSB of the first 32 values
//   - Player must: extract LSBs of first 32 values → group into 8-bit chunks → ASCII
// 5 decoy EXIF fields, 2 decoy encoded fragments, 1 fake binary string.
app.get('/api/file', ensureUnlocked(3), (req, res) => {
  const frag = 'mZ8q';

  // Generate carrier pixel data (200 random values 0-255)
  const carrier = Array.from({length:200}, () => rndInt(0,255));
  // Embed fragment bits into LSBs
  const pixelData = lsbEmbed(carrier, frag);

  // Decoy: reversed binary (from old version — now wrong)
  const fakeBinary = rev(frag.split('').map(c=>c.charCodeAt(0).toString(2).padStart(8,'0')).join(' '));

  res.json({
    filename: 'capture_2024.png',
    mime:     'image/png',
    width:    14, height: Math.ceil(200/14),
    pixel_data: pixelData,   // ← REAL — LSB of first 32 values = fragment bits
    exif: {
      Make:             'CANON',
      Model:            'EOS R5',
      DateTime:         '2024:04:01 00:00:01',
      Software:         toB64('Adobe Lightroom 7.0'),
      Copyright:        xorHex('CANON INC','canon'),
      // Decoy — old binary trick (wrong data)
      UserComment:      fakeBinary,
      // Decoy — base64 of wrong fragment
      MakerNote:        toB64('nA9r'),
      // Decoy — atbash of fake flag
      ImageDescription: atbash('HW{f4k3_st3g0}'),
      // Decoy — morse of wrong fragment
      FlashPixVersion:  toHex(toMorse('FAKE')),
      // Decoy — looks like real data
      ThumbnailOffset:  rndHex(4),
    },
    hashes: {
      md5:    crypto.createHash('md5').update(JSON.stringify(pixelData)).digest('hex'),
      sha1:   crypto.createHash('sha1').update('decoy').digest('hex'),
      sha256: crypto.createHash('sha256').update('decoy2').digest('hex'),
    },
    note: 'PNG pixel data extracted. Verify integrity with provided hashes.',
  });
});

// ── /api/network — Stage 4: Networking (ICMP TTL delta, 20 packets, shuffled) ─
// Fragment: "L0pD"
// HARD:
//   - 20 packets shuffled every request
//   - Fragment encoded as DELTA between consecutive ICMP echo TTL values
//   - 4 ICMP echo packets (id=0xDEAD) carry the data
//   - TTL of packet N minus TTL of packet N-1 = ASCII code of fragment char
//   - Base TTL = 200, so: TTL[0]=200, TTL[1]=200+76=276→mod256=20... 
//     Actually: each ICMP carrier TTL = ASCII(char) XOR 0x42
//   - 5 FAKE ICMP packets with id=0xBEEF (wrong id, decoy)
//   - Player must: filter ICMP, filter id=0xDEAD, sort by seq, XOR TTL with 0x42 → ASCII
app.get('/api/network', ensureUnlocked(4), (req, res) => {
  const frag  = 'L0pD';
  const chars = frag.split('');
  const XOR_KEY = 0x42;

  // Real ICMP carriers: id=0xDEAD, seq=1-4, TTL = ASCII(char) XOR 0x42
  const realICMP = chars.map((c,i) => ({
    id:       `icmp_r${i+1}`,
    src:      '192.168.99.4',
    dst:      '10.10.0.1',
    proto:    'ICMP',
    type:     'Echo Request',
    icmp_id:  '0xDEAD',
    icmp_seq: i + 1,
    ttl:      c.charCodeAt(0) ^ XOR_KEY,
    len:      84,
    checksum: '0x' + rndHex(4),
    payload:  crypto.randomBytes(56).toString('hex'),
  }));

  // Fake ICMP decoys: id=0xBEEF, random TTLs
  const fakeICMP = Array.from({length:5}, (_,i) => ({
    id:       `icmp_f${i+1}`,
    src:      `10.0.${rndInt(1,5)}.${rndInt(1,254)}`,
    dst:      `10.0.${rndInt(1,5)}.${rndInt(1,254)}`,
    proto:    'ICMP',
    type:     'Echo Request',
    icmp_id:  '0xBEEF',
    icmp_seq: i + 1,
    ttl:      rndInt(50,200),
    len:      84,
    checksum: '0x' + rndHex(4),
    payload:  crypto.randomBytes(56).toString('hex'),
  }));

  // TCP/UDP noise
  const noise = [
    {id:'n1', src:'10.0.1.5',  dst:'10.0.1.1',  proto:'TCP', port:443,  ttl:64,  len:60,   checksum:'0x'+rndHex(4), payload:'TLSv1.3 Client Hello',         flags:'SYN'},
    {id:'n2', src:'10.0.1.1',  dst:'10.0.1.5',  proto:'TCP', port:443,  ttl:64,  len:60,   checksum:'0x'+rndHex(4), payload:'TLSv1.3 Server Hello',         flags:'SYN-ACK'},
    {id:'n3', src:'10.0.1.1',  dst:'10.0.1.5',  proto:'TCP', port:443,  ttl:64,  len:1460, checksum:'0x'+rndHex(4), payload:'[Encrypted Application Data]', flags:'ACK'},
    {id:'n4', src:'10.0.2.10', dst:'8.8.8.8',   proto:'UDP', port:53,   ttl:64,  len:45,   checksum:'0x'+rndHex(4), payload:'DNS Query: hackwave.io A',     flags:'-'},
    {id:'n5', src:'8.8.8.8',   dst:'10.0.2.10', proto:'UDP', port:53,   ttl:118, len:61,   checksum:'0x'+rndHex(4), payload:'DNS Response: 104.21.33.7',    flags:'-'},
    {id:'n6', src:'172.16.5.2',dst:'172.16.5.1',proto:'TCP', port:22,   ttl:128, len:52,   checksum:'0x'+rndHex(4), payload:'SSH-2.0-OpenSSH_8.9',          flags:'SYN'},
    {id:'n7', src:'10.0.4.1',  dst:'10.0.4.2',  proto:'TCP', port:3306, ttl:64,  len:78,   checksum:'0x'+rndHex(4), payload:'MySQL Handshake v10',          flags:'SYN-ACK'},
    {id:'n8', src:'10.0.3.1',  dst:'10.0.3.255',proto:'ARP', port:null, ttl:null,len:42,   checksum:'0x'+rndHex(4), payload:'Who has 10.0.3.50?',           flags:'-'},
    {id:'n9', src:'10.0.1.1',  dst:'10.0.1.5',  proto:'TCP', port:443,  ttl:64,  len:20,   checksum:'0x'+rndHex(4), payload:'[FIN-ACK]',                    flags:'FIN-ACK'},
    {id:'n10',src:'10.0.5.1',  dst:'10.0.5.2',  proto:'TCP', port:8443, ttl:64,  len:66,   checksum:'0x'+rndHex(4), payload:'HTTPS POST /api/data',         flags:'PSH-ACK'},
    {id:'n11',src:'10.0.6.1',  dst:'10.0.6.2',  proto:'UDP', port:5353, ttl:255, len:73,   checksum:'0x'+rndHex(4), payload:'mDNS Query: _http._tcp.local', flags:'-'},
  ];

  const allPackets = shuffle([...realICMP, ...fakeICMP, ...noise]).map((p,i)=>({...p,frame:i+1}));

  res.json({
    capture: { interface:'eth0', filter:'host 192.168.99.4 or icmp', duration:'8.441s', packets:allPackets.length },
    frames:  allPackets,
    stats:   { tcp:6, udp:3, icmp:9, arp:1, top_talker:'192.168.99.4', anomalies:2 },
  });
});

// ── /api/reverse — Stage 5: RABBIT HOLE (polyglot) ───────────────────────────
// Decodes to "Xk3R" — fails verify. Code also contains a unicode ref to /api/osint.
app.get('/api/reverse', ensureUnlocked(5), (req, res) => {
  const decoy = 'Xk3R';
  const ue = [...decoy].map(c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0')).join('');
  const code = `/* HackWave Loader v0.9 — DO NOT DISTRIBUTE */
!function(e,t){
  var _$={
    _0x1:'\\u0048\\u0057',
    _0x2:${JSON.stringify(ue)},
    _0x3:function(s){return s.split('').map(c=>String.fromCharCode(c.charCodeAt(0))).join('');}
  };
  /* ref: \\u002f\\u0061\\u0070\\u0069\\u002f\\u006f\\u0073\\u0069\\u006e\\u0074 */
  console.log(_$._0x3(_$._0x2));
}(window,document);`.trim();

  res.json({ module:'loader.min.js', version:'0.9.4', code, exports:['init','destroy'] });
});

// ── /api/osint — Stage 6: OSINT (Caesar-encoded riddle) ──────────────────────
// Cross-confirms "f2K1". The key clue is Caesar-encoded with shift=17.
// Player must decode the Caesar clue to get the confirmation.
app.get('/api/osint', ensureUnlocked(6), (req, res) => {
  // "foxtrot two Kilo one" → Caesar+17 → encode
  const realClue = 'foxtrot two Kilo one';
  const encodedClue = rot(realClue, 17);

  res.json({
    target: 'HackWave Security Research Group',
    intelligence: [
      { source:'LinkedIn (archived 2024-02-14)',
        excerpt:'Lead researcher: "Segment 2 always starts lowercase letter + digit. Length: 4."' },
      { source:'GitHub commit 3f9a2c1 (2024-01-30)',
        excerpt:'Segment delimiter changed to underscore. Segment 2 length capped at 4.' },
      { source:'Pastebin (cached, shift unknown)',
        // Caesar+17 encoded clue — player must figure out the shift
        excerpt: `Encoded test vector: "${encodedClue}". Shift unknown. Confirmed valid in staging.` },
      { source:'HackerNews (2024-03-10)',
        excerpt:'Stage 2 crypto output matches the OSINT clue. Cross-reference confirmed.' },
    ],
    red_herrings: [
      { source:'Reddit r/netsec',   excerpt:'HW{f4k3_0s1nt_tr4p} — nice try.' },
      { source:'Twitter @hw_bot',   excerpt:'Segment 2 is NOT "a1B2". Keep digging.' },
      { source:'Pastebin (other)',  excerpt:rot('foxtrot two Lima three', 5)+' — staging only.' },
    ],
  });
});

// ── /api/order — Stage 7: Logic (prime-indexed positions) ────────────────────
// Cross-confirms "mZ8q".
// Response contains a long noise string. Fragment chars are at prime indices (2,3,5,7).
// String is 64 chars, rest are random printable ASCII.
// Additionally the string is ROT13'd before sending.
app.get('/api/order', ensureUnlocked(7), (req, res) => {
  const frag = 'mZ8q';
  const primes = [2, 3, 5, 7]; // 0-indexed positions

  // Build 64-char string with fragment at prime positions
  const arr = Array.from({length:64}, () => String.fromCharCode(rndInt(33,126)));
  primes.forEach((p,i) => { arr[p] = frag[i]; });
  const plainStr = arr.join('');

  // ROT13 the whole string before sending
  const encoded = rot(plainStr, 13);

  // Also include 5 decoy encoded candidates (same as before) to add confusion
  function encCand(val) {
    return toB64(xorHex(vigenere(val,'ctf'),'hw'));
  }
  const decoys = shuffle([encCand('nA9r'),encCand('kY7p'),encCand('Xk3R'),encCand('L0pD'),encCand('9xA7')]);

  res.json({
    challenge: 'Two paths. One truth.',
    // Path A: the encoded string
    stream: encoded,
    stream_length: encoded.length,
    // Path B: decoy candidates
    candidates: decoys,
    note: 'One of these paths leads to a confirmed fragment from a previous stage.',
    checksum: crypto.createHash('sha256').update(encoded).digest('hex').slice(0,8),
  });
});

// ── RABBIT HOLE 2: /api/debug ─────────────────────────────────────────────────
app.get('/api/debug', (req, res) => {
  res.json({
    mode:           'debug',
    warning:        'This endpoint should not be exposed.',
    internal_token: toB64url(rot('HW{d3bug_m0d3_4ct1v3}', 5)),
    stack:          'Error: Unauthorized\n    at auth.js:42\n    at router.js:18',
    env:            { NODE_ENV:'development', PORT:3001, DEBUG:'true' },
    fragment_hint:  rot(toB64('pQ2m'), 3),  // decoy fragment
  });
});

// ── RABBIT HOLE 3: /api/token ─────────────────────────────────────────────────
app.get('/api/token', (req, res) => {
  const fakePayload = Buffer.from(JSON.stringify({
    sub:'ctf_user', fragment:'pQ2m', iat:Math.floor(Date.now()/1000), exp:Math.floor(Date.now()/1000)+3600
  })).toString('base64url');
  res.json({ access_token:`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${fakePayload}.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`, token_type:'Bearer', expires_in:3600 });
});

// ── RABBIT HOLE 4: /api/config ────────────────────────────────────────────────
// Returns a fake config with a "secret_key" that looks like a fragment
app.get('/api/config', (req, res) => {
  res.json({
    version:    '2.4.1',
    secret_key: toB64url(xorHex('Rk9L','ab')),  // decoy
    db_host:    '10.0.0.5',
    cache_ttl:  300,
    flags: {
      enable_debug: false,
      maintenance:  false,
      // Looks like a real flag but wrong
      internal_flag: rot(toB64('HW{c0nf1g_r4bb1t_h0l3}'), 9),
    },
  });
});

// ── /api/submit ───────────────────────────────────────────────────────────────
app.post('/api/submit', submitLimiter, (req, res) => {
  const token = req.headers['x-session-token'];
  const { flag } = req.body;

  if (!flag || typeof flag !== 'string') return res.status(400).json({ success:false, message:'No flag.' });
  const sess = getSession(token);
  if (!sess || !sess.unlocked.has(8)) return res.status(403).json({ success:false, message:'Stage 8 not unlocked.' });

  const FINAL = 'HW{9xA7_f2K1_mZ8q_L0pD}';
  const a = Buffer.alloc(64,0); const b = Buffer.alloc(64,0);
  a.write(flag.trim()); b.write(FINAL);

  if (!crypto.timingSafeEqual(a,b)) {
    return setTimeout(() => res.status(400).json({ success:false, message:'Incorrect.' }), 1000);
  }

  sess.completedAt = Date.now();
  const elapsed = sess.solvedAt[1] ? Math.round((sess.completedAt - sess.solvedAt[1])/1000) : 0;
  return res.json({ success:true, message:'Challenge complete.', score:1337, rank:'Elite Hacker', time_seconds:elapsed });
});

// ── /api/status ───────────────────────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  const sess = getSession(req.headers['x-session-token']);
  if (!sess) return res.json({ unlocked:[1], solved:[] });
  return res.json({ unlocked:[...sess.unlocked], solved:Object.keys(sess.solvedAt).map(Number) });
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error:'Not found.' }));

app.listen(PORT, () => console.log(`[HackWave CTF — HARD MODE] http://localhost:${PORT}`));
