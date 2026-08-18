# ReelMind: AI Recommendation Agent (Prompt Wars Edition)

Welcome to **ReelMind**, a fully-functional, secure, AI-powered web application built for the **Prompt Wars** competition. 

ReelMind transforms passive short-form video consumption (Reels, Shorts, TikToks) into actionable, high-value technical learning. It analyzes a student's watch session, infers deep technical intent, eliminates clickbait, and intelligently curates a highly-focused "Next Reel" designed to elevate their engineering skills.

---

## 📖 The Problem & Solution

### The Problem
Computer science and engineering students often consume short-form tech content passively. Algorithms optimize for "engagement" (memes, tech-bro lifestyle, "Day in the Life", and hype-driven tutorials), leaving students endlessly scrolling without acquiring concrete skills or conceptual depth.

### Target Users
Undergraduate or early-career Computer Science and Software Engineering students seeking genuine career and technical growth.

### The Solution: ReelMind
ReelMind acts as a world-class Tech Mentor and Recommendation Agent. Instead of looking at a single video's surface keyword, ReelMind analyzes the entire session history—captions, transcripts, watch duration, and engagement metadata. It infers the **latent technical intent** behind the user's viewing habits, applies a strict **anti-hype guardrail**, and recommends a high-value, concept-driven technical topic designed for their exact difficulty level.

---

## 🤖 AI Recommendation Agent Architecture

ReelMind is powered by a robust, multi-layered AI inference architecture anchored by **Gemini 3.6 Flash**.

### 1. Deep-Intent Reasoning
ReelMind doesn't just match keywords; it synthesizes patterns. 
*Example:* If a student watches a Java garbage collection meme, a software engineer lifestyle reel, and a coding interview joke, a naive engine recommends "Another Java Meme". ReelMind detects the latent interest in **Software Engineering Fundamentals & Performance** and recommends "How JVM Garbage Collection Works Under the Hood".

### 2. Anti-Hype Guardrails
The system explicitly rejects "get-rich-quick" coding tutorials, listicles, and shortcuts. It replaces them with concept-driven alternatives (DSA, HLD, LLD, systems architecture, cloud scalability, security).

### 3. The Pipeline
1. **Session Ingestion:** User watch history (Reels) and metadata are gathered.
2. **Signal Extraction:** Technical terms, frameworks, context cues, and watch behaviors (skipped vs. rewatched) are parsed.
3. **Synthesis:** A single dominant underlying technical interest is identified.
4. **Curation:** A highly-specific, non-hype recommendation is generated (Topic, Category, Confidence, Difficulty, Learning Outcomes).
5. **Output Generation:** The agent produces a strict, template-compliant plain-text response that is parsed into a rich UI.

---

## 🏗️ Technical Architecture

ReelMind features a lightweight but powerful separated frontend and backend architecture, all running locally.

### Frontend
- **Tech Stack:** Vanilla HTML5, CSS3 (Tailwind CSS via CDN), Vanilla JavaScript.
- **Components:**
  - **Recommendation Hub:** Rich UI displaying the AI's output, confidence scores, and learning outcomes.
  - **Judging Demo (Deep Intent Showcase):** A prominent section comparing Naive Keyword matching vs ReelMind's Deep Synthesis.
  - **Terminal / Blueprint:** Raw AI output validation and generated code snippets/search links.
- **State Management:** Local session state handling personas and live user simulation.

### Backend (`server.ps1`)
- **Tech Stack:** Local PowerShell .NET `System.Net.HttpListener` Web Server.
- **Responsibilities:** Serves static files, manages environment configurations, and acts as the secure gateway to the Gemini API.

### 🛡️ Security & API-Key Handling
**Zero Client-Side Exposure:** The Gemini API key is never exposed in the frontend bundle.
- Users input their key in the UI settings.
- The UI sends a `POST /api/config` request to the server.
- The server securely persists the key to a local `.env` file and loads it into memory (`$env:GEMINI_API_KEY`).
- All generative requests to Google (`generativelanguage.googleapis.com`) happen strictly server-side.

### 🔄 Deterministic Fallback Engine
ReelMind guarantees zero downtime. If the Gemini API call fails (network error, quota issues, or no key provided), the application seamlessly shifts to a built-in deterministic heuristic engine (`js/engine/recommendationEngine.js`).
- The UI engine status indicator clearly dynamically shifts between **Gemini AI (Live LLM)** (Emerald Green) and **Demo Fallback** (Amber).

---

## 🔌 API Endpoints & Data Model

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/health` | `GET` | Returns server health, version, and whether the Gemini Key is configured. |
| `/api/config` | `POST` | Accepts `{ apiKey: "..." }` and persists it securely to the local `.env` file. |
| `/api/analyze`| `POST` | Accepts `{ reels: [...], model: "gemini-3.6-flash" }`. Securely calls Gemini using the server-side key, applies the strict agent prompt, parses the output, and returns structured JSON. Falls back dynamically on error. |

**Data Model (Output Template Enforced):**
`CURRENT REEL`, `INTEREST DETECTED`, `WHY`, `RECOMMENDED TECH REEL`, `CATEGORY`, `WHY THIS RECOMMENDATION`, `DIFFICULTY`, `CONFIDENCE`.

---

## 🧪 Testing Results & Validation

ReelMind ships with a robust automated verification suite (`tests/test_engine.ps1` and `tests/test_browser.ps1`).

- **Engine & Output Compliance:** Validates that the AI Agent (or fallback) returns the exact 8-field template in the exact order, without Markdown or conversational fluff.
- **Taxonomy Validation:** Verifies allowed categories (AI, DSA, Java, HLD, Cybersecurity, Cloud, Hardware, Career, Other) and constraints.
- **Headless Browser DOM Checks:** Simulates a user navigating the frontend, verifying that all critical UI components (Deep Intent Demo, Status Badges, Spec Pass checkers) are correctly rendered.
- **Result:** **100% PASS** on all automated API, parsing, and browser compliance tests.

---

## 🚀 Setup & Execution Instructions

1. **Prerequisites:** Windows OS with PowerShell 5.1+. No Node.js or Python required.
2. **Start the Server:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
   ```
3. **Launch the App:** Open `http://localhost:8080/index.html` in your browser (Edge/Chrome).
4. **Configure Gemini:** 
   - Click "Engine Settings" (top right).
   - Enter your Gemini API Key (Requires Google API access).
   - Click "Apply Settings".
5. **Run AI:** Click the "Run AI Recommendation" button on the active persona.

**Environment Variables:**
- `GEMINI_API_KEY`: Loaded automatically from the `.env` file by the PowerShell server.

---

## 🚀 Deployment Instructions

ReelMind is designed for easy public deployment. Since the backend is a lightweight proxy written in PowerShell, the repository includes a `Dockerfile` to containerize and host it on any modern cloud platform (e.g., Render, Railway, Fly.io, AWS App Runner).

### Preparing for Deployment
1. Ensure your `.env` file containing the `GEMINI_API_KEY` is **never** committed. The `.gitignore` already protects it.
2. In your cloud provider's dashboard, set the following Environment Variables:
   - `GEMINI_API_KEY`: Your live Google Gemini API Key.
   - `PORT`: 8080 (or your provider's expected binding port).

### Deployment Steps (Docker)
1. Build the Docker container:
   ```bash
   docker build -t reelmind .
   ```
2. Run the Docker container locally (for testing):
   ```bash
   docker run -p 8080:8080 --env GEMINI_API_KEY=your_api_key reelmind
   ```
3. Push the codebase to a public GitHub repository. Connect the repository to your chosen PaaS (Platform as a Service).
4. Configure the PaaS to use Docker/Dockerfile for the build step. The platform will automatically expose the app.

## ⚠️ Limitations

- **State Persistence:** User sessions and created personas are currently stored in-memory in the browser. Refreshing the page resets the session to default personas (excluding the securely saved `.env` API key).
- **PowerShell Dependency:** The backend is deeply integrated with Windows PowerShell. Porting to Linux/macOS requires rewriting the server gateway in Node.js or Python.

---

## 🏆 Prompt Wars Requirements Mapping

| Prompt Wars Requirement | ReelMind Implementation |
|-------------------------|-------------------------|
| **Core Idea & Persona** | "ReelMind", a specialized Tech Mentor for CS/Engineering students watching short-form content. |
| **Deep Intent Synthesis** | Explicitly shown in the **"Deep Intent vs Surface Keyword" Judging Showcase** on the main dashboard, backed by the AI prompt's requirement to infer latent patterns across multiple videos. |
| **Anti-Hype Guardrail** | AI system prompt explicitly rejects shortcuts/listicles, favoring DSA, HLD, and practical engineering. |
| **Strict Output Template** | Outputs 8 exact plain-text fields (`CURRENT REEL`, `INTEREST DETECTED`, etc.). Enforced by the `Prompt Wars Terminal & Compliance Linter` in Tab 3. |
| **Live API Integration** | Fully integrated with **Gemini 3.6 Flash** via the REST API. |
| **Security & Safety** | Zero client-side API exposure. Keys managed entirely via `server.ps1` gateway and `.env`. |
| **Resilience & Fallback** | Deterministic fallback engine triggers instantly if the API fails, ensuring a flawless judging experience. |
| **Beautiful UI/UX** | Responsive Tailwind Glassmorphism UI, interactive charts, micro-animations, and dynamic status badges. |

---
*Built for Prompt Wars 2026. Empowering the next generation of engineers.*
