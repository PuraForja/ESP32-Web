# PRD — Site Institucional Wick Ryan no ESP32

> **Product Requirements Document**
> Versão: 1.1 · Data: 05/07/2026 · Autor: Codebuff
>
> 📌 **Propósito deste documento:** Alinhar o time sobre O QUE será construído e POR QUÊ.
> Ele é a "constituição" do projeto — toda decisão deve ser validada contra ele.

---

## 1. Objetivo

> **Por que este produto existe?**

Servir o site institucional de **Wick Ryan** — empreendedor e voz pública amazonense — diretamente de um microcontrolador **ESP32**, sem necessidade de internet, hospedagem ou qualquer infraestrutura externa.

### Como funciona na prática

Em ações políticas de rua, a equipe de campanha distribui **panfletos com um QR Code**. Ao apontar a câmera do celular, o eleitor:

1. ✅ **Conecta automaticamente** na rede WiFi offline do ESP32
2. 📖 **Navega pelo site institucional** — biografia e propostas — sem gastar dados móveis
3. 🔗 Se interessar, **clica em um botão para acessar conteúdo online** — o sistema alerta que é necessário ativar os dados móveis e redireciona para o site completo
4. 📡 Simultaneamente, o ESP32 **emite um sinal Bluetooth (BLE Beacon)** que faz o celular das pessoas próximas receberem uma notificação informando que há uma rede WiFi com conteúdo disponível

A página deve ser acessada por dispositivos móveis (celulares) que se conectam à rede WiFi gerada pelo próprio ESP32, permitindo que o conteúdo seja distribuído em eventos presenciais, reuniões e encontros comunitários no Amazonas.

---

## 2. Problema

> **Qual dor estamos resolvendo?**

| Problema | Impacto |
|---|---|
| Acesso à internet é limitado ou inexistente em comunidades ribeirinhas e eventos no interior do Amazonas | O conteúdo institucional não pode ser acessado |
| Hospedagem web tradicional requer conexão com internet e custos recorrentes | Inviável para distribuição em eventos locais |
| Aplicativos mobile requerem instalação, espaço e atualizações | Barreira de adoção em público com celulares básicos |
| Materiais impressos são estáticos, caros e não podem ser atualizados | Conteúdo desatualizado rapidamente |


**Solução:** Um servidor web portátil do tamanho de um cartão de crédito (ESP32) que:
- Cria sua própria rede WiFi
- Serve o site institucional completo sem internet
- Custa ~R$ 30–60 (o chip)
- Funciona por horas com power bank

---

## 3. Público-Alvo

> **Quem vai usar este produto?**

| Perfil | Descrição | Contexto de uso |
|---|---|---|
| **Eleitores e apoiadores** | Moradores do Amazonas, de Manaus a comunidades ribeirinhas | Eventos, reuniões, visitas — conectam o celular ao WiFi do ESP32 |
| **Lideranças comunitárias** | Representantes de associações, sindicatos, movimentos | Conhecer as propostas e compartilhar com a base |
| **Imprensa local** | Jornalistas, blogueiros, comunicadores | Acessar biografia, dados de contato, materiais |
| **Equipe de campanha** | Assessores, voluntários | Usar como ferramenta de divulgação em campo |

**Perfil técnico do usuário:** Não técnico — sabe conectar o celular a uma rede WiFi e abrir o navegador. O conteúdo deve abrir automaticamente (portal cativo).

---

## 4. User Stories

> **Fluxos principais do usuário, no formato:**
> *"Como [papel], quero [ação] para [benefício]."*

### US-01 — Acesso à página
**Como** apoiador em um evento,
**quero** conectar meu celular na rede WiFi do ESP32
**para** ver o site institucional de Wick Ryan.

### US-02 — Leitura da biografia
**Como** eleitor,
**quero** conhecer a trajetória de Wick Ryan
**para** entender quem ele é e por que merece meu voto.

### US-03 — Contato via WhatsApp
**Como** apoiador,
**quero** encontrar links para comunidades de WhatsApp
**para** me engajar e receber atualizações.

### US-04 — Conhecimento das propostas
**Como** cidadão,
**quero** ler as ideias e propostas de Wick Ryan
**para** decidir meu voto com informação.

### US-05 — Acesso automático (portal cativo)
**Como** usuário de celular,
**quero** que o site abra automaticamente ao conectar no WiFi
**para** não precisar digitar URL ou instalar nada.

### US-06 — Descoberta via Bluetooth (BLE Beacon)
**Como** apoiador circulando em um evento,
**quero** receber uma notificação no celular sobre a rede WiFi disponível
**para** saber que existe conteúdo político sem precisar procurar ativamente.

### US-07 — Transição offline → online
**Como** eleitor navegando no site offline,
**quero** clicar em um link para conteúdo externo e receber um alerta claro
**para** ativar meus dados móveis e continuar a navegação sem perder o contexto.

### US-08 — Acesso via QR Code
**Como** eleitor recebendo um panfleto de campanha,
**quero** apontar a câmera do celular para o QR Code
**para** conectar automaticamente na rede WiFi e abrir o site sem digitar nada.

---

## 5. Requisitos Funcionais

> **O QUE o sistema deve fazer.** Prioridade: P0 = essencial, P1 = importante, P2 = desejável.

| ID | Descrição | Prioridade |
|---|---|---|
| RF-01 | Servir página HTML institucional completa (hero, biografia, propostas, valores, contato) | **P0** |
| RF-02 | Criar rede WiFi própria (Access Point) com SSID e senha configuráveis | **P0** |
| RF-03 | Funcionar 100% offline, sem dependência de internet | **P0** |
| RF-04 | Página deve carregar em dispositivos móveis (responsiva) | **P0** |
| RF-05 | Links de WhatsApp para comunidades de apoiadores e denúncias | **P0** |
| RF-06 | Página 404 amigável para URLs inexistentes | **P0** |
| RF-07 | Suporte a modo Estação (STA) — conectar em WiFi doméstico | **P1** |
| RF-08 | Portal cativo — página abre automaticamente ao conectar (DNS + rotas de detecção) | **P1** |
| RF-09 | Contador de acessos persistente (Preferences NVS) | **P2** |
| RF-10 | Dashboard de analytics básico (total de acessos, conexões ativas) | **P2** |
| ~~RF-11~~ | ~~Fallback automático: se WiFi doméstico falhar, vira Access Point~~ | ❌ **Removido** |
| RF-12 | Substituir placeholders de imagem por fotos reais (comprimidas) | ✅ **Concluído** |
| RF-13 | Emitir sinal Bluetooth (BLE Beacon) anunciando a rede WiFi e um resumo do conteúdo | **P1** |
| RF-14 | Alertar o usuário quando clicar em link externo durante navegação offline, com instruções para ativar dados móveis e redirecionar | **P1** |
| RF-15 | Exibir QR Code na página para facilitar conexão de outros dispositivos próximos | **P2** |

---

## 6. Requisitos Não-Funcionais

> **COMO o sistema deve se comportar em termos de qualidade.**

| ID | Descrição | Meta |
|---|---|---|
| RNF-01 | Tamanho total do HTML + assets no LittleFS | < 200 KB (atual: ~136 KB) |
| RNF-02 | Tempo de carregamento da página no celular (WiFi AP) | < 3 segundos |
| RNF-03 | Consumo de RAM durante operação | < 150 KB |
| RNF-04 | Zero dependências externas (CDN, Google Fonts, APIs) | ✅ |
| RNF-05 | Suporte a múltiplos clientes simultâneos (assíncrono) | ≥ 4 conexões |
| RNF-06 | Código-fonte do ESP32 (sketch) | < 50 KB |
| RNF-07 | Disponibilidade: ligou, funciona — sem configuração | ✅ |
| RNF-08 | Segurança: rede WiFi com senha WPA2 | ✅ |

---

## 7. Critérios de Sucesso

> **Como saber se o produto está pronto?**

- [ ] Página HTML carrega corretamente em 3 celulares diferentes (Android, iOS)
- [ ] Links de WhatsApp funcionam e abrem o app
- [ ] Navegação entre seções funciona (menu, scroll, âncoras)
- [ ] Animações e transições aparecem suavemente
- [ ] Página 404 é servida para rotas inexistentes
- [ ] ESP32 liga, cria rede, serve página em < 10 segundos
- [ ] Arquivo total no LittleFS < 100 KB
- [ ] Código compila sem warnings

---

## 8. Não-Escopo

> **O que fica EXPLICITAMENTE de fora desta versão.**

- ❌ Páginas múltiplas (apenas single-page)
- ❌ Banco de dados externo
- ❌ Autenticação de usuários / login
- ❌ Comentários ou interações na página
- ❌ Analytics em tempo real (será versão futura)
- ❌ HTTPS/SSL (não há suporte prático no ESP32 para isso)
- ❌ Atualização OTA (Over-The-Air) nesta versão
- ❌ Modo WiFi doméstico (STA) + fallback automático — removido por decisão do usuário
- ❌ Transição automática WiFi → dados móveis — tecnicamente inviável (SO bloqueia); solução: Opção A (nova aba + instrução)
- ❌ App mobile nativo (Android/iOS)

---

## 9. Stack Tecnológica

> **Tecnologias escolhidas e por quê.**

| Componente | Escolha | Justificativa |
|---|---|---|
| **Microcontrolador** | ESP32 (qualquer modelo com 4MB+ flash) | WiFi nativo, baixo custo, ampla comunidade |
| **Servidor Web** | ESPAsyncWebServer | Assíncrono, suporta múltiplas conexões |
| **TCP** | AsyncTCP | Dependência do AsyncWebServer |
| **Sistema de Arquivos** | LittleFS | Moderno, confiável, wear-leveling |
| **Armazenamento Persistente** | Preferences (NVS) | Para contadores e config |
| **BLE / Bluetooth** | ESP32 BLE (BLEDevice.h) | Beacon para descoberta da rede WiFi |
| **Linguagem (ESP32)** | C++ (Arduino framework) | Padrão da plataforma |
| **Linguagem (Página)** | HTML5 + CSS3 + Vanilla JS | Zero dependências |
| **Ícones** | SVG inline | ~1 KB cada, sem lib externa |
| **Fontes** | System UI stack | Sem Google Fonts, carrega instantâneo |
| **IDE** | Arduino IDE ou PlatformIO | Ambos suportados |

---

## 10. Roadmap

> **Próximas versões planejadas.**

| Versão | Features | Previsão |
|---|---|---|
| **v1.0** (atual) | Página institucional + WiFi AP + LittleFS | ✅ Concluído |
| **v1.1** | Portal cativo (DNS + detecção automática) — página abre sozinha | 🔜 Atual |
| **v2.0** | Contador de acessos completo (total, horários, páginas) | 🔜 Atual |
| **v2.1** | BLE Beacon para descoberta automática da rede via Bluetooth | 🔜 Atual |
| **v2.2** | Links externos: Opção A (nova aba + instrução) + QR Code WiFi (RF-15) | 🔜 Atual |
| **v2.3** | Imagens reais (fotos comprimidas, RF-12) | ✅ Concluído |

---

## 11. Métricas de Sucesso (KPIs)

> **Como medir se o produto está cumprindo seu objetivo.**

| Métrica | Como medir | Meta |
|---|---|---|
| **Adoção em eventos** | Número de conexões WiFi ao ESP32 | ≥ 50 conexões/evento |
| **Engajamento** | Tempo médio na página | ≥ 2 minutos |
| **Conversão** | Cliques nos links de WhatsApp | ≥ 10 cliques/evento |
| **Satisfação** | Feedback verbal dos usuários | "Funcionou sem internet" |
| **Estabilidade** | Uptime sem reboot | ≥ 8 horas contínuas |

---

> **Documento mantido por:** Codebuff
> **Próxima revisão:** Após implementação do portal cativo (v1.1)

