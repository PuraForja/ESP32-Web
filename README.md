# Wick Ryan — ESP32 Web Server

> Site institucional de **Wick Ryan** rodando diretamente em um **ESP32**, servindo a página via WiFi — sem internet, sem hospedagem, sem dependências.

## 📖 Documentação do Projeto

| Documento | O que contém | Para quem |
|---|---|---|
| **[`PRD.md`](./PRD.md)** | Requisitos do produto: objetivo, público, funcionalidades, critérios de sucesso | Product managers, stakeholders |
| **[`SPEC.md`](./SPEC.md)** | Especificação técnica: arquitetura, ADRs, componentes, configurações | Desenvolvedores, engenheiros |
| **`README.md`** (este arquivo) | Guia de instalação e uso | Usuários finais, instaladores |
| — | *(conteúdo movido para o Apêndice A do SPEC.md)* | — |

> 💡 **Ordem recomendada de leitura:** `PRD.md` → `SPEC.md` → `README.md`

## 📋 Arquivos do Projeto

```
esp32-wick-ryan-site/
├── PRD.md                       ← Product Requirements Document
├── SPEC.md                      ← Technical Specification
├── README.md                    ← Instalação e uso (este arquivo)
├── TASKS.md                     ← Lista de tarefas e bugs corrigidos
├── simulador-esp32.mjs          ← Simulador local do ESP32 (Node.js)
├── esp32-wick-ryan-site.ino     ← Sketch Arduino para o ESP32
└── data/
    ├── index.html               ← Página HTML (~52KB)
    ├── analytics.html           ← Dashboard de analytics (~1KB)
    ├── hero.jpg                 ← Foto retrato Wick Ryan (30 KB)
    ├── about.jpg                ← Foto institucional Wick Ryan (44 KB)
    ├── candidato.jpg            ← Selo "Pré-candidato" (3 KB)
    └── jaguar.png               ← Silhueta decorativa onça (6 KB)
```

## 🔧 O que foi feito

O site original (React + TypeScript + Tailwind + shadcn/ui) foi convertido para uma **única página HTML autossuficiente**:

| Original | Convertido |
|---|---|
| React 19 + Vite | Vanilla HTML + CSS + JS |
| Tailwind CSS | CSS puro com variáveis |
| shadcn/ui (60+ componentes) | CSS personalizado (~15KB) |
| Google Fonts (4 famílias) | Fontes do sistema |
| lucide-react (ícones SVG) | SVG inline (~10 ícones) |
| Imagens externas (7 arquivos) | **Fotos reais comprimidas** (81 KB total: hero, about, candidato, jaguar) |
| ~300MB de node_modules | **1 arquivo de ~48KB** |

## 🎯 Especificações do ESP32

- **CPU:** Dual-core 160-240 MHz
- **RAM:** ~320 KB disponível
- **Flash:** 4 MB (típico) — ~1.5 MB para dados
- **WiFi:** 802.11 b/g/n
- **Armazenamento:** LittleFS (SPI Flash File System)

A página HTML ocupa **~48 KB**, cabendo confortavelmente na partição de dados (~3% de 1.5 MB).

## 🚀 Como Instalar

### 1. Instalar o Arduino IDE + ESP32

1. Baixe o [Arduino IDE](https://www.arduino.cc/en/software)
2. Adicione o suporte ao ESP32:
   - Arquivo → Preferências → URLs Adicionais:
     ```
     https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
     ```
   - Ferramentas → Placa → Gerenciador de Placas → procure "ESP32" e instale

### 2. Instalar as Bibliotecas

- **ESPAsyncWebServer:** [espressif/ESPAsyncWebServer](https://github.com/ESP32Async/ESPAsyncWebServer)
- **AsyncTCP:** [ESP32Async/AsyncTCP](https://github.com/ESP32Async/AsyncTCP)

No Arduino IDE: Sketch → Incluir Biblioteca → Gerenciar Bibliotecas

### 3. Upload do Sistema de Arquivos (LittleFS)

**Opção A — Com o plugin ESP32 LittleFS Data Uploader:**
1. Baixe o plugin: https://github.com/lorol/arduino-esp32littlefs-plugin
2. Copie a pasta `data/` (com o `index.html`) para a pasta do sketch
3. Ferramentas → ESP32 LittleFS Data Uploader

**Opção B — Com PlatformIO:**
1. Copie `data/index.html` para a pasta `data/`
2. Execute: `pio run --target uploadfs`

### 4. Upload do Sketch

1. Abra `esp32-wick-ryan-site.ino` no Arduino IDE
2. Selecione a placa: Ferramentas → Placa → ESP32 Dev Module
3. Conecte o ESP32 via USB
4. Sketch → Upload

### 5. Conectar

1. Ligue o ESP32
2. Conecte-se à rede WiFi: **WickRyan-ESP32** (senha: `amazonas2025`)
3. Abra o navegador e acesse: **http://192.168.4.1**

## 🖥️ Preview Local

Para testar a página no seu computador sem o ESP32:

```bash
# Com Python (já deve estar instalado)
cd data
python3 -m http.server 8000
# Acesse http://localhost:8000
```

## 🔌 Personalização

### Conectar ao WiFi doméstico (modo estação)

No arquivo `esp32-wick-ryan-site.ino`, comente as linhas do AP e descomente as do modo estação:

```cpp
// const char* ssid = "WickRyan-ESP32";
// const char* password = "amazonas2025";
// WiFi.softAP(ssid, password);

const char* ssid = "SEU_WIFI_SSID";
const char* password = "SUA_SENHA_WIFI";
WiFi.begin(ssid, password);
```

### Simulador local (sem ESP32)

Para testar o site completo (com imagens) no computador:

```bash
node simulador-esp32.mjs
# Abra http://localhost:3000
```

O simulador emula o comportamento do ESP32: boot, portal cativo, analytics, DNS, etc.

### Adicionar/Substituir imagens

Se quiser trocar as fotos:
1. Comprima para JPEG qualidade 50% (~30-50 KB cada)
2. Coloque na pasta `data/` com os mesmos nomes
3. Refaça o upload do LittleFS ou reinicie o simulador
4. O `serveStatic` do ESP32 serve qualquer arquivo da pasta `data/` automaticamente

## 📦 Tamanho dos Arquivos

| Arquivo | Tamanho |
|---|---|
| `index.html` | ~52 KB |
| `analytics.html` | ~1 KB |
| `hero.jpg` | 30 KB |
| `about.jpg` | 44 KB |
| `candidato.jpg` | 3 KB |
| `jaguar.png` | 6 KB |
| **Total no LittleFS** | **~136 KB** |

> 📌 A página + imagens ocupam ~13% do 1 MB disponível na partição de dados (Huge APP).

---

**Repositório original (fonte do conteúdo e imagens):** [Devstao/wick-ryan-site](https://github.com/Devstao/wick-ryan-site) (React + TypeScript + Tailwind)

**Site de produção:** [wickryan.devstao.dev](https://wickryan.devstao.dev/)

Projeto baseado no site original de [Devstao](https://devstao.dev).
