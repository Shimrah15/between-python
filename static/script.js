const analyzeBtn = document.getElementById("analyzeBtn");
const situationEl = document.getElementById("situation");
const personTypeEl = document.getElementById("person_type");
const goalEl = document.getElementById("goal");
const readinessEl = document.getElementById("readiness");
const errorEl = document.getElementById("error");
const resultsEl = document.getElementById("results");

const exampleButtons = document.querySelectorAll(".example-btn");

exampleButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    situationEl.value = btn.dataset.text;
    errorEl.textContent = "";
    resultsEl.classList.add("hidden");
    resultsEl.innerHTML = "";
  });
});

analyzeBtn.addEventListener("click", async () => {
  const situation = situationEl.value.trim();
  const person_type = personTypeEl.value;
  const goal = goalEl.value;
  const readiness = readinessEl.value;

  errorEl.textContent = "";
  resultsEl.innerHTML = "";
  resultsEl.classList.add("hidden");

  if (!situation) {
    errorEl.textContent = "Please describe what you are dealing with.";
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Reflecting on this...";

  try {
    const response = await fetch("/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        situation,
        person_type,
        goal,
        readiness
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    const cards = [
      ["What may be underneath", data.underneath],
      ["What may be making this hard", data.difficulty],
      ["What you may need", data.need],
      ["Smallest next step", data.next_step],
      ["Gentle version", data.gentle_message],
      ["Honest version", data.honest_message],
      ["Boundary-setting version", data.boundary_message]
    ];

    cards.forEach(([title, text]) => {
      const card = document.createElement("div");
      card.className = "card result-card";

      card.innerHTML = `
        <div class="result-header">
          <h3>${title}</h3>
          <button class="copy-btn">Copy</button>
        </div>
        <p>${text}</p>
      `;

      const copyBtn = card.querySelector(".copy-btn");
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch (err) {
          console.error("Copy failed", err);
        }
      });

      resultsEl.appendChild(card);
    });

    resultsEl.classList.remove("hidden");
  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Help me understand this";
  }
});