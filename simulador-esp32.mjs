#!/usr/bin/env node
/**
 * ╔══════════════════════════════════════════════════════╗
 * ║       Simulador ESP32 — Wick Ryan Server            ║
 * ║   Emula o firmware (esp32-wick-ryan-site.ino)       ║
 * ║   para desenvolvimento local sem hardware real.     ║
 * ╚══════════════════════════════════════════════════════╝
 *
 * Uso:
 *   node simulador-esp32.mjs
 *   Abra http://localhost:3000
 *
 * Rotas implementadas (mesmas do firmware):
 *   /  ← Página principal (index.html)
 *   /analytics ← Dashboard de analytics
 *   /analytics.html ← Dashboard (serveStatic)
 *   /export.json ← Dados de analytics em JSON
 *   /hotspot-detect.html ← Portal cativo (iOS)
 *   /generate_204 ← Portal cativo (Android)
 *   /connecttest.txt ← Portal cativo (Windows)
 *   /success.txt ← Portal cativo (macOS)
 *   /* ← Captura qualquer rota (portal cativo)
 *   /esp32-status ← Informações simuladas do ESP32
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ====================================================================
// 🛠️ CONFIGURACAO — Edite aqui os valores conforme necessario
// ====================================================================

// --- PORTA E HOST ---
const PORT = parseInt(process.env.PORT || '3000', 10);   // Porta do servidor
const HOST = process.env.HOST || '0.0.0.0';                // Host (0.0.0.0 = todas interfaces)

// --- DIRETORIO DE ARQUIVOS ESTATICOS ---
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');             // Pasta com os arquivos do site

// --- DADOS SIMULADOS DO ESP32 ---
// Estes valores aparecem no dashboard /esp32-status
// Altere para testar diferentes cenarios
const ESP32_CONFIG = {
  ssid: 'WickRyan-ESP32',    // Nome da rede WiFi simulada
  password: 'amazonas2025',   // Senha da rede WiFi simulada
  ip: '192.168.4.1',          // IP simulado do ESP32
  modelo: 'ESP32 WROOM-32',   // Modelo do chip
  flashTotal: 4 * 1024 * 1024, // 4 MB
  ramTotal: 320 * 1024,       // 320 KB
};

// ====================================================================
// FIM DA CONFIGURACAO
// ====================================================================

// ── Cores ANSI (CLI bonito) ──
const C = {
  reset: '\x1b[0m',
  gold: '\x1b[38;2;252;193;4m',
  green: '\x1b[38;2;0;200;100m',
  red: '\x1b[38;2;255;80;80m',
  cyan: '\x1b[38;2;80;200;255m',
  dim: '\x1b[38;2;140;140;140m',
  bold: '\x1b[1m',
  clear: '\x1b[2J\x1b[H',
};

// ── Estado simulado do ESP32 (runtime) ──
const esp32 = {
  ssid: ESP32_CONFIG.ssid,
  password: ESP32_CONFIG.password,
  ip: ESP32_CONFIG.ip,
  startTime: Date.now(),
  accessCount: 0,
  bleActive: true,
  dnsActive: true,
  freeHeap: 180 * 1024,       // 180 KB livres simulados
  // Simula Preferences (NVS)
  prefs: { acessos: 0 },
  logs: [], // Logs diários simulados
};

// ── Helpers ──
function timestamp() {
  const d = new Date();
  return d.toLocaleTimeString('pt-BR', { hour12: false });
}

function log(tag, msg, color = C.dim) {
  console.log(`  ${C.dim}[${timestamp()}]${C.reset} ${color}${tag.padEnd(10)}${C.reset} ${msg}`);
}

function nowISO() {
  return new Date().toISOString().split('T')[0]; // YYYY-MM-DD
}

// ── Boot do ESP32 (simulado) ──
function printBootSequence() {
  console.log(C.clear);
  console.log(`\n  ${C.gold}${C.bold}╔══════════════════════════════════════╗${C.reset}`);
  console.log(`  ${C.gold}${C.bold}║     Wick Ryan ESP32 — Simulador      ║${C.reset}`);
  console.log(`  ${C.gold}${C.bold}║    Ambiente de desenvolvimento local  ║${C.reset}`);
  console.log(`  ${C.gold}${C.bold}╚══════════════════════════════════════╝${C.reset}\n`);

  log('BOOT', 'Inicializando...', C.cyan);

  // Simulando inicialização do LittleFS
  setTimeout(() => {
    log('FS', 'LittleFS montado.', C.green);
    log('FS', 'Arquivos no LittleFS:', C.dim);

    // Lista os arquivos reais da pasta data/
    try {
      const files = fs.readdirSync(DATA_DIR);
      files.forEach(f => {
        const stat = fs.statSync(path.join(DATA_DIR, f));
        log('FS', `  /${f} (${stat.size} bytes)`);
      });
    } catch {
      log('FS', '  (pasta data/ não encontrada)', C.red);
    }

    // WiFi
    setTimeout(() => {
      log('WIFI', `${C.bold}Modo AP${C.reset} - Rede criada: ${C.gold}${esp32.ssid}${C.reset}`, C.green);
      log('WIFI', `IP: ${C.cyan}${esp32.ip}${C.reset}`);
      log('WIFI', `Senha: ${C.dim}${esp32.password}${C.reset}`);

      // DNS
      setTimeout(() => {
        log('DNS', 'Iniciado na porta 53 — Capturando domínios para portal cativo', C.green);

        // BLE
        setTimeout(() => {
          log('BLE', `${C.bold}Beacon iBeacon iniciado!${C.reset}`, C.green);
          log('BLE', `  UUID: ${C.dim}4fafc201-1fb5-459e-8fcc-c5c9c331914b${C.reset}`);
          log('BLE', `  Major: 1  Minor: 1`);

          // NTP
          setTimeout(() => {
            log('NTP', 'Sincronizado (UTC-4)');

            // Pronto!
            setTimeout(() => {
              log('HTTP', `${C.bold}Servidor HTTP iniciado!${C.reset}`, C.green);

              console.log(`\n  ${C.gold}${C.bold}╔══════════════════════════════════════╗${C.reset}`);
              console.log(`  ${C.gold}${C.bold}║         ESP32 PRONTO! 🚀             ║${C.reset}`);
              console.log(`  ${C.gold}${C.bold}╚══════════════════════════════════════╝${C.reset}`);
              console.log(`\n  ${C.dim}URL:   ${C.reset}${C.cyan}http://localhost:${PORT}${C.reset}`);
              console.log(`  ${C.dim}WiFi:  ${C.reset}${C.gold}${esp32.ssid}${C.reset}`);
              console.log(`  ${C.dim}Senha: ${C.reset}${C.dim}${esp32.password}${C.reset}`);
              console.log(`  ${C.dim}Analytics:${C.reset} http://localhost:${PORT}/analytics`);
              console.log(`  ${C.dim}Status:${C.reset}   http://localhost:${PORT}/status`);
              console.log(`\n  ${C.dim}Pressione Ctrl+C para parar o simulador.${C.reset}\n`);
            }, 200);
          }, 300);
        }, 400);
      }, 300);
    }, 300);
  }, 500);
}

// ── Funções de Analytics (simulando o código do firmware) ──
function registrarAcesso(pagina, req) {
  esp32.prefs.acessos = (esp32.prefs.acessos || 0) + 1;
  esp32.accessCount++;

  const hoje = nowISO();
  esp32.logs.push({
    data: hoje,
    timestamp: Date.now(),
    pagina,
    ip: req?.socket?.remoteAddress || '192.168.4.x',
    userAgent: (req?.headers?.['user-agent'] || 'Navegador padrão').slice(0, 80),
  });

  if (esp32.logs.length > 1000) esp32.logs.shift();

  log('ANALYTICS', `Acesso #${esp32.accessCount} - ${pagina}`, C.cyan);
}

function exportarJSON() {
  // Conta logs por dia
  const logsPorDia = {};
  const ultimosAcessos = esp32.logs.slice(-50).reverse().map(l => ({
    data: new Date(l.timestamp).toLocaleString('pt-BR'),
    pagina: l.pagina,
    ip: l.ip,
    userAgent: l.userAgent || 'Navegador padrão',
  }));

  esp32.logs.forEach(l => {
    logsPorDia[l.data] = (logsPorDia[l.data] || 0) + 1;
  });

  const logsArray = Object.entries(logsPorDia).map(([data, count]) => ({
    data: `/logs/${data}.txt`,
    tamanho: count * 50,
    acessos: count,
  }));

  return JSON.stringify({
    total: esp32.prefs.acessos,
    pagina: 'Wick Ryan ESP32 (Simulador)',
    logs: logsArray,
    ultimosAcessos,
    estatisticas: {
      paginasPopulares: getPaginasPopulares(),
      horarioPico: getHorarioPico(),
    },
    simulador: true,
    uptime: Math.floor((Date.now() - esp32.startTime) / 1000) + 's',
  });
}

function getPaginasPopulares() {
  const count = {};
  esp32.logs.forEach(l => {
    count[l.pagina] = (count[l.pagina] || 0) + 1;
  });
  return Object.entries(count)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([pagina, total]) => ({ pagina, total }));
}

function getHorarioPico() {
  const horas = {};
  esp32.logs.forEach(l => {
    const hora = new Date(l.timestamp).getHours();
    const faixa = `${String(hora).padStart(2,'0')}:00 - ${String(hora).padStart(2,'0')}:59`;
    horas[faixa] = (horas[faixa] || 0) + 1;
  });
  return Object.entries(horas)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([faixa, total]) => ({ faixa, total }));
}

// ── Servidor HTTP ──
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
};

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
    return true;
  } catch {
    return false;
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method;

  // ── Log da requisição ──
  const coloredMethod = method === 'GET' ? `${C.cyan}${method}${C.reset}` : `${C.gold}${method}${C.reset}`;
  console.log(`  ${C.dim}[${timestamp()}]${C.reset} ${coloredMethod} ${pathname}`);
  const userAgent = req.headers['user-agent'] || 'Desconhecido';

  // ── Rotas ──

  // ROTA: /esp32-status (info simulada — não existe no firmware real, é extra do simulador)
  if (pathname === '/status') {
    const uptime = Math.floor((Date.now() - esp32.startTime) / 1000);
    const hours = Math.floor(uptime / 3600);
    const mins = Math.floor((uptime % 3600) / 60);
    const secs = uptime % 60;
    const paginasPop = getPaginasPopulares();
    const horariosPico = getHorarioPico();

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ESP32 Status — Simulador</title>
<style>
body{background:#0a0a0a;color:#f5f5f0;font-family:system-ui,sans-serif;padding:2rem;max-width:56rem;margin:0 auto;}
h1{font-family:Georgia,serif;color:#fcc104;}
h2{font-family:Georgia,serif;color:#fcc104;font-size:1.25rem;margin-top:2rem;}
.card{background:#141414;border:1px solid rgba(255,255,255,.1);padding:1.5rem;margin:1rem 0;}
.row{display:flex;justify-content:space-between;padding:.5rem 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:.9rem;}
.label{color:#a8a8a0;}
.value{color:#f5f5f0;font-family:'Courier New',monospace;}
.gold{color:#fcc104;}
.bar-bg{background:#222;height:1rem;border-radius:2px;margin:.5rem 0;overflow:hidden;}
.bar-fill{background:linear-gradient(90deg,#fcc104,#ffd23a);height:100%;transition:width 1s;}
a{color:#fcc104;}
.back{color:#a8a8a0;text-decoration:none;font-size:.875rem;}
.back:hover{color:#fcc104;}
table{width:100%;border-collapse:collapse;font-size:.8rem;}
th{text-align:left;color:#fcc104;font-family:'Courier New',monospace;font-size:.65rem;letter-spacing:.1em;text-transform:uppercase;padding:.5rem .25rem;border-bottom:1px solid rgba(252,193,4,.3);}
td{padding:.4rem .25rem;border-bottom:1px solid rgba(255,255,255,.05);color:#a8a8a0;font-size:.78rem;}
td:first-child{color:#f5f5f0;font-family:'Courier New',monospace;font-size:.72rem;}
.log-ip{color:#a8a8a0;font-size:.7rem;}
pre{background:#111;padding:1rem;overflow-x:auto;color:#a8a8a0;font-size:.75rem;}
.tag{display:inline-block;padding:.1rem .4rem;background:rgba(252,193,4,.1);border:1px solid rgba(252,193,4,.2);font-size:.65rem;color:#fcc104;font-family:'Courier New',monospace;}
.stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;}
@media(max-width:600px){.stats-grid{grid-template-columns:1fr;}}
</style></head><body>
<a href="/" class="back">&larr; Voltar ao site</a>
<h1>🔧 ESP32 Status</h1>
<p style="color:#a8a8a0;font-size:.875rem;">Informações do microcontrolador e analytics</p>
<div class="card">
  <div class="row"><span class="label">Modelo</span><span class="value">ESP32 WROOM-32</span></div>
  <div class="row"><span class="label">Modo</span><span class="value gold">Access Point</span></div>
  <div class="row"><span class="label">SSID</span><span class="value">${esp32.ssid}</span></div>
  <div class="row"><span class="label">IP</span><span class="value">${esp32.ip}</span></div>
  <div class="row"><span class="label">Uptime</span><span class="value">${hours}h ${mins}m ${secs}s</span></div>
  <div class="row"><span class="label">Flash</span><span class="value">4 MB (Huge APP: 55% usado)</span></div>
  <div class="row"><span class="label">RAM livre</span><span class="value">${esp32.freeHeap} bytes (~55%)</span></div>
  <div class="row"><span class="label">BLE Beacon</span><span class="value gold">${esp32.bleActive ? 'Ativo' : 'Inativo'}</span></div>
  <div class="row"><span class="label">DNS Captivo</span><span class="value gold">${esp32.dnsActive ? 'Ativo' : 'Inativo'}</span></div>
</div>

<div class="card">
  <div style="font-size:.75rem;color:#a8a8a0;margin-bottom:.75rem;">Uso da RAM: ~55% (180 KB livres de 320 KB)</div>
  <div class="bar-bg"><div class="bar-fill" style="width:45%"></div></div>
  <div style="font-size:.75rem;color:#a8a8a0;margin-top:.75rem;">Uso da Flash: ~55% (1.749 KB de 3.145 KB)</div>
  <div class="bar-bg"><div class="bar-fill" style="width:55%"></div></div>
</div>

<h2>📊 Estatísticas</h2>
<div class="stats-grid">
  <div class="card" style="margin:0;">
    <div style="font-size:2.5rem;font-family:Georgia,serif;color:#fcc104;line-height:1;">${esp32.prefs.acessos}</div>
    <div style="font-size:.72rem;font-family:'Courier New',monospace;letter-spacing:.2em;text-transform:uppercase;color:#a8a8a0;margin-top:.5rem;">Total de acessos</div>
  </div>
  <div class="card" style="margin:0;">
    <div style="font-size:.85rem;color:#a8a8a0;margin-bottom:.75rem;font-family:'Courier New',monospace;letter-spacing:.1em;">Páginas mais acessadas</div>
    ${paginasPop.map(p => `<div class="row"><span class="label">${p.pagina}</span><span class="value gold">${p.total}x</span></div>`).join('') || '<div style="color:#a8a8a0;font-size:.8rem;">Nenhum acesso ainda</div>'}
  </div>
</div>

<h2>🕐 Horários de pico</h2>
<div class="card">
  ${horariosPico.map(h => `
    <div class="row" style="font-size:.82rem;">
      <span class="label">${h.faixa}</span>
      <span class="value gold">${h.total} acessos</span>
    </div>`).join('') || '<div style="color:#a8a8a0;font-size:.8rem;">Nenhum acesso ainda</div>'}
</div>

<h2>📋 Últimos acessos (200)</h2>
<div class="card" style="padding:0;overflow-x:auto;">
  <table>
    <thead><tr><th>Data/Hora</th><th>Página</th><th>IP</th><th>Navegador</th></tr></thead>
    <tbody>
${esp32.logs.slice(-200).reverse().map(l => `      <tr><td>${new Date(l.timestamp).toLocaleString('pt-BR')}</td><td><span class="tag">${l.pagina}</span></td><td class="log-ip">${l.ip || '192.168.4.x'}</td><td style="font-size:.7rem;color:#666;">${(l.userAgent || 'Navegador').slice(0,40)}</td></tr>`).join('\n') || '      <tr><td colspan="4" style="text-align:center;color:#a8a8a0;padding:2rem;">Nenhum acesso registrado</td></tr>'}
    </tbody>
  </table>
</div>
<p style="display:flex;gap:1rem;"><a href="/export.json">📥 Exportar JSON</a> <a href="/analytics">📊 Dashboard Analytics</a></p>
<script>setTimeout(()=>location.reload(),10000)</script>
</body></html>`);
    return;
  }

  // ── Rotas do firmware real ──

  // ROTA: /export.json
  if (pathname === '/export.json') {
    registrarAcesso('/export.json', req);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(exportarJSON());
    return;
  }

  // ROTA: /analytics (redirect)
  if (pathname === '/analytics') {
    registrarAcesso('/analytics', req);
    res.writeHead(302, { 'Location': '/analytics.html' });
    res.end();
    return;
  }

  // ROTA: /hotspot-detect.html (Portal Cativo iOS)
  if (pathname === '/hotspot-detect.html') {
    log('CAPTIVE', 'iOS detectado! Redirecionando...', C.gold);
    registrarAcesso('/', req);
    res.writeHead(302, { 'Location': '/' });
    res.end();
    return;
  }

  // ROTA: /generate_204 (Portal Cativo Android)
  if (pathname === '/generate_204') {
    log('CAPTIVE', 'Android detectado! Redirecionando...', C.gold);
    registrarAcesso('/', req);
    res.writeHead(302, { 'Location': '/' });
    res.end();
    return;
  }

  // ROTA: /connecttest.txt (Portal Cativo Windows)
  if (pathname === '/connecttest.txt') {
    log('CAPTIVE', 'Windows NCSI detectado!', C.gold);
    registrarAcesso('/', req);
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Microsoft NCSI');
    return;
  }

  // ROTA: /success.txt (Portal Cativo macOS)
  if (pathname === '/success.txt') {
    log('CAPTIVE', 'macOS detectado! Redirecionando...', C.gold);
    registrarAcesso('/', req);
    res.writeHead(302, { 'Location': '/' });
    res.end();
    return;
  }

  // ── Arquivos estáticos ──
  // Tenta servir da pasta data/
  let filePath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.join(DATA_DIR, filePath);

  // Segurança: garantir que não sai da pasta data/
  if (!fullPath.startsWith(DATA_DIR)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  if (serveStaticFile(res, fullPath)) {
    // ⚠️ NOTA: o firmware real NÃO conta acessos diretos à página principal.
    // O contador só é incrementado nas rotas de portal cativo (hotspot-detect,
    // generate_204, etc.) e no onNotFound. Mantemos o mesmo comportamento aqui.
    // Caso queira ver contagem, use as rotas de captive portal.
    return;
  }

  // ── 404: Qualquer outra rota (simula onNotFound do firmware) ──
  log('CAPTIVE', `Redirecionando requisição desconhecida: ${pathname}`, C.gold);
  registrarAcesso('/', req);
  res.writeHead(302, { 'Location': '/' });
  res.end();
});

// ── Iniciar ──
printBootSequence();

server.listen(PORT, HOST, () => {
  // Boot logs já estão sendo mostrados com setTimeout, então não precisa printar aqui
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log(`\n  ${C.gold}${C.bold}╔══════════════════════════════════════╗${C.reset}`);
  console.log(`  ${C.gold}${C.bold}║       ESP32 Simulador parado.        ║${C.reset}`);
  console.log(`  ${C.gold}${C.bold}║   Total de acessos: ${String(esp32.accessCount).padEnd(13)}║${C.reset}`);
  console.log(`  ${C.gold}${C.bold}╚══════════════════════════════════════╝${C.reset}\n`);
  process.exit(0);
});
