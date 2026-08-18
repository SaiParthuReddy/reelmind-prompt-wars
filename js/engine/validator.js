/**
 * ReelMind Template Compliance Validator & Linter
 * Validates plain-text output against the Prompt Wars strict specifications
 */

(function(root) {
  'use strict';

  const REQUIRED_FIELDS_ORDER = [
    "CURRENT REEL",
    "INTEREST DETECTED",
    "WHY",
    "RECOMMENDED TECH REEL",
    "CATEGORY",
    "WHY THIS RECOMMENDATION",
    "DIFFICULTY",
    "CONFIDENCE"
  ];

  const ALLOWED_CATEGORIES = [
    "AI", "DSA", "Java", "HLD", "Cybersecurity", "Cloud", "Hardware", "Career", "Other"
  ];

  const ALLOWED_DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
  const ALLOWED_CONFIDENCES = ["High", "Medium", "Low"];

  const HYPE_PATTERNS = [
    /top\s+\d+\s+tools/i,
    /learn\s+.*\s+in\s+\d+\s+min/i,
    /make\s+\$?\d+k?/i,
    /get\s+rich/i,
    /secret\s+hack/i,
    /10x\s+developer\s+in\s+\d+\s+days/i,
    /become\s+a\s+pro\s+overnight/i,
    /cheat\s+sheet\s+to\s+get\s+hired\s+tomorrow/i
  ];

  /**
   * Validate plain-text output
   * @param {string} text 
   * @returns {Object} validation report with pass boolean, score, and granular checks
   */
  function validateOutput(text) {
    const checks = [];
    let totalScore = 0;
    const maxScore = 100;

    if (!text || typeof text !== 'string') {
      return {
        isValid: false,
        score: 0,
        checks: [{ name: "Input Content", passed: false, message: "No plain text provided." }]
      };
    }

    const trimmed = text.trim();

    // Check 1: No markdown code fences or HTML tags
    const hasCodeFences = /```/.test(trimmed);
    const hasHtmlTags = /<[a-z][\s\S]*>/i.test(trimmed);
    const isCleanPlainText = !hasCodeFences && !hasHtmlTags;
    checks.push({
      id: "plain_text_clean",
      name: "Plain Text Format (No Markdown / Code Fences)",
      passed: isCleanPlainText,
      weight: 15,
      message: isCleanPlainText 
        ? "Passed: Output is pure plain text without backticks or markdown headers." 
        : "Failed: Output contains markdown code fences (```) or HTML tags."
    });
    if (isCleanPlainText) totalScore += 15;

    // Check 2: Parse field keys and verify presence
    const lines = trimmed.split("\n");
    const extractedFields = [];
    const fieldMap = {};
    let currentField = null;

    lines.forEach((line) => {
      const match = line.match(/^([A-Z\s]+):\s*(.*)$/);
      if (match) {
        const fieldName = match[1].trim();
        const value = match[2].trim();
        if (REQUIRED_FIELDS_ORDER.includes(fieldName)) {
          extractedFields.push(fieldName);
          fieldMap[fieldName] = value;
          currentField = fieldName;
        }
      } else if (currentField) {
        // Append continuation line
        fieldMap[currentField] += " " + line.trim();
      }
    });

    // Check 3: All 8 required fields present
    const missingFields = REQUIRED_FIELDS_ORDER.filter(f => !fieldMap[f]);
    const allFieldsPresent = missingFields.length === 0;
    checks.push({
      id: "required_fields_present",
      name: "All 8 Required Fields Present",
      passed: allFieldsPresent,
      weight: 20,
      message: allFieldsPresent
        ? "Passed: All 8 required template fields are present."
        : `Failed: Missing fields: ${missingFields.join(", ")}`
    });
    if (allFieldsPresent) totalScore += 20;

    // Check 4: Exact field ordering
    let isCorrectOrder = true;
    if (extractedFields.length === REQUIRED_FIELDS_ORDER.length) {
      for (let i = 0; i < REQUIRED_FIELDS_ORDER.length; i++) {
        if (extractedFields[i] !== REQUIRED_FIELDS_ORDER[i]) {
          isCorrectOrder = false;
          break;
        }
      }
    } else {
      isCorrectOrder = false;
    }
    checks.push({
      id: "exact_field_order",
      name: "Exact Field Ordering",
      passed: isCorrectOrder,
      weight: 15,
      message: isCorrectOrder
        ? "Passed: Fields follow the exact specification sequence."
        : "Failed: Fields are out of order or duplicate entries were found."
    });
    if (isCorrectOrder) totalScore += 15;

    // Check 5: Category Enum Validation
    const categoryVal = (fieldMap["CATEGORY"] || "").trim();
    const isCategoryValid = ALLOWED_CATEGORIES.includes(categoryVal);
    checks.push({
      id: "category_enum",
      name: "CATEGORY Enum Compliance",
      passed: isCategoryValid,
      weight: 10,
      message: isCategoryValid
        ? `Passed: '${categoryVal}' is one of [${ALLOWED_CATEGORIES.join(", ")}].`
        : `Failed: '${categoryVal}' is not in allowed categories list.`
    });
    if (isCategoryValid) totalScore += 10;

    // Check 6: Difficulty Enum Validation
    const difficultyVal = (fieldMap["DIFFICULTY"] || "").trim();
    const isDifficultyValid = ALLOWED_DIFFICULTIES.includes(difficultyVal);
    checks.push({
      id: "difficulty_enum",
      name: "DIFFICULTY Enum Compliance",
      passed: isDifficultyValid,
      weight: 10,
      message: isDifficultyValid
        ? `Passed: '${difficultyVal}' is one of [${ALLOWED_DIFFICULTIES.join(", ")}].`
        : `Failed: '${difficultyVal}' is not in allowed difficulties list.`
    });
    if (isDifficultyValid) totalScore += 10;

    // Check 7: Confidence Enum Validation
    const confidenceVal = (fieldMap["CONFIDENCE"] || "").trim();
    const isConfidenceValid = ALLOWED_CONFIDENCES.includes(confidenceVal);
    checks.push({
      id: "confidence_enum",
      name: "CONFIDENCE Enum Compliance",
      passed: isConfidenceValid,
      weight: 10,
      message: isConfidenceValid
        ? `Passed: '${confidenceVal}' is one of [${ALLOWED_CONFIDENCES.join(", ")}].`
        : `Failed: '${confidenceVal}' is not in allowed confidence list.`
    });
    if (isConfidenceValid) totalScore += 10;

    // Check 8: No Unfilled Bracket Placeholders
    const hasUnfilledBrackets = /\[(Title|Core|Detailed|Specific|Must|Clear|Beginner|High).*\]/i.test(trimmed);
    checks.push({
      id: "no_placeholders",
      name: "No Template Placeholders Left Unfilled",
      passed: !hasUnfilledBrackets,
      weight: 10,
      message: !hasUnfilledBrackets
        ? "Passed: All template placeholders replaced with concrete content."
        : "Failed: Template contains unfilled bracketed instructions (e.g. [Title...])."
    });
    if (!hasUnfilledBrackets) totalScore += 10;

    // Check 9: Anti-Hype Filter & Learning Outcomes in WHY THIS RECOMMENDATION
    const recommendedTitle = fieldMap["RECOMMENDED TECH REEL"] || "";
    const isHype = HYPE_PATTERNS.some(p => p.test(recommendedTitle));
    const whyThisRec = fieldMap["WHY THIS RECOMMENDATION"] || "";
    const hasSubstantiveOutcomes = whyThisRec.length > 40;
    const passedAntiHype = !isHype && hasSubstantiveOutcomes;
    checks.push({
      id: "anti_hype_filter",
      name: "Anti-Hype & Concrete Learning Outcomes Check",
      passed: passedAntiHype,
      weight: 10,
      message: passedAntiHype
        ? "Passed: Recommendation is concept-driven with concrete technical outcomes."
        : `Failed: Recommendation detected clickbait pattern or lacked substantive learning outcomes.`
    });
    if (passedAntiHype) totalScore += 10;

    const isValid = checks.every(c => c.passed);

    return {
      isValid,
      score: totalScore,
      maxScore,
      checks,
      fieldMap
    };
  }

  const ReelMindValidator = {
    validateOutput,
    REQUIRED_FIELDS_ORDER,
    ALLOWED_CATEGORIES,
    ALLOWED_DIFFICULTIES,
    ALLOWED_CONFIDENCES
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReelMindValidator;
  } else {
    root.ReelMindValidator = ReelMindValidator;
  }
})(typeof window !== 'undefined' ? window : this);
