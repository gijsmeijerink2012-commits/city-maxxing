(() => {
  "use strict";

  const SAVE_KEY = "city-maxxing-save-v2";
  const GRID_SIZE = 10;
  const catalog = {
    road: { emoji: "🛣️", cost: 10, income: 0, label: "Weg" },
    park: { emoji: "🌳", cost: 150, income: 0, label: "Park" },
    house: { emoji: "🏠", cost: 50, income: 5, label: "Huis" },
    apartment: { emoji: "🏬", cost: 300, income: 12, label: "Appartementen" },
    shop: { emoji: "🏪", cost: 200, income: 15, label: "Winkel" },
    office: { emoji: "🏢", cost: 500, income: 35, label: "Kantoor" },
    factory: { emoji: "🏭", cost: 1000, income: 75, label: "Fabriek" }
  };

  let money = 500;
  let selected = "road";
  let incomeMultiplier = 1;
  let buildDiscount = 1;
  let incomeUpgradeBought = false;
  let buildUpgradeBought = false;
  let tiles = Array(GRID_SIZE * GRID_SIZE).fill(null);
  let nextTaxAt = 0;

  const $ = id => document.getElementById(id);
  const grid = $("city-grid");

  function counts() {
    const result = { road: 0, park: 0, house: 0, apartment: 0, shop: 0, office: 0, factory: 0 };
    tiles.forEach(type => { if (type && result[type] !== undefined) result[type]++; });
    return result;
  }

  function totalIncome() {
    const c = counts();
    return Math.floor((c.house * 5 + c.apartment * 12 + c.shop * 15 + c.office * 35 + c.factory * 75) * incomeMultiplier);
  }

  function price(type) {
    return Math.ceil(catalog[type].cost * (type === "road" ? 1 : buildDiscount));
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        money, tiles, incomeMultiplier, buildDiscount,
        incomeUpgradeBought, buildUpgradeBought, nextTaxAt, savedAt: Date.now()
      }));
    } catch (error) {
      console.warn("Opslaan is niet gelukt:", error);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!Array.isArray(data.tiles) || data.tiles.length !== GRID_SIZE * GRID_SIZE) return;
      money = Number.isFinite(data.money) ? Math.max(0, data.money) : 500;
      tiles = data.tiles.map(type => Object.hasOwn(catalog, type) ? type : null);
      incomeMultiplier = data.incomeUpgradeBought ? 1.25 : 1;
      buildDiscount = data.buildUpgradeBought ? 0.9 : 1;
      incomeUpgradeBought = Boolean(data.incomeUpgradeBought);
      buildUpgradeBought = Boolean(data.buildUpgradeBought);
      nextTaxAt = Number.isFinite(data.nextTaxAt) ? data.nextTaxAt : 0;
      const elapsedSeconds = Math.min(8 * 60 * 60, Math.max(0, (Date.now() - (data.savedAt || Date.now())) / 1000));
      money += Math.floor(totalIncome() * elapsedSeconds * 0.5);
    } catch (error) {
      console.warn("Opslagbestand kon niet worden gelezen:", error);
    }
  }

  function renderGrid() {
    grid.innerHTML = "";
    tiles.forEach((type, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "city-tile" + (type === "road" ? " road" : type ? " building" : "");
      tile.textContent = type ? catalog[type].emoji : "";
      tile.title = type ? catalog[type].label : "Leeg grasveld";
      tile.setAttribute("aria-label", "Vakje " + (index + 1) + ": " + (type ? catalog[type].label : "leeg grasveld"));
      tile.addEventListener("click", () => place(index));
      grid.appendChild(tile);
    });
  }

  function updateUI() {
    const c = counts();
    $("money").textContent = "€" + Math.floor(money).toLocaleString("nl-NL");
    $("income").textContent = "€" + totalIncome().toLocaleString("nl-NL") + "/sec";
    $("houses").textContent = c.house + c.apartment + c.shop + c.office + c.factory + c.park;
    $("roads").textContent = c.road;
    const population = c.house * 4 + c.apartment * 12 + c.shop * 2 + c.office * 5 + c.factory * 3;
    $("population").textContent = population.toLocaleString("nl-NL");
    const happiness = Math.min(100, 50 + c.park * 10);
    $("happiness").textContent = happiness + "%";
    const taxButton = $("collect-tax");
    const taxRemaining = Math.ceil(Math.max(0, nextTaxAt - Date.now()) / 1000);
    taxButton.disabled = taxRemaining > 0;
    taxButton.textContent = taxRemaining > 0 ? "⏳ Nog " + taxRemaining + "s" : "💸 Belastingen innen";
    $("level").textContent = 1 + Math.floor((c.house + c.apartment + c.shop + c.office + c.factory + c.park) / 5);
    $("upgrade-income").textContent = incomeUpgradeBought ? "Gekocht" : "€500";
    $("upgrade-build").textContent = buildUpgradeBought ? "Gekocht" : "€400";
    $("upgrade-income").disabled = incomeUpgradeBought || money < 500;
    $("upgrade-build").disabled = buildUpgradeBought || money < 400;
    $("mission-houses").textContent = (c.house >= 3 ? "✅" : "⬜") + " Bouw 3 huizen (" + c.house + "/3)";
    $("mission-roads").textContent = (c.road >= 5 ? "✅" : "⬜") + " Leg 5 wegtegels aan (" + c.road + "/5)";
    $("mission-shop").textContent = (c.shop >= 1 ? "✅" : "⬜") + " Bouw je eerste winkel (" + c.shop + "/1)";
    $("mission-park").textContent = (c.park >= 1 ? "✅" : "⬜") + " Bouw je eerste park (" + c.park + "/1)";
    document.querySelectorAll("[data-build]").forEach(button => {
      button.classList.toggle("selected", button.dataset.build === selected);
    });
  }

  function place(index) {
    if (tiles[index]) {
      $("status").textContent = "Dit vakje is al bezet. Kies een leeg vakje.";
      return;
    }
    const type = selected;
    const cost = price(type);
    if (money < cost) {
      $("status").textContent = "Je hebt niet genoeg geld voor " + catalog[type].label + ".";
      return;
    }
    if (type !== "road" && !hasAdjacentRoad(index)) {
      $("status").textContent = "Plaats eerst een weg naast dit vakje.";
      return;
    }
    money -= cost;
    tiles[index] = type;
    $("status").textContent = catalog[type].label + " geplaatst! Goed bezig.";
    renderGrid();
    updateUI();
    save();
  }

  function hasAdjacentRoad(index) {
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    return [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].some(([r, c]) =>
      r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && tiles[r * GRID_SIZE + c] === "road"
    );
  }

  document.querySelectorAll("[data-build]").forEach(button => {
    button.addEventListener("click", () => {
      selected = button.dataset.build;
      $("status").textContent = catalog[selected].label + " geselecteerd. Klik op een leeg vakje.";
      updateUI();
    });
  });

  $("collect-tax").addEventListener("click", () => {
    if (Date.now() < nextTaxAt) return;
    const c = counts();
    const population = c.house * 4 + c.shop * 2 + c.office * 5 + c.factory * 3;
    const bonus = Math.max(25, population * 3 + totalIncome() * 5);
    money += bonus;
    nextTaxAt = Date.now() + 30000;
    $("status").textContent = "Belastingen geïnd: +€" + bonus.toLocaleString("nl-NL") + "!";
    updateUI(); save();
  });

  $("upgrade-income").addEventListener("click", () => {
    if (incomeUpgradeBought || money < 500) return;
    money -= 500;
    incomeUpgradeBought = true;
    incomeMultiplier = 1.25;
    updateUI(); save();
  });

  $("upgrade-build").addEventListener("click", () => {
    if (buildUpgradeBought || money < 400) return;
    money -= 400;
    buildUpgradeBought = true;
    buildDiscount = 0.9;
    updateUI(); save();
  });

  $("reset-save").addEventListener("click", () => {
    if (!confirm("Weet je zeker dat je jouw opgeslagen stad wilt wissen?")) return;
    localStorage.removeItem(SAVE_KEY);
    money = 500; selected = "road"; incomeMultiplier = 1; buildDiscount = 1;
    incomeUpgradeBought = false; buildUpgradeBought = false;
    tiles = Array(GRID_SIZE * GRID_SIZE).fill(null);
    renderGrid(); updateUI();
    $("status").textContent = "Je begint een nieuwe stad!";
  });

  load();
  renderGrid();
  updateUI();
  setInterval(() => {
    money += totalIncome();
    updateUI();
    save();
  }, 1000);
  window.addEventListener("beforeunload", save);
})();