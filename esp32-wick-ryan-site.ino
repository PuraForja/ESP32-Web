/*
 * Wick Ryan - ESP32 Web Server
 *
 * Servidor web para ESP32 que serve o site institucional
 * de Wick Ryan diretamente do microcontrolador.
 *
 * Hardware: ESP32 (qualquer modelo com 4MB+ flash)
 * Bibliotecas necessarias:
 *   - ESPAsyncWebServer (https://github.com/ESP32Async/ESPAsyncWebServer)
 *   - AsyncTCP (https://github.com/ESP32Async/AsyncTCP)
 *   - LittleFS (ja incluso no core ESP32 Arduino)
 *
 * Como usar:
 *   1. Instale as bibliotecas acima via Arduino IDE / PlatformIO
 *   2. Copie a pasta "data" com o index.html para a pasta do sketch
 *   3. Use ESP32 LittleFS Data Uploader ou PlatformIO para upload dos dados
 *   4. Faca upload do sketch para o ESP32
 *   5. Conecte-se na rede WiFi e abra http://192.168.4.1
 */

#include <WiFi.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <LittleFS.h>
#include <DNSServer.h>

#include <BLEDevice.h>
#include <BLEBeacon.h>

#include <Preferences.h>

// ====================================================================
// 🛠️ CONFIGURACAO — Edite aqui os valores conforme necessario
// ====================================================================

// --- MODO DE REDE ---
// Escolha UM dos modos abaixo:
//   Modo AP (padrao): ESP32 cria a rede "WickRyan-ESP32"
//   Modo STA: ESP32 se conecta ao seu WiFi existente
#define COMPILE_AS_AP
// #define COMPILE_AS_STA

// --- WIFI ---
#ifdef COMPILE_AS_STA
  const char* ssid        = "SEU_WIFI_SSID";       // Nome da sua rede WiFi
  const char* password    = "SUA_SENHA_WIFI";       // Senha da sua rede WiFi
#else
  const char* ssid        = "WickRyan-ESP32";       // Nome da rede WiFi do ESP32
  const char* password    = "amazonas2025";          // Senha da rede WiFi do ESP32
#endif

// --- SERVIDOR HTTP ---
const int   HTTP_PORT     = 80;                      // Porta do servidor web

// --- DNS (Portal Cativo) ---
const int   DNS_PORT      = 53;                      // Porta do DNS (padrao: 53)

// --- NTP (Horario) ---
// Fuso horario de Manaus = UTC-4 = -14400 segundos
const long  NTP_OFFSET    = -14400;                  // Offset em segundos (UTC-4)
const char* NTP_SERVER1   = "pool.ntp.org";          // Servidor NTP primario
const char* NTP_SERVER2   = "time.nist.gov";         // Servidor NTP secundario

// --- BLE BEACON ---
#define BEACON_UUID       "4fafc201-1fb5-459e-8fcc-c5c9c331914b"  // UUID do iBeacon
#define BEACON_MAJOR       1                         // Major (grupo)
#define BEACON_MINOR       1                         // Minor (identificador)

// ====================================================================
// FIM DA CONFIGURACAO
// ====================================================================

AsyncWebServer server(HTTP_PORT);
DNSServer dns;

// IP do Access Point (calculado automaticamente)
IPAddress apIP;

// ==============================
// CONTADOR DE ACESSOS (v2.0)
// ==============================
Preferences prefs;

// ==============================
// BLE BEACON
// ==============================

BLEAdvertising *pAdvertising;

void setupBLE() {
  // Inicializa dispositivo BLE
  BLEDevice::init("WickRyan-ESP32");
  
  // Configura beacon iBeacon
  BLEBeacon beacon;
  beacon.setManufacturerId(0x004C);  // Apple Inc. (iBeacon)
  beacon.setProximityUUID(BLEUUID(BEACON_UUID));
  beacon.setMajor(BEACON_MAJOR);
  beacon.setMinor(BEACON_MINOR);
  
  // Prepara dados de advertising com o beacon
  BLEAdvertisementData advertisementData;
  advertisementData.setManufacturerData(beacon.getData());
  
  // Configura e inicia advertising
  pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->setAdvertisementData(advertisementData);
  pAdvertising->start();
  
  Serial.println("[OK] BLE Beacon iniciado!");
  Serial.print("  UUID: "); Serial.println(BEACON_UUID);
  Serial.print("  Major: "); Serial.println(BEACON_MAJOR);
  Serial.print("  Minor: "); Serial.println(BEACON_MINOR);
}


// ==============================
// SETUP
// ==============================
void setup() {
  Serial.begin(115200);
  Serial.println("\n\n=== Wick Ryan ESP32 Server ===");

  // --- Inicializar LittleFS ---
  if (!LittleFS.begin(true)) {
    Serial.println("[ERRO] Falha ao montar LittleFS!");
    Serial.println("[INFO] Certifique-se de ter feito upload dos dados.");
    return;
  }
  Serial.println("[OK] LittleFS montado.");

  // Listar arquivos
  File root = LittleFS.open("/");
  if (root) {
    File file = root.openNextFile();
    Serial.println("[INFO] Arquivos no LittleFS:");
    while (file) {
      Serial.print("  /"); Serial.print(file.name());
      Serial.print(" ("); Serial.print(file.size()); Serial.println(" bytes)");
      file.close();
      file = root.openNextFile();
    }
    root.close();
  }

  // --- Configurar WiFi ---
  IPAddress localIP;

  #ifdef COMPILE_AS_AP
    WiFi.mode(WIFI_MODE_AP);
    WiFi.softAP(ssid, password);
    localIP = WiFi.softAPIP();
    Serial.print("[OK] Modo AP - Rede criada: ");
    Serial.print(ssid);
  #else
    WiFi.mode(WIFI_MODE_STA);
    WiFi.begin(ssid, password);
    Serial.print("[INFO] Conectando ao WiFi ");
    Serial.print(ssid);
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
      delay(500);
      Serial.print(".");
      attempts++;
    }
    if (WiFi.status() == WL_CONNECTED) {
      localIP = WiFi.localIP();
      Serial.print("\n[OK] Conectado! IP: ");
    } else {
      Serial.println("\n[ERRO] Falha ao conectar. Criando AP de fallback...");
      WiFi.mode(WIFI_MODE_APSTA);
      WiFi.softAP(ssid, password);
      localIP = WiFi.softAPIP();
      Serial.print("[OK] Fallback AP. IP: ");
    }
  #endif

  apIP = localIP;
  Serial.print(localIP);
  Serial.println();

  // --- Iniciar DNS (Portal Cativo) ---
  // Captura QUALQUER domínio que o celular tentar acessar
  // e redireciona para o ESP32
  dns.start(DNS_PORT, "*", apIP);
  Serial.println("[OK] DNS iniciado — Capturando dominios para portal cativo");

  // --- Iniciar BLE Beacon ---
  setupBLE();

  // --- Configurar NTP para timestamps corretos ---
  // Fuso horário de Manaus (UTC-4). Se não conseguir sincronizar,
  // o timestamp será 1970-01-01 (apenas para referência)
  // UTC-4 = -14400 segundos (Manaus)
  configTime(NTP_OFFSET, 0, NTP_SERVER1, NTP_SERVER2);
  Serial.println("[INFO] NTP configurado para sincronizar horario (UTC-4)");

  // --- Rotas ---
  server.serveStatic("/", LittleFS, "/").setDefaultFile("index.html");

  // Rotas de detecção de portal cativo por SO
  // Conta acesso quando o celular é redirecionado pelo captive portal
  server.on("/hotspot-detect.html", HTTP_GET, [](AsyncWebServerRequest *request) {
    registrarAcesso("/");
    request->redirect("/");
  });

  server.on("/generate_204", HTTP_GET, [](AsyncWebServerRequest *request) {
    registrarAcesso("/");
    request->redirect("/");
  });

  server.on("/connecttest.txt", HTTP_GET, [](AsyncWebServerRequest *request) {
    registrarAcesso("/");
    request->send(200, "text/plain", "Microsoft NCSI");
  });

  server.on("/success.txt", HTTP_GET, [](AsyncWebServerRequest *request) {
    registrarAcesso("/");
    request->redirect("/");
  });

  // Painel de analytics
  // /analytics redireciona para analytics.html (servido via serveStatic)
  server.on("/analytics", HTTP_GET, [](AsyncWebServerRequest *request) {
    request->redirect("/analytics.html");
  });

  // Exportar dados
  server.on("/export.json", HTTP_GET, [](AsyncWebServerRequest *request) {
    request->send(200, "application/json", exportarJSON());
  });

  // Qualquer outra URL → conta acesso e redireciona para a página principal
  server.onNotFound([](AsyncWebServerRequest *request) {
    registrarAcesso("/");
    request->redirect("/");
  });

  // --- Iniciar servidor ---
  server.begin();
  Serial.println("[OK] Servidor HTTP iniciado!");

  Serial.println("\n=== CONECTE-SE ===");
  Serial.print("  WiFi: "); Serial.println(ssid);
  Serial.print("  Senha: "); Serial.println(password);
  Serial.print("  URL: http://");
  Serial.println(localIP);
  Serial.println("==================\n");
}

// ==============================
// FUNÇÕES DE ANALYTICS
// ==============================

void registrarAcesso(const char* pagina) {
  // Incrementa contador total
  prefs.begin("wick-ryan", false);
  unsigned long total = prefs.getULong("acessos", 0) + 1;
  prefs.putULong("acessos", total);
  prefs.end();

  // Registra no LittleFS (log diário)
  // Formato: /logs/YYYY-MM-DD.txt com timestamp unix
  time_t now;
  time(&now);
  
  // Cria pasta logs se não existir
  if (!LittleFS.exists("/logs")) {
    LittleFS.mkdir("/logs");
  }
  
  // Determina o arquivo do dia
  struct tm *timeinfo = localtime(&now);
  char nomeArquivo[32];
  sprintf(nomeArquivo, "/logs/%04d-%02d-%02d.txt",
    timeinfo->tm_year + 1900, timeinfo->tm_mon + 1, timeinfo->tm_mday);
  
  // Abre ou cria o arquivo do dia
  File logFile = LittleFS.open(nomeArquivo, FILE_APPEND);
  if (logFile) {
    char linha[128];
    sprintf(linha, "%lu|%s|%s\n", (unsigned long)now, pagina, WiFi.softAPIP().toString().c_str());
    logFile.print(linha);
    logFile.close();
  }
  
  Serial.printf("[ANALYTICS] Acesso #%lu - %s\n", total, pagina);
}

String exportarJSON() {
  prefs.begin("wick-ryan", false);
  unsigned long total = prefs.getULong("acessos", 0);
  prefs.end();
  
  String json = "{\"total\":" + String(total) + ",\"pagina\":\"Wick Ryan ESP32\",\"logs\":[";
  
  // Lista arquivos de log
  File root = LittleFS.open("/logs");
  if (root) {
    File file = root.openNextFile();
    bool primeiro = true;
    while (file) {
      if (!file.isDirectory()) {
        if (!primeiro) json += ",";
        json += "{\"data\":\"" + String(file.name()) + "\",\"tamanho\":" + String(file.size()) + "}";
        primeiro = false;
      }
      file.close();
      file = root.openNextFile();
    }
    root.close();
  }
  
  json += "]}";
  return json;
}

// gerarDashboard() removido — analytics.html é servido do LittleFS
// O JS do analytics.html faz fetch(/export.json) e renderiza os dados

void loop() {
  // Processa requisições DNS (portal cativo)
  dns.processNextRequest();

  delay(10);
}
