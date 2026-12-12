// map-reco.js
const finalMood = (localStorage.getItem("finalMood") || "").toLowerCase();

const PLACES = [
  // 😄 Happy / Joyful
  { name: "Futala Lake", mood: ["happy","joyful-energetic"], lat: 21.1540, lng: 79.0420, note: "Evening hangout & street food", link: "https://goo.gl/maps/LPbsq4eq2bL2" },
  { name: "Zero Mile Stone", mood: ["happy","content"], lat: 21.1497, lng: 79.0806, note: "Central landmark of India", link: "https://goo.gl/maps/8qomvCP3nqQ2" },
  { name: "Japanese Rose Garden", mood: ["happy","content","calm"], lat: 21.1619, lng: 79.0657, note: "Beautiful flowers & walks", link: "https://goo.gl/maps/xZQ2aeDKbU32" },

  // 😌 Calm / Melancholic / Content
  { name: "Ambazari Lake", mood: ["calm","content","melancholic-calm"], lat: 21.1310, lng: 79.0376, note: "Peaceful lakeside spot", link: "https://goo.gl/maps/NLG3ayx3dBG2" },
  { name: "Telankhedi Garden", mood: ["calm","melancholic-calm"], lat: 21.1556, lng: 79.0500, note: "Quiet green park", link: "https://goo.gl/maps/zgi2Vi2Kspx" },
  { name: "Sonegaon Lake", mood: ["calm","content"], lat: 21.1000, lng: 79.0523, note: "Quiet waterfront for reflection", link: "https://goo.gl/maps/Zm2w1CHwkA12" },

  // ⚡ Energetic / Joyful-Energetic / Playful
  { name: "Lata Mangeshkar Musical Garden", mood: ["energetic","joyful-energetic","playful-adventurous"], lat: 21.1539, lng: 79.1464, note: "Music, adventure & lights", link: "https://goo.gl/maps/HvXhdShjMwv" },
  { name: "Krazy Castle Aqua Park", mood: ["energetic","joyful-energetic","playful-adventurous"], lat: 21.1282, lng: 79.0461, note: "Water slides & fun rides", link: "https://goo.gl/maps/mh4EENqgGSF2" },

  // 🌍 Adventurous / Playful-Adventurous
  { name: "Dragon Palace Temple", mood: ["adventurous","playful-adventurous"], lat: 21.2084, lng: 79.2031, note: "Unique architecture & peace", link: "https://goo.gl/maps/HnhDW5UqJ1p" },
  { name: "Seminary Hills Viewpoint", mood: ["adventurous","playful-adventurous"], lat: 21.1644, lng: 79.0735, note: "Panoramic city view", link: "https://goo.gl/maps/Y1xFKD4zRM22" },

  // 😔 Sad / Frustrated
  { name: "Deekshabhoomi", mood: ["sad","frustrated"], lat: 21.1235, lng: 79.0668, note: "Peaceful meditation & positivity", link: "https://goo.gl/maps/3V1PybwK6kQ2" },
  { name: "Raman Science Centre", mood: ["frustrated","sad"], lat: 21.1459, lng: 79.0941, note: "Engaging exhibits to lift your mood", link: "https://goo.gl/maps/RQ3JMTv6c8q" }
];

// 🗺️ Initialize map
const NAGPUR_CENTER = [21.1463, 79.0882];
const map = L.map("map").setView(NAGPUR_CENTER, 12);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

// 🧠 Find matching places for the detected mood
const matchedPlaces = PLACES.filter(p => p.mood.includes(finalMood));

if (matchedPlaces.length === 0) {
  matchedPlaces.push(...PLACES);
  console.warn("⚠️ No direct matches, showing all places.");
}

// 🧭 Add markers
const markers = [];
matchedPlaces.forEach(p => {
  const marker = L.marker([p.lat, p.lng])
    .addTo(map)
    .bindPopup(`<b>${p.name}</b><br>${p.note}`);
  markers.push(marker);
});

// 🧩 Fit map to shown markers
if (markers.length > 0) {
  const group = L.featureGroup(markers);
  map.fitBounds(group.getBounds().pad(0.3));
}

// 🩵 Log info
console.log(`Detected mood: ${finalMood}`);
console.log(`Showing ${matchedPlaces.length} recommended places in Nagpur.`);

// 🧭 ADDITION: Show recommendations under map (don’t touch the map itself)
const recoList = document.getElementById("recoList");
if (recoList) {
  recoList.innerHTML = matchedPlaces.map(p => `
    <li>
      <a href="${p.link}" target="_blank" rel="noopener"><b>${p.name}</b></a>
      <p>${p.note}</p>
    </li>
  `).join("");
}
