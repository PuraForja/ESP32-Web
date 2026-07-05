# 📋 TASKS — Wick Ryan ESP32 · Vibe Flow

> **Workflow:** PRD → SPEC → ✅ Tarefas → PLAN → IMPLEMENT
> **Data:** 05/07/2026
> **Decisões do usuário validadas em:** 05/07/2026

---

## 🔷 FASE A — Infraestrutura (ESP32 Firmware)

### T01: Portal Cativo (v1.1) — Página abre sozinha
**Arquivo:** `esp32-wick-ryan-site.ino`
**Bibliotecas novas:** `DNSServer.h`
**Descrição:** Quando o celular conecta no WiFi do ESP32, a página do Wick Ryan **abre automaticamente** — sem digitar nada.
**Como funciona:** O DNS captura as tentativas de teste de conectividade do celular (iOS, Android, Windows) e redireciona para a página.
- [ ] Adicionar `#include <DNSServer.h>`
- [ ] Criar instância `DNSServer dns`
- [ ] Iniciar DNS em `setup()` capturando todos os domínios (`*`)
- [ ] Adicionar rota `/hotspot-detect.html` (iOS) → serve index.html
- [ ] Adicionar rota `/generate_204` (Android) → redireciona 302 pra `/`
- [ ] Adicionar rota `/connecttest.txt` (Windows) → resposta 200
- [ ] Alterar `onNotFound` para redirecionar ao index.html em vez de página 404
- [ ] Chamar `dns.processNextRequest()` no `loop()`

### T02: BLE Beacon (v2.1) — Notificação Bluetooth
**Arquivo:** `esp32-wick-ryan-site.ino`
**Bibliotecas novas:** `BLEDevice.h`, `BLEBeacon.h`
**Descrição:** O ESP32 emite um sinal Bluetooth que faz o celular de quem está perto receber uma notificação: "Rede WiFi com conteúdo disponível".
- [ ] Adicionar `#include <BLEDevice.h>`, `<BLEBeacon.h>`, `<BLEUtils.h>`, `<BLEServer.h>`
- [ ] Criar função `setupBLE()` com configuração iBeacon
- [ ] Definir UUID `4fafc201-1fb5-459e-8fcc-c5c9c331914b`, Major 1, Minor 1
- [ ] Iniciar advertising no `setup()`
- [ ] Atualizar `loop()` para manter BLE ativo

---

## 🔷 FASE B — Funcionalidades

### T03: Links Externos — Opção A (RF-14)
**Arquivo:** `data/index.html`
**Descrição:** Quando o usuário clica num link externo (WhatsApp, Instagram, etc.), o link abre em nova aba e mostra uma instrução para desconectar do WiFi. Ao desconectar, a aba carrega pelos dados móveis.
- [ ] **HTML:** Identificar links externos com classe `.external-link`
- [ ] **JS:** Interceptar clique em links externos
- [ ] **JS:** Abrir link em `window.open(url, '_blank')`
- [ ] **JS:** Exibir toast/modal com instrução: "Desconecte-se do WiFi WickRyan-ESP32 para acessar este link"
- [ ] **HTML:** Estilizar o toast/modal consistente com o tema

### T04: QR Code do WiFi (RF-15) — ❌ Não implementado no ESP32
**Status:** 🔄 Produção externa
**Descrição:** O QR Code para conectar no WiFi **não é gerado pelo ESP32**. Será produzido externamente (gráfica, panfleto de campanha). O ESP32 apenas fornece os dados:
- **SSID:** WickRyan-ESP32
- **Senha:** amazonas2025
- **Formato QR:** `WIFI:S:WickRyan-ESP32;T:WPA;P:amazonas2025;;`

Arquivo data/index.html tem apenas um comentário documentando esses dados para referência.
- [x] Removido: gerador QR Code inline (não necessário)

### T05: Contador de Acessos + Analytics (v2.0)
**Arquivos:** `esp32-wick-ryan-site.ino` + `data/index.html`
**Bibliotecas novas:** `Preferences.h`
**Descrição:** Sistema para coletar dados de acesso: total de visitas, horários, páginas acessadas. Dashboard simples.
- [ ] **INO:** Adicionar `#include <Preferences.h>`
- [ ] **INO:** Registrar cada acesso com timestamp via middleware
- [ ] **INO:** Armazenar dados em Preferences + LittleFS (Nível 2)
- [ ] **INO:** Criar rota `/analytics` com dashboard HTML inline
- [ ] **INO:** Criar rota `/export.json` para exportar dados brutos
- [ ] **HTML:** (dashboard é servido inline pelo ESP32)

### T06: Imagens Reais (RF-12) — v2.3
**Arquivos:** `data/hero.jpg`, `data/about.jpg`, `data/candidato.jpg`, `data/jaguar.png`
**Origem:** Repositório GitHub [`Devstao/wick-ryan-site`](https://github.com/Devstao/wick-ryan-site) — pasta `src/assets/`
**Descrição:** Substituir placeholders CSS por fotos reais de Wick Ryan.

| Imagem | Origem | Tamanho | Uso |
|---|---|---|---|
| `hero.jpg` | `wick-hero.jpg` (1.7 MB → 30 KB) | 30 KB | Retrato principal no Hero |
| `about.jpg` | `wick-about.jpg` (2.4 MB → 44 KB) | 44 KB | Foto na seção Sobre |
| `candidato.jpg` | `wick-candidato.jpg` (948 KB → 3 KB) | 3 KB | Selo "Pré-candidato" no Footer |
| `jaguar.png` | `jaguar.png` (118 KB → 6 KB) | 6 KB | Silhueta decorativa onça |

**Processo de compressão:** Python/Pillow — redimensionamento LANCZOS + qualidade JPEG 50-55

---

## 🐛 Bugs Corrigidos

### B01: Toast "Entendi" não fechava
**Sintoma:** Botão "Entendi, voltar ao site" no overlay de link externo não funcionava.
**Causa:** Função `closeToast()` definida dentro do callback `DOMContentLoaded`, mas o HTML usava `onclick="closeToast()"` que busca no escopo global.
**Correção:** Movido `closeToast()` para o escopo global (antes do `DOMContentLoaded`).

### B02: Placeholders de imagem sem conteúdo real
**Sintoma:** Fotos do Wick Ryan não apareciam — só gradientes com iniciais "WR".
**Causa:** Site original tinha 7 fotos que foram convertidas para placeholders CSS.
**Correção:** Imagens importadas do repositório GitHub `Devstao/wick-ryan-site` e comprimidas com Pillow.

---

## 🛡️ Itens Removidos (por decisão do usuário)

| Item | Motivo |
|------|--------|
| ❌ Modo STA + Fallback (v1.2) | Sem utilidade para o caso de uso |
| ❌ Transição automática WiFi→4G | Tecnicamente inviável (SO bloqueia) |

---

## 🛡️ Quality Gates

Cada tarefa só avança após:
1. ✅ Código revisado (code-reviewer-deepseek-flash)
2. ✅ Validação de sintaxe C++ (arduino-cli --verify)
3. ✅ Aprovação do usuário (ask_user)

---

## 🔧 Ferramentas de Desenvolvimento

### Simulador ESP32 Local
**Arquivo:** `simulador-esp32.mjs`
**Dependências:** Node.js (v18+)
**Descrição:** Servidor de desenvolvimento que emula o firmware do ESP32 no computador.

**Uso:**
```bash
node simulador-esp32.mjs
# Abra http://localhost:3000
```

**Rotas implementadas (mesmas do firmware real):**

| Rota | Descrição |
|---|---|
| `/` | Página principal (index.html) |
| `/analytics` | Dashboard de analytics |
| `/analytics.html` | Dashboard (servido diretamente) |
| `/export.json` | Dados de analytics em JSON |
| `/hotspot-detect.html` | Portal cativo (iOS) — redirect `/` |
| `/generate_204` | Portal cativo (Android) — redirect `/` |
| `/connecttest.txt` | Portal cativo (Windows) — resposta 200 |
| `/success.txt` | Portal cativo (macOS) — redirect `/` |
| `/*` | Captura qualquer rota (portal cativo) |
| `/esp32-status` | Dashboard com stats simulados do ESP32 (extra) |

**Funcionalidades:**
- ✅ Boot simulado com logs coloridos (LittleFS, WiFi, DNS, BLE, NTP)
- ✅ Contador de acessos em memória (simula Preferences NVS)
- ✅ Logs diários simulados (simula LittleFS)
- ✅ Portal cativo com rotas de detecção por SO
- ✅ Dashboard `/esp32-status` com RAM, flash, uptime, logs
- ✅ Graceful shutdown com sumário de acessos
- ✅ Porta configurável via `PORT` (ex: `PORT=8080 node simulador-esp32.mjs`)

**Diferenças do firmware real:**
- BLE é apenas simulado (log) — não há hardware Bluetooth
- DNS é apenas simulado — não há servidor DNS real na porta 53
- Analytics usa memória RAM, não NVS/LittleFS
- Rota `/esp32-status` é extra (não existe no firmware)
