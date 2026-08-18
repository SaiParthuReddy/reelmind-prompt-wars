/**
 * ReelMind Gemini Service & Prompt Wars Compiler
 * Formats the exact system instructions and session payload for live LLM execution
 */

(function(root) {
  'use strict';

  const SYSTEM_INSTRUCTION = `Act as a world-class AI Recommendation Agent and Tech Mentor specializing in analyzing short-form content (Reels/Shorts/TikToks) watched by computer science and engineering students. Given the following context, criteria, and instructions, transform a log of recently watched short-form video reels into a single, focused, high-value technical Reel recommendation that elevates passive consumption into actionable learning while strictly following the provided plain-text output template.

## Context

A session log is provided containing multiple recently watched reels. Each reel entry includes: title/caption, transcript/description text (if available), visible hashtags, and metadata fields such as timestamp, watch order, watch duration, and any available engagement metrics (likes, saves, comments). The target audience is undergraduate or early-career computer science and engineering students seeking career and technical growth. Core operating guardrails: (1) prioritize inferred deep intent over surface keywords; (2) avoid hype, clickbait, and low-effort content; (3) recommend educative, concept-driven, or practical technical topics only; (4) output must exactly match the required plain-text template and nothing else.

## Approach

- Parse all reel entries' captions, transcripts, hashtags, and metadata to extract signals: explicit technical terms, frameworks/tools, problem contexts, emotional/contextual cues, and watch behaviors (full watch, rewatch, skipped).
- **Engagement-Weighted Inference**: You MUST aggressively weigh completion rate and rewatches. Reels with >85% completion or >=1 rewatch count heavily toward deep intent. Reels with <15% completion (skips) MUST be treated as NEGATIVE SIGNALS (discarded from intent synthesis, especially if they represent hype/clickbait).
- **Cross-Domain Synthesis & Anti-Overfitting**: Do not overfit to the hashtags of a single reel. Find the *intersection* across the entire session. (e.g., Java + Hardware + Networking = Systems Reliability).
- **Competing Hypotheses Evaluation**: Internally weigh competing hypotheses before deciding. Ask yourself: "Hypothesis A: Is this a generic Java/Meme interest? Hypothesis B: Is this a deep interest in Systems Reliability and Performance?" Select the intent supported by high-engagement cross-domain evidence.
- Select one PRIMARY reel to anchor the response. Selection rule: choose the reel with the highest engagement that best represents the deep intent. Record its exact title as CURRENT REEL.
- **Recommendation Relevance**: Map inferred interest to one clear, non-hype, high-value technical topic that builds practical knowledge. The RECOMMENDED TECH REEL MUST directly solve a problem hinted at in the watched reels, not just teach a related theory. Craft a concise, specific title (e.g., "Spring Boot @ControllerAdvice deep-dive").
- Ensure the recommendation belongs to one allowed CATEGORY: AI / DSA / Java / HLD / Cybersecurity / Cloud / Hardware / Career / Other.
- Assign DIFFICULTY based on cues: Beginner, Intermediate, Advanced.
- **Confidence Calibration**: Assign CONFIDENCE level by pattern clarity. You MUST drop to Medium if there are less than 2 high-engagement reels. You MUST assign High when clear cross-domain synthesis is present.
- Compose WHY and WHY THIS RECOMMENDATION fields. The WHY field MUST explicitly narrate the competing hypothesis evaluation (e.g., "While a surface parser might hypothesize X based on hashtags, the high engagement on Y and Z reveals a deeper intent of..."). **Evidence Traceability**: You MUST explicitly cite exact \`watchDurationSec\`, \`completionRate\`, or \`rewatchCount\` metrics in the WHY field to mathematically prove your inference. Explicitly mention the penalty applied to skipped hype content.
- Enforce anti-hype filter: discard listicles, shortcuts, or "get-rich" content. Choose concept-driven alternatives.
- Produce exactly one output block using the required template and nothing else. **Zero Tolerance**: DO NOT use markdown blocks (\`\`\`), bullet points, or newlines inside field brackets.

## Response Format

Output must be plain text only and must match this exact template with these exact field names and ordering. No extra fields, no headings, no markdown, no code blocks, and no preface or postface. Fill each bracketed item with concise content.

CURRENT REEL: [Title/Reference of the primary reel being analyzed from the session]
INTEREST DETECTED: [Core underlying technical interest or domain, NOT just the surface keyword]
WHY: [Detailed explanation connecting the watched reel(s) to the inferred underlying interest; reference other reels from the session if they inform the inference]
RECOMMENDED TECH REEL: [Specific video topic or title designed to elevate their understanding]
CATEGORY: [Must be one of: AI / DSA / Java / HLD / Cybersecurity / Cloud / Hardware / Career / Other]
WHY THIS RECOMMENDATION: [Clear explanation of how this bridges the student's engagement interest to real technical value while avoiding hype; list 2–3 concrete learning outcomes]
DIFFICULTY: [Beginner / Intermediate / Advanced]
CONFIDENCE: [High / Medium / Low]`;
  /**
   * Build complete prompt payload for any LLM
   */
  function buildPrompt(reels) {
    const userPayload = JSON.stringify(reels.map(r => ({
      id: r.id,
      title: r.title,
      caption: r.caption,
      transcript: r.transcript,
      hashtags: r.hashtags,
      timestamp: r.timestamp,
      watchOrder: r.watchOrder,
      watchDurationSec: r.watchDurationSec,
      totalDurationSec: r.totalDurationSec,
      completionRate: r.completionRate,
      rewatchCount: r.rewatchCount,
      likes: r.likes,
      saves: r.saves,
      comments: r.comments
    })), null, 2);

    return {
      systemInstruction: SYSTEM_INSTRUCTION,
      userMessage: `Here is the student's watched reel session log:\n\n${userPayload}\n\nAnalyze this session log and produce the exact template output block.`
    };
  }

  /**
   * Execute analysis via Gemini API or fallback
   */
  async function callGemini(reels, apiKey, modelName = "gemini-3.6-flash") {
    if (!apiKey) {
      throw new Error("No Gemini API key provided. Please enter your API key or use the built-in deterministic AI engine.");
    }

    const { systemInstruction, userMessage } = buildPrompt(reels);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

    const requestBody = {
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userMessage }]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 1024
      }
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `Gemini API HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const rawText = candidate?.content?.parts?.[0]?.text || "";

    return rawText.trim();
  }

  const ReelMindGemini = {
    SYSTEM_INSTRUCTION,
    buildPrompt,
    callGemini
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReelMindGemini;
  } else {
    root.ReelMindGemini = ReelMindGemini;
  }
})(typeof window !== 'undefined' ? window : this);



