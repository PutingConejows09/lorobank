const express = require("express");
const { pool } = require("../db");
const router = express.Router();

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  res.redirect("/dashboard/login");
}

// Login page
router.get("/login", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inbox — Sign In</title>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  :root{--bg:#0a0a0f;--surface:#13131a;--border:#1e1e2e;--accent:#7c6aff;--accent2:#ff6a9b;--text:#e8e8f0;--muted:#5a5a78}
  body{background:var(--bg);color:var(--text);font-family:'DM Mono',monospace;min-height:100vh;display:flex;align-items:center;justify-content:center;overflow:hidden}
  body::before{content:'';position:fixed;inset:0;background:radial-gradient(ellipse 60% 50% at 50% 0%,rgba(124,106,255,.15),transparent),radial-gradient(ellipse 40% 40% at 80% 80%,rgba(255,106,155,.08),transparent);pointer-events:none}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:48px 40px;width:100%;max-width:400px;position:relative}
  .card::before{content:'';position:absolute;inset:-1px;border-radius:16px;background:linear-gradient(135deg,rgba(124,106,255,.3),transparent 50%,rgba(255,106,155,.15));z-index:-1}
  h1{font-family:'Syne',sans-serif;font-size:1.6rem;font-weight:800;letter-spacing:-.02em;margin-bottom:6px}
  .sub{color:var(--muted);font-size:.78rem;margin-bottom:32px}
  label{display:block;font-size:.72rem;color:var(--muted);margin-bottom:6px;letter-spacing:.08em;text-transform:uppercase}
  input{width:100%;background:#0d0d14;border:1px solid var(--border);border-radius:8px;padding:12px 14px;color:var(--text);font-family:'DM Mono',monospace;font-size:.88rem;outline:none;transition:border-color .2s}
  input:focus{border-color:var(--accent)}
  .field{margin-bottom:20px}
  button{width:100%;background:linear-gradient(135deg,var(--accent),var(--accent2));border:none;border-radius:8px;padding:13px;color:#fff;font-family:'Syne',sans-serif;font-size:.95rem;font-weight:700;cursor:pointer;letter-spacing:.02em;transition:opacity .2s;margin-top:8px}
  button:hover{opacity:.85}
  .err{background:rgba(255,80,80,.1);border:1px solid rgba(255,80,80,.3);border-radius:8px;padding:10px 14px;color:#ff8080;font-size:.8rem;margin-bottom:18px}
</style>
</head>
<body>
<div class="card">
  <h1>📬 Your Inbox</h1>
  <p class="sub">Enter your dashboard password to continue</p>
  ${req.query.err ? '<div class="err">Wrong password. Try again.</div>' : ''}
  <form method="POST" action="/dashboard/login">
    <div class="field"><label>Password</label><input type="password" name="password" autofocus placeholder="••••••••"></div>
    <button type="submit">Enter Inbox →</button>
  </form>
</div>
</body></html>`);
});

router.post("/login", (req, res) => {
  if (req.body.password === process.env.DASHBOARD_PASSWORD) {
    req.session.authenticated = true;
    res.redirect("/dashboard");
  } else {
    res.redirect("/dashboard/login?err=1");
  }
});

router.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/dashboard/login");
});

// Main dashboard
router.get("/", requireAuth, async (req, res) => {
  const { rows: files } = await pool.query(
    `SELECT id, original_name, mimetype, size, label, uploaded_at FROM files ORDER BY uploaded_at DESC LIMIT 100`
  );
  const { rows: jsons } = await pool.query(
    `SELECT id, source, payload, received_at FROM json_records ORDER BY received_at DESC LIMIT 100`
  );
  const { rows: feedbacks } = await pool.query(
    `SELECT id, name, email, category, rating, message, submitted_at FROM feedback ORDER BY submitted_at DESC LIMIT 100`
  );
  const { rows: stats } = await pool.query(
    `SELECT (SELECT COUNT(*) FROM files) AS files, (SELECT COUNT(*) FROM json_records) AS jsons, (SELECT COUNT(*) FROM feedback) AS feedbacks, (SELECT AVG(rating) FROM feedback) AS avg_rating`
  );
  const s = stats[0];

  function timeAgo(date) {
    const d = new Date(date), now = new Date();
    const diff = Math.floor((now - d) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes/1024).toFixed(1)} KB`;
    return `${(bytes/1048576).toFixed(1)} MB`;
  }

  function stars(n) {
    if (!n) return '<span style="color:var(--muted)">—</span>';
    return '★'.repeat(n) + '☆'.repeat(5-n);
  }

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inbox Dashboard</title>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  :root{--bg:#080810;--surface:#0f0f1a;--surface2:#13131f;--border:#1a1a2e;--accent:#7c6aff;--accent2:#ff6a9b;--green:#4cffb0;--yellow:#ffd166;--text:#e2e2f0;--muted:#4a4a68;--muted2:#6a6a88}
  body{background:var(--bg);color:var(--text);font-family:'DM Mono',monospace;min-height:100vh}
  body::before{content:'';position:fixed;top:0;left:0;right:0;height:300px;background:radial-gradient(ellipse 70% 60% at 50% -20%,rgba(124,106,255,.12),transparent);pointer-events:none;z-index:0}

  /* NAV */
  nav{position:sticky;top:0;z-index:100;background:rgba(8,8,16,.85);backdrop-filter:blur(20px);border-bottom:1px solid var(--border);padding:0 32px;display:flex;align-items:center;justify-content:space-between;height:56px}
  .nav-brand{font-family:'Syne',sans-serif;font-weight:800;font-size:1.1rem;display:flex;align-items:center;gap:8px}
  .dot{width:8px;height:8px;border-radius:50%;background:var(--green);box-shadow:0 0 8px var(--green);animation:pulse 2s infinite}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
  .nav-actions{display:flex;gap:12px;align-items:center}
  .tabs{display:flex;gap:2px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;padding:3px}
  .tab{padding:5px 14px;border-radius:6px;border:none;background:transparent;color:var(--muted2);font-family:'DM Mono',monospace;font-size:.78rem;cursor:pointer;transition:all .15s;white-space:nowrap}
  .tab.active{background:var(--accent);color:#fff}
  .tab:hover:not(.active){background:var(--border);color:var(--text)}
  .logout{color:var(--muted);font-size:.75rem;text-decoration:none;padding:5px 10px;border-radius:6px;transition:color .15s}
  .logout:hover{color:var(--accent2)}

  /* LAYOUT */
  .main{max-width:1100px;margin:0 auto;padding:32px 24px}

  /* STATS */
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:32px}
  .stat{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:20px;position:relative;overflow:hidden}
  .stat::after{content:'';position:absolute;top:0;left:0;right:0;height:2px}
  .stat:nth-child(1)::after{background:var(--accent)}
  .stat:nth-child(2)::after{background:var(--green)}
  .stat:nth-child(3)::after{background:var(--accent2)}
  .stat:nth-child(4)::after{background:var(--yellow)}
  .stat-val{font-family:'Syne',sans-serif;font-size:2rem;font-weight:800;line-height:1}
  .stat-label{color:var(--muted2);font-size:.72rem;margin-top:6px;text-transform:uppercase;letter-spacing:.06em}

  /* PANELS */
  .panel{display:none}
  .panel.active{display:block}

  /* SECTION HEADER */
  .section-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
  .section-title{font-family:'Syne',sans-serif;font-weight:700;font-size:1rem}
  .badge{background:var(--surface2);border:1px solid var(--border);border-radius:20px;padding:2px 10px;font-size:.72rem;color:var(--muted2)}

  /* TABLE */
  .table-wrap{background:var(--surface);border:1px solid var(--border);border-radius:12px;overflow:hidden}
  table{width:100%;border-collapse:collapse}
  th{padding:10px 16px;text-align:left;font-size:.68rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);border-bottom:1px solid var(--border);background:var(--surface2)}
  td{padding:12px 16px;font-size:.8rem;border-bottom:1px solid rgba(255,255,255,.03);vertical-align:top}
  tr:last-child td{border-bottom:none}
  tr:hover td{background:rgba(124,106,255,.04)}
  .empty{text-align:center;color:var(--muted);padding:40px;font-size:.85rem}

  /* BADGES */
  .chip{display:inline-block;padding:2px 8px;border-radius:4px;font-size:.7rem}
  .chip-file{background:rgba(124,106,255,.15);color:#a89bff}
  .chip-json{background:rgba(76,255,176,.1);color:#4cffb0}
  .chip-fb{background:rgba(255,106,155,.1);color:#ff8ab5}

  /* FILE DOWNLOAD LINK */
  a.dl{color:var(--accent);text-decoration:none;font-size:.78rem}
  a.dl:hover{text-decoration:underline}

  /* JSON payload */
  .payload{max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted2);font-size:.75rem}

  /* DELETE BTN */
  .del{background:transparent;border:1px solid rgba(255,80,80,.2);color:rgba(255,80,80,.6);border-radius:4px;padding:2px 8px;font-size:.68rem;cursor:pointer;font-family:inherit;transition:all .15s}
  .del:hover{background:rgba(255,80,80,.1);color:#ff6060;border-color:rgba(255,80,80,.4)}

  /* STARS */
  .stars{color:var(--yellow);letter-spacing:1px;font-size:.85rem}

  /* EMPTY STATE */
  .empty-state{text-align:center;padding:60px 20px;color:var(--muted)}
  .empty-state .icon{font-size:2.5rem;margin-bottom:12px;opacity:.4}
  .empty-state p{font-size:.82rem;line-height:1.6}

  @media(max-width:700px){.stats{grid-template-columns:repeat(2,1fr)}.main{padding:16px 12px}nav{padding:0 16px}.tabs .tab{padding:5px 10px;font-size:.72rem}}
</style>
</head>
<body>
<nav>
  <div class="nav-brand"><span class="dot"></span> Your Inbox</div>
  <div class="nav-actions">
    <div class="tabs">
      <button class="tab active" onclick="showTab('files',this)">📁 Files</button>
      <button class="tab" onclick="showTab('json',this)">📄 JSON</button>
      <button class="tab" onclick="showTab('feedback',this)">💬 Feedback</button>
    </div>
    <a href="/dashboard/logout" class="logout">Sign out</a>
  </div>
</nav>

<div class="main">
  <!-- STATS -->
  <div class="stats">
    <div class="stat">
      <div class="stat-val">${s.files}</div>
      <div class="stat-label">Files received</div>
    </div>
    <div class="stat">
      <div class="stat-val">${s.jsons}</div>
      <div class="stat-label">JSON payloads</div>
    </div>
    <div class="stat">
      <div class="stat-val">${s.feedbacks}</div>
      <div class="stat-label">Feedback entries</div>
    </div>
    <div class="stat">
      <div class="stat-val">${s.avg_rating ? parseFloat(s.avg_rating).toFixed(1) : '—'}</div>
      <div class="stat-label">Avg. rating</div>
    </div>
  </div>

  <!-- FILES PANEL -->
  <div class="panel active" id="panel-files">
    <div class="section-header">
      <span class="section-title">Uploaded Files</span>
      <span class="badge">${files.length} files</span>
    </div>
    <div class="table-wrap">
      ${files.length === 0 ? '<div class="empty-state"><div class="icon">📁</div><p>No files yet.<br>Send a file to <code>POST /files/upload</code></p></div>' : `
      <table>
        <thead><tr><th>File</th><th>Type</th><th>Size</th><th>Label</th><th>Received</th><th></th></tr></thead>
        <tbody>
          ${files.map(f => `<tr>
            <td><a class="dl" href="/files/${f.id}" download="${f.original_name}">⬇ ${f.original_name}</a></td>
            <td><span class="chip chip-file">${f.mimetype.split('/')[1] || f.mimetype}</span></td>
            <td>${formatSize(f.size)}</td>
            <td>${f.label ? `<span style="color:var(--muted2)">${f.label}</span>` : '—'}</td>
            <td style="color:var(--muted2)">${timeAgo(f.uploaded_at)}</td>
            <td><button class="del" onclick="del('/files/${f.id}',this)">Delete</button></td>
          </tr>`).join('')}
        </tbody>
      </table>`}
    </div>
  </div>

  <!-- JSON PANEL -->
  <div class="panel" id="panel-json">
    <div class="section-header">
      <span class="section-title">JSON Payloads</span>
      <span class="badge">${jsons.length} records</span>
    </div>
    <div class="table-wrap">
      ${jsons.length === 0 ? '<div class="empty-state"><div class="icon">📄</div><p>No JSON yet.<br>Send a payload to <code>POST /json</code></p></div>' : `
      <table>
        <thead><tr><th>ID</th><th>Payload</th><th>Source</th><th>Received</th><th></th></tr></thead>
        <tbody>
          ${jsons.map(j => `<tr>
            <td style="color:var(--muted2);font-size:.7rem">${j.id.split('-')[0]}…</td>
            <td><span class="payload" title="${JSON.stringify(j.payload).replace(/"/g,'&quot;')}">${JSON.stringify(j.payload)}</span></td>
            <td style="color:var(--muted2);font-size:.75rem">${j.source}</td>
            <td style="color:var(--muted2)">${timeAgo(j.received_at)}</td>
            <td><button class="del" onclick="del('/json/${j.id}',this)">Delete</button></td>
          </tr>`).join('')}
        </tbody>
      </table>`}
    </div>
  </div>

  <!-- FEEDBACK PANEL -->
  <div class="panel" id="panel-feedback">
    <div class="section-header">
      <span class="section-title">Feedback</span>
      <span class="badge">${feedbacks.length} entries</span>
    </div>
    <div class="table-wrap">
      ${feedbacks.length === 0 ? '<div class="empty-state"><div class="icon">💬</div><p>No feedback yet.<br>Send to <code>POST /feedback</code></p></div>' : `
      <table>
        <thead><tr><th>From</th><th>Message</th><th>Rating</th><th>Category</th><th>When</th><th></th></tr></thead>
        <tbody>
          ${feedbacks.map(f => `<tr>
            <td>
              <div style="font-size:.8rem">${f.name || '<span style="color:var(--muted)">Anonymous</span>'}</div>
              ${f.email ? `<div style="color:var(--muted2);font-size:.72rem">${f.email}</div>` : ''}
            </td>
            <td style="max-width:240px">${f.message}</td>
            <td><span class="stars">${stars(f.rating)}</span></td>
            <td><span class="chip chip-fb">${f.category}</span></td>
            <td style="color:var(--muted2)">${timeAgo(f.submitted_at)}</td>
            <td><button class="del" onclick="del('/feedback/${f.id}',this)">Delete</button></td>
          </tr>`).join('')}
        </tbody>
      </table>`}
    </div>
  </div>
</div>

<script>
function showTab(name, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  btn.classList.add('active');
}

async function del(url, btn) {
  if (!confirm('Delete this entry?')) return;
  const res = await fetch(url, { method: 'DELETE' });
  if (res.ok) btn.closest('tr').remove();
  else alert('Failed to delete');
}
</script>
</body></html>`);
});

module.exports = router;
