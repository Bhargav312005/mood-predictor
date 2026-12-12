/* emotion.js – real-time webcam emotion detection using your converted TFJS model */
import { updateEmotionProbs } from "./script.js";

let model;
const video = document.getElementById("video");
const overlay = document.getElementById("overlay");
const ctx = overlay.getContext("2d");
const statusEl = document.getElementById("emotionStatus");

/* Start webcam */
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (err) {
    statusEl.textContent = "❌ Camera access denied.";
    console.error(err);
  }
}

/* Load the TFJS model */
async function loadModel() {
  try {
    statusEl.textContent = "⏳ Loading emotion model...";

    // Step 1: Try to load the model normally
    let tempModel;
    try {
      tempModel = await tf.loadLayersModel("./models/model.json");
      console.log("✅ Model loaded via tf.loadLayersModel");
    } catch (err) {
      console.warn("⚠️ Standard loadLayersModel failed:", err);
      statusEl.textContent = "⚠️ Trying to rebuild model manually...";
    }

    // Step 2: If model loads successfully, check for InputLayer issues
    try {
      // Try building with explicit input shape
      const input = tf.input({ shape: [96, 96, 3] }); // adjust to your training size
      const output = tempModel.apply(input);
      model = tf.model({ inputs: input, outputs: output });
      statusEl.textContent = "✅ Model rebuilt successfully!";
      console.log("✅ Model rebuilt and ready for use!");
    } catch (innerErr) {
      console.error("⚠️ Model rebuild failed, using raw model:", innerErr);
      model = tempModel; // fallback to the original if rebuild fails
      statusEl.textContent = "✅ Model loaded (raw mode)";
    }
  } catch (err) {
    statusEl.textContent = "❌ Failed to load model.";
    console.error("Model loading error:", err);
  }
}

/* Run detection loop */
async function detectEmotion() {
  if (!model) return;

  const tensor = tf.tidy(() => {
    return tf.browser.fromPixels(video)
      .resizeBilinear([96, 96]) // MobileNetV2 input
      .toFloat()
      .expandDims(0)
      .div(255.0);
  });

  const prediction = model.predict(tensor);
  const probs = await prediction.data();
  const EMOTIONS = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"];
  const emotionProbs = {};
  EMOTIONS.forEach((e, i) => (emotionProbs[e] = probs[i]));

  updateEmotionProbs(emotionProbs);

  const [topEmotion, confidence] = Object.entries(emotionProbs).sort((a, b) => b[1] - a[1])[0];
  statusEl.textContent = `😶 Detected: ${topEmotion} (${(confidence * 100).toFixed(1)}%)`;

  // Simple green border box for webcam feed
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  ctx.strokeStyle = "lime";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, overlay.width, overlay.height);

  tf.dispose([tensor, prediction]);
  requestAnimationFrame(detectEmotion);
}

/* Initialize everything */
(async () => {
  await startCamera();
  await loadModel();
  video.addEventListener("playing", detectEmotion);
})();

