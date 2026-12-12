// quiz-loader.js
async function loadQuiz() {
  const form = document.getElementById("moodQuiz");
  if (!form) return;

  try {
    const res = await fetch("./quiz/quizData.json");

    const quiz = await res.json();

    quiz.forEach((q, i) => {
      const qDiv = document.createElement("div");
      qDiv.classList.add("question");

      const label = document.createElement("label");
      label.textContent = `${i + 1}. ${q.question}`;
      qDiv.appendChild(label);

      q.options.forEach(opt => {
        const optLabel = document.createElement("label");
        optLabel.innerHTML = `
          <input type="radio" name="q${i + 1}" value="${opt.value}" required> ${opt.text}
        `;
        qDiv.appendChild(optLabel);
      });

      form.appendChild(qDiv);
    });

    console.log("✅ Quiz loaded successfully from quizData.json");
  } catch (err) {
    console.error("❌ Failed to load quizData.json", err);
    form.innerHTML = "<p style='color:red'>Failed to load quiz data.</p>";
  }
}

document.addEventListener("DOMContentLoaded", loadQuiz);
