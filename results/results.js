const moodDescriptions = {
  happy: "You're feeling joyful and positive!",
  sad: "You're a bit down—take some rest or listen to soothing music.",
  calm: "Peaceful and collected—perfect for reflection.",
  energetic: "You're full of energy! A great time for action.",
  adventurous: "You're feeling daring—try something new today!",
  content: "A gentle balance of peace and joy.",
  frustrated: "Something’s bothering you—take deep breaths.",
  "joyful-energetic": "Overflowing with happiness and energy!",
  "melancholic-calm": "Quietly thoughtful, balanced by peace.",
  "playful-adventurous": "Excited and ready for fun adventures!"
};

document.addEventListener("DOMContentLoaded", () => {
  const mood = localStorage.getItem("finalMood");
  const desc = moodDescriptions[mood] || "Mood detected!";
  document.getElementById("moodLabel").textContent = `Your mood: ${mood}`;
  document.getElementById("moodDesc").textContent = desc;
});
