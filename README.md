<div align="center">

# 🚪 SiberGate

**Gateway AI self-hosted yang merutekan secara cerdas ke seluruh provider.**

Satu endpoint kompatibel OpenAI. Enam modalitas AI, plus passthrough REST generik.
Failover otomatis, pemilihan tercepat, dan load balancing — semuanya di
infrastruktur Anda sendiri, tanpa markup.

[![Lisensi: MIT](https://img.shields.io/badge/lisensi-MIT-blue.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-green.svg)](https://nodejs.org)
[![Provider](https://img.shields.io/badge/provider-18-orange.svg)](#-katalog-bawaan)
[![Model](https://img.shields.io/badge/model-206-orange.svg)](#-katalog-bawaan)
[![PR diterima](https://img.shields.io/badge/PR-diterima-brightgreen.svg)](#-berkontribusi)
[![Bintang](https://img.shields.io/github/stars/candrapwr/sibergate?style=social&label=Star)](https://github.com/candrapwr/sibergate/stargazers)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

---

> 📖 **[Read in English](./README.en.md)** · 🌐 **Bagian dari [Ekosistem Siber](https://datasiber.com)** — dibangun & dirawat oleh **DataSiberLab**.

SiberGate adalah **reverse proxy** open-source yang berdiri di depan provider
LLM, gambar, audio, dan embedding Anda. Alih-alih meng-hard-code satu vendor ke
setiap aplikasi, Anda arahkan klien ke SiberGate dan biarkan ia mengurus
bagian sulitnya: routing, failover, load balancing, pelacakan biaya, dan
manajemen kredensial — semuanya lewat dashboard admin yang bersih.

```bash
# Arahkan klien OpenAI SDK apa pun ke SiberGate — selesai.
const client = new OpenAI({ baseURL: "http://localhost:8787/v1", apiKey: "sg_live_..." });
await client.chat.completions.create({ model: "smart", messages: [...] });
```

<p align="center">
  <img src="images/dashboard.png" alt="Dashboard Admin SiberGate" width="100%" />
</p>

---

## ✨ Apakah SiberGate cocok untuk Anda?

SiberGate adalah gateway **self-hosted** — Anda menjalankannya di mesin sendiri,
dengan key provider Anda sendiri. Ini cocok banget ketika hal-hal berikut penting:

- 🔒 **Privasi & lokasi data** — prompt dan respons tetap di dalam infrastruktur
  Anda. Tidak ada yg dirutekan lewat pihak ketiga. Ideal untuk industri teregulasi,
  beban kerja sensitif, atau sekadar menghargai data Anda.
- 💰 **Tanpa markup** — Anda memanggil provider dengan key sendiri dan membayar
  mereka langsung. Tidak ada biaya perantara di atas setiap token.
- 🎛️ **Kontrol penuh** — Anda punya logic routing, brankas key, log, dan
  dashboard. Tidak ada akun yang bisa di-rate-limit atau dibekukan.
- 🎨 **Lebih dari sekadar chat** — gambar, suara, transkripsi, embedding, bahkan
  text-to-music lewat satu gateway, dengan strategi routing untuk masing-masing.
- 💾 **SQLite tanpa ops** — satu file, tidak perlu Postgres atau Redis untuk
  deployment single-node. Portabel, mudah backup, mudah dipahami.

> Lebih suka layanan fully managed tanpa infrastruktur dengan marketplace publik?
> Itu kategori berbeda, dan banyak pilihan bagus di sana. SiberGate untuk saat
> Anda ingin **memiliki gateway-nya sendiri**.

### 🎯 Fitur unggulan

- **🔌 Satu endpoint, semua provider** — OpenAI, DeepSeek, Anthropic, Gemini, Groq, Mistral, dan 10+ lainnya, disatukan di balik API OpenAI yang sudah Anda pakai.
- **🧠 Routing cerdas** — `fallback` (failover otomatis), `fastest` (pilih latency terendah), `weighted` (load balancing). Strategi berlaku untuk semua modalitas.
- **🎨 Enam modalitas AI + passthrough REST + Responses API** — chat, image generation, text-to-speech, transkripsi, embedding, dan **text-to-music** (DeepInfra ACE-Step), plus modality **generic** yang mem-proxy API non-LLM apa pun (GET/POST/PUT/DELETE) dengan routing + failover yang sama. Ada juga modality **responses** untuk provider OpenAI-compat Responses API — klien tetap format chat/completions, gateway yang auto-convert dua arah (termasuk streaming SSE dan tool/function calling).
- **🛠️ Tool/function calling penuh di Responses** — definisi tools, `tool_calls` di response (streaming maupun non-streaming), `finish_reason: tool_calls`, dan multi-turn (role `tool` → `function_call_output`) — semuanya di-convert transparan dari/ke format chat/completions.
- **🪄 Tool calling via text/XML (`tools-text`)** — modality paralel yg membungkam native function calling dgn alasan kuat: (1) **chunk parsial** argumen token-by-token (UX typing, vs native Gemini yg atomic); (2) **bypass quirk provider** — tidak ada `thought_signature`, `extra_content`, atau `finish_reason` salah di Gemini; (3) **hemat ~50% token** (input −49%, output −33%, krn tool definition compact vs JSON schema berat); (4) **enable tool calling di model/provider yg sebelumnya tidak support** native function calling — cukup mampu chat. Gateway inject system prompt pattern `<tool_call><name>..</name><args>..</args></tool_call>`, stream text di-reparse ke format OpenAI. Opt-in per route target. Lihat [Tool calling via text/XML](#-tool-calling-via-textxml-tools-text).
- **🧩 MCP Provider (Model Context Protocol)** — server MCP (mis. **Kling AI**) jadi satu provider sendiri: connect via **OAuth browser login** (atau API key), tools di-discover otomatis (`Sync tools`), lalu dipakai lewat endpoint OpenAI-compatible — image via `/v1/images/generations` (gateway otomatis poll `generation_id` → `query_tasks`), **video** via `/v1/videos` (pola Sora: create → poll → download mp4), dan **tool MCP apa pun** via `/v1/mcp/{route}/tools/{tool}`. Token OAuth di-encrypt + auto-refresh. Lihat [MCP Provider](#-mcp-provider--model-context-protocol).
- **🖼️ Image generation async (Kling/vd2 style)** — beberapa provider tidak langsung balas URL gambar, tapi kembalikan `task_id`. SiberGate otomatis poll endpoint status tiap 5 detik (maks 10×), lalu kembalikan format OpenAI `{created, data:[{url}]}` ke klien. Provider sync (DALL-E, dll) tetap diteruskan verbatim.
- **🔀 Modality per-target** — dalam satu route chat, tiap target boleh punya modality sendiri (mis. OpenAI via Responses, DeepSeek via chat). Failover antar-modality berfungsi penuh — gateway ganti converter di tengah jalan.
- **🔑 Multi API key per provider** — satu provider boleh punya **banyak key** (mis. beberapa akun OpenAI/Gemini), masing-masing diberi label. Setiap route target menunjuk key spesifik (`provider → model → key`) — berguna untuk load-balance antar akun atau isolasi quota. Satu key ditandai **default** (dipakai saat target tidak specify key). Statistik tersedia **per upstream key**.
- **🔑 Preservasi otomatis `thought_signature` Gemini** — multi-turn tool/function calling di Gemini 3.x butuh signature khusus di setiap turn. SiberGate otomatis capture signature dari response, strip dari payload ke klien (format OpenAI murni), lalu inject balik saat request multi-turn datang — **transparan, klien tidak perlu ubah kode**. Lihat [Kompatibilitas khusus Gemini](#-kompatibilitas-khusus-gemini).
- **🔀 Tool calling lintas-vendor (cross-vendor) anti-error** — agentic loop dgn failover antar model beda vendor (mis. Gemini ↔ DeepSeek) biasanya crash di multi-turn krn setiap vendor punya token internal sendiri (Gemini `thought_signature`, DeepSeek `reasoning_content`) yg tidak kompatibel & wajib di round-trip. SiberGate menyelesaikannya: set modality target Gemini ke `tools-text` → gateway ubah tool_calls + role:tool menjadi text XML universal di awal, lalu re-parse balik ke format OpenAI di akhir. Klien tetap pegang `tool_calls` asli bersih, tidak ada signature vendor-specific yg bocor, tidak ada error `400 missing signature`. Lihat [Tool calling lintas-vendor](#-tool-calling-lintas-vendor-cross-vendor).
- **🧠 Reasoning/thinking mapping lintas-vendor** — tiap provider punya cara berbeda mengatur "thinking" (OpenAI `reasoning_effort`, Anthropic `output_config.effort`, Gemini `thinkingConfig`, OpenRouter `reasoning.effort`). Klien cukup kirim **satu format** (`reasoning_effort: none|low|medium|high|xhigh|max`) dan gateway otomatis translate ke format native provider tujuan. Failover antar-vendor tetap benar (tiap target di-mapping independen). Lihat [Reasoning/thinking mapping](#-reasoningthinking-mapping).
- **🖼️ Image generation and edits** — OpenAI Images-compatible `/v1/images/generations` dan multipart `/v1/images/edits`. Request edit membawa gambar referensi ke adapter; endpoint memetakan file ke dialek target dan meneruskan hasil dalam format OpenAI.
- **🖼️ Image generation mapping (auto-map)** — tiap vendor image gen punya bentuk request/response beda total (OpenAI flat JSON, Kling `model_name`+`aspect_ratio`, Qwen-Image `input.messages`, Wan params sendiri). Klien tetap satu format OpenAI Images; gateway translate body ke dialek native target (termasuk size 3-kelas persegi/landscape/portrait + bridge `quality`⇄`resolution`) dan convert response balik ke `{created, data:[{url}]}` — termasuk redirect otomatis ke `/v1/images/edits` multipart saat klien kirim gambar referensi ke target OpenAI, dan polling async Kling/Qwen. **Opt-in per route target** (`verbatim` default / `auto-map`). Lihat [Image generation mapping](#️-image-generation-mapping-auto-map).
- **🔊 Speech/TTS mapping (auto-map)** — pola yang sama untuk TTS: klien tetap body standar OpenAI `/v1/audio/speech`; target Qwen/DashScope menerima envelope native `SpeechSynthesizer`, target Gemini menerima `generateContent` + `responseModalities:["AUDIO"]` (PCM/WAV → binary), dan response JSON upstream di-decode gateway menjadi binary audio. **Opt-in per route target**. Contoh jadi: route `python-qwen`. Lihat [Speech/TTS mapping](#-speechtts-mapping-auto-map).
- **🌐 Gateway untuk API biasa juga** — lewat `/v1/generic/<route>/*` (route id boleh multi-segment, mis. `team/prod/chat`), SiberGate bisa dijadikan reverse proxy untuk REST API, webhook, atau microservice internal — dengan brankas key, failover, dan logging yang sama.
- **🛡️ Failover mulus** — provider down? SiberGate diam-diam pindah ke berikutnya. Klien Anda tidak sadar.
- **⏱️ Timeout per-target** — `route.timeoutMs` berlaku untuk **setiap target failover**, bukan dibagi rata. Route 30s dengan 4 target → tiap target dapat 30s penuh. Failover jadi nyata: target lambat tak lagi memakan jatah target berikutnya.
- **🛡️ Anti-HTML error page** — saat upstream (lewat Cloudflare/CDN/proxy) membalas halaman HTML error (status 5xx atau bahkan `200 OK` interstitial), SiberGate menangkapnya di sumber dan mengembalikan error JSON OpenAI-compat yang rapi ke klien — **tidak ada HTML mentah yang bocor**. Failover tetap jalan; body HTML tersimpan di log untuk debugging.
- **🖥️ Console real-time** — panel "Console" menampilkan **semua event gateway** secara live via SSE streaming: request masuk, failover per target, auth failure, config changes, error sistem — semuanya <1 detik, bukan polling. In-memory ring buffer (hilang saat restart), tidak duplikasi tabel SQLite.
- **🔐 Brankas key terpusat** — klien hanya lihat key `sg_live_*`. Key provider asli (default maupun tambahan) di-encrypt saat disimpan (AES-256-GCM), didekripsi sesaat saat request, tidak pernah di-log. Plaintext tidak pernah dikembalikan API — hanya label + prefix redacted.
- **📊 Observabilitas bawaan** — log per-request, pelacakan token & biaya per route/provider/model/**upstream key**, dashboard live dengan grafik. Tiap error upstream mencatat **URL + response body** lengkap (key di-redact) supaya mudah diagnosa. Saat upstream error terjadi (termasuk yg sukses failover), **raw request lengkap** (URL client, headers teredact, body, upstream call) disimpan otomatis ke file per-request di `request_traces/` — bukan DB, jadi DB tetap ramping. Di drawer Logs, klik **"View raw request"** untuk membuka modal berisi request asli + respons upstream yg gagal.
- **🖥️ Dashboard admin** — CRUD penuh untuk provider, model, route, dan key; playground chat & media; snippet kode gaya Postman dalam 6 bahasa.
- **🧩 Custom Scripts (build-your-own provider)** — tulis script Node.js di dashboard, dan output `console.log` script otomatis jadi endpoint HTTP (`/api/custom/<nama>`) yg masuk ke alur routing/failover SiberGate sama persis seperti provider lain. Satu provider bisa serve banyak script. Bungkus API lama, scraper, atau microservice internal jadi provider OpenAI-compat tanpa sentuh kode gateway. Lihat [Custom Scripts](#-custom-scripts-build-your-own-provider).
- **🌐 Proxy Layer (outbound proxy selektif)** — rutekan request **provider tertentu** lewat pool proxy HTTP/HTTPS/SOCKS5/SOCKS4 atau **edge relay** (auto-deploy ke Cloudflare Workers, Vercel Edge, atau Netlify Edge). Selektif per-provider (bukan VPN global): pilih provider mana yg di-proxy. Pool = kumpulan proxy dgn weight + **privacy contract** (proxy dipakai apa adanya — kalau error, request gagal jelas, TIDAK failover diam-diam ke direct / IP bocor). Test proxy → lihat latensi + IP keluar + 🇺🇸 negara (GeoIP). Cocok utk bypass geo-block (Gemini/OpenAI diblokir region) & IP rotation. Logging proxy terpisah + Console live stream. Lihat [Proxy Layer](#-proxy-layer).
- **💾 SQLite, tanpa ops** — satu file, tidak ada server database yang harus dijalankan. Master data, log, dan kredensial dalam satu DB portabel.
- **🔮 Tahan masa depan** — modalitas JSON artinya menambah kapabilitas baru (video, eksekusi kode) cuma ubah data, bukan refactor kode.

---

## 🚀 Mulai cepat

### Prasyarat
- [Node.js](https://nodejs.org) ≥ 20 (atau [Bun](https://bun.sh))
- Itu saja. SQLite sudah dibundle; tidak perlu Postgres/Redis.

### 1. Install
```bash
git clone <repo-url> sibergate && cd sibergate
npm install
```

### 2. Konfigurasi
```bash
cp .env.example .env
# Tambahkan minimal satu key provider, mis. OPENAI_API_KEY=sk-...
# Opsional: set SIBERGATE_ADMIN_KEY untuk mem-pin token admin
```

### 3. Seed & jalankan
```bash
npm run seed     # meng-encrypt key ke SQLite, mencetak key API klien
npm run dev      # gateway :8787 + dashboard admin :3000 (hot-reload, untuk development)
```

> **Production / self-host** — build sekali lalu jalankan kedua layanan bareng:
> ```bash
> npm run build    # build core + gateway + admin
> npm start        # gateway :8787 + admin :3000 (mode produksi, tanpa hot-reload)
> ```
> Lihat juga [bagian Deployment (PM2)](#-deployment-pm2) di bawah untuk auto-restart & boot-on-reboot.

**Port bisa diubah.** Gateway via `SIBERGATE_PORT` di `.env`; admin via `SIBERGATE_ADMIN_PORT`
di `packages/admin/.env.local` (default `3000`). Contoh: admin di port `8010` —
tambah `SIBERGATE_ADMIN_PORT=8010` ke `packages/admin/.env.local`, lalu restart.

### 4. Coba
```bash
# Chat via gateway
curl http://localhost:8787/v1/chat/completions \
  -H "Authorization: Bearer sg_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{"model":"smart","messages":[{"role":"user","content":"Halo!"}]}'

# Generate gambar
curl http://localhost:8787/v1/images/generations \
  -H "Authorization: Bearer sg_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{"model":"image-fast","prompt":"kucing astronot"}'

# Generate gambar dgn referensi + kontrol rasio (target auto-map:
# ke Kling jadi image+aspect_ratio, ke Qwen jadi content image part,
# ke OpenAI otomatis redirect ke /v1/images/edits multipart)
curl http://localhost:8787/v1/images/generations \
  -H "Authorization: Bearer sg_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{"model":"image-fast","prompt":"kucing astronot ala foto referensi","image":"https://example.com/kucing.jpg","size":"1024x1536","negative_prompt":"blur"}'

# Edit gambar langsung memakai OpenAI Images Edits multipart API
curl http://localhost:8787/v1/images/edits \
  -H "Authorization: Bearer sg_live_xxx" \
  -F 'model=image-fast' \
  -F 'prompt=Ganti latar foto menjadi pantai saat matahari terbenam' \
  -F 'image=@./foto.png' \
  -F 'size=1024x1024' \
  -F 'n=1'
```

Atau buka **http://localhost:3000** (atau port `SIBERGATE_ADMIN_PORT` yang Anda set) untuk dashboard admin.

---

## 🏗️ Arsitektur — dua pilar

### 1. Master Data (SQLite — sumber kebenaran tunggal)
- **Provider** — endpoint vendor + template URL per-modalitas + **kredensial ter-encrypt AES-256-GCM**
- **Provider keys** — **multi-account**: satu provider boleh punya banyak key upstream (masing-masing berlabel + prefix redacted); tepat satu ditandai **default** (dipakai saat route target tidak specify key)
- **Model** — spesifikasi dengan **modalitas JSON** (`text-to-text`, `vision`, `image-generation`, `audio`, `embeddings`, …) sehingga menambah tipe kapabilitas baru hanya ubah data, bukan ubah kode
- **API key** — key klien (sha256-hash; plaintext ditampilkan sekali saat pembuatan)

### 2. Routing Engine (operasional)
- **Route** — endpoint virtual untuk klien (`smart`, `chat`, `image-fast`, …) diberi tag modalitas
- **Route target** — pemetaan `(provider, model, weight, key)` berurutan; difilter ke provider yang benar-benar support modalitas route tersebut; `key` opsional menunjuk key spesifik di provider (multi-account)
- **Strategi** — `fallback`, `fastest` (EMA latency), `weighted`
- **Timeout per-target** — `route.timeoutMs` berlaku untuk **tiap target failover** penuh (bukan dibagi rata). Tiap target dapat `AbortController` sendiri, dan client disconnect dipropagasi ke semua target. Failover benar-benar pindah ke target berikutnya, bukan ilusi.
- **Signature cache** — in-memory cache `thought_signature` Gemini (per `tool_call.id`) utk multi-turn tool calling; TTL 1 jam, cap 5000, auto-evict
- **Request** — log per-request (latency, token, biaya, error, served-by, **key upstream mana yg melayani**)

**Adapter provider polymorphic** mengirim setiap request ke handler modalitas
yang tepat (chat / image / speech / transcribe / embed / music / generic), jadi
satu gateway melayani semuanya.

---

## 📦 Katalog bawaan

SiberGate dikirim dengan katalog kurasi **18 provider** dan **206 model** —
bisa di-import sekali klik (kredensial kosong; Anda isi key setelahnya).
Cakupan membentang 6 modalitas: text, vision, image-generation, audio
(TTS/music), audio-transcription, dan embeddings.

| Provider | Modalitas | Sorotan |
|---|---|---|
| **OpenAI** | chat · vision · image · speech · transcribe · embed | GPT-5.6 (Sol/Terra/Luna), GPT-5.5, GPT-5.4 family, GPT-5, GPT-4.1, o3/o4, GPT Image 2, DALL·E, Realtime, TTS, Whisper, embeddings |
| **Anthropic** | chat · vision | Claude Fable 5, Opus 4.8 / 4.7 / 4.6 / 4.5, Sonnet 5 / 4.6 / 4.5, Haiku 4.5, 3.7 / 3.5 line |
| **Google Gemini** | chat · vision · audio · image · embed | Gemini 3.5 Flash, 3.1 Pro / Flash-Lite, 3 Flash, 2.5 Pro / Flash, Nano Banana 2 / Pro, Lyria 3 (music), Flash TTS, embeddings |
| **DeepSeek** | chat | DeepSeek V4 Flash / Pro, V3, R1 |
| **Groq** | chat · transcribe | GPT OSS 120B / 20B, Llama 4 Scout, 3.3 70B, Qwen3, DeepSeek R1 distill, Whisper v3 / Turbo |
| **xAI (Grok)** | chat · vision · image | Grok 4.5 / 4.3 / 4.20 Reasoning, Grok Build, Grok Imagine (image + video) |
| **Mistral** | chat · vision · embed · audio | Mistral Large 3 / Medium 3.5 / Small 4, Pixtral Large / 12B, OCR 4, Voxtral TTS, Embed |
| **OpenRouter** | chat · vision | Auto (termurah), plus routing cross-vendor GPT-5.x / Claude / Gemini |
| **Together AI** | chat · vision · image | DeepSeek V4 Pro / Flash, Llama 4 / 3.3, Qwen 2.5 72B, FLUX.1 schnell / dev |
| **Fireworks AI** | chat · vision · image · transcribe | DeepSeek V4, GPT OSS 120B, Llama 4 Scout, Kimi K2.7, GLM 5.2, FLUX.1 dev, Whisper v3 |
| **Cohere** | chat · embed | Command A+ / A, R+ / R, Embed v3 (English + Multilingual) |
| **Perplexity** | chat | Sonar Pro, Sonar, Sonar Reasoning Pro |
| **Novita AI** | chat · image · embed | DeepSeek / Llama / Qwen via Novita + gambar FLUX.1 / SDXL / SD 3.5 |
| **DeepInfra** | chat · vision · image · music | ACE-Step text-to-music, FLUX.1, SD 3.5, Llama 4, DeepSeek R1 |
| **Z.AI (GLM)** | chat · vision · image · video · transcribe | GLM-5.2 / 5.1 / 5, GLM-4.7 / 4.6, GLM-V (vision), GLM-OCR, CogView-4, CogVideoX, Vidu (video), GLM-ASR |
| **Qwen Cloud** | chat · vision · audio · image · video · embed · transcribe | Qwen3.7-Max, Qwen3.6/3.5 series, Qwen-VL, Qwen-Omni (speech), Qwen Image 2.0, Wan 2.6 (video), CosyVoice TTS, embeddings |
| **Ollama** (lokal) | chat · vision · embed | Llama 3.3, Qwen 2.5, LLaVA, Nomic Embed |
| **vLLM** (lokal) | chat | Model HuggingFace apa pun yang Anda serve |

_Settings → "Import catalog" → isi key → selesai. Provider lokal (Ollama, vLLM)
tidak butuh key — cukup di-enabled._

---

## 🖥️ Dashboard Admin

Dashboard bertema gelap (Next.js + shadcn/ui) di `http://localhost:3000`:

<p align="center">
  <img src="images/dashboard.png" alt="Dashboard SiberGate" width="100%" />
</p>

### Tangkapan layar

<details>
<summary><b>📸 Lihat semua layar</b></summary>

| Layar | Pratinjau |
|---|---|
| **Dashboard** — statistik live, grafik per route/provider/model | <img src="images/dashboard.png" width="600" alt="Dashboard" /> |
| **Usage** — monitoring token & biaya, matriks provider×model | <img src="images/usage.png" width="600" alt="Usage" /> |
| **Providers** — CRUD dengan kredensial ter-encrypt | <img src="images/providers.png" width="600" alt="Providers" /> |
| **Models** — direktori dengan badge modalitas & filter | <img src="images/models.png" width="600" alt="Models" /> |
| **Routes** — endpoint virtual, modality + target builder | <img src="images/routes.png" width="600" alt="Routes" /> |
| **API Keys** — terbitkan & kelola key klien | <img src="images/api_keys.png" width="600" alt="API Keys" /> |
| **Logs** — tabel request terfilter + drawer detail | <img src="images/logs.png" width="600" alt="Logs" /> |
| **Console** — live event stream (request, routing, auth) | <img src="images/console.png" width="600" alt="Console" /> |
| **Chat Playground** — uji streaming SSE live | <img src="images/chat_playGround.png" width="600" alt="Chat Playground" /> |
| **Media Lab** — generasi gambar, suara & musik | <img src="images/media_lab.png" width="600" alt="Media Lab" /> |
| **Settings** — import katalog & danger zone | <img src="images/settings.png" width="600" alt="Settings" /> |

</details>

### Fitur

- **Dashboard** — statistik live (request, success rate, token, spend) + grafik per route/provider/model
- **Usage** — monitoring token & biaya lintas provider, model, route, **client API key**, dan **upstream key**; matriks provider×model
- **Providers / Models / Routes / API Keys** — CRUD penuh dengan form inline; form route memfilter model berdasarkan modalitas terpilih. Provider punya section **API keys** (multi-account) — tambah/hapus/set-default per key
- **Logs** — tabel request terfilter + drawer detail; tiap error upstream menampilkan panel **URL + response body** lengkap + trail failover (termasuk key upstream mana yg dipakai/gagal)
- **Console** — **live event stream** real-time via SSE: request masuk, failover per-target, auth failure, config changes, error sistem. Tampilan terminal-style dengan filter per-kategori, auto-scroll, expandable detail JSON. Lifecycle lengkap tiap request: `incoming → upstream → routing (served/failed) → request (completed)`
- **Chat Playground** — uji route dengan streaming SSE live
- **Media Lab** — generate & pratinjau gambar, suara, dan musik secara inline
- **Route testing** — probe route apa pun dan visualisasi path failover
- **Settings → Maintenance** — clear logs, reset stats, dan **clear signature cache** (Gemini `thought_signature`) manual
- **Code snippets** — kode klien gaya Postman dalam cURL / Node / Python / PHP / Go

Key admin di-inject server-side lewat route proxy — tidak pernah sampai browser.
Playground memakai key klien terpisah (`sg_live_*`).

---

## 🧩 Custom Scripts (build-your-own provider)

**Tulis script Node.js, output `console.log`-nya jadi provider.** SiberGate
mengeksekusi script lewat `child_process` dan menjadikan stdout-nya sebagai
response body endpoint `/api/custom/<nama-script>`. Endpoint itu lalu
didaftarkan sebagai provider HTTP biasa (baseUrl → gateway sendiri) — shg
**alur routing/failover SiberGate sama sekali tidak berubah**, murni tambahan.

Mengapa ini berguna? Anda bisa membungkus APA PUN menjadi provider
OpenAI-compat tanpa menyentuh kode gateway atau rebuild:

- **API legacy / internal** — SOAP, GraphQL internal, microservice backend →
  dibungkus script jadi endpoint dgn format OpenAI, langsung bisa dipakai route.
- **Scraper / agregator** — ambil data dari sumber non-API, format ulang jadi
  JSON chat/response.
- **Logika bisnis kustom** — validasi, transformasi, atau mock provider untuk
  testing/pengembangan.
- **Bridge non-LLM** — webhook handler, third-party REST, atau fungsi stateless
  apa pun yg ingin masuk ke alur routing yg sama.

```
Klien ──▶ Route ──▶ Engine ──▶ Adapter HTTP ──▶ Provider "my-script"
                                                    │ baseUrl: gateway sendiri
                                                    │ endpoint: /api/custom/{model}
                                                    ▼
                                          Gateway (loopback)
                                                    │ child_process spawn node
                                                    ▼
                                          stdout script = response body
```

### Cara pakai

1. Buka **Admin → Custom Scripts → New script**.
2. Tulis script di **editor kode** (CodeMirror, dgn syntax highlight + template
   bawaan: chat JSON, plain text, call external API). Output `console.log` =
   response body.
3. Klik **Test** utk menjalankan dgn input sample — lihat stdout, stderr, exit
   code, dan durasi real-time.
4. Klik **Register as provider** — popup muncul, Anda bisa:
   - Pilih/edit **Provider ID** & **nama provider**
   - Pilih **modality** (generic/chat/image/…)
   - **Reuse provider yg sudah ada** — satu provider bisa serve banyak script
     (tiap script jadi model terpisah dgn endpoint template `/api/custom/{model}`)
5. Buka **Routes** → tambah target → pilih provider + model script tsb.

### Input yg tersedia untuk script

Script menerima request via dua saluran:

- **stdin** — raw request body (string). Untuk request bodyless (GET), kosong.
- **Env vars** — metadata request:
  - `SIBERGATE_REQUEST_METHOD` — HTTP method (`POST`, `GET`, …)
  - `SIBERGATE_REQUEST_PATH` — path request
  - `SIBERGATE_REQUEST_QUERY` — query string (tanpa `?`)
  - `SIBERGATE_REQUEST_HEADERS` — JSON header (auth di-redact)

### Keamanan & isolasi

- Eksekusi via **`child_process`** — isolasi penuh: script crash, infinite loop,
  atau OOM **tidak memengaruhi proses gateway**.
- **Timeout** per script (default 10 detik, bisa atur 500ms–300000ms) → script
  di-kill paksa (SIGKILL).
- **Buffer cap** stdout/stderr 5 MB masing-masing (cegah OOM gateway).
- **Client disconnect** (AbortSignal) langsung mematikan script yg sedang jalan.
- Header sensitif (`Authorization`, `cookie`, `api-key`, dst) di-redact sebelum
  diteruskan ke env script.

> ⚠️ Script punya **full Node capability** (`require`, `import`, `fetch`,
> baca/tulis file, dll). Cocok untuk self-hosted single-operator. Jangan
> ekspos editor script ke pengguna tidak tepercaya tanpa sandboxing tambahan.

### Contoh script (chat JSON)

```js
// Format respons OpenAI chat/completions — siap dipakai sbg target route 'chat'.
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  const body = raw ? JSON.parse(raw) : {};
  const userMsg = body.messages?.at(-1)?.content ?? '';
  console.log(JSON.stringify({
    id: 'chat-' + Date.now(),
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: body.model ?? 'custom',
    choices: [{
      index: 0,
      message: { role: 'assistant', content: `Halo! Anda bilang: ${userMsg}` },
      finish_reason: 'stop',
    }],
    usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
  }));
});
```

### 🗺️ Roadmap performa

Eksekusi saat ini memakai **`child_process`** (spawn per request) demi isolasi
penuh & determinisme. Overhead bootstrap Node ~30–50ms per panggilan — bisa
dirasakan pada throughput tinggi. Rencana ke depan:

- **Worker pool** (`worker_threads`) — reuse compiled module, overhead turun
  ke ~3–5ms. Trade-off: state antar-request bisa bocor (worker dipakai ulang),
  shg script harus stateless pure function.
- **Streaming native** — emit SSE chunk baris-per-baris dari `console.log`, shg
  script bisa jadi provider LLM streaming (bukan hanya REST).
- **Sandboxing** (`isolated-vm` / QuickJS) — isolasi memori tingkat lanjut untuk
  skenario multi-tenant, walau membatasi `require`/`fetch`.

Optimisasi akan dipandu data real: tunggu sampai log menunjukkan spawn overhead
dominan (>40% waktu request) sebelum bermigrasi dari `child_process`.

---

## 🌐 Proxy Layer

**Rutekan request provider tertentu lewat proxy outbound.** Modul proxy
terisolasi (`packages/core/src/proxy/`) — saat aktif, Anda **pilih provider
mana** yg request-nya dilewatkan lewat proxy pool (selektif per-provider,
**bukan VPN global**).

Mengapa ini berguna?
- **Bypass geo-block** — Gemini/OpenAI/Anthropic sering diblokir di region
  tertentu. Arahkan provider tsb lewat proxy US/EU → request lolos.
- **IP rotation** — hindari rate-limit per IP. Multi-key + IP rotation kombinasi
  kuat.
- **Corporate proxy** — gateway di belakang firewall? Arahkan semua provider
  lewat proxy perusahaan.

### Yang didukung

**2 tipe proxy member** (bisa campur dalam 1 pool, failover antar tipe):

1. **HTTP/SOCKS Proxy** — tunnel tradisional (ProxyAgent). Support HTTP, HTTPS,
   SOCKS5, SOCKS5h (DNS remote). Form terstruktur: pilih tipe + host + port +
   auth opsional.
2. **Edge Relay (3 platform)** — URL-rewrite relay. Auto-deploy edge function ke
   akun Anda via API (transparent relay: 1 function serve semua provider &
   modality). Token disimpan encrypted. Didukung: **Cloudflare Workers**,
   **Vercel Edge Functions**, **Netlify Edge Functions** (AWS Lambda@Edge
   coming soon). Scalable registry — nambah platform = +1 file.

**Pool & strategi**:
- `weighted` (random by weight, default), `round-robin` (cycle), `failover` (ordered).
- Member bisa campur tipe (SOCKS5 + Worker di pool yg sama).
- **Privacy contract** — proxy dipakai apa adanya saat `enabled`. Tidak ada
  background health-check otomatis, juga tidak ada passive mark-unhealthy saat
  request gagal. Alasannya: kalau user set proxy, request **HARUS** lewat proxy.
  Failover diam-diam ke direct fetch saat proxy error = IP bocor (privacy leak)
  — lebih baik request gagal jelas supaya user tahu proxy bermasalah. Failover
  antar-**member** dalam pool tetap jalan (tiap member punya proxy-nya sendiri).
- **Test proxy**: tombol Test per-member → ukur latensi + capture IP keluar +
  lookup negara → tampilkan 🇺🇸 flag (butuh GeoIP DB, lihat bawah). Hasil test
  hanya informatif (badge healthy di UI), **tidak menahan selection**.
- **Logging**: tabel `proxy_logs` (query/filter terpisah di `/proxy/logs`) +
  Console live stream dgn flag 🌐 saat request lewat proxy. Clear logs di
  Settings juga otomatis bersihkan `proxy_logs`.

### Cara pakai — HTTP/SOCKS Proxy

1. **Admin → Proxy Layer → New pool** — isi id, nama, strategi.
2. Tambahkan **member**: pilih tipe (SOCKS5/HTTP) + host + port + auth opsional.
   Klik **Test** utk cek latensi + negara.
3. Buka **Provider bindings** → centang provider mana yg request-nya lewat pool.
4. Request ke route yg menargetkan provider tsb otomatis lewat proxy.

### Cara pakai — Edge Relay (Cloudflare Workers)

**Edge Relay sekarang entitas terpisah** — deploy sekali, reuse di pool mana
saja. Tidak perlu setup ulang di setiap pool.

1. **Admin → Edge Relays → New relay** — isi id, nama, pilih platform
   (Cloudflare Workers / Vercel Edge / Netlify Edge aktif;
   AWS Lambda@Edge coming soon). Deskripsi tiap platform muncul saat dipilih.
2. Klik **Deploy** di row relay → buka modal → isi field config sesuai platform
   (token + field lain, **form dinamis** per provider) → **Verify** (auto-detect
   account ID) → **Deploy**.
   Edge function ter-upload, dapat URL publik (mis. `…workers.dev`,
   `…vercel.app`, `…netlify.app`).
3. **Admin → Proxy Layer → New pool** → add member tipe **"Edge Relay"** →
   **pilih relay** dari dropdown (relay yg sudah deploy) → weight.
4. Bind provider/route ke pool (lihat bawah).

> ⚠️ **Token CF**: gunakan template **"Edit Cloudflare Workers"** di dashboard
> CF (My Profile → API Tokens). Token harus punya permission **Account-level**
> "Workers Scripts: Edit" — **bukan** Zone-level. Token zone-scoped akan 403.

### Binding: Provider vs Route

Pool bisa di-bind ke **provider** dan/atau **route**:

- **Provider binding** (tab Providers di pool edit):
  "semua request ke provider 'openai' lewat proxy."
  Berlaku utk SEMUA route yg menargetkan provider tsb.
- **Route binding** (tab Routes di pool edit):
  "route 'gemini-chat' lewat proxy — regardless provider mana yg serve."
  Cocok utk route dgn failover cross-vendor: semua target di route tsb lewat
  proxy, walau provider berganti (mis. Gemini → OpenRouter → DeepSeek).
- **Prioritas**: route binding > provider binding. Bila keduanya bind, route
  binding menang.

### Deteksi negara (GeoIP)

Test & health-check auto-detect negara proxy via **MaxMind GeoLite2-Country**
mmdb. File di-download on-demand:
- **Admin → Settings → GeoIP Database** — input URL download (default: mirror
  P3TERX, **tanpa registrasi/license key**). Ganti URL utk mirror lain / DB
  City/ASN. Format `.mmdb` (cepat) atau `.tar.gz` (auto-extract).
- File disimpan di `packages/core/data/`, **di-gitignore & di-exclude backup**
  (bukan data app, bisa re-download).
- Tanpa GeoIP DB, proxy tetap jalan tapi flag tampil 🏳️ (unknown).

### Arsitektur

```
Client → Route → Engine → resolveProxy(providerId, routeId)
                          ↓
              ┌─ Route binding (route_proxy_pools) ── prioritas #1
              └─ Provider binding (provider_proxy_pools) ── prioritas #2
                          ↓ (pool aktif ditemukan?)
                     selectMember (weight/health)
                          ↓
              ┌─────────────┴──────────────┐
              ↓ HTTP/SOCKS                 ↓ Edge Relay (dari Edge Relays page)
        ProxyAgent (dispatcher)     URL rewrite + x-relay-target header
              ↓                            ↓
        fetch(url, {dispatcher})     fetch(workerURL, {headers})
              ↓                            ↓
        via HTTP/SOCKS5 proxy        via Cloudflare Worker → provider
              ↓                            ↓
        on fail → error jelas ke user (TIDAK failover diam-diam ke direct)
```

Proxy di-inject di satu chokepoint (`sendUpstream` → `fetch`), shg semua
modality (chat/image/embed/music/…) otomatis dapat proxy tanpa kode terpisah.
Async image-polling juga lewat proxy yg sama. **Nol perubahan behavioral** bila
proxy tidak dipakai (`dispatcher` undefined = direct fetch).

### Catatan
- Proxy URL dgn auth (`http://user:pass@host`) didukung native. Di-redact saat
  log.
- **No silent failover to direct** — privacy contract: proxy yg sudah di-set
  wajib dipakai. Tidak ada fallback ke direct fetch saat proxy error (dulu
  rencana `strictProxy`, sekarang default behavior). Request gagal jelas.
- **3 platform edge relay didukung**: Cloudflare Workers, Vercel Edge
  Functions, Netlify Edge Functions. AWS Lambda@Edge = coming soon
  (butuh IAM role + Lambda handler + CloudFront distribution — arsitektur
  berbeda). Framework registry siap: nambah platform = +1 file impl.

---

## 🔧 Kompatibilitas khusus Gemini

Google Gemini 3.x punya beberapa kekhasan yang SiberGate tangani otomatis
sehingga klien tetap bisa pakai format OpenAI standar tanpa modifikasi:

### 1. Multi-turn tool/function calling (`thought_signature`)

Saat Gemini membalas tool call, ia menyertakan `thought_signature` (token
internal Google untuk tracking reasoning). Signature ini **wajib dikirim balik**
di pesan assistant pada turn berikutnya — kalau hilang, Gemini balas
`400 Function call is missing a thought_signature`.

Karena field ini tidak ada di format OpenAI, SiberGate menanganinya transparan:

1. **Capture** signature dari response Gemini → simpan di cache in-memory (key: `tool_call.id`)
2. **Strip** `extra_content` dari response → klien menerima format OpenAI murni
3. **Inject** signature balik ke `body.messages` saat request multi-turn datang → Gemini menerima payload lengkap

**Klien tidak perlu ubah apa pun** — kirim ulang assistant message dgn format OpenAI standar, gateway sisipkan signature otomatis.

**Spesifik & minim overhead** — hanya provider Gemini (langsung atau via OpenRouter) yg diproses; provider lain (DeepSeek, OpenAI, dll) skip otomatis. Cache: TTL 1 jam, cap 5000 entry, lazy eviction. Monitoring & clear manual ada di **Settings → Maintenance → Signature cache**.

### 2. Penamaan model & deprecation

Model Gemini lama (mis. `gemini-2.5-flash-lite`) sudah deprecated Google dan membalas `404 "no longer available to new users"`. Katalog SiberGate menyertakan model terbaru (`gemini-3.5-flash`, dll); kalau route Anda masih menunjuk model lama, ganti ke model baru via halaman Routes.

---

## 🪄 Tool calling via text/XML (`tools-text`)

Modality `tools-text` adalah alternatif native function calling dgn pendekatan berbeda: gateway membungkam tool definitions OpenAI, meng-inject system prompt pattern XML, dan membiarkan model melakukan **text generation** (yg di-stream token-by-token). Output text XML di-reparse gateway ke format OpenAI `tool_calls` — klien tetap format standar, tidak sadar ada trik.

### Kenapa pakai?

**1. Chunk parsial argumen** — native function calling Gemini mengirim argumen utuh dalam 1 chunk (atomic), shg client tidak melihat argumen "mengetik" progresif. `tools-text` mengubah argumen menjadi text generation → **di-stream token-by-token** (UX jauh lebih baik, spinner resolve progresif).

**2. Bypass quirk provider** — native function calling Gemini 3.x mengharuskan `thought_signature` di setiap turn (kalau hilang → 400), bocor `extra_content`, dan kadang `finish_reason:"stop"` padahal ada tool call. `tools-text` **bypass semua itu** — tidak ada signature, tidak ada extra_content, finish_reason dikontrol gateway.

**3. Hemat token ~50%** — tool definition native = JSON schema nested berat (~50+ token/tool). `tools-text` mengubahnya jadi bullet list compact (`- read_file(path: string)`). Hasil benchmark DeepSeek:
- Input: **−49%** (4 tools: 432 → 205 token)
- Output: **−33%** (68 → 39 token)
- Reasoning: −35%

**4. Enable tool calling di model/provider tanpa native support** — selama model bisa chat + ikuti instruction, ia bisa "memanggil tool" via pattern XML. Ini membuka tool calling utk model completion-only, model lokal (Ollama/vLLM tanpa tool schema), atau provider OpenAI-compat yg belum implement native function calling.

### Cara kerja

```
KLIEN (format OpenAI)            GATEWAY                    LLM (text gen)
──────────────────              ────────                   ─────────────
messages[] + tools[]    ───▶   inject XML sys prompt  ───▶  generate text
  system: persona              tool_calls history → XML      dgn <tool_call> tags
  assistant.tool_calls         role:tool → [TOOL_RESULT]     (stream token-by-token)
                                    │
                                    ▼
                              re-parse XML          ◀───  stream text chunks
                                    │
                                    ▼
KLIEN (format OpenAI)  ◀───  emit delta.tool_calls[]
  delta.tool_calls[]            per index (CHUNK PARSIAL!)
  finish_reason: tool_calls
```

### Cara pakai

Di **Admin → Routes → edit route chat → add target → pilih modality** `Tools (text/XML)` (selevel dgn `responses`). Atau set modality route default ke `tools-text`. Berlaku utk semua provider OpenAI-compat (DeepSeek, Gemini, OpenAI, Groq, dll) — reuse endpoint chat.

Varian modality:
- `tools-text` — auto, mengikuti `stream` dari request client (backward compatible)
- `tools-text-stream` — saat client `stream:true`, argumen tool di-stream parsial token-by-token
- `tools-text-nonstream` — saat client `stream:true`, gateway tetap memakai jalur `tools-text` upstream, tapi menahan argumen tool sampai lengkap lalu emit tool call sekali

Kalau client `stream:false`, semua varian `tools-text*` memakai jalur non-stream biasa. Gateway memakai `body.stream` yg sudah diparse sekali utk request chat; tidak ada parse body tambahan hanya utk memilih varian ini.

### Trade-off

- Tool selection prompt-based (bisa salah pilih, tapi teruji reliable — model LLM modern ikuti XML pattern dgn baik)
- Type validation per-tool hilang (gateway parse JSON apa adana; client validasi sendiri setelah eksekusi)
- Parser gateway toleran terhadap beberapa output model yg tidak rapi: `</args>` hilang, closing tag rusak/split, whitespace setelah JSON, dan teks mirip tag XML di dalam string JSON.
- Streaming tetap tidak bisa memperbaiki sempurna argumen yg sudah terkirim parsial bila model membuat JSON invalid berat (mis. quote mentah di dalam string). Untuk argumen panjang seperti script/code, beri `max_tokens` cukup supaya model sempat menutup `<tool_call>`.
- Utk provider yg native-nya sudah chunk + reliable (OpenAI, DeepSeek), modality `chat` default tetap opsi terbaik

---

## 🔀 Tool calling lintas-vendor (cross-vendor)

Agentic loop (LLM memanggil tool berulang sampai selesai) sering melibatkan
**failover antar model beda vendor**. Ini menjadi masalah krn setiap vendor
memiliki token internal wajib yg **tidak kompatibel** satu sama lain:

| Vendor | Token internal | Wajib di multi-turn? |
|---|---|---|
| Gemini 3.x | `thought_signature` (di setiap `tool_call`) | Ya — hilang → `400 missing signature` |
| DeepSeek (thinking) | `reasoning_content` (di `assistant` message) | Ya — hilang → `400 must be passed back` |

Saat loop pindah dari DeepSeek ke Gemini, `tool_call` yg di-generate DeepSeek
**tidak punya** `thought_signature` → saat history itu dibawa ke Gemini lagi di
turn berikutnya → **crash**. Begitu juga sebaliknya.

### Solusi: gabungkan `chat` + `tools-text` per target

Set modality per-target sesuai karakteristik vendor. Aturan praktisnya:

```
Provider dgn native function calling reliable (DeepSeek, OpenAI, dll)  → chat
Provider dgn signature/quirk (Gemini 3.x)                              → tools-text
```

Dengan konfigurasi ini, gateway menjadi **penerjemah dua arah**:

```
Klien (format OpenAI)   ←→  Gateway (translate)  ←→  DeepSeek (native tool_calls)
  tool_calls bersih           convert 2 arah         text biasa, gak peduli signature
                             (transparan)       ←→  Gemini  (text XML via tools-text)
```

**Kenapa `tools-text` solve masalahnya:**
- Tool definition & history (`tool_calls` + role `tool`) di-convert jadi **text XML universal** — tidak ada native function call, tidak ada `thought_signature`, tidak ada `extra_content`.
- Klien tetap menerima/mengirim format OpenAI `tool_calls` asli — gateway re-parse text XML balik ke `tool_calls` di response.
- Karena formatnya text universal, **tidak ada token vendor-specific yg bocor** saat failover. Gemini menerima history sebagai text biasa → tidak komplain signature.

### Cara set di dashboard

1. **Admin → Routes → edit route chat** (yg dipakai utk tool calling dgn failover cross-vendor)
2. Di target builder, untuk setiap target:
   - Target DeepSeek/OpenAI/dll → pilih modality **`Chat`** (default)
   - Target Gemini → pilih modality **`Tools (text/XML)`** (atau varian stream/nonstream)
3. Simpan. Selesai — tidak perlu restart, hot-reload otomatis.

> Catatan: aturan ini berlaku utk route yg **dipakai untuk tool calling**. Route
> chat biasa (tanpa `tools`) tetap aman pakai modality `chat` di semua target.
> Signature cache (`thought_signature` & `reasoning_content`) tetap jalan otomatis
> utk skenario single-vendor native, sebagai lapisan pertahanan tambahan.

---

## 🧠 Reasoning/thinking mapping

Setiap vendor AI punya cara berbeda mengatur "berpikir" (reasoning/thinking),
dan nilai yg didukung pun berbeda antar generasi model. SiberGate menyatukannya:
klien cukup kirim **satu format kanonik** dan gateway otomatis menerjemahkannya
ke dialek native provider tujuan — termasuk saat failover pindah vendor di tengah
jalan (tiap target di-mapping independen).

### Format kanonik (yang klien kirim)

Field tingkat atas gaya OpenAI, di salah satu nilai berikut:

```json
{
  "model": "smart",
  "reasoning_effort": "high",
  "messages": [...]
}
```

| Nilai | Arti |
|---|---|
| `"none"` | Matikan reasoning (bila model mendukung) |
| `"low"` | Reasoning dangkal |
| `"medium"` | Seimbang (default) |
| `"high"` | Mendalam |
| `"xhigh"` | Sangat dalam (OpenAI GPT-5.2+, DeepSeek→`max`) |
| `"max"` | Maksimal (OpenAI GPT-5.2+, DeepSeek) |

Untuk backward compatibility, `"minimal"` tetap diterima sebagai alias `"low"` dan tidak pernah dikirim ke upstream.

Selain itu, gateway juga menerima bentuk nested OpenAI `reasoning: { effort: ... }`.

### Kamus penerjemahan

Gateway mendeteksi target dari **`provider.id` + nama model**, lalu memetakan:

| Provider tujuan | Bentuk native yg dikirim upstream |
|---|---|
| **OpenAI** (o3, GPT-5.x) & kompatibel (Mistral, Groq gpt-oss, Together, …) | `reasoning_effort` (tingkat atas, `xhigh`→`high`); GPT-5.2+ memakai nested `reasoning:{effort}` |
| **Anthropic** Claude 5.x | `output_config: { effort: <e> }`; tidak mengirim `thinking: adaptive` |
| **Anthropic** Claude 4.6–4.8 | `thinking: { type: "adaptive" }` + `output_config: { effort: <e> }` |
| **Anthropic** Claude 3.7/4.5 extended | `thinking: { type: "enabled", budget_tokens: <N> }`; Opus 4.5 juga menerima `output_config.effort` |
| **Anthropic** Claude 3.5 & lebih lama | (tidak support) — field di-strip |
| **Gemini** (2.5/3.x) | `reasoning_effort` top-level (Google petakan internal ke thinking_level/thinking_budget). `none` di-clamp: 3.x & 2.5 Pro → `low` (tidak bisa mati); 2.5 Flash/Flash-Lite → `none` (mati) |
| **OpenRouter** | `reasoning: { effort: <e> }` (OR normalisasi ke provider di belakang) |
| **xAI Grok** 4.5+ | nested `reasoning:{effort}` (low/medium/high); `none`→`low` (tdk bisa dimatikan) |
| **Mistral** | `reasoning_effort` (`high`/`none` saja; medium/low→high) |
| **Cohere** (compat) | `reasoning_effort` (`none`/`high` saja; medium/low→high) |
| **Z.AI GLM** 4.6+ | `thinking:{type:"enabled"\|"disabled"}` (toggle on/off) |
| **Kimi/Moonshot** (K2.5+) | `thinking:{type:"enabled"\|"disabled"}` (toggle on/off) |
| **Qwen Cloud** (qwen3.x) | `enable_thinking: true\|false` + `thinking_budget` (`none`→false, lainnya→true+budget) |
| **DeepSeek** V4-Pro/Flash | `reasoning_effort` (`low`/`high`/`max`); `none`→`thinking:{type:"disabled"}` |

**`none`** diterjemahkan ke field "mati" native bila model mendukungnya. Model
Claude yg thinking-nya selalu aktif diturunkan ke `output_config.effort: low`;
Claude Sonnet 5.5 memakai `thinking:{type:"between_tools"}`.

**Kompatibilitas Anthropic:** untuk request JSON yang dikirim langsung ke host
upstream `api.anthropic.com`, gateway menghapus field tingkat atas `temperature`
sebelum dispatch. Field ini tetap diteruskan ke host provider lain.

Budget token nominal utk format budget-based: `low`→1024, `medium`→4096,
`high`→16384, `xhigh`→32768. Extended thinking Claude
menetapkan minimum 1024 token.

### Aturan prioritas & two-way translation

- **Klien tidak kirim intent reasoning apa pun** → gateway tidak mengubah apa
  pun (provider default berlaku — backward compatible).
- **Klien kirim field native provider A** (`thinking`, `thinkingConfig`,
  `reasoning.max_tokens`, dll) → gateway **menormalisasi** field itu ke level
  effort kanonik, lalu menerjemahkan ulang ke format native **target**. Field
  asli di-strip supaya tidak ada dua bentuk bertentangan.
- **Failover lintas-vendor** → tiap target di-mapping ulang dgn formatnya
  sendiri (krn gateway tidak memutasi body asli — selalu bangun objek baru).

Ini penting karena route di-mask (klien kirim route id virtual, bukan model
asli) dan failover bisa pindah vendor di tengah proses. Contoh: klien kirim
`output_config:{effort:"high"}` (gaya Anthropic) — kalau route mendarat di
Gemini, gateway ubah menjadi bentuk reasoning native target.
Begitu juga sebaliknya. Klien tidak perlu tahu target akhirnya vendor mana.

### Deteksi target (hybrid)

Gateway pilih format dgn strategi 2 lapis:
1. **`provider.id` dikenal** (openai/anthropic/gemini/deepseek/xai/mistral/cohere/zai/kimi/qwen/openrouter) → mapping native spesifik vendor.
2. **Inference host / provider tak dikenal** (Groq/Novita/Together/Fireworks/Ollama/vLLM/unknown) → deteksi **nama model** (`glm-*`, `deepseek-*`, `kimi-*`, `qwen*`, `claude`, `grok-*`, `gemini-*`, `mistral*`, `command-*`) lalu pakai mapping native model tsb. Ini penting: model asli (mis. GLM) butuh format native (`thinking:{type}`) walau di-host di Novita/Fireworks. Model OpenAI-famili (`gpt-*`, `o3`) & model tak dikenal → flat `reasoning_effort` (aman utk host OpenAI-compat yg translate sendiri).

### Cara kerja

```
Klien: { model: "smart", reasoning_effort: "high", messages: [...] }
  │
  ▼ executeRoute → target Claude → adapter → MAPPER
  │                                        ↓
  │   { ..., output_config: { effort: "high" } } // Claude 5.x
  │
  ▼ failover → target Gemini → MAPPER ulang (format berbeda)
                 { ..., generationConfig: { thinkingConfig: { thinkingLevel: "HIGH" } } }
```

Mapping berjalan di tiap adapter chat-relevant (`chat`, `responses`,
`tools-text`) tepat sebelum body diserialisasi ke upstream — shg tidak ada
perubahan di engine, routing, atau SSE streaming. Tanpa DB/konfigurasi;
fitur murni logic, transparan, dan langsung aktif.

---

## 🖼️ Image generation mapping (auto-map)

Setiap vendor image generation punya bentuk request/response yg **beda total**:
OpenAI flat JSON (`prompt`+`size`), Kling (`model_name`+`aspect_ratio`, async
task), Qwen-Image (`input.messages`+`parameters`, format chat multimodal),
Wan (variasi params sendiri). SiberGate menerjemahkan **dua arah** — klien
tetap satu format OpenAI, gateway yg bicara bahasa target.

Berbeda dr reasoning mapping (yg selalu aktif), image mapping bersifat
**opt-in per route target**:

| Mode | Perilaku |
|---|---|
| **`verbatim`** *(default)* | Body request diteruskan apa adanya, response balik apa adanya — perilaku lama, tidak berubah. Termasuk quirk Kling `model_name` & polling async yg sudah ada. |
| **`auto-map`** | Body OpenAI-kanonik diterjemahkan ke dialek native target, dan response non-OpenAI di-convert balik ke format OpenAI. |

Aktifkan di dashboard: editor route (modality **image**) → dropdown per target:
**verbatim / auto-map**. Mode dibaca per-target saat dispatch, jadi failover
antar target dgn mode campur aman.

### Format kanonik (yang klien kirim)

**OpenAI Images superset** — field standar OpenAI plus field non-standar yg
diberkati supaya fitur vendor tidak hilang di tengah jalan:

```json
{
  "model": "image-route",
  "prompt": "kucing oren memakai jaket",
  "n": 2,
  "size": "1024x1536",
  "quality": "high",
  "negative_prompt": "blur, distorsi",
  "image": "https://.../ref.png",
  "resolution": "2k",
  "seed": 42,
  "prompt_extend": true,
  "watermark": false,
  "image_fidelity": 0.7
}
```

Field `model` **atau** `model_name` dua-duanya diterima sebagai route id
(dialek OpenAI vs Kling — nilai klien memang tidak pernah diteruskan ke
upstream; adapter selalu inject model asli target).

### Kamus penerjemahan (input)

| Target | Bentuk native yg dikirim upstream |
|---|---|
| **Kling langsung** (`api.klingai.com`) | `{model_name, prompt, negative_prompt, image, image_fidelity, n, aspect_ratio, resolution?}` |
| **Kling via Alibaba Model Studio** | envelope DashScope + params native Kling (`aspect_ratio`, `resolution`, `watermark`) |
| **Qwen-Image** gen & edit | `{model, input:{messages:[{content:[{image?},{text}]}]}, parameters:{negative_prompt, size, n, seed, prompt_extend, prompt_extend_mode?, watermark}}` |
| **Wan 2.7 / 2.6** | messages + params Wan (`enable_sequential`, `thinking_mode`, `color_palette`, `max_images`, …); `resolution` kanonik → shorthand size `"1K"/"2K"/"4K"` |
| **Wan 2.5 ke bawah / wanx** | legacy `{model, input:{prompt}, parameters:{n, size, seed}}` |
| **OpenAI** tanpa `image` | passthrough `{model, prompt, n, size, quality, …}` |
| **OpenAI** dgn `image` | **redirect ke `/v1/images/edits`** + multipart/form-data (gateway download/decode gambar, build `image[]` + `mask` otomatis) |

### Size = 3 kelas rasio (safe intersection)

Alih-alih snap resolusi arbitrer ke daftar valid tiap model family, size
dinormalisasi ke 3 kelas yg pasti didukung semua target — `size` (`"1024x1536"`,
`"2048*2048"`) maupun `aspect_ratio` (`"4:3"`, `"9:16"`) dua-duanya dikenali:

| Kelas | Kling | Qwen 2.x/3.x | Qwen max/plus | OpenAI gpt-image-1 | OpenAI dall-e-3 |
|---|---|---|---|---|---|
| **persegi** | `1:1` | `2048*2048` | `1328*1328` | `1024x1024` | `1024x1024` |
| **landscape** | `16:9` | `2688*1536` | `1664*928` | `1536x1024` | `1792x1024` |
| **portrait** | `9:16` | `1536*2688` | `928*1664` | `1024x1536` | `1024x1792` |

### `quality` ⇄ `resolution`

Dua sumbu berbeda yg tetap dipertahankan terpisah: `quality` (fidelity,
dialek OpenAI) vs `resolution` (piksel `1k|2k|4k`, dialek Kling v3). Untuk
target Kling v3/omni, `resolution` eksplisit menang; bila klien hanya kirim
`quality`, gateway bridge satu arah: `high|hd → 2k`, `low|medium|standard → 1k`,
`auto →` tidak dikirim (default provider). Kling v1.x (resolusi fixed) tidak
dikirimi apa pun. OpenAI menerima `quality` apa adanya; Qwen tidak punya knob
(tidak ada yg dikarang).

### Response mapping (output)

Apa pun bentuk balasan upstream, klien selalu menerima format OpenAI
`{created, data:[{url}]}`:

| Bentuk response upstream | Penanganan gateway |
|---|---|
| OpenAI / OpenAI-compat | passthrough |
| Kling async (`data.task_id`) | poll otomatis `GET /generations/{id}` tiap 5s → build OpenAI response |
| DashScope async (`output.task_id`) | poll `GET /api/v1/tasks/{id}` (Qwen async, Kling-Alibaba) |
| DashScope sync (`output.choices[].message.content[].image`) | langsung convert (Qwen-Image sync, Wan 2.6/2.7) |
| Legacy `output.results[].url` | convert (Wan lama, image-synthesis) |

### Prinsip

> **Map what exists, drop what has no equivalent, never invent.**

Field yg tidak dikirim klien tidak dikarang (default provider upstream yg
berlaku). Field minor tanpa padanan (`quality`→Kling/Qwen, `seed`→OpenAI)
di-drop. Field struktural (`image`) tidak pernah di-drop diam-diam — utk
OpenAI ia memicu redirect `/edits`, bukan dibuang. Mapper bersifat
**struktural, bukan semantik**: tidak ada pengetahuan "model seri X bisa
gambar atau tidak" — kalau ternyata tidak didukung, upstream yg menolak dgn
pesan aslinya (→ failover jalan seperti biasa).

```text
Klien (selalu JSON, format OpenAI)
  │
  ├─ target Kling (auto-map)  → JSON native + polling async → {created,data:[{url}]}
  ├─ target Qwen  (auto-map)  → input.messages + parameters  → convert sync → {created,data:[{url}]}
  ├─ target OpenAI (auto-map) → JSON /generations ── atau ── multipart /edits (bila ada image)
  └─ target apa pun (verbatim) → diteruskan apa adanya (perilaku lama)
```

---

## 🔊 Speech/TTS mapping (auto-map)

Pola yang sama dengan image mapping, untuk TTS: klien selalu mengirim body
standar OpenAI `/v1/audio/speech`, gateway menerjemahkannya ke dialek native
target dan menormalkan response kembali menjadi **binary audio**. Bersifat
**opt-in per route target** (`verbatim` default / `auto-map`), dibaca
per-target saat dispatch sehingga failover antar target dgn mode campur aman.

| Dialek target | Request native | Response upstream → klien |
|---|---|---|
| **Qwen / DashScope** (qwencloud, qwenplan, host dashscope/aliyuncs/qwencloudapi, model `qwen*-tts`/`cosyvoice*`/`sambert*`) | `{model, input:{text, voice, format, sample_rate, rate?}}` ke endpoint `SpeechSynthesizer` | JSON `{output:{audio:{data\|url}}}` → decode base64 / download URL → binary audio + Content-Type sesuai format |
| **Gemini** (gemini/google, host generativelanguage/aiplatform.googleapis, model `gemini*-tts`) | `{contents:[{role:'user',parts:[{text}]}], generationConfig:{responseModalities:['AUDIO'], speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName}}` ke `{baseUrl}/models/{model}:generateContent` (header `x-goog-api-key`) | JSON `candidates[].content.parts[].inlineData` → WAV 24 kHz (PCM lama dibungkus header WAV); `response_format:"pcm"` → raw s16le |
| **OpenAI / OpenAI-compat** | passthrough body OpenAI + model upstream | binary audio, diteruskan verbatim |

Pemetaan field: `input`→`input.text`, `voice`→`input.voice` (tanpa voice →
default per model: flash `longanlingxi`, plus `longanlingxin`), `response_format`→`input.format` (`mp3`/`wav`/`pcm`/`opus`;
`aac`/`flac` fallback `mp3` — tidak ada padanan Qwen), `speed`→`input.rate`,
`sample_rate`→`input.sample_rate` (default 22050). Error DashScope top-level
(`{code, message}`, kadang HTTP 200) dilempar sebagai error upstream biasa →
failover jalan seperti biasa. TTS synchronous — tidak ada polling seperti
image/video.

Catatan Gemini: voice default (tanpa `voice`) = `Kore`; nama voice
case-sensitive (`Bodi`, `Puck`, `Charon`, `Leda`, …). Gemini TTS hanya
mengeluarkan WAV/PCM 24 kHz — `response_format` mp3/opus/aac/flac tetap
dibalas WAV (tidak ada encoder di gateway); `speed` diabaikan upstream.

Aktifkan di dashboard: editor route (modality **speech**) → dropdown per
target: **verbatim / auto-map**.

### Contoh: route `python-qwen` (Qwen TTS)

Setup sekali jalan (idempotent):

```bash
npm run build:core
npx tsx scripts/setup-python-qwen-tts.ts
# membuat: endpoint speech qwencloud + model qwen-audio-3.0-tts-flash
#          + route speech python-qwen (mapping=auto, native DashScope)
```

Klien tetap body standar OpenAI — tidak ada custom script / proses Python:

```bash
curl -X POST http://127.0.0.1:8787/v1/audio/speech \
  -H "Authorization: Bearer sg_live_..." -H 'Content-Type: application/json' \
  -d '{"model":"python-qwen","input":"Halo dari Qwen TTS","voice":"longanfengyue","response_format":"mp3"}' \
  --output out.mp3
```

Mapper: `packages/core/src/speech-mapper.ts` + adapter `adapters/speech.ts`.
Ganti model/voice cukup edit route target di dashboard.

### Contoh: Gemini TTS

Tidak perlu setup script — cukup buat route speech di dashboard: target
provider **gemini** + model `gemini/gemini-3.8-flash-lite-tts` (atau
`gemini-2.5-flash-tts` / `gemini-3.1-flash-tts`) dengan mapping **auto-map**.
Endpoint `:generateContent` dan header `x-goog-api-key` di-handle otomatis oleh
adapter; konfigurasi endpoint provider tidak perlu diubah.

```bash
curl -X POST http://127.0.0.1:8787/v1/audio/speech \
  -H "Authorization: Bearer sg_live_..." -H 'Content-Type: application/json' \
  -d '{"model":"<route-gemini-tts>","input":"Kisah Danau Toba…","voice":"Bodi"}' \
  --output out.wav
```

> Catatan akun: model TTS Qwen seri **flash** hanya dilayani akun Qwen Cloud
> (`sk-ws-…`, endpoint regional `*.maas.qwencloudapi.com` / dashscope-intl).
> Key akun *plan* (`sk-sp-…`, host `token-plan.*`) menolak flash
> (`AccessDenied.Unpurchased`) — tapi seri **plus** (`qwen-audio-3.0-tts-plus`)
> terbukti jalan di akun plan tertentu (tergantung entitlement key). Voice id
> juga beda per model — lihat default per-model di atas.

---

## 🧩 MCP Provider (Model Context Protocol)

SiberGate bisa menjadi **MCP client**: server MCP ditambahkan sebagai provider
(`protocol: 'mcp'`), tool-toolnya di-discover otomatis via `tools/list`, lalu
dipakai lewat endpoint OpenAI-compatible — klien Anda tidak perlu tahu MCP sama
sekali. Contoh utama: **Kling AI** (`https://kling.ai/mcp`) untuk generasi
image & video.

```
Klien (format OpenAI)                SiberGate                        Server MCP
──────────────────                 ───────────                      ──────────
POST /v1/images/generations  ───▶  map prompt/size → args tool ───▶  text_to_image
POST /v1/videos              ───▶  map prompt/seconds → args  ───▶  text_to_video
GET  /v1/videos/:id          ───▶  poll task (query_tasks)   ───▶  status + URL mp4
POST /v1/mcp/{route}/tools/{tool} ▶ arguments verbatim        ───▶  tool apa pun
```

### Autentikasi: dua mode

| Mode | Cara kerja | Contoh |
|---|---|---|
| **OAuth 2.1 (browser login)** | Operator klik **Connect & Sign in** di Admin → Providers → jendela browser OAuth → login akun → token disimpan **terenkripsi** (AES-256-GCM) & di-refresh otomatis | Kling AI |
| **API key statis** | Pakai auth scheme biasa (bearer / x-api-key / query / basic) lewat section API keys | Server MCP lain |

Implementasi OAuth mengikuti spesifikasi MCP: discovery
(`/.well-known/oauth-protected-resource` → `/.well-known/oauth-authorization-server`),
**dynamic client registration** (RFC 7591), **PKCE S256**, dan refresh token
otomatis saat expired/ditolak (401).

Redirect URI callback ditentukan otomatis: (1) `SIBERGATE_PUBLIC_URL` env bila
di-set; (2) **auto-deteksi dari domain yang dipakai operator membuka admin UI**
(header Origin diteruskan admin proxy — di prod redirect mengikuti domain
publik Anda, bukan localhost); (3) default `http://localhost:8787`. Domain
admin panel juga bisa menjadi tujuan callback — admin UI mem-proxy
`/admin/mcp/oauth/callback` ke gateway.

### Setup Kling AI (contoh lengkap)

1. **Settings → Import known providers** — pilih **Kling AI (MCP)**
   (`https://kling.ai/mcp`, protocol `mcp`).
2. **Providers → edit "kling-mcp"** — aktifkan provider (hasil import katalog
   selalu berstatus disabled), lalu klik **Connect & Sign in** — login akun
   Kling di jendela browser yang terbuka. Status berubah **connected** (info
   `who_am_i` ikut tersimpan).
3. **Sync tools** — HANYA tool generasi yang menjadi model:
   `text_to_image`, `image_to_image`, `text_to_video`, `image_to_video`,
   `motion_control`. Tool utilitas (`who_am_i`, `query_tasks`, `element_*`,
   cek kredit, dll.) sengaja TIDAK menjadi model — jalankan lewat panel
   **Run tool** di modal provider. Tool polling (`query_tasks` +
   `generation_id`) terdeteksi otomatis; preset Kling juga membawa **mode
   `kling`** (default poll spesifik Kling; server MCP lain pakai mode
   `generic` atau mode barunya sendiri).
4. **Buat route** (halaman Routes):
   - Modality **Image** → target model `kling-mcp/text_to_image` — route ini
     otomatis melayani `/v1/images/generations` (gateway menunggu polling
     selesai, lalu balas format OpenAI; set timeout route ≥ 120 detik).
     Target MCP BISA DICAMPUR dengan provider image lain dalam satu route
     (mis. DALL-E fallback ke Kling) — sama-modality, failover otomatis:
     `dead-rest/dalle-3` (priority 0) + `kling-mcp/text_to_image` (priority 1).
   - Modality **Video** → target `kling-mcp/text_to_video` (atau
     `image_to_video`) — melayani `/v1/videos`.
   - Modality **MCP Tools** → target placeholder model — melayani
     `/v1/mcp/{routeId}/tools/{tool}` untuk tool apa pun.
5. **Panggil dari aplikasi** seperti API OpenAI biasa.

### Contoh pemakaian

```bash
# Image — sama persis seperti DALL·E
curl -X POST http://localhost:8787/v1/images/generations \
  -H "Authorization: Bearer sg_live_..." \
  -d '{"model": "kling-image", "prompt": "kucing astronot", "size": "1280x720"}'
# → {"created":..., "data":[{"url":"https://...png"}], "sibergate":{...}}

# Video — pola Sora: create → poll → download
curl -X POST http://localhost:8787/v1/videos \
  -H "Authorization: Bearer sg_live_..." \
  -d '{"model": "kling-video", "prompt": "kucing menari", "seconds": "5", "size": "1280x720"}'
# → {"id":"video_ab12...","status":"queued",...}
curl http://localhost:8787/v1/videos/video_ab12... -H "Authorization: Bearer sg_live_..."
# → {"status":"completed","progress":100,"sibergate":{"video_urls":["https://...mp4"]}}
curl http://localhost:8787/v1/videos/video_ab12.../content -H "..." -o video.mp4

# Tool MCP apa pun (image-to-video, element, dll) — arguments verbatim
curl -X POST http://localhost:8787/v1/mcp/kling-tools/tools/image_to_video \
  -H "Authorization: Bearer sg_live_..." \
  -d '{"image": "https://.../cat.png", "prompt": "animate it", "duration": 5}'
# → {"object":"mcp_tool_call","tool":"image_to_video","taskRef":"gen_...","status":"queued",...}
```

### Kebijakan sync & tool utilitas

- **Hanya tool generasi (image/video) yang menjadi model** — daftar model
  tetap bersih; tool utilitas (who_am_i, query_tasks, element_*, cek kredit)
  tidak menajadi model/route. Model lama non-generasi hasil sync versi awal
  dibersihkan otomatis saat sync ulang.
- **Modalitas mengikuti yang sudah ada** — tool generasi MCP adalah model
  modality `image-generation`/`video-generation` biasa, BUKAN modality
  tersendiri. Route modality Image/Video bisa mencampur target MCP dan
  provider lain dengan failover otomatis. Modality `MCP Tools` hanya untuk
  tool non-generasi (`/v1/mcp/{route}/tools/{tool}`).
- **Run tool dari modal provider** — panel "Run tool (utilitas)" di
  Admin → Providers → edit provider MCP menjalankan tool apa pun langsung:
  pilih tool → tulis arguments JSON → Run. Contoh: `who_am_i` (identitas
  akun), `query_membership_and_credits` (sisa kredit).
- **Mode penanganan vendor** — field *MCP mode* di form provider:
  `generic` (default, auto-deteksi) atau `kling` (default poll
  `query_tasks`/`generation_id` + titik ekstensi quirk Kling berikutnya).
  Server MCP lain yang butuh perlakuan beda akan mendapat mode baru.

### Pilih model (varian)

**Sync membaca `who_am_i` DULU** — di Kling, daftar model hanya ada di
`availableModels` hasil who_am_i (parameter `model` bahkan wajib, dan tidak
dideklarasikan di schema `tools/list`). Tiap tool generasi di-import sebagai
model dasar (dipin ke `defaultModel`) + **satu model per varian**:

```
kling-mcp/text_to_image                    ← varian default server
kling-mcp/text_to_image@kling-v2           ← khusus kling-v2
kling-mcp/text_to_image@kling-v2-master    ← khusus kling-v2-master
```

Gateway juga otomatis memakai format pemanggilan (envelope) sesuai schema
`tools/list` server: Kling memakai `model` top-level + `arguments` array
pasangan `{name, value}` + `inputs` array `{name, inputType: 'URL', url}` —
semua itu ditangani internal, klien tetap format OpenAI.

Pilih varian sebagai **target route** (konsep sama dengan provider REST), atau
override dari klien via field `model_variant` di body request:

```bash
curl -X POST .../v1/images/generations -d '{"model":"kling-image","prompt":"...","model_variant":"kling-v2-master"}'
```

Daftar model yg tersedia di akun bisa dilihat lewat panel **Run tool** →
`who_am_i`.

### Cara kerja mapping (image/video)

Request OpenAI dipetakan ke arguments tool **berbasis `inputSchema` tool**
(JSON Schema dari `tools/list`): `prompt` → properti prompt-like, `size`
`1280x720` → `aspect_ratio` `16:9` (dipilih dari enum schema), `seconds` →
`duration`, `input_reference`/`image` → `image`, `n` → `num_images`, dll.
Argumen yang tidak dikenali schema tidak diteruskan. Tool generasi Kling
mengembalikan `generation_id` → gateway men-track via `query_tasks`:

- **Image**: gateway **menunggu** (poll tiap 5 detik, dibatasi timeout route)
  sampai `succeed` lalu balas `{created, data:[{url}]}` — klien satu request.
- **Video**: POST langsung balas `queued` + id job (tabel `video_jobs`);
  setiap `GET /v1/videos/:id` mem-poll upstream sekali — klien yang mengatur
  ritme polling, persis pola OpenAI Videos/Sora API.

Endpoint generik `/v1/mcp/{route}/tools/{tool}` **tidak** memetakan argumen —
body diteruskan verbatim sebagai arguments tool (Anda yang tahu schema-nya),
hasilnya dinormalisasi (`taskRef`, `status`, `imageUrls`, `videoUrls`, `text`,
`content`).

### Catatan & batasan

- **URL hasil Kling valid 24 jam** — segera unduh/simpan file hasilnya.
- **Task tidak bisa dibatalkan** setelah submit (`DELETE /v1/videos/:id` hanya
  menghapus job lokal).
- **Rate limit Kling**: 5 QPS; non-subscriber hanya 1 task video bersamaan.
- Failover engine tetap berlaku: bila tool call gagal (rate limit/server
  error), SiberGate mencoba target berikutnya seperti modality lain.
- Testing tanpa akun Kling: `node scripts/mcp-mock-server.mjs` — server MCP
  mock lengkap (streamable HTTP + SSE + OAuth + tools ala Kling) untuk uji
  coba end-to-end lokal.
- Modality `chat` via MCP (server MCP yang mengekspos LLM sebagai tool) belum
  didukung — gunakan tool lewat endpoint generik bila ada.

## Generasi video Qwen Wan

Impor preset `qwen-payg` dari katalog, aktifkan provider, dan tambahkan API key Pay-as-you-go Singapura. Buat route **Video** bernama `wan-video`, pilih model `qwen-payg/wan3.0-video-prime`, lalu set **`auto-map`** pada target tersebut.

Kirim `POST /v1/videos` dengan `{"model":"wan-video","prompt":"A kitten on a moonlit rooftop","seconds":"5","resolution":"480P"}`. `resolution` opsional dan dikirim ke `parameters.resolution` DashScope. Pilih `480P`, `720P`, atau `1080P`. Tanpa `resolution` dan `size`, gateway memakai `480P` dan rasio `adaptive`. `size: "1280x720"` menghasilkan `720P` dengan rasio `16:9`. Jika keduanya diisi, resolusi harus cocok dengan sisi pendek `size`. Integrasi Wan ini mendukung text-to-video.

SiberGate menunggu hasil Wan di `POST /v1/videos`. Saat siap, respons berisi `status: "completed"`, URL di `sibergate.video_urls`, dan path unduhan via gateway di `sibergate.content_url`. **Test Route** dan **Media Lab → Video** langsung memuat pemutar dan tombol unduh dari hasil tersebut.

Setelah submit berhasil, gateway menunggu maksimal lima menit. Jika lewat batas, gateway mengembalikan `504` dan `X-SiberGate-Video-Id` untuk melanjutkan cek lewat `GET /v1/videos/{id}`. Atur timeout klien dan reverse proxy agar bisa menunggu sepanjang request.

Untuk `wan3.0-video`, `auto-map` mengenali host Token Plan `token-plan.maas.qwencloudapi.com` dan `token-plan.ap-southeast-1.maas.aliyuncs.com`. Gunakan key `sk-sp-` dari layanan yang sesuai. Request backend aplikasi memakai Pay-as-you-go. [API Wan 3.0](https://docs.qwencloud.com/api-reference/video-generation/wan30-video/create-task) · [Video Alibaba Cloud Token Plan](https://www.alibabacloud.com/help/en/model-studio/token-plan-video-generation) · [Cakupan Token Plan QwenCloud](https://docs.qwencloud.com/developer-guides/clients-and-developer-tools/other-tools)

## 🔌 Referensi API

| Method | Path | Deskripsi |
|---|---|---|
| `GET` | `/health` | Cek hidup |
| `GET` | `/v1/models` | Daftar route aktif (diberi tag modalitas) |
| `POST` | `/v1/chat/completions` | Chat (streaming + JSON) |
| `POST` | `/v1/images/generations` | Generasi gambar. Route id boleh via `model` **atau** `model_name`; bila route target ber-mode `auto-map`, body diterjemahkan ke dialek native target (lihat [Image generation mapping](#️-image-generation-mapping-auto-map)) |
| `POST` | `/v1/images/edits` | Edit gambar dengan lampiran multipart OpenAI-compatible; file dan prompt dipetakan ke target image route |
| `POST` | `/v1/audio/speech` | Text-to-speech (binary) |
| `POST` | `/v1/audio/transcriptions` | Speech-to-text |
| `POST` | `/v1/embeddings` | Embedding teks |
| `POST` | `/v1/music/generations` | Text-to-music (ekstensi SiberGate) |
| `POST` | `/v1/videos` | **Generasi video** via Kling MCP (job async) atau [Qwen Wan](#generasi-video-qwen-wan) (gateway menunggu hasil) |
| `GET` | `/v1/videos/:id` | Status job video (poll; satu GET = satu poll upstream) |
| `GET` | `/v1/videos/:id/content` | Download/stream bytes video (mp4) hasil job |
| `DELETE` | `/v1/videos/:id` | Hapus job video lokal (task upstream tidak bisa dibatalkan) |
| `GET` | `/v1/mcp/:routeId/tools` | Daftar tool di server MCP target route (modality `mcp`) |
| `POST` | `/v1/mcp/:routeId/tools/:tool` | **Panggil tool MCP apa pun** — body = arguments tool (ekstensi SiberGate) |
| `ANY` | `/v1/generic/:routeId/*` | **Passthrough REST generik** — proxy API non-LLM (GET/POST/PUT/PATCH/DELETE), body & response diteruskan verbatim (ekstensi SiberGate) |

`model` selalu berupa **id route** (mis. `smart`), bukan id model vendor. Error
mengikuti envelope OpenAI: `{ "error": { message, type, param, code } }`.

> **Modality `generic`** memilih route dari path (`/v1/generic/:routeId`), bukan
> dari field `model` di body. Method, header, dan body klien diteruskan apa
> adanya ke upstream; status code & response upstream dikembalikan verbatim.
> Route id boleh multi-segment (`team/prod/chat`) — di-resolve via longest-prefix
> match. Cocok untuk mem-proxy REST API, webhook, atau microservice internal
> dengan routing + failover yang sama.

> **Modality `responses`** — klien tetap POST `/v1/chat/completions` dgn format
> chat/completions biasa. Jika route target punya modality ini, gateway
> meng-convert dua arah ke/dari OpenAI Responses API (`/v1/responses`):
> `messages` ↔ `input`, `system` → `instructions`, `max_tokens` →
> `max_output_tokens`, `output_items.output_text` → `choices[].message.content`,
> `input_tokens`/`output_tokens` → `prompt_tokens`/`completion_tokens`.
> Streaming SSE juga di-convert (`response.output_text.delta` → chat delta
> chunk). **Tool/function calling didukung penuh**: definisi `tools`, `tool_calls`
> di response (non-stream & streaming), `finish_reason: tool_calls`, serta
> multi-turn (assistant `tool_calls` ↔ Responses `function_call`, role `tool` ↔
> Responses `function_call_output`). Klien tidak perlu tahu backend pakai
> Responses API — cukup pilih route yg modality-nya `responses`. Hanya provider
> OpenAI-compat Responses.

> **Per-target modality override** — route dgn modality `chat` boleh memiliki
> target dgn modality berbeda. Di form Route, tiap baris target punya dropdown
> modality (default: ikut route; opsi: `responses`). Memungkinkan satu route
> campur target OpenAI (Responses) + DeepSeek (chat) dgn **failover antar-modality**
> otomatis. Route modality selain `chat` tidak bisa override (format modalitas
> lain berbeda total, mixing akan silent break).

> **Image generation async (Kling/vd2 style)** — sebagian provider image tidak
> langsung balas URL gambar; mereka kembalikan `data.task_id`. SiberGate
> mendeteksi response tsb, lalu otomatis poll `GET {endpoints.image}/{task_id}`
> tiap 5 detik (maks 10×) sampai `task_status: succeed`, lalu kembalikan format
> OpenAI `{created, data:[{url}]}` ke klien. Bila gagal/error atau habis retry,
> klien terima error OpenAI-compat (`image_task_failed`). Provider sync (DALL-E
> dan lainnya yg langsung balas URL) tetap diteruskan verbatim — deteksi otomatis
> lewat ada/tidaknya field `data.task_id`.

> **Header passthrough ke LLM** — secara default gateway hanya mengirim header
> esensial ke upstream (`Content-Type` + kredensial provider). Header client
> (`Authorization sg_live_*`, cookie, dll) **tidak diteruskan** demi keamanan &
> isolasi. Tapi sebagian header client boleh di-**forward** ke provider via
> allowlist, berguna saat provider butuh header kustom (mis. `HTTP-Referer` /
> `X-Title` buat OpenRouter attribution, atau `User-Agent` kustom).
>
> Allowlist default: `user-agent`, `http-referer`, `x-title`, `x-request-id`,
> `accept-language`. Override via env:
> ```bash
> SIBERGATE_PASSTHROUGH_HEADERS=user-agent,x-my-custom-header,x-app-name
> ```
> Header sensitif (`authorization`, `cookie`, `api-key`, `x-api-key`) **tidak
> pernah** diteruskan meskipun dicantumkan di env. Untuk header statis per
> provider (nilai tetap), gunakan field `headers` (JSON) di konfigurasi provider
> (Admin → Providers → edit → headers).

---

## 🧱 Tech stack

| Lapisan | Pilihan |
|---|---|
| Runtime | **Node 20+** / Bun, **tsx** untuk dev |
| HTTP | **Hono** (cepat, type-safe, streaming bagus) |
| Database | **SQLite** (`better-sqlite3`) — satu file, tanpa server |
| Kripto | **AES-256-GCM** (master key auto-generated) |
| Admin UI | **Next.js 15 + shadcn/ui + Tailwind** |
| Grafik | **Recharts** |
| Data fetching | **TanStack Query** |

### Layout monorepo (npm workspaces)
```
sibergate/
├── packages/
│   ├── core/        @sibergate/core    → db, crypto, config, engine, adapters, admin
│   ├── gateway/     @sibergate/gateway → server Hono + route OpenAI-compat
│   └── admin/       @sibergate/admin   → dashboard Next.js
├── scripts/seed.ts                     → runner seed
├── sibergate.config.json               → file seed master-data
└── .env                                → key provider (di-gitignore)
```

---

## 🔐 Keamanan

- Kredensial provider **di-encrypt AES-256-GCM** saat disimpan. Master key auto-generated di `.sibergate/master-key` (di-gitignore); pin via `SIBERGATE_MASTER_KEY` untuk deploy multi-host.
- Key API klien **di-hash sha256**; plaintext ditampilkan sekali saat pembuatan.
- Key admin hanya ada di server-side — browser mengakses route proxy yang meng-inject-nya.
- Dekripsi bersifat sementara (in-memory saat request); key tidak pernah di-log.
- **Skema autentikasi upstream** — pilih per provider sesuai kebutuhan API tujuan: `bearer` (default, gaya OpenAI), `x-api-key` (gaya Anthropic), `query` (`?api_key=`), `basic` (HTTP Basic), atau `none` (API publik). Key tetap di-encrypt saat disimpan apa pun skemanya.

---

## 🚀 Deployment (PM2)

Untuk server produksi, jalankan gateway + admin sebagai proses terkelola yang
auto-restart & nyala setelah reboot lewat [PM2](https://pm2.keymetrics.io/).
File `ecosystem.config.cjs` sudah disediakan.

```bash
npm install -g pm2
npm install && npm run build      # build sekali (core + gateway + admin)
pm2 start ecosystem.config.cjs    # start gateway + admin bareng
pm2 logs                          # tail log kedua proses
pm2 save && pm2 startup           # auto-start saat server reboot (sekali)
```

| Aksi | Perintah |
|---|---|
| Lihat status | `pm2 status` |
| **Update kode (WAJIB rebuild!)** | `git pull && npm run build && pm2 restart all` |
| Stop / hapus | `pm2 stop all` / `pm2 delete all` |

> ⚠️ **Setelah `git pull` WAJIB `npm run build`** sebelum `pm2 restart`!
> PM2 menjalankan Next.js production server yg membaca dari `.next/` (hasil
> build). Tanpa rebuild, halaman baru (mis. `/proxy/logs`, `/edge-relays`) akan
> 404 krn belum ter-generate di `.next/`. Jangan hanya `pm2 restart all`.

Log ditulis ke `./logs/` (sudah di-gitignore). Port admin tetap dibaca dari
`packages/admin/.env.local` (`SIBERGATE_ADMIN_PORT`), jadi cara ganti port sama
seperti mode dev.

---

## 🗂️ Raw request trace (debugging upstream error)

Saat terjadi **upstream error** — baik gagal total (status 5xx/4xx) maupun
**sukses setelah failover** (ada target gagal di trail) — SiberGate otomatis
menyimpan **raw request lengkap** ke file per-request di disk. Ini membantu
operator mereproduksi & mendiagnosa error provider tanpa harus meneak isi
request dari log DB.

### Kenapa file, bukan DB?
Raw request body (messages, tools, header) bisa besar. Menyimpannya per-request
di SQLite akan membuat DB membengkak dengan cepat. Solusinya: **satu file `.json`
per request**, disimpan di `<cwd>/request_traces/` (override via
`SIBERGATE_TRACE_DIR`). DB tetap ramping — hanya menyimpan flag `metadata.hasTrace`
agar UI tahu kapan menampilkan link "View raw request".

### Isi file `request_traces/<requestId>.json`
```json
{
  "requestId": "uuid",
  "ts": "2026-08-02T...",
  "client": {
    "method": "POST",
    "path": "/v1/chat/completions",
    "ip": "1.2.3.4",
    "headers": { "authorization": "Bearer ***", "content-type": "..." }
  },
  "body": { "model": "...", "messages": [...], "tools": [...] },
  "upstream": { "url": "https://api.gemini.com/...?key=***", "status": 400, "responseBody": "..." },
  "route": "nebula/ds-flash"
}
```
**Secrets di-redact:** `Authorization`, `x-api-key`, `cookie`, dan query param
`api_key`/`key`/`token` diubah jadi `***` sebelum ditulis. Mode file `0o600`.

### Cara akses
Di **Logs → klik row → drawer detail**, tombol **"View raw request"** muncul
hanya saat `hasTrace` true. Klik → modal menampilkan request client (method,
path, headers, body) + upstream call (URL, status, response body).

Endpoint internal: `GET /admin/requests/:id/trace` (di-proxy via `/api/admin/*`,
admin key di-inject server-side). `:id` bisa numeric row id atau requestId UUID.

### Siklus hidup & cleanup
File dibuat **hanya saat error** (bukan setiap request). Saat operator melakukan:
- **Clear logs** (Settings → Maintenance) → semua file `request_traces/` dihapus.
- **Reset stats** → sama (inherit dari clearLogs).
- **Reset all data** → ikut dibersihkan.

Tidak ada file orphaned yg menetap setelah log bersih.

---


## 🤝 Berkontribusi

Kontribusi diterima! Ini bagian dari **ekosistem Siber** dan kami senang
menumbuhkannya bersama komunitas.

1. Fork & clone repo
2. `npm install && npm run dev`
3. Buat perubahan Anda (mohon menjaga arsitektur dua pilar tetap utuh)
4. Buka PR menjelaskan apa & mengapa

Untuk perubahan besar, silakan buka issue dulu untuk mendiskusikan arahnya.

---

## 📄 Lisensi

Dirilis di bawah **Lisensi MIT**. Lihat [LICENSE](./LICENSE).

Anda bebas menggunakan, memodifikasi, dan mendistribusikan SiberGate — termasuk
secara komersial. Atribusi ke **DataSiberLab** dan ekosistem Siber dihargai
tapi tidak diwajibkan.

---

## 📬 Kontak & Komunitas

<div align="center">

**Dibuat dengan ❤️ oleh [DataSiberLab](https://datasiber.com)** sebagai bagian dari ekosistem Siber.

📧 **Kontak:** [candrapwr@datasiber.com](mailto:candrapwr@datasiber.com)
🌐 **Website:** [datasiber.com](https://datasiber.com)

SiberGate berguna? ⭐ Star repo-nya dan bagikan ke sesama builder!

</div>

<!-- repo: sibergate · dataSiberLab · 2026 -->

<!-- updated: 2026-08-01T09:00:00Z -->
