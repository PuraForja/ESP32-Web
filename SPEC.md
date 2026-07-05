# SPEC — Technical Specification

> **Site Institucional Wick Ryan no ESP32**
> Versão: 1.4 · Data: 05/07/2026
> ✅ **Status:** Todas as features implementadas (v1.1, v2.0, v2.1, v2.2, v2.3)
>
> 📌 **Propósito deste documento:** Especificar COMO o sistema foi implementado —
> arquitetura, decisões técnicas, componentes, configurações e fluxos.
>
> Este documento assume que você leu o `PRD.md` (o QUÊ e POR QUÊ).
>
> 📖 **Documentos relacionados:**
> - [PRD.md](./PRD.md) — Product Requirements Document
> - [README.md](./README.md) — Guia de instalação e uso

---

## Índice

1. [Visão Geral da Arquitetura](#1-visao-geral-da-arquitetura)
   - 1.1 [Diagrama de Fluxo](#11-diagrama-de-fluxo)
   - 1.2 [Stack Técnica](#12-stack-técnica)
   - 1.3 [Fluxo de Inicialização](#13-fluxo-de-inicialização)
   - 1.4 [Fluxo do Usuário (completo)](#14-fluxo-do-usuário-completo)
2. [Decisões Técnicas (ADRs)](#2-decisoes-tecnicas-adrs)
3. [Estrutura do Projeto](#3-estrutura-do-projeto)
4. [Componentes](#4-componentes)
5. [Configuração](#5-configuracao)
6. [API / Rotas](#6-api--rotas)
7. [Considerações de Performance](#7-consideracoes-de-performance)
8. [Limitações Conhecidas](#8-limitacoes-conhecidas)
9. [Features Futuras](#9-features-futuras)
10. [Apêndices](#10-apendices)

---

## 1. Visão Geral da Arquitetura

### 1.1 Diagrama de Fluxo

```
┌──────────┐     ┌──────────┐     ┌───────────┐     ┌──────────┐
│  Cliente  │────▶│  WiFi AP  │────▶│   HTTP    │────▶│  LittleFS │
│ (celular) │◀────│ (ESP32)   │◀────│  Server   │◀────│  /dados   │
└──────────┘     └──────────┘     └───────────┘     └──────────┘
                      │                 │
                      │           ┌─────┴──────┐
                      │           │   Rotas    │
                      │           ├────────────┤
                      │           │ GET / → index.html│
                      │           │ 404 → PAGE_404  │
                      │           └────────────┘
                      │
                 ┌────┴─────┐
                 │  Clientes │
                 │  WiFi     │
                 │  (até ~10)│
                 └──────────┘
```

### 1.2 Stack Técnica

```
┌──────────────────────────────────────────────────┐
│              Hardware: ESP32                      │
│   (Dual-core 240MHz · 520KB SRAM · 4MB Flash)    │
├──────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────────┐  │
│  │ ESPAsyncWeb  │  │      LittleFS            │  │
│  │ Server       │  │  (Flash File System)     │  │
│  │ (Assíncrono) │  │  index.html (~48KB)      │  │
│  └──────────────┘  └──────────────────────────┘  │
│  ┌──────────────────────────────────────────────┐ │
│  │            WiFi (AP / STA)                   │ │
│  └──────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────┐ │
│  │         BLE Beacon (BLEDevice.h)             │ │
│  │   (Anúncio da rede WiFi via Bluetooth)       │ │
│  └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

### 1.3 Fluxo de Inicialização

```mermaid
sequenceDiagram
    participant ESP as ESP32
    participant FS as LittleFS
    participant Wifi as WiFi
    participant BLE as BLE Beacon
    participant Srv as WebServer

    ESP->>FS: begin()
    FS-->>ESP: OK / mounted
    ESP->>Wifi: softAP("WickRyan-ESP32")
    Wifi-->>ESP: AP ready (192.168.4.1)
    ESP->>BLE: start() — anuncia WiFi via BLE
    BLE-->>ESP: Beacon ativo
    ESP->>Srv: serveStatic("/", LittleFS, "/")
    ESP->>Srv: onNotFound → PAGE_404
    ESP->>Srv: begin()
    Srv-->>ESP: Listening on port 80
    Note over ESP: loop() → processa BLE + delay(1000)
```

### 1.4 Fluxo do Usuário (completo)

```mermaid
sequenceDiagram
    participant Celular
    participant ESP as ESP32
    participant BLE as BLE Beacon
    participant WiFi as WiFi AP
    participant Web as Web Server
    participant FS as LittleFS
    participant Online as Internet (dados móveis)

    Note over ESP: setup()
    ESP->>BLE: start() — anuncia rede WiFi
    ESP->>WiFi: softAP("WickRyan-ESP32")
    ESP->>Web: server.begin()

    Note over Celular: Ação 1: QR Code no panfleto
    Celular-->>WiFi: Escaneia QR → conecta WiFi
    WiFi-->>Celular: Conectado (192.168.4.x)
    Celular->>Web: GET /
    Web->>FS: read index.html
    FS-->>Web: HTML ~48KB
    Web-->>Celular: Página institucional (offline)

    Note over Celular: Ação 4: Link externo
    Celular->>Web: CLICK link online
    Web-->>Celular: ALERTA "Ative dados móveis"
    Celular->>Online: Ativa 4G/5G → site completo
```

---

## 2. Decisões Técnicas (ADRs)

> **Architecture Decision Records** — Decisões importantes com contexto e consequências.

### ADR-001: LittleFS + ESPAsyncWebServer (em vez de PROGMEM)

| Campo | Detalhe |
|---|---|
| **Contexto** | Precisávamos servir uma página HTML de ~48KB no ESP32 |
| **Opção A** | HTML embutido no sketch via `PROGMEM` + `WebServer.h` nativo |
| **Opção B** | HTML em arquivo separado no LittleFS + `ESPAsyncWebServer` |
| **Decisão** | **Opção B** — LittleFS + ESPAsyncWebServer |
| **Motivo** | Manutenção mais fácil (HTML separado), suporta múltiplas conexões simultâneas, melhor performance para arquivos > 10KB |
| **Consequência** | Requer instalação de 2 bibliotecas extras (AsyncTCP + ESPAsyncWebServer) e upload separado do LittleFS |
| **Trade-off** | Mais complexo na configuração inicial, mas muito mais flexível para evoluir |

### ADR-002: Modo Access Point como padrão

| Campo | Detalhe |
|---|---|
| **Contexto** | O ESP32 pode operar como AP (cria rede própria) ou STA (conecta em WiFi existente) |
| **Opção A** | Apenas modo AP — standalone, sem depender de infraestrutura |
| **Opção B** | Apenas modo STA — depende de WiFi doméstico/evento |
| **Opção C** | Modo STA com fallback para AP |
| **Decisão** | **Opção A como padrão** (define `WIFI_MODE_AP`), com suporte a STA via `#define WIFI_MODE_STA` |
| **Motivo** | O caso de uso principal é em eventos sem internet. STA é opção secundária |
| **Consequência** | Usuário precisa alternar manualmente entre modos (comentar/descomentar `#define`) |

### ADR-003: HTML autossuficiente (single-file)

| Campo | Detalhe |
|---|---|
| **Contexto** | A página precisa de HTML, CSS, JS e ícones |
| **Opção A** | Múltiplos arquivos no LittleFS (index.html, style.css, app.js) |
| **Opção B** | Único arquivo HTML com CSS e JS inline |
| **Decisão** | **Opção B** — single-file autossuficiente |
| **Motivo** | Menos requisições HTTP = carregamento mais rápido. Simplifica o upload do LittleFS (1 arquivo) |
| **Consequência** | Arquivo HTML maior (~48KB vs ~30KB se separado), mas ainda bem abaixo do limite de 100KB |

### ADR-004: Fontes do sistema (sem Google Fonts)

| Campo | Detalhe |
|---|---|
| **Contexto** | O site original usava Google Fonts (Playfair Display, etc.) |
| **Opção A** | Google Fonts — requer internet |
| **Opção B** | Fontes do sistema (`system-ui, Georgia, 'Courier New'`) |
| **Decisão** | **Opção B** — system font stack |
| **Motivo** | ESP32 opera offline. Fontes do sistema carregam instantaneamente e não ocupam espaço |
| **Consequência** | Aparência varia um pouco entre SOs, mas mantém identidade visual consistente |

### ADR-005: SVG inline em vez de biblioteca de ícones

| Campo | Detalhe |
|---|---|
| **Contexto** | Site original usava lucide-react (~15 ícones) |
| **Opção A** | lucide-react ou Font Awesome — inviável (dependência externa) |
| **Opção B** | SVG inline (~1KB cada) |
| **Decisão** | **Opção B** — SVG inline |
| **Motivo** | Zero dependências, tamanho mínimo, escala sem perder qualidade |
| **Consequência** | Mais trabalhoso de criar/adicionar novos ícones, mas cada ícone é ~1KB |

### ADR-006: BLE Beacon para descoberta da rede WiFi ✅

| Campo | Detalhe |
|---|---|
| **Contexto** | O usuário precisa saber que existe uma rede WiFi com conteúdo disponível sem procurar ativamente |
| **Opção A** | Apenas QR Code no panfleto — usuário precisa ver o panfleto |
| **Opção B** | BLE Beacon — ESP32 anuncia a rede via Bluetooth, celular recebe notificação |
| **Opção C** | NFC tags — requer hardware extra |
| **Decisão** | **Opção B** — BLE Beacon (iBeacon) |
| **Motivo** | BLE é nativo do ESP32, consome pouca energia (~1 mA), funciona em segundo plano no celular sem app |
| **Consequência** | +~15 KB de RAM para stack BLE, +~5 KB de flash |
| **Status** | ✅ **Implementado** — `setupBLE()` no firmware ativo desde v2.1 |

### ADR-007: Transição Offline → Online — Análise Crítica e Decisão

| Campo | Detalhe |
|---|---|
| **Contexto** | O site é servido offline (WiFi ESP32 sem internet). O usuário pode clicar em links para conteúdo externo. Como fazer essa transição? |
| **Restrição fundamental** | O sistema operacional do celular **não roteia tráfego seletivamente por URL entre WiFi e dados móveis** — por questões de segurança e privacidade. Um site ou Access Point malicioso poderia manipular essa rota para interceptar dados. |
| **Hipótese A — Abrir link em nova aba** | O navegador tenta carregar via WiFi → DNS lookup falha → timeout → erro. ❌ Não funciona. |
| **Hipótese B — Reduzir sinal WiFi para ativar Wi-Fi Assist** | O ESP32 reduz a potência do rádio ao mínimo. Problemas: (1) DNS falha em milissegundos, antes do Wi-Fi Assist ativar (leva 15-30s). (2) Se o portal cativo responde aos testes de conectividade, o SO **nunca** ativa Wi-Fi Assist — ele acredita que o WiFi tem internet. (3) A página offline morre junto com o sinal fraco. ❌ Não funciona. |
| **Hipótese C — DNS próprio no ESP32** | O ESP32 resolve domínios externos com IPs reais. O DNS resolve, mas o TCP/HTTP ainda tenta conectar via WiFi (sem internet) e falha. DNS é só o começo — o tráfego continua preso. ❌ Não funciona. |
| **Hipótese D — ESP32 como proxy (AP+STA+NAT)** | ESP32 opera em modo híbrido: AP para usuários + STA conectado à internet do local. Roteia tráfego entre interfaces. ⚠️ **Funciona tecnicamente**, mas **depende de haver internet no local** — o que contradiz o caso de uso principal (eventos sem internet). |
| **Decisão final** | **Modal adaptativo:** a página detecta via JS o estado do ESP32 e se comporta de duas formas: (1) Se ESP32 tem internet (STA conectado) → link abre normalmente via proxy. (2) Se ESP32 está offline puro → modal **informativo** com link copiável, QR Code e instruções para o usuário sair do ambiente offline. |
| **Motivo** | É a única abordagem que funciona em **todos** os cenários, é honesta com o usuário e não tenta contornar limitações de segurança do SO. |
| **Consequência** | +~3 KB de JS inline na página HTML (modal adaptativo + QR Code). Nenhuma alteração no firmware para este cenário. O modo híbrido (AP+STA+NAT) fica como feature separada (v1.2). |

---

## 3. Estrutura do Projeto

```
esp32-wick-ryan-site/
├── PRD.md                        ← Product Requirements (O QUE / POR QUE)
├── SPEC.md                       ← Technical Specification (COMO) ← você está aqui
├── README.md                     ← Instalação e uso
├── TASKS.md                      ← Lista de tarefas
├── simulador-esp32.mjs           ← Simulador local (Node.js)
├── esp32-wick-ryan-site.ino      ← Sketch Arduino (firmware do ESP32)
└── data/
    ├── index.html                ← Página HTML autossuficiente (~52KB)
    ├── analytics.html            ← Dashboard de analytics (~1KB)
    ├── hero.jpg                  ← Foto retrato Wick Ryan (30 KB)
    ├── about.jpg                 ← Foto institucional Wick Ryan (44 KB)
    ├── candidato.jpg             ← Selo "Pré-candidato" (3 KB)
    └── jaguar.png                ← Silhueta decorativa onça (6 KB)
```

### Tamanho dos Arquivos

| Arquivo | Tamanho | Observação |
|---|---|---|
| `index.html` | ~52 KB | Página HTML com imagens (medido) |
| `analytics.html` | ~1 KB | Dashboard de analytics |
| `hero.jpg` | 30 KB | Retrato de Wick Ryan (Hero) |
| `about.jpg` | 44 KB | Foto institucional (About) |
| `candidato.jpg` | 3 KB | Selo "Pré-candidato" no Footer |
| `jaguar.png` | 6 KB | Silhueta decorativa (Hero + About) |
| **Total LittleFS** | **~136 KB** | 13% de 1MB (Huge APP) |
| `esp32-wick-ryan-site.ino` | ~4.9 KB | Código do firmware |
| `simulador-esp32.mjs` | ~8 KB | Simulador Node.js (dev) |

---

## 4. Componentes

### 4.1 Sketch Arduino (`esp32-wick-ryan-site.ino`)

**Responsabilidade:** Inicializar hardware, configurar WiFi, iniciar servidor web.

**Estrutura do código:**

```
esp32-wick-ryan-site.ino
├── Includes (WiFi.h, AsyncTCP.h, ESPAsyncWebServer.h, LittleFS.h, BLEDevice.h)
├── Configuração de Rede (#define WIFI_MODE_AP / STA)
├── PAGE_404 (HTML inline para páginas não encontradas)
├── setup()
│   ├── Serial.begin(115200)
│   ├── LittleFS.begin(true)  ← monta sistema de arquivos
│   ├── Lista arquivos no LittleFS (debug)
│   ├── WiFi.mode() + softAP() ou begin()
│   ├── server.serveStatic("/", LittleFS, "/")
│   ├── server.onNotFound(PAGE_404)
│   └── server.begin()
└── loop()
    └── delay(1000)  ← servidor é assíncrono, não precisa de handleClient()
```

**Bibliotecas necessárias:**

| Biblioteca | Função | Origem |
|---|---|---|
| `WiFi.h` | Gerenciamento WiFi | Nativa (ESP32 core) |
| `AsyncTCP.h` | TCP assíncrono | [ESP32Async/AsyncTCP](https://github.com/ESP32Async/AsyncTCP) |
| `ESPAsyncWebServer.h` | Servidor HTTP assíncrono | [ESP32Async/ESPAsyncWebServer](https://github.com/ESP32Async/ESPAsyncWebServer) |
| `LittleFS.h` | Sistema de arquivos em flash | Nativa (ESP32 core) |
| ~~`BLEDevice.h`~~ BLE (v2.1) | BLE Beacon (futuro, v2.1) | Nativa (ESP32 core) |

### 4.2 Página HTML (`data/index.html`)

**Responsabilidade:** Apresentar o conteúdo institucional de Wick Ryan.

**Estrutura de seções:**

```
index.html
├── <head>
│   ├── Meta tags (charset, viewport, OG, Twitter)
│   └── <style> (~15KB de CSS inline)
│       ├── Reset & Base
│       ├── Variáveis CSS (cores, espaçamentos)
│       ├── Utilities (container, grid helpers)
│       ├── Componentes (nav, buttons, hero, about, timeline, plan, values, cta, footer)
│       └── Animações (fade-up, fade-in com IntersectionObserver)
├── <body>
│   ├── Nav (fixa, com backdrop-filter, menu mobile)
│   ├── Hero (título, subtítulo, estatísticas)
│   ├── Marquee (faixa animada com palavras-chave)
│   ├── Sobre (biografia + timeline)
│   ├── Plano (4 cards de propostas)
│   ├── Valores (6 cards de princípios)
│   ├── Contato (CTA + links WhatsApp)
│   ├── Footer (navegação, redes sociais, créditos)
│   └── <script> (~5KB de JS inline)
│       ├── Dados (const MARQUEE_WORDS, PROPOSALS, VALUES_DATA, TIMELINE)
│       ├── Ícones SVG (função getIcon com 10 ícones)
│       ├── Render functions (marquee, proposals, values, timeline)
│       ├── Mobile menu (toggle)
│       └── IntersectionObserver (animações de scroll)
```

**Dados injetados por JS:** — Conteúdos repetitivos (timeline, cards) são renderizados por JS para reduzir o HTML estático.

### 4.3 Servidor Web (ESPAsyncWebServer)

**Responsabilidade:** Receber requisições HTTP e servir os arquivos estáticos.

**Configuração:**

```cpp
// Servir arquivos estáticos da raiz do LittleFS
server.serveStatic("/", LittleFS, "/").setDefaultFile("index.html");

// Página 404 para qualquer rota não encontrada
server.onNotFound([](AsyncWebServerRequest *request) {
  request->send(200, "text/html", PAGE_404);
});

server.begin();
```

**Características:**
- Assíncrono — não bloqueia o `loop()`
- Múltiplas conexões simultâneas (≠ `WebServer.h` nativo que é síncrono)
- Compressão gzip automática (se o arquivo `.gz` existir ao lado do original)

### 4.4 LittleFS (Sistema de Arquivos)

**Responsabilidade:** Armazenar o `index.html` na flash do ESP32.

**Configuração:**
- Montado em `setup()` com `LittleFS.begin(true)` — o parâmetro `true` formata automaticamente se o sistema estiver corrompido
- Arquivos são copiados para a partição de dados via plugin ESP32 LittleFS Data Uploader ou PlatformIO

**Recomendação de partição:**
```
Tools → Partition Scheme → "Huge APP (3MB No OTA/1MB SPIFFS)"
Compile: arduino-cli compile --fqbn esp32:esp32:esp32:PartitionScheme=huge_app ...
```
Isso dá **3 MB para o firmware** e **1 MB para dados**. Necessário porque a biblioteca BLE (BLEDevice.h) aumenta o firmware para ~1.7 MB, que não cabe na partição Default de 1.2 MB. Com 1 MB de LittleFS, ainda temos espaço de sobra para ~50 KB de HTML + analytics.html.

### 4.5 BLE Beacon (BLEDevice) — ✅ Implementado (v2.1)

**Responsabilidade:** Anunciar a presença da rede WiFi do ESP32 via Bluetooth Low Energy.

**Status:** ✅ Implementado

**Funcionamento:**
- ESP32 atua como **BLE Beacon** (iBeacon)
- Transmite periodicamente um pacote contendo:
  - UUID: `4fafc201-1fb5-459e-8fcc-c5c9c331914b`
  - Major: 1, Minor: 1 (identificam o dispositivo e versão)
  - Manufacturer ID: 0x004C (Apple Inc. — formato iBeacon)
- Celulares próximos recebem o sinal mesmo com WiFi desligado
- Ao clicar na notificação, o celular abre a página do portal cativo

**Código implementado (no `setup()`):**
```cpp
void setupBLE() {
  BLEDevice::init("WickRyan-ESP32");
  BLEBeacon beacon;
  beacon.setManufacturerId(0x004C);
  beacon.setProximityUUID(BLEUUID(BEACON_UUID));
  beacon.setMajor(BEACON_MAJOR);
  beacon.setMinor(BEACON_MINOR);
  BLEAdvertisementData advertisementData;
  advertisementData.setManufacturerData(beacon.getData());
  pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->setAdvertisementData(advertisementData);
  pAdvertising->start();
}
```

### 4.6 Links Externos — Opção A ✅ (v2.2)

**Responsabilidade:** Quando o usuário clica num link externo (WhatsApp, Instagram, etc.), abrir em nova aba e exibir instrução para desconectar do WiFi.

**Status:** ✅ Implementado

**Por que não é automático?** O sistema operacional do celular **não permite** que uma página web controle o roteamento entre WiFi e dados móveis — isso seria um vetor de ataque de segurança. Não há contorno técnico.

**Fluxo implementado (Opção A):**
1. JS intercepta clique em links externos
2. Abre o link em `window.open(url, '_blank')`
3. Após 500ms, exibe toast/modal informativo:
   - "Desconecte-se do WiFi WickRyan-ESP32"
   - "Ative seus dados móveis (4G/5G)"
   - "Volte para a aba que abriu — ela carregará sozinha"
4. Quando o usuário desconecta do WiFi, a aba carrega pelos dados móveis

**Implementação (no `data/index.html`):**
- Toast overlay com CSS animado
- Interceptação de cliques via `document.addEventListener('click')`
- Função `isExternalLink()` para detectar links externos

### 4.7 QR Code do WiFi (RF-15) — Produção externa

**Responsabilidade:** Fornecer os dados da rede WiFi para que terceiros gerem o QR Code (panfletos, material gráfico).

**Status:** 🔄 Produção externa — não é gerado pelo ESP32

**Funcionamento:**
- O QR Code é gerado externamente (gráfica, design do panfleto)
- Dados para o QR Code: `WIFI:S:WickRyan-ESP32;T:WPA;P:amazonas2025;;`
- A pessoa aponta a câmera do celular para o QR Code impresso → conecta automaticamente no WiFi do ESP32
- O ESP32 apenas serve a página quando o usuário conectar

**Implementação:** Nenhuma no firmware ou HTML. Apenas documentação dos dados da rede.



## 5. Configuração

### 5.1 Modos de WiFi

O sketch suporta dois modos, controlados por `#define`:

```cpp
// Descomente APENAS UM dos defines abaixo:

#define WIFI_MODE_AP          // ← PADRÃO: ESP32 cria rede própria
// #define WIFI_MODE_STA       // ← Alternativa: conecta em WiFi existente
```

**Modo AP (Access Point):**

| Parâmetro | Valor |
|---|---|
| SSID | `WickRyan-ESP32` |
| Senha | `amazonas2025` |
| IP | `192.168.4.1` |
| Faixa DHCP | `192.168.4.2` – `192.168.4.10` |

**Modo STA (Station):**

| Parâmetro | Valor (exemplo) |
|---|---|
| SSID | Configurar no código |
| Senha | Configurar no código |
| IP | Atribuído pelo roteador |

### 5.2 Fallback (planejado para v1.2)

Quando o modo STA falha, o ESP32 deve automaticamente criar um AP de fallback. Código já esboçado no sketch atual:

```cpp
if (WiFi.status() != WL_CONNECTED) {
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP("WickRyan-ESP32", "amazonas2025");
}
```

### 5.3 Credenciais

Todas as credenciais ficam no topo do `esp32-wick-ryan-site.ino`:

```cpp
// ── CONFIGURAÇÃO DE REDE ──
#define WIFI_MODE_AP

#ifdef WIFI_MODE_STA
  const char* ssid     = "SEU_WIFI_SSID";
  const char* password = "SUA_SENHA_WIFI";
#else
  const char* ssid     = "WickRyan-ESP32";
  const char* password = "amazonas2025";
#endif
```

> ⚠️ **Segurança:** A senha do WiFi AP fica visível no código-fonte. Para produção, considere usar um sistema de configuração externa ou compilar antes de distribuir.

---

## 6. API / Rotas

| Método | Rota | Resposta | Descrição |
|---|---|---|---|
| `GET` | `/` | `index.html` (200) | Página principal |
| `GET` | `/analytics` | Redirect → `/analytics.html` | Dashboard de analytics |
| `GET` | `/analytics.html` | Dashboard client-side | Estatísticas de acesso |
| `GET` | `/export.json` | JSON | Dados brutos de analytics |
| `GET` | `/hotspot-detect.html` | Redirect → `/` | Portal cativo (iOS) |
| `GET` | `/generate_204` | Redirect → `/` | Portal cativo (Android) |
| `GET` | `/connecttest.txt` | `200 "Microsoft NCSI"` | Portal cativo (Windows) |
| `GET` | `/success.txt` | Redirect → `/` | Portal cativo (macOS) |
| `GET` | `/*` | Redirect → `/` | Captura qualquer outra URL via DNS |
---

## 7. Considerações de Performance

### 7.1 Uso de Memória

| Componente | RAM Estimada |
|---|---|
| WiFi stack | ~40 KB |
| TCP stack | ~30 KB |
| ESPAsyncWebServer | ~20 KB |
| LittleFS buffer | ~5 KB |
| Requisição HTTP (por cliente) | ~4 KB |
| **Total estimado** | **~100 KB** |
| **RAM livre** (de ~320 KB) | **~180 KB** |
| BLE stack | ~15 KB |
| BLE beacon advertising | ~5 KB |
| **Total estimado (com BLE)** | **~120 KB** |

> ℹ️ Com BLE ativo, o consumo de RAM sobe para ~120 KB, deixando ~180 KB livres — ainda confortável.

### 7.2 Tamanho do HTML

| Componente | Tamanho |
|---|---|
| HTML estrutura | ~8 KB |
| CSS inline | ~15 KB |
| JS inline (dados + lógica + ícones SVG) | ~5 KB |
| **Total** | **~48 KB** |

### 7.3 Gargalos Identificados

| Gargalo | Impacto | Mitigação |
|---|---|---|
| LittleFS I/O | ~5ms para ler 48KB | HTML é pequeno, delay imperceptível |
| WiFi AP throughput | ~1-3 MB/s teórico | Página de 48KB = ~15ms para transferir |
| RAM com múltiplos clientes | 4 clientes = ~16KB extras | Fácil dentro do budget de 220KB livres |
| Conexão simultânea | ESPAsyncWebServer suporta até ~10 conexões | Suficiente para uso em eventos |

### 7.4 Análise de Armazenamento (Flash de 4 MB) — Partição Huge APP

> 🔍 **Problema:** Com BLE ativado, o firmware excede 1.25 MB (partição Default). A solução é usar o esquema **Huge APP (3MB No OTA/1MB SPIFFS)**.

#### Partição da Flash — Huge APP

| Partição | Huge APP (3MB No OTA/1MB SPIFFS) |
|---|---|
| **Bootloader** | ~16 KB |
| **NVS (Preferences)** | ~20 KB |
| **Firmware (APP)** | **3 MB (3.145.728 bytes)** |
| **LittleFS (dados)** | **1 MB (1.048.576 bytes)** |
| **OTA** | Desabilitado |

#### Uso Atual (v1.3) — Compilado e Medido

| Componente | Tamanho | Onde Aloca |
|---|---|---|
| `index.html` | ~48 KB | LittleFS (partição de dados) |
| `analytics.html` | ~1 KB | LittleFS |
| **Firmware compilado** | **~1.749 KB** | Partição APP (de 3.145 KB) |

```
Situação atual:
┌──────────────────────────────────────────────────────────────┐
│ Flash de 4 MB (4.096 KB) — Esquema Huge APP (APP 3 MB)      │
├──────────────────────────┬───────────────────────────────────┤
│ Firmware: 1.749 KB       │ LittleFS: 49 KB                  │
│ (de 3.145 KB = 3 MB)     │ (de 1.048 KB = 1 MB)            │
│ ██████████████████████████████████████████░░░░░░░░░░░░░░░░  │
│ 55% usado                │ 5% usado                        │
├──────────────────────────┴───────────────────────────────────┤
│ Total usado: ~1.798 KB (44% dos 4 MB)                      │
│ Total livre: ~2.298 KB (56%)                                │
└──────────────────────────────────────────────────────────────┘
```

#### Resumo

| Métrica | Valor |
|---|---|
| **Flash total** | **4 MB** (4.096 KB) |
| **Partição APP** | **3 MB** (3.145 KB) |
| **Partição LittleFS (dados)** | **1 MB** (1.048 KB) |
| **Firmware atual (v1.3)** | **1.749 KB (55% da APP)** |
| **LittleFS hoje** | **49 KB (5% da partição)** |
| **Livre na partição APP** | **~1.396 KB** |
| **Livre no LittleFS** | **~999 KB** |

> ✅ **Conclusão:** O esquema Huge APP é necessário e suficiente para todas as features. Sobram ~1.4 MB de espaço no firmware e ~999 KB nos dados. A desvantagem é que **OTA (atualização over-the-air) fica desabilitado** — para atualizar o firmware, é necessário conectar via USB.
---

## 8. Limitações Conhecidas

| Limitação | Detalhe | Impacto |
|---|---|---|
| ~~Sem imagens reais~~ | ✅ **Resolvido** — fotos reais de Wick Ryan adicionadas (v2.3) | RF-12 implementado |
| **Senha em texto plano** | Credenciais WiFi no código-fonte | Risco de exposição se o código for compartilhado |
| **MAC randomization** | Celulares modernos randomizam MAC | Dificulta identificação de visitantes recorrentes |
| **NVS write endurance** | `registrarAcesso()` escreve na NVS a cada acesso | ~100k ciclos de escrita na flash |
| **Sem OTA** | Partição Huge APP desabilita atualização over-the-air | Requer USB para atualizar firmware |
| **Transição WiFi→4G manual** | Usuário precisa desconectar WiFi para acessar links externos | Não é automático (limitação do SO) |
---

## 9. Features Implementadas

Todas as features planejadas foram implementadas. Nenhuma feature futura pendente.

| Feature | Status | Versão | Implementação |
|---|---|---|---|
| **Portal Cativo (DNS + redirect)** | ✅ Implementado | v1.1 | `esp32-wick-ryan-site.ino` — DNSServer, rotas de detecção por SO, onNotFound redirect |
| **Contador de Acessos + Analytics** | ✅ Implementado | v2.0 | `esp32-wick-ryan-site.ino` — Preferences NVS + LittleFS logs + `/analytics.html` + `/export.json` |
| **BLE Beacon (iBeacon)** | ✅ Implementado | v2.1 | `esp32-wick-ryan-site.ino` — `setupBLE()` com BLEDevice + BLEBeacon |
| **Opção A (Links Externos)** | ✅ Implementado | v2.2 | `data/index.html` — Toast overlay com instruções ao clicar em link externo |
| **QR Code do WiFi (RF-15)** | 🔄 Produção externa | v2.2 | QR Code gerado por terceiros (gráfica/panfleto). ESP32 só fornece os dados da rede. |
| **Imagens Reais (RF-12)** | ✅ Implementado | v2.3 | `data/` — hero.jpg, about.jpg, candidato.jpg, jaguar.png (comprimidos: 81 KB total) |

### ❌ Itens Removidos (por decisão do usuário)

| Item | Motivo |
|---|---|
| Modo STA + Fallback (v1.2) | Sem utilidade para o caso de uso (eventos sem internet) |
| Transição automática WiFi→4G | Tecnicamente inviável (SO bloqueia por segurança) |
| Link externo com QR Code no modal | Substituído pela Opção A (mais simples) |

### 💡 Sugestões para Próximos Passos

| Ideia | Descrição | Esforço |
|---|---|---|
| **Compactação gzip** | Servir HTML comprimido (gzip) para carregar ainda mais rápido | Baixo |
| **Dashboard analytics mais rico** | Gráficos, página mais visitada, tempo de visita | Baixo (JS puro) |
| **App PWA offline-first** | Service Worker para experiência ainda mais suave | Médio |
| **Compactação gzip** | Servir HTML comprimido (gzip) para carregar ainda mais rápido | Baixo |

---

## 10. Apêndices

### Apêndice A: Especificações Técnicas do ESP32

> Referência completa do hardware utilizado neste projeto.

#### 🧩 Placa Detectada: ESP32 DevKit (padrão)

Com base na foto do hardware real, foi identificado:

| Característica | Valor | Comprovação |
|---|---|---|
| **Modelo** | ESP32 DevKit (WROOM-32) | Identificado visualmente — placa azul com pinos headers |
| **Flash** | **4 MB** (confirmado) | Padrão do WROOM-32; API `ESP.getFlashChipSize()` retorna 4 MB |
| **PSRAM** | **Não possui** (ausente) | Placas WROOM-32 não têm PSRAM; apenas WROVER têm |
| **SRAM** | 520 KB (~320 KB disponíveis) | Fixo no chip ESP32 |

> 📌 **Implicação:** Sem PSRAM, o orçamento de RAM é ~320 KB. O servidor web usa ~100 KB, então temos folga confortável. Porém, não é possível cachear arquivos grandes em RAM.

---

#### Processamento

| Componente | Especificação |
|---|---|
| **CPU** | Dual-core Xtensa LX6 (ou LX7 em variantes mais recentes) |
| **Clock** | 160 MHz a 240 MHz (variável conforme modelo) |
| **Arquitetura** | 32-bit |

#### Conectividade

- **Wi-Fi:** 802.11 b/g/n (2.4 GHz)
- **Bluetooth:** Bluetooth 4.2 / 5.0 + BLE (Bluetooth Low Energy)
- Ambos embutidos no chip — dispensa módulos externos

#### Memória

> 🔍 **Hardware real (detectado):** 4 MB Flash · SRAM 520 KB · **Sem PSRAM**

| Componente | Capacidade | Observação |
|---|---|---|
| **SRAM Interna** | 520 KB (~320 KB utilizáveis) | Suficiente para o servidor web (~100 KB) |
| **Flash Externa** | **4 MB** (confirmado no hardware real) | Faixa possível no chip: 4 MB a 16 MB |
| **PSRAM** | **Ausente** neste hardware (WROOM-32) | Suporte opcional disponível apenas em WROVER |

#### Periféricos

| Periférico | Detalhes |
|---|---|
| **GPIO** | Pinos multifuncionais (até 34 pinos) |
| **ADC** | Conversor analógico-digital de 12-bit (vários canais) |
| **DAC** | 2 canais de 8-bit |
| **PWM** | Saídas PWM via driver LEDC |
| **Touch** | Sensores de toque capacitivo (10 pinos) |
| **SPI** | 2–4 interfaces SPI |
| **I2C** | 2 interfaces I2C |
| **UART** | 3 interfaces UART |

#### Consumo de Energia

| Modo | Consumo |
|---|---|
| **Ativo (WiFi ligado)** | ~80–260 mA |
| **Modem-sleep** | ~5–20 mA |
| **Deep Sleep** | ~10–150 µA |
| **Hibernação** | ~2.5 µA (variante ultra-low-power) |

#### Armazenamento (Web Server)

- **LittleFS:** sistema de arquivos recomendado para servir páginas web
- **Flash particionada:** parte para firmware, parte para dados (data partition)
- Espaço típico para dados: **1 MB a 3 MB** (configurável via partition table)

#### Limitações para Servir Páginas Web

- RAM disponível para o servidor web: ~100-200 KB após pilhas de WiFi/TCP
- Arquivos grandes causam lentidão e podem falhar
- **Recomendação:** páginas HTML autossuficientes < 100 KB
- Imagens devem ser removidas ou extremamente comprimidas
- Fontes externas (Google Fonts) não são viáveis — usar fontes do sistema

#### Bibliotecas Principais

| Biblioteca | Descrição | Origem |
|---|---|---|
| `WiFi.h` | Gerenciamento WiFi | Nativa (ESP32 core) |
| `WebServer.h` | Servidor web síncrono | Nativa (ESP32 core) |
| `DNSServer.h` | Servidor DNS | Nativa (ESP32 core) |
| `ESPAsyncWebServer` | Servidor web assíncrono | 3º party |
| `AsyncTCP` | TCP assíncrono | 3º party |
| `LittleFS` | Sistema de arquivos em flash | Nativa (ESP32 core) |
| `Preferences.h` | Armazenamento NVS (chave-valor) | Nativa (ESP32 core) |
| `BLEDevice.h` | BLE (Bluetooth Low Energy) | Nativa (ESP32 core) |

#### Preço

- **Brasil:** R$ 25 a R$ 60 (dependendo do modelo e loja)

#### Links de Referência

| Recurso | URL |
|---|---|
| Site oficial ESP32 | https://www.espressif.com/ |
| Documentação técnica (ESP-IDF) | https://docs.espressif.com/projects/esp-idf/ |
| Arduino core ESP32 | https://github.com/espressif/arduino-esp32 |

### Apêndice B: Template de Portal Cativo

Para implementar portal cativo no futuro (v1.1), usar este template:

```cpp
#include <DNSServer.h>

const byte DNS_PORT = 53;
DNSServer dns;

void setup() {
  // ... WiFi config ...

  // DNS captura QUALQUER domínio
  dns.start(DNS_PORT, "*", AP_IP);

  // Rotas de detecção por SO
  server.on("/hotspot-detect.html", HTTP_GET, servePage);     // iOS
  server.on("/generate_204", HTTP_GET, redirectToHome);       // Android
  server.on("/connecttest.txt", HTTP_GET, sendNCSIResponse);  // Windows

  server.onNotFound(redirectToHome);
}

void loop() {
  dns.processNextRequest();  // Necessário para o DNS funcionar
}
```

**Rotas de detecção por plataforma:**

| Plataforma | URL | Resposta |
|---|---|---|
| iOS | `/hotspot-detect.html` | Servir página HTML |
| Android | `/generate_204` | Redirecionar 302 → `/` |
| Windows | `/connecttest.txt` | 200 "Microsoft NCSI" |
| macOS | `/success.txt` | Servir página HTML |

### Apêndice C: Contador de Acessos e Analytics

**3 níveis de implementação:**

| Nível | Armazenamento | Dados | Consumo |
|---|---|---|---|
| 🔵 **Nível 1** (simples) | Preferences (NVS) | Total de acessos | 4 bytes |
| 🟡 **Nível 2** (médio) | Preferences + LittleFS JSON | Total + totais diários | ~40 bytes/dia |
| 🟢 **Nível 3** (completo) | Preferences + LittleFS ring buffer | Total + diário + últimos 500 acessos | ~22 KB/ano |

**Exemplo Nível 1:**

```cpp
#include <Preferences.h>
Preferences prefs;

void registrarAcesso() {
  prefs.begin("wick-ryan", false);
  unsigned long total = prefs.getULong("acessos", 0) + 1;
  prefs.putULong("acessos", total);
  prefs.end();
  Serial.printf("Total de acessos: %lu\n", total);
}
```

### Apêndice D: Debug de Memória

Para monitorar o uso de RAM durante operação:

```cpp
void loop() {
  static unsigned long lastPrint = 0;
  if (millis() - lastPrint > 10000) {
    Serial.printf("Free heap: %d bytes\n", ESP.getFreeHeap());
    Serial.printf("Free PSRAM: %d bytes\n", ESP.getPsramSize());
    lastPrint = millis();
  }
  delay(1000);
}
```

### Apêndice E: Links Úteis

| Recurso | URL |
|---|---|
| ESP32 Arduino Core | https://github.com/espressif/arduino-esp32 |
| ESPAsyncWebServer | https://github.com/ESP32Async/ESPAsyncWebServer |
| AsyncTCP | https://github.com/ESP32Async/AsyncTCP |
| ESP32 LittleFS Uploader | https://github.com/lorol/arduino-esp32littlefs-plugin |
| Site original Wick Ryan | https://devstao.dev |

### Apêndice F: Template de BLE Beacon

Para implementar o BLE Beacon no futuro (v2.1), usar este template:

```cpp
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEServer.h>
#include <BLEBeacon.h>

#define BEACON_UUID "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define BEACON_MAJOR 1
#define BEACON_MINOR 1

BLEAdvertising *pAdvertising;

void setupBLE() {
  // Inicializa dispositivo BLE
  BLEDevice::init("WickRyan-ESP32");
  
  // Configura beacon iBeacon
  BLEBeacon beacon;
  beacon.setManufacturerId(0x004C);  // Apple Inc.
  beacon.setProximityUUID(BEACON_UUID);
  beacon.setMajor(BEACON_MAJOR);
  beacon.setMinor(BEACON_MINOR);
  beacon.setMeasuredPower(-59);  // -59 dBm (1 metro)
  
  // Prepara advertising data
  BLEAdvertisementData advertisementData;
  advertisementData.setManufacturerData(beacon.getData());
  
  // Configura e inicia advertising
  pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->setAdvertisementData(advertisementData);
  pAdvertising->start();
  
  Serial.println("BLE Beacon iniciado!");
}

void setup() {
  setupBLE();
  // ... resto do setup
}
```

**Dados transmitidos no beacon:**
```
UUID:    4fafc201-1fb5-459e-8fcc-c5c9c331914b
Major:   1 (identifica o dispositivo)
Minor:   1 (versão do conteúdo)
TX Power: -59 dBm
```

---

> **Documento mantido por:** Codebuff
> **Próxima revisão:** Após implementação do portal cativo (v1.1)
