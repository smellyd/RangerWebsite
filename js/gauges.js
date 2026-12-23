const levels = document.querySelector("#levels");

function createGauge(id, maximum, divisions) {
  const card = document.getElementById(id);
  const scale = card.querySelector(".scale");
  const angle = fraction => 270 * fraction - 135;

  for (let i = 0; i <= divisions * 5; i++) {
    const major = i % 5 === 0;
    const nominal = maximum * i / (divisions * 5);
    // Replace the nearby 750 tick so the two marks don't overlap.
    const pressure = id === "nitrous" && nominal === 750 ? 745 : nominal;
    const degrees = angle(pressure / maximum);
    const tick = document.createElementNS(scale.namespaceURI, "path");
    tick.setAttribute("d", major ? "M0 -104V-88" : "M0 -101V-94");
    tick.setAttribute("stroke", "currentColor");
    tick.setAttribute("stroke-width", major ? 3 : 1);
    tick.setAttribute("transform", `rotate(${degrees})`);
    scale.append(tick);

    if (major) {
      const label = document.createElementNS(scale.namespaceURI, "text");
      label.setAttribute("transform", `rotate(${degrees}) translate(0 -68) rotate(${-degrees})`);
      label.textContent = pressure;
      scale.append(label);
    }
  }
  card.querySelector("svg").removeAttribute("hidden");

  return psi => {
    card.querySelector(".needle").style.transform = `rotate(${angle(psi / maximum)}deg)`;
    card.querySelector("span").textContent = psi.toLocaleString("en-US");
  };
}

const showOxygen = createGauge("oxygen", 2500, 5);
const showNitrous = createGauge("nitrous", 1000, 4);
const lowNitrous = document.querySelector("#level-low");
const statusLine = document.querySelector('[role="status"]');

function updateNitrous() {
  showNitrous(lowNitrous.checked ? 375 : 745);
  if (lowNitrous.checked) {
    statusLine.textContent = "At 375 psi, the nitrous cylinder may have only vapor left. The oxygen reading is unchanged.";
    return;
  }
  const level = levels.querySelector('input[name="level"]:checked').value;
  const psi = document.querySelector("#oxygen span").textContent;
  statusLine.textContent = `At ${level}% full, oxygen reads about ${psi} psi and nitrous oxide reads about 745 psi.`;
}

function selectLevel(input) {
  showOxygen(2000 * Number(input.value) / 100);
  lowNitrous.checked = false;
  updateNitrous();
}

levels.querySelectorAll('input[name="level"]').forEach(input => {
  input.addEventListener("click", () => selectLevel(input));
});
lowNitrous.addEventListener("change", updateNitrous);
selectLevel(levels.querySelector('input[name="level"]:checked'));
levels.hidden = false;
