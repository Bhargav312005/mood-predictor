/* ======== script.js (Advanced Fusion Logic) ======== */
/* Uses 7 emotions + quiz to produce a nuanced mood with many combinations.
   Emotions: angry, disgust, fear, happy, neutral, sad, surprise
   Moods: happy, sad, calm, energetic, adventurous
*/

/* ---------- Config ---------- */
const EMOTIONS = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"];
const MOODS = ["happy", "sad", "calm", "energetic", "adventurous"];

/* Emotion→Mood weight matrix (5×7). Rows = MOODS order, Cols = EMOTIONS order. */
const E2M = {
  happy:       { angry:0.05, disgust:0.0, fear:0.0, happy:1.0,  neutral:0.25, sad:0.0,  surprise:0.75 },
  sad:         { angry:0.15, disgust:0.45, fear:0.55, happy:0.0, neutral:0.2,  sad:1.0, surprise:0.0  },
  calm:        { angry:0.0,  disgust:0.05, fear:0.15, happy:0.2, neutral:0.9,  sad:0.35,surprise:0.05 },
  energetic:   { angry:0.85, disgust:0.05, fear:0.05, happy:0.6, neutral:0.1,  sad:0.0, surprise:0.65 },
  adventurous: { angry:0.25, disgust:0.0,  fear:0.1,  happy:0.5, neutral:0.05, sad:0.0, surprise:0.95 }
};

/* Blended labels for pairs (top two moods) */
const BLENDS = {
  "happy+calm": "content",
  "happy+energetic": "joyful-energetic",
  "happy+adventurous": "playful-adventurous",
  "calm+adventurous": "reflective-adventurous",
  "calm+sad": "melancholic-calm",
  "sad+angry": "frustrated",
  "energetic+adventurous": "driven-adventurous",
  "energetic+calm": "focused",
  "sad+calm": "low-key",
  "happy+sad": "bittersweet"
};

/* ---------- State from webcam emotion (probabilities) ---------- */
const rollingWindow = [];
const MAX_FRAMES = 15;           // rolling avg window
let smoothed = initZeroProbs();  // exponential smoothing
const ALPHA = 0.3;

/* Called by emotion.js each frame with emotion probs object keyed by EMOTIONS */
export function updateEmotionProbs(frameProbs) {
  // Normalize input
  const p = normalizeToKeys(frameProbs, EMOTIONS);
  // Rolling window buffer
  rollingWindow.push(p);
  if (rollingWindow.length > MAX_FRAMES) rollingWindow.shift();
  // Exponential smoothing
  for (const e of EMOTIONS) {
    smoothed[e] = ALPHA * p[e] + (1 - ALPHA) * smoothed[e];
  }
}

/* ---------- Quiz handling ---------- */
/* Map quiz answers (string values) to mood contributions.
   You can map each option value directly to a mood key from MOODS. */
const QUIZ_VALUE_TO_MOOD = {
  happy: "happy",
  sad: "sad",
  calm: "calm",
  energetic: "energetic",
  adventurous: "adventurous"
};

function computeQuizScores(formEl) {
  const data = new FormData(formEl);
  const scores = initZeroMoods();
  let count = 0;

  for (const [, value] of data.entries()) {
    const mood = QUIZ_VALUE_TO_MOOD[value];
    if (mood && scores[mood] !== undefined) {
      scores[mood] += 1;
      count++;
    }
  }

  // Normalize to [0,1]
  if (count > 0) {
    for (const m of MOODS) scores[m] /= count;
  }
  return scores;
}

/* ---------- Fusion Logic ---------- */
function faceToMoodScores(probEmotion) {
  // Convert 7 emotion probs -> 5 mood scores using matrix
  const ms = initZeroMoods();
  for (const m of MOODS) {
    let s = 0;
    for (const e of EMOTIONS) {
      s += (E2M[m][e] || 0) * (probEmotion[e] || 0);
    }
    ms[m] = s;
  }
  // Normalize
  return normalizeVector(ms);
}

function faceConfidence(probEmotion) {
  const vals = Object.values(probEmotion).sort((a, b) => b - a);
  const max = vals[0] || 0, second = vals[1] || 0;
  return clamp(max - second, 0, 1); // larger gap = higher confidence
}

function dynamicWeights(faceConf, framesSeen) {
  // Quiz generally more stable; face gains weight with confidence & more frames
  const baseFace = 0.25;
  const bonus = 0.5 * faceConf + (framesSeen >= 10 ? 0.1 : 0);
  let wFace = clamp(baseFace + bonus, 0.25, 0.6);
  let wQuiz = 1 - wFace;
  // If face is neutral-dominant, reduce face influence
  if (smoothed["neutral"] > 0.45) {
    wFace = Math.max(0.2, wFace - 0.1);
    wQuiz = 1 - wFace;
  }
  return { wFace, wQuiz };
}

function fuseScores(quizScores, faceScores) {
  const conf = faceConfidence(smoothed);
  const { wFace, wQuiz } = dynamicWeights(conf, rollingWindow.length);

  // Weighted sum
  const fused = initZeroMoods();
  for (const m of MOODS) {
    fused[m] = wQuiz * (quizScores[m] || 0) + wFace * (faceScores[m] || 0);
  }

  // Small bonus if quiz & face agree on the same top mood
  const topQuiz = argTop(quizScores);
  const topFace = argTop(faceScores);
  if (topQuiz && topFace && topQuiz === topFace) {
    fused[topQuiz] += 0.05; // gentle nudge
  }

  // Normalize again
  return normalizeVector(fused);
}

function pickLabelFromFused(fused) {
  const sorted = Object.entries(fused).sort((a, b) => b[1] - a[1]);
  const [m1, s1] = sorted[0];
  const [m2, s2] = sorted[1] || [null, 0];

  // If close contenders, return a blended label
  if (m2 && (s1 - s2) < 0.12) {
    const key1 = `${m1}+${m2}`;
    const key2 = `${m2}+${m1}`;
    if (BLENDS[key1]) return BLENDS[key1];
    if (BLENDS[key2]) return BLENDS[key2];
    return `${m1}-${m2}`;
  }
  return m1;
}

/* ---------- UI Binding ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const quizForm = document.getElementById("moodQuiz");
  if (!quizForm) return;

  quizForm.addEventListener("submit", (e) => {
    e.preventDefault();

    // Quiz → scores
    const quizScores = computeQuizScores(quizForm);

    // Face (smoothed rolling) → mood scores
    const faceScores = faceToMoodScores(smoothed);

    // Fuse
    const fused = fuseScores(quizScores, faceScores);
    const finalLabel = pickLabelFromFused(fused);

    // Save and go to results
    localStorage.setItem("finalMood", finalLabel);
    localStorage.setItem("details", JSON.stringify({
      quizScores,
      faceScores,
      fused,
      timestamp: Date.now()
    }));

    window.location.href = "results/results.html";
  });
});

/* ---------- Helpers ---------- */
function initZeroProbs() {
  const o = {};
  for (const e of EMOTIONS) o[e] = 0;
  return o;
}

function initZeroMoods() {
  const o = {};
  for (const m of MOODS) o[m] = 0;
  return o;
}

function normalizeToKeys(obj, keys) {
  const out = {};
  let sum = 0;
  for (const k of keys) {
    const v = Number(obj?.[k] ?? 0);
    out[k] = v > 0 ? v : 0;
    sum += out[k];
  }
  if (sum > 0) for (const k of keys) out[k] /= sum;
  return out;
}

function normalizeVector(obj) {
  let sum = 0;
  for (const k in obj) sum += Math.max(0, obj[k] || 0);
  if (sum > 0) {
    const o = {};
    for (const k in obj) o[k] = Math.max(0, obj[k] || 0) / sum;
    return o;
  }
  // if degenerate, return zeros
  const z = {};
  for (const k in obj) z[k] = 0;
  return z;
}

function argTop(scores) {
  let best = null, bs = -Infinity;
  for (const k in scores) {
    if (scores[k] > bs) { best = k; bs = scores[k]; }
  }
  return best;
}

function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

/* ---------- OPTIONAL: expose for debugging ---------- */
window.__fusionDebug = {
  EMOTIONS, MOODS, E2M, BLENDS,
  getSmoothed: () => ({ ...smoothed }),
  getRolling: () => [...rollingWindow],
  computeFaceScores: () => faceToMoodScores(smoothed)
};
