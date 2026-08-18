/**
 * ReelMind UI Controller & Application State
 */

document.addEventListener('DOMContentLoaded', () => {
  // Global State
  const state = {
    personas: window.REELMIND_PERSONAS || [],
    currentPersonaId: 'prompt-wars-demo',
    currentReelIndex: 0,
    sessionReels: [],
    executionMode: 'heuristic', // 'heuristic' or 'gemini'
    geminiApiKey: localStorage.getItem('reelmind_gemini_key') || '',
    geminiModel: 'gemini-3.6-flash',
    currentRecommendation: null,
    currentPlainText: '',
    radarChart: null
  };

  // DOM Elements
  const personaSelect = document.getElementById('personaSelect');
  const personaAvatar = document.getElementById('personaAvatar');
  const personaName = document.getElementById('personaName');
  const personaSubtitle = document.getElementById('personaSubtitle');
  const personaCategoryBadge = document.getElementById('personaCategoryBadge');
  const personaReelCount = document.getElementById('personaReelCount');
  const sessionReelsList = document.getElementById('sessionReelsList');
  const runAnalysisBtn = document.getElementById('runAnalysisBtn');
  const copyPlainOutputBtn = document.getElementById('copyPlainOutputBtn');
  const copyTerminalOutputBtn = document.getElementById('copyTerminalOutputBtn');
  const rawOutputTerminal = document.getElementById('rawOutputTerminal');
  const complianceScoreValue = document.getElementById('complianceScoreValue');
  const complianceStatusBadge = document.getElementById('complianceStatusBadge');
  const complianceChecklist = document.getElementById('complianceChecklist');
  const benchmarkTableBody = document.getElementById('benchmarkTableBody');
  const runBenchmarkAllBtn = document.getElementById('runBenchmarkAllBtn');
  const searchLinksContainer = document.getElementById('searchLinksContainer');

  // Simulator Elements
  const simScreen = document.getElementById('simScreen');
  const simScreenTitle = document.getElementById('simScreenTitle');
  const simCaption = document.getElementById('simCaption');
  const simHashtags = document.getElementById('simHashtags');
  const simLikes = document.getElementById('simLikes');
  const simSaves = document.getElementById('simSaves');
  const simRewatches = document.getElementById('simRewatches');
  const simWatchTime = document.getElementById('simWatchTime');
  const simCurrentIndex = document.getElementById('simCurrentIndex');
  const simTotalCount = document.getElementById('simTotalCount');
  const simPrevBtn = document.getElementById('simPrevBtn');
  const simNextBtn = document.getElementById('simNextBtn');
  const simLikeBtn = document.getElementById('simLikeBtn');
  const simRewatchBtn = document.getElementById('simRewatchBtn');
  const simProgressBar = document.getElementById('simProgressBar');
  const simVisualIcon = document.getElementById('simVisualIcon');

  // Recommendation Elements
  const recTitle = document.getElementById('recTitle');
  const recCategoryBadge = document.getElementById('recCategoryBadge');
  const recDifficultyBadge = document.getElementById('recDifficultyBadge');
  const recConfidenceBadge = document.getElementById('recConfidenceBadge');
  const recAnchorTitle = document.getElementById('recAnchorTitle');
  const recInterest = document.getElementById('recInterest');
  const recWhy = document.getElementById('recWhy');
  const recWhyThisRecommendation = document.getElementById('recWhyThisRecommendation');
  const recOutcomesList = document.getElementById('recOutcomesList');

  // Blueprint Elements
  const blueprintHeaderTitle = document.getElementById('blueprintHeaderTitle');
  const blueprintStep1 = document.getElementById('blueprintStep1');
  const blueprintStep2 = document.getElementById('blueprintStep2');
  const blueprintStep3 = document.getElementById('blueprintStep3');
  const blueprintCodeSnippet = document.getElementById('blueprintCodeSnippet');
  const copyBlueprintCodeBtn = document.getElementById('copyBlueprintCodeBtn');

  // Modals
  const addReelModal = document.getElementById('addReelModal');
  const addReelModalBtn = document.getElementById('addReelModalBtn');
  const closeAddReelModalBtn = document.getElementById('closeAddReelModalBtn');
  const cancelAddReelBtn = document.getElementById('cancelAddReelBtn');
  const addReelForm = document.getElementById('addReelForm');

  const engineSettingsModal = document.getElementById('engineSettingsModal');
  const engineSettingsBtn = document.getElementById('engineSettingsBtn');
  const activeEngineLabel = document.getElementById('activeEngineLabel');
  const closeEngineSettingsModalBtn = document.getElementById('closeEngineSettingsModalBtn');
  const modeHeuristicBtn = document.getElementById('modeHeuristicBtn');
  const modeGeminiBtn = document.getElementById('modeGeminiBtn');
  const geminiApiKeySection = document.getElementById('geminiApiKeySection');
  const geminiApiKeyInput = document.getElementById('geminiApiKeyInput');
  const geminiModelSelect = document.getElementById('geminiModelSelect');
  const saveEngineSettingsBtn = document.getElementById('saveEngineSettingsBtn');

  const viewPromptModal = document.getElementById('viewPromptModal');
  const viewPromptModalBtn = document.getElementById('viewPromptModalBtn');
  const closeViewPromptModalBtn = document.getElementById('closeViewPromptModalBtn');
  const systemPromptPreview = document.getElementById('systemPromptPreview');
  const copyFullPromptBtn = document.getElementById('copyFullPromptBtn');

  // Initialize Personas Dropdown
  function initPersonaSelector() {
    personaSelect.innerHTML = '';
    state.personas.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.avatar} ${p.name.split('-')[0].trim()}`;
      personaSelect.appendChild(opt);
    });
    personaSelect.value = state.currentPersonaId;
  }

  // Load Persona Data into Active State
  function loadPersona(personaId) {
    state.currentPersonaId = personaId;
    const persona = state.personas.find(p => p.id === personaId) || state.personas[0];
    state.sessionReels = JSON.parse(JSON.stringify(persona.reels));
    
    // Inject custom URLs from config if available
    if (window.REEL_CONFIG) {
      state.sessionReels.forEach(reel => {
        if (window.REEL_CONFIG[reel.id]) {
          reel.url = window.REEL_CONFIG[reel.id];
        }
      });
    }
    
    state.currentReelIndex = 0;

    // Update Header Banner
    personaAvatar.textContent = persona.avatar;
    personaName.textContent = persona.name;
    personaSubtitle.textContent = persona.subtitle;
    personaCategoryBadge.textContent = persona.expectedCategory;
    personaReelCount.textContent = `${state.sessionReels.length} videos in session`;

    // Render Feed & Simulator
    renderReelList();
    updateSimulator();

    // Run Recommendation Analysis
    executeRecommendation();
  }

  // Render Watched Reels List in Feed Tab
  function renderReelList() {
    sessionReelsList.innerHTML = '';
    state.sessionReels.forEach((reel, idx) => {
      const isSelected = idx === state.currentReelIndex;
      const card = document.createElement('div');
      card.className = `p-4 rounded-2xl transition-all cursor-pointer border ${
        isSelected 
          ? 'bg-indigo-950/40 border-indigo-500/60 shadow-lg shadow-indigo-500/10' 
          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
      }`;

      card.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-7 h-7 rounded-xl bg-slate-800 flex items-center justify-center text-xs font-mono font-bold text-slate-300">
              #${reel.watchOrder || (idx + 1)}
            </span>
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-white leading-snug">${reel.title}</h4>
              <p class="text-[11px] text-slate-400 mt-0.5 line-clamp-1">${reel.caption}</p>
            </div>
          </div>
          <button class="delete-reel-btn text-slate-500 hover:text-rose-400 p-1 transition-colors" data-idx="${idx}" title="Remove Reel">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <div class="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
          <div class="flex items-center gap-3">
            <span class="flex items-center gap-1 text-slate-300">
              <i data-lucide="clock" class="w-3 h-3 text-cyan-400"></i> ${reel.watchDurationSec || 30}s / ${reel.totalDurationSec || 30}s
            </span>
            <span class="flex items-center gap-1 text-emerald-400">
              <i data-lucide="check" class="w-3 h-3"></i> ${Math.round((reel.completionRate || 1) * 100)}% watched
            </span>
            <span class="flex items-center gap-1 text-amber-400">
              <i data-lucide="repeat" class="w-3 h-3"></i> ${reel.rewatchCount || 0} rewatches
            </span>
          </div>
          <div class="text-indigo-400 font-semibold truncate max-w-[200px]">
            ${(reel.hashtags || []).slice(0, 3).join(' ')}
          </div>
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (!e.target.closest('.delete-reel-btn')) {
          state.currentReelIndex = idx;
          renderReelList();
          updateSimulator();
        }
      });

      const delBtn = card.querySelector('.delete-reel-btn');
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.sessionReels.splice(idx, 1);
        if (state.currentReelIndex >= state.sessionReels.length) {
          state.currentReelIndex = Math.max(0, state.sessionReels.length - 1);
        }
        personaReelCount.textContent = `${state.sessionReels.length} videos in session`;
        renderReelList();
        updateSimulator();
        executeRecommendation();
      });

      sessionReelsList.appendChild(card);
    });

    lucide.createIcons();
  }

  // Update Reel Mobile Simulator
  function updateSimulator() {
    if (state.sessionReels.length === 0) {
      simScreenTitle.textContent = "No reels in session";
      simCaption.textContent = "Add a reel to simulate viewing experience.";
      simHashtags.textContent = "#empty";
      simLikes.textContent = "0";
      simSaves.textContent = "0";
      simRewatches.textContent = "0x";
      simWatchTime.textContent = "00:00 / 00:00";
      simCurrentIndex.textContent = "0";
      simTotalCount.textContent = "0";
      simProgressBar.style.width = "0%";
      return;
    }

    const reel = state.sessionReels[state.currentReelIndex] || state.sessionReels[0];
    simCurrentIndex.textContent = state.currentReelIndex + 1;
    simTotalCount.textContent = state.sessionReels.length;
    simScreenTitle.textContent = reel.title;
    simCaption.textContent = reel.caption || '';
    simHashtags.textContent = (reel.hashtags || []).join(' ');
    
    simLikes.textContent = reel.likes ? (reel.likes > 999 ? `${(reel.likes/1000).toFixed(1)}K` : reel.likes) : '1.2K';
    simSaves.textContent = reel.saves ? (reel.saves > 999 ? `${(reel.saves/1000).toFixed(1)}K` : reel.saves) : '430';
    simRewatches.textContent = `${reel.rewatchCount || 0}x`;
    
    const watchSec = reel.watchDurationSec || 30;
    const totalSec = reel.totalDurationSec || 30;
    simWatchTime.textContent = `00:${watchSec < 10 ? '0' : ''}${watchSec} / 00:${totalSec < 10 ? '0' : ''}${totalSec}`;
    
    const pct = Math.round((reel.completionRate || 1.0) * 100);
    simProgressBar.style.width = `${pct}%`;

    // Visual Icon & Colors
    if (reel.videoColor) {
      simVisualIcon.style.borderColor = reel.videoColor;
      simVisualIcon.style.color = reel.videoColor;
    }

    // Instagram Embed Handling
    let igContainer = document.getElementById('igContainer');
    if (!igContainer) {
      igContainer = document.createElement('div');
      igContainer.id = 'igContainer';
      igContainer.className = 'absolute inset-0 z-20 hidden bg-black';
      if (simScreen) simScreen.appendChild(igContainer);
    }

    const reelUrl = (window.REEL_CONFIG && window.REEL_CONFIG[reel.id]) ? window.REEL_CONFIG[reel.id] : reel.url;
    if (reelUrl && reelUrl.includes('instagram.com')) {
      const embedUrl = reelUrl.replace(/\/$/, '') + '/embed';
      igContainer.innerHTML = `
        <iframe 
          id="igIframe"
          src="${embedUrl}" 
          class="w-full h-full border-0 absolute inset-0 z-20"
          allowtransparency="true"
          allowfullscreen="true"
          scrolling="no"
          onload="const fallback = document.getElementById('simVisualFallback'); if(fallback) fallback.style.display='none';"
          onerror="const fallback = document.getElementById('simVisualFallback'); if(fallback) fallback.style.display='flex'; document.getElementById('igIframe').style.display='none';"
        ></iframe>
        <div id="simVisualFallback" class="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-center z-30 hidden">
          <div class="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4 text-white">
            <i data-lucide="instagram" class="w-8 h-8"></i>
          </div>
          <div class="text-sm font-bold text-white mb-4 leading-tight">${reel.title}</div>
          <button onclick="window.open('${reelUrl}', '_blank', 'noopener,noreferrer')" class="px-4 py-2 bg-gradient-to-r from-pink-500 to-orange-400 text-white font-bold rounded-lg hover:opacity-90 transition-opacity">
            Open on Instagram ↗
          </button>
        </div>
      `;
      igContainer.classList.remove('hidden');
      lucide.createIcons();
      
      // Attempt fallback via timeout for cross-origin blocks
      setTimeout(() => {
        try {
          const iframe = document.getElementById('igIframe');
          if (iframe && iframe.contentDocument === null) {
            document.getElementById('simVisualFallback').style.display='flex';
            iframe.style.display='none';
          }
        } catch(e) {}
      }, 2000);
    } else {
      igContainer.classList.add('hidden');
      igContainer.innerHTML = '';
    }
  }

  // Helper: Update UI Engine Status Badges
  function setEngineStatus(source, modelName = "") {
    const activeEngineLabel = document.getElementById('activeEngineLabel');
    const engineStatusDot = document.getElementById('engineStatusDot');
    const engineSettingsBtn = document.getElementById('engineSettingsBtn');
    const recEngineSourceBadge = document.getElementById('recEngineSourceBadge');
    const recEngineSourceText = document.getElementById('recEngineSourceText');

    if (source === 'gemini') {
      const label = modelName ? `Engine: Gemini AI (${modelName.replace('gemini-', '')})` : `Engine: Gemini AI`;
      if (activeEngineLabel) activeEngineLabel.textContent = label;
      if (engineStatusDot) engineStatusDot.className = "w-2 h-2 rounded-full bg-emerald-400 animate-pulse";
      if (engineSettingsBtn) {
        engineSettingsBtn.className = "flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold glass-panel border border-emerald-500/50 bg-emerald-950/30 text-emerald-300 hover:border-emerald-400 transition-all shadow-sm";
      }
      if (recEngineSourceBadge) recEngineSourceBadge.className = "text-xs font-bold px-3 py-1 rounded-full badge-glow-emerald flex items-center gap-1 font-mono";
      if (recEngineSourceText) recEngineSourceText.textContent = "Gemini AI (Live LLM)";
    } else {
      if (activeEngineLabel) activeEngineLabel.textContent = "Engine: Demo Fallback";
      if (engineStatusDot) engineStatusDot.className = "w-2 h-2 rounded-full bg-amber-400 animate-pulse";
      if (engineSettingsBtn) {
        engineSettingsBtn.className = "flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold glass-panel border border-amber-500/40 bg-amber-950/20 text-slate-200 hover:border-amber-400 transition-all shadow-sm";
      }
      if (recEngineSourceBadge) recEngineSourceBadge.className = "text-xs font-bold px-3 py-1 rounded-full badge-glow-purple flex items-center gap-1 font-mono";
      if (recEngineSourceText) recEngineSourceText.textContent = "Demo Fallback (Deterministic)";
    }
  }

  // Helper: Show or Hide Gemini API Error State Banner
  function showGeminiError(errMsg) {
    const banner = document.getElementById('geminiErrorBanner');
    const msgEl = document.getElementById('geminiErrorMessage');
    if (banner && msgEl) {
      msgEl.textContent = errMsg || "Gemini Live API request failed. Seamlessly switched to deterministic Demo Fallback.";
      banner.classList.remove('hidden');
    }
  }

  function hideGeminiError() {
    const banner = document.getElementById('geminiErrorBanner');
    if (banner) banner.classList.add('hidden');
  }

  // Execute Core Recommendation Pipeline
  async function executeRecommendation() {
    runAnalysisBtn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin text-amber-300"></i><span>Synthesizing...</span>`;
    lucide.createIcons();

    let plainText = '';
    let structured = null;
    let effectiveSource = 'fallback';
    let effectiveModel = state.geminiModel;

    try {
      // Step 1: Attempt Server-side AI API Call (/api/analyze)
      let serverResponse = null;
      try {
        const payload = {
          reels: state.sessionReels,
          apiKey: state.geminiApiKey || undefined,
          model: state.geminiModel
        };

        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          serverResponse = await res.json();
        }
      } catch (netErr) {
        console.log("Server API not reached, using client execution mode:", netErr.message);
      }

      // Step 2: Handle Gemini Live Success vs Error vs Fallback
      if (serverResponse && serverResponse.source === 'gemini' && serverResponse.plainText) {
        // Genuinely AI-powered response from Gemini
        plainText = serverResponse.plainText;
        structured = serverResponse.structured || window.ReelMindEngine.parsePlainTextResponse(plainText);
        effectiveSource = 'gemini';
        effectiveModel = serverResponse.model || state.geminiModel;
        hideGeminiError();

        // Enhance with visual comparison & signals if needed
        structured.signals = window.ReelMindEngine.extractSignals(state.sessionReels);
        if (!structured.learningOutcomes) {
          const matchedDomain = window.ReelMindEngine.DOMAIN_TAXONOMY[structured.category] || window.ReelMindEngine.DOMAIN_TAXONOMY["Other"];
          structured.learningOutcomes = matchedDomain.defaultRecommendations[0].learningOutcomes;
        }
        structured.naiveComparison = window.ReelMindEngine.generateNaiveComparison(state.sessionReels, { title: structured.recommendedTechReel }, structured.category, structured.signals);
        structured.evidenceMatrix = window.ReelMindEngine.generateEvidenceMatrix(state.sessionReels, structured.category, structured.signals);

      } else {
        // Live Gemini call was unavailable or returned an error state
        if (serverResponse && serverResponse.status === 'error') {
          showGeminiError(serverResponse.message || serverResponse.error);
        } else {
          hideGeminiError();
        }

        effectiveSource = 'fallback';
        const result = window.ReelMindEngine.analyzeSession(state.sessionReels);
        plainText = result.plainText;
        structured = result.structured;
      }

      state.currentPlainText = plainText;
      state.currentRecommendation = structured;

      // Update UI Status and Badges
      setEngineStatus(effectiveSource, effectiveModel);
      updateRecommendationHub(structured);
      updatePromptWarsTerminal(plainText);
      updateBlueprintView(structured);
      updateAnalyticsCharts(structured?.signals);

      // Trigger Confetti on successful analysis
      if (typeof confetti === 'function') {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#38bdf8', '#818cf8', '#c084fc', '#34d399']
        });
      }

    } catch (err) {
      console.error("Analysis execution error:", err);
      showGeminiError(`Execution error: ${err.message}. Showing Demo Fallback.`);
      effectiveSource = 'fallback';
      const result = window.ReelMindEngine.analyzeSession(state.sessionReels);
      state.currentPlainText = result.plainText;
      state.currentRecommendation = result.structured;
      setEngineStatus('fallback');
      updateRecommendationHub(result.structured);
      updatePromptWarsTerminal(result.plainText);
    } finally {
      runAnalysisBtn.innerHTML = `<i data-lucide="zap" class="w-4 h-4 text-amber-300"></i><span>Run AI Recommendation</span>`;
      lucide.createIcons();
    }
  }

  // Update TAB 1: AI Recommendation Hub
  function updateRecommendationHub(rec) {
    if (!rec) return;

    recTitle.textContent = rec.recommendedTechReel || "Recommended Tech Topic";
    recCategoryBadge.textContent = rec.category || "Other";
    recDifficultyBadge.textContent = rec.difficulty || "Intermediate";
    recConfidenceBadge.innerHTML = `<i data-lucide="shield-check" class="w-3 h-3"></i> Confidence: ${rec.confidence || 'High'}`;
    
    recAnchorTitle.textContent = `"${rec.currentReel || 'Current Watched Reel'}"`;
    recInterest.textContent = rec.interestDetected || "Technical Engineering Fundamentals";
    recWhy.textContent = rec.why || "";
    recWhyThisRecommendation.textContent = rec.whyThisRecommendation || "";

    // Render Learning Outcomes Checklist
    recOutcomesList.innerHTML = '';
    const outcomes = rec.learningOutcomes || [
      "Master stacktrace-to-root-cause debugging workflows",
      "Implement centralized @RestControllerAdvice to handle API exceptions gracefully",
      "Build standardized JSON error responses with proper HTTP status codes"
    ];

    outcomes.forEach((outcome) => {
      const item = document.createElement('div');
      item.className = "p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200 flex items-start gap-2";
      item.innerHTML = `
        <i data-lucide="check-circle" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"></i>
        <span class="leading-snug">${outcome}</span>
      `;
      recOutcomesList.appendChild(item);
    });

    // Populate Naive vs ReelMind Comparison
    const naiveRecTitle = document.getElementById('naiveRecTitle');
    const naiveRecStrategy = document.getElementById('naiveRecStrategy');
    const naiveRecDrawback = document.getElementById('naiveRecDrawback');
    const reelmindRecTitle = document.getElementById('reelmindRecTitle');
    const reelmindRecStrategy = document.getElementById('reelmindRecStrategy');
    const reelmindRecAdvantage = document.getElementById('reelmindRecAdvantage');

    if (rec.naiveComparison) {
      if (naiveRecTitle) naiveRecTitle.textContent = `"${rec.naiveComparison.naive.title}"`;
      if (naiveRecStrategy) naiveRecStrategy.textContent = `Strategy: ${rec.naiveComparison.naive.strategy}`;
      if (naiveRecDrawback) naiveRecDrawback.textContent = rec.naiveComparison.naive.drawback;

      if (reelmindRecTitle) reelmindRecTitle.textContent = `"${rec.naiveComparison.reelmind.title}"`;
      if (reelmindRecStrategy) reelmindRecStrategy.textContent = `Strategy: ${rec.naiveComparison.reelmind.strategy}`;
      if (reelmindRecAdvantage) reelmindRecAdvantage.textContent = rec.naiveComparison.reelmind.advantage;
    }

    // Populate Evidence Behind Broader Interest Matrix
    const evidenceMatrixBody = document.getElementById('evidenceMatrixBody');
    if (evidenceMatrixBody && rec.evidenceMatrix) {
      evidenceMatrixBody.innerHTML = '';
      rec.evidenceMatrix.forEach(row => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-800/40 transition-colors";
        tr.innerHTML = `
          <td class="py-2.5 pr-3">
            <div class="font-bold text-white">${row.title}</div>
            <div class="text-[10px] text-slate-400 font-mono mt-0.5">${row.watchMetrics}</div>
          </td>
          <td class="py-2.5 pr-2">
            <span class="text-rose-300 font-mono text-[11px] bg-rose-950/30 px-2 py-0.5 rounded border border-rose-500/20">
              ${row.surfaceKeyword}
            </span>
          </td>
          <td class="py-2.5 pr-2 text-slate-200">
            <span class="text-emerald-300 font-semibold text-xs flex items-center gap-1">
              <i data-lucide="arrow-right" class="w-3 h-3 text-cyan-400"></i> ${row.deepSignal}
            </span>
          </td>
          <td class="py-2.5 text-right font-mono text-[11px] text-cyan-400 font-bold">
            ${row.impactScore}
          </td>
        `;
        evidenceMatrixBody.appendChild(tr);
      });
    }

    lucide.createIcons();
  }

  // Update TAB 3: Prompt Wars Terminal & Compliance Linter
  function updatePromptWarsTerminal(plainText) {
    rawOutputTerminal.value = plainText;
    rawOutputTerminal.textContent = plainText;

    // Run Strict Compliance Linter
    const validation = window.ReelMindValidator.validateOutput(plainText);
    complianceScoreValue.textContent = validation.score;

    if (validation.isValid) {
      complianceStatusBadge.className = "px-3 py-1 rounded-full text-xs font-bold badge-glow-emerald flex items-center gap-1";
      complianceStatusBadge.innerHTML = `<i data-lucide="check-check" class="w-4 h-4"></i> 100% SPEC PASS`;
    } else {
      complianceStatusBadge.className = "px-3 py-1 rounded-full text-xs font-bold badge-glow-rose flex items-center gap-1";
      complianceStatusBadge.innerHTML = `<i data-lucide="alert-triangle" class="w-4 h-4"></i> ${validation.score}% COMPLIANCE`;
    }

    // Render Granular Checklist
    complianceChecklist.innerHTML = '';
    validation.checks.forEach(check => {
      const row = document.createElement('div');
      row.className = `p-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${
        check.passed 
          ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' 
          : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
      }`;
      row.innerHTML = `
        <i data-lucide="${check.passed ? 'check-circle-2' : 'x-circle'}" class="w-4 h-4 shrink-0 mt-0.5 ${check.passed ? 'text-emerald-400' : 'text-rose-400'}"></i>
        <div>
          <div class="font-bold text-white">${check.name}</div>
          <div class="text-[11px] opacity-80 mt-0.5">${check.message}</div>
        </div>
      `;
      complianceChecklist.appendChild(row);
    });

    lucide.createIcons();
  }

  // Update TAB 4: Action Blueprint & Code Walkthrough
  function updateBlueprintView(rec) {
    if (!rec) return;

    blueprintHeaderTitle.textContent = `Action Blueprint: ${rec.recommendedTechReel || ''}`;

    const cat = rec.category || "Java";
    let code = "";
    let step1 = "Analyze the failure stacktrace and recognize where framework defaults fall short.";
    let step2 = "Implement the recommended patterns with boundary test cases and exception handlers.";
    let step3 = "Verify performance under stress and write integration tests verifying error handling.";

    if (cat === "Java") {
      code = `@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(NoSuchBeanDefinitionException.class)
    public ResponseEntity<ApiErrorResponse> handleBeanNotFound(NoSuchBeanDefinitionException ex) {
        ApiErrorResponse error = new ApiErrorResponse(
            HttpStatus.INTERNAL_SERVER_ERROR.value(),
            "Dependency Injection Error: Verify @Service or @Component annotation.",
            LocalDateTime.now()
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }
}`;
    } else if (cat === "DSA") {
      step1 = "Deconstruct two-pointer vs hashmap space/time trade-offs.";
      step2 = "Construct Doubly-Linked List + Hashmap nodes for O(1) operations.";
      step3 = "Write boundary tests for capacity evictions and least-recently-used updates.";
      code = `class LRUCache {
    class Node { int key, val; Node prev, next; Node(int k, int v) { key = k; val = v; } }
    private Map<Integer, Node> map = new HashMap<>();
    private int capacity;
    private Node head = new Node(0, 0), tail = new Node(0, 0);

    public LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail; tail.prev = head;
    }
    // O(1) get and put implementations with node splicing...
}`;
    } else if (cat === "AI") {
      step1 = "Define ground-truth question-answer evaluation benchmarks.";
      step2 = "Implement semantic chunking and Cross-Encoder re-ranking.";
      step3 = "Calculate automated Precision@K and Faithfulness scoring metrics.";
      code = `from pydantic import BaseModel, Field
from typing import List

class RAGEvaluationReport(BaseModel):
    retrieval_precision_at_k: float = Field(..., description="Proportion of relevant chunks retrieved")
    faithfulness_score: float = Field(..., description="0.0 to 1.0 groundedness metric")
    hallucination_detected: bool
    recommended_chunk_size: int = 512`;
    } else if (cat === "HLD") {
      step1 = "Simulate concurrent cache expiration thundering herd load.";
      step2 = "Implement Redis distributed lock with lease expiration.";
      step3 = "Add probabilistic early cache refresh (XFetch) to prevent DB spikes.";
      code = `// Distributed Lock / Idempotency Key Pattern
async function processOrderWithLock(orderId, idempotencyKey) {
    const lockAcquired = await redis.set(\`lock:order:\${orderId}\`, 'locked', 'NX', 'PX', 5000);
    if (!lockAcquired) {
        throw new Error('Concurrent request in flight. Please retry.');
    }
    try {
        return await executeTransaction(orderId);
    } finally {
        await redis.del(\`lock:order:\${orderId}\`);
    }
}`;
    } else if (cat === "Cybersecurity") {
      step1 = "Audit client-side token storage vulnerabilities (XSS vs LocalStorage).";
      step2 = "Configure HttpOnly, Secure, SameSite=Strict refresh cookies.";
      step3 = "Implement CSRF double-submit token verification on mutation endpoints.";
      code = `// Secure Cookie Header Setup in Express / Node
res.cookie('refreshToken', token, {
    httpOnly: true, // Prevents client-side JS / XSS access
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict', // CSRF Defense
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
});`;
    } else {
      code = `# Interactive Git Rebase & Debugging Commands
git checkout feature/refactor
git fetch origin main
git rebase -i origin/main

# Run automated binary search for bug discovery
git bisect start
git bisect bad HEAD
git bisect good v1.0.0
git bisect run pytest tests/`;
    }

    blueprintStep1.textContent = step1;
    blueprintStep2.textContent = step2;
    blueprintStep3.textContent = step3;
    blueprintCodeSnippet.textContent = code;

    // Render Search Links
    const query = encodeURIComponent(rec.recommendedTechReel || "System Design and Algorithms");
    searchLinksContainer.innerHTML = `
      <a href="https://www.youtube.com/results?search_query=${query}" target="_blank" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 transition-all">
        <i data-lucide="video" class="w-3.5 h-3.5"></i> YouTube Shorts Search
      </a>
      <a href="https://github.com/search?q=${query}" target="_blank" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-all">
        <i data-lucide="github" class="w-3.5 h-3.5"></i> GitHub Repositories
      </a>
      <a href="https://leetcode.com/problemset/?search=${encodeURIComponent(rec.category === 'DSA' ? 'sliding window' : 'cache')}" target="_blank" class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-600/20 text-amber-300 border border-amber-500/30 hover:bg-amber-600/30 transition-all">
        <i data-lucide="code" class="w-3.5 h-3.5"></i> LeetCode Practice
      </a>
    `;
    lucide.createIcons();
  }

  // Update TAB 5: Signal Radar & Analytics
  function updateAnalyticsCharts(signals) {
    if (!signals) return;

    // Update Extracted Keywords
    const extractedKeywordsList = document.getElementById('extractedKeywordsList');
    if (extractedKeywordsList) {
      extractedKeywordsList.innerHTML = '';
      (signals.extractedKeywords || []).slice(0, 10).forEach(kw => {
        const badge = document.createElement('span');
        badge.className = "text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-500/30 text-indigo-300";
        badge.textContent = `#${kw}`;
        extractedKeywordsList.appendChild(badge);
      });
    }

    // Render Radar Chart
    const ctx = document.getElementById('categoryRadarChart');
    if (!ctx) return;

    const categories = window.ReelMindEngine.ALLOWED_CATEGORIES;
    const scores = categories.map(c => signals.scores ? (signals.scores[c] || 0) : 0);

    if (state.radarChart) {
      state.radarChart.destroy();
    }

    state.radarChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: categories,
        datasets: [{
          label: 'Intent Weight',
          data: scores,
          backgroundColor: 'rgba(99, 102, 241, 0.25)',
          borderColor: '#818cf8',
          borderWidth: 2,
          pointBackgroundColor: '#38bdf8',
          pointBorderColor: '#fff',
          pointHoverBackgroundColor: '#fff',
          pointHoverBorderColor: '#38bdf8'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
            grid: { color: 'rgba(255, 255, 255, 0.08)' },
            pointLabels: {
              color: '#94a3b8',
              font: { size: 11, family: "'JetBrains Mono', monospace" }
            },
            ticks: { display: false, stepSize: 5 }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Populate & Run Multi-Persona Benchmark Suite
  function runBenchmarkSuite() {
    benchmarkTableBody.innerHTML = '';
    let allPassed = true;

    state.personas.forEach(p => {
      const analysis = window.ReelMindEngine.analyzeSession(p.reels);
      const validation = window.ReelMindValidator.validateOutput(analysis.plainText);
      if (!validation.isValid) allPassed = false;

      const tr = document.createElement('tr');
      tr.className = "hover:bg-slate-800/40 transition-colors";
      tr.innerHTML = `
        <td class="py-2.5 pr-2">
          <div class="flex items-center gap-2">
            <span>${p.avatar}</span>
            <span class="font-bold text-white">${p.name.split('-')[0].trim()}</span>
          </div>
        </td>
        <td class="py-2.5 text-slate-300 max-w-[180px] truncate">${analysis.structured.interestDetected}</td>
        <td class="py-2.5"><span class="badge-glow-cyan px-2 py-0.5 rounded text-[10px] font-bold">${analysis.structured.category}</span></td>
        <td class="py-2.5"><span class="badge-glow-emerald px-2 py-0.5 rounded text-[10px] font-bold">${analysis.structured.confidence}</span></td>
        <td class="py-2.5">
          <span class="font-bold font-mono ${validation.isValid ? 'text-emerald-400' : 'text-rose-400'}">
            ${validation.score}% ${validation.isValid ? 'PASS' : 'FAIL'}
          </span>
        </td>
        <td class="py-2.5 text-right">
          <button class="select-persona-btn text-xs text-indigo-400 hover:text-indigo-300 font-bold" data-id="${p.id}">
            Load & Test
          </button>
        </td>
      `;

      const loadBtn = tr.querySelector('.select-persona-btn');
      loadBtn.addEventListener('click', () => {
        personaSelect.value = p.id;
        loadPersona(p.id);
        // Switch to Recommendation tab
        document.querySelector('[data-tab="recommendation"]').click();
      });

      benchmarkTableBody.appendChild(tr);
    });

    if (allPassed && typeof confetti === 'function') {
      confetti({
        particleCount: 70,
        spread: 80,
        origin: { y: 0.6 }
      });
    }
  }

  // Tab Navigation Handling
  document.querySelectorAll('.nav-tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(b => {
        b.classList.remove('active', 'text-white', 'bg-indigo-600/30', 'border-indigo-500/40');
        b.classList.add('text-slate-400', 'border-transparent');
      });
      tabBtn.classList.add('active', 'text-white', 'bg-indigo-600/30', 'border-indigo-500/40');
      tabBtn.classList.remove('text-slate-400', 'border-transparent');

      const target = tabBtn.dataset.tab;
      document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
      const activeContent = document.getElementById(`tab-${target}`);
      if (activeContent) activeContent.classList.remove('hidden');

      if (target === 'analytics' && state.currentRecommendation?.signals) {
        updateAnalyticsCharts(state.currentRecommendation.signals);
      }
    });
  });

  // Simulator Controls
  simPrevBtn.addEventListener('click', () => {
    if (state.currentReelIndex > 0) {
      state.currentReelIndex--;
      renderReelList();
      updateSimulator();
    }
  });

  simNextBtn.addEventListener('click', () => {
    if (state.currentReelIndex < state.sessionReels.length - 1) {
      state.currentReelIndex++;
      renderReelList();
      updateSimulator();
    }
  });

  simRewatchBtn.addEventListener('click', () => {
    if (state.sessionReels[state.currentReelIndex]) {
      state.sessionReels[state.currentReelIndex].rewatchCount = (state.sessionReels[state.currentReelIndex].rewatchCount || 0) + 1;
      updateSimulator();
      renderReelList();
      executeRecommendation();
    }
  });

  simLikeBtn.addEventListener('click', () => {
    if (state.sessionReels[state.currentReelIndex]) {
      state.sessionReels[state.currentReelIndex].likes = (state.sessionReels[state.currentReelIndex].likes || 0) + 1;
      updateSimulator();
    }
  });

  // Event Listeners
  personaSelect.addEventListener('change', (e) => loadPersona(e.target.value));
  runAnalysisBtn.addEventListener('click', () => executeRecommendation());
  runBenchmarkAllBtn.addEventListener('click', () => runBenchmarkSuite());

  document.getElementById('openBlueprintBtn').addEventListener('click', () => {
    document.querySelector('[data-tab="blueprint"]').click();
  });

  document.getElementById('resetPersonaBtn').addEventListener('click', () => {
    loadPersona(state.currentPersonaId);
  });

  const loadJudgingDemoBtn = document.getElementById('loadJudgingDemoBtn');
  if (loadJudgingDemoBtn) {
    loadJudgingDemoBtn.addEventListener('click', () => {
      personaSelect.value = 'prompt-wars-demo';
      loadPersona('prompt-wars-demo');
      document.querySelector('[data-tab="recommendation"]').click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Copy Helper
  function copyTextToClipboard(text, btn, successLabel = "Copied!") {
    navigator.clipboard.writeText(text).then(() => {
      const orig = btn.innerHTML;
      btn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-emerald-400"></i> ${successLabel}`;
      lucide.createIcons();
      setTimeout(() => {
        btn.innerHTML = orig;
        lucide.createIcons();
      }, 2000);
    });
  }

  copyPlainOutputBtn.addEventListener('click', () => copyTextToClipboard(state.currentPlainText, copyPlainOutputBtn));
  copyTerminalOutputBtn.addEventListener('click', () => copyTextToClipboard(state.currentPlainText, copyTerminalOutputBtn));
  copyBlueprintCodeBtn.addEventListener('click', () => copyTextToClipboard(blueprintCodeSnippet.textContent, copyBlueprintCodeBtn));
  copyFullPromptBtn.addEventListener('click', () => copyTextToClipboard(systemPromptPreview.textContent, copyFullPromptBtn));

  // Custom Reel Modal
  addReelModalBtn.addEventListener('click', () => addReelModal.classList.remove('hidden'));
  closeAddReelModalBtn.addEventListener('click', () => addReelModal.classList.add('hidden'));
  cancelAddReelBtn.addEventListener('click', () => addReelModal.classList.add('hidden'));

  addReelForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('customReelTitle').value.trim();
    const caption = document.getElementById('customReelCaption').value.trim();
    const transcript = document.getElementById('customReelTranscript').value.trim();
    const hashtags = document.getElementById('customReelHashtags').value.split(',').map(s => s.trim()).filter(Boolean);
    const completion = parseFloat(document.getElementById('customReelCompletion').value) || 1.0;

    const newReel = {
      id: `custom-reel-${Date.now()}`,
      title,
      caption,
      transcript,
      hashtags,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      watchOrder: state.sessionReels.length + 1,
      watchDurationSec: 35,
      totalDurationSec: 35,
      completionRate: completion,
      rewatchCount: 1,
      likes: 1200,
      saves: 400,
      comments: 25,
      videoType: "code_snippet",
      videoColor: "#38bdf8"
    };

    state.sessionReels.push(newReel);
    state.currentReelIndex = state.sessionReels.length - 1;
    personaReelCount.textContent = `${state.sessionReels.length} videos in session`;

    addReelModal.classList.add('hidden');
    addReelForm.reset();

    renderReelList();
    updateSimulator();
    executeRecommendation();
  });

  // Engine Settings Modal
  engineSettingsBtn.addEventListener('click', () => {
    engineSettingsModal.classList.remove('hidden');
    geminiApiKeyInput.value = state.geminiApiKey;
    geminiModelSelect.value = state.geminiModel;
    if (state.executionMode === 'gemini') {
      modeGeminiBtn.click();
    } else {
      modeHeuristicBtn.click();
    }
  });

  closeEngineSettingsModalBtn.addEventListener('click', () => engineSettingsModal.classList.add('hidden'));

  modeHeuristicBtn.addEventListener('click', () => {
    state.executionMode = 'heuristic';
    modeHeuristicBtn.className = "p-3 rounded-xl border border-indigo-500 bg-indigo-600/20 text-white font-bold text-left transition-all";
    modeGeminiBtn.className = "p-3 rounded-xl border border-slate-700 bg-slate-900/50 text-slate-400 hover:text-white font-bold text-left transition-all";
    geminiApiKeySection.classList.add('hidden');
  });

  modeGeminiBtn.addEventListener('click', () => {
    state.executionMode = 'gemini';
    modeGeminiBtn.className = "p-3 rounded-xl border border-indigo-500 bg-indigo-600/20 text-white font-bold text-left transition-all";
    modeHeuristicBtn.className = "p-3 rounded-xl border border-slate-700 bg-slate-900/50 text-slate-400 hover:text-white font-bold text-left transition-all";
    geminiApiKeySection.classList.remove('hidden');
  });

  saveEngineSettingsBtn.addEventListener('click', async () => {
    state.geminiApiKey = geminiApiKeyInput.value.trim();
    state.geminiModel = geminiModelSelect.value;
    
    if (state.geminiApiKey) {
      // Configure securely on the server via POST /api/config
      try {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: state.geminiApiKey })
        });
      } catch (err) {
        console.warn("Could not sync key to server config:", err.message);
      }
      state.executionMode = 'gemini';
    }
    
    engineSettingsModal.classList.add('hidden');
    executeRecommendation();
  });

  const dismissGeminiErrorBtn = document.getElementById('dismissGeminiErrorBtn');
  if (dismissGeminiErrorBtn) {
    dismissGeminiErrorBtn.addEventListener('click', () => {
      hideGeminiError();
    });
  }

  // System Prompt Modal
  viewPromptModalBtn.addEventListener('click', () => {
    viewPromptModal.classList.remove('hidden');
    systemPromptPreview.textContent = window.ReelMindGemini.SYSTEM_INSTRUCTION;
  });
  closeViewPromptModalBtn.addEventListener('click', () => viewPromptModal.classList.add('hidden'));

  // Initialize
  async function initApp() {
    initPersonaSelector();

    // Check server-side AI availability
    try {
      const healthRes = await fetch('/api/health');
      if (healthRes.ok) {
        const health = await healthRes.json();
        if (health.geminiConfigured) {
          state.executionMode = 'gemini';
          setEngineStatus('gemini');
        } else {
          setEngineStatus('fallback');
        }
      }
    } catch (e) {
      setEngineStatus('fallback');
    }

    loadPersona(state.currentPersonaId);
    runBenchmarkSuite();
    lucide.createIcons();
  }

  initApp();
});
