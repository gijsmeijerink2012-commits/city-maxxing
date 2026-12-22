let money = 100;
let selectedBuilding = null;

const buildings = {
    house: { name: "🏠", cost: 50, income: 5, count: 0 },
    shop: { name: "🏪", cost: 200, income: 15, count: 0 },
    office: { name: "🏢", cost: 500, income: 35, count: 0 },
    factory: { name: "🏭", cost: 1000, income: 75, count: 0 }
};

function getIncome() {
    return Object.values(buildings).reduce(
        (total, building) => total + building.count * building.income,
        0
    );
}

function updateUI() {
    document.getElementById("money").textContent = "€" + money;
    document.getElementById("income").textContent = getIncome();

    document.getElementById("houses").textContent =
        Object.values(buildings).reduce(
            (total, building) => total + building.count, 0
        );
}

function buildBuilding(type) {
    const building = buildings[type];

    if (!building) return;

    if (money < building.cost) {
        alert("Je hebt niet genoeg geld!");
        return;
    }

    money -= building.cost;
    building.count++;

    const city = document.getElementById("city");
    const item = document.createElement("div");

    item.className = "house";
    item.textContent = building.name;
    item.title = building.name;

    city.appendChild(item);
    updateUI();
}

function buildHouse() {
    buildBuilding("house");
}

function selectRoad() {
    selectedBuilding = "road";
    alert("Weg geselecteerd! Klik op een groen vakje.");
}

// Maak het stadsraster
const grid = document.getElementById("city-grid");

for (let i = 0; i < 64; i++) {
    const tile = document.createElement("div");

    tile.className = "city-tile";
    tile.dataset.type = "grass";

    tile.addEventListener("click", () => {
        if (selectedBuilding !== "road") {
            return;
        }

        if (tile.dataset.type !== "grass") {
            return;
        }

        if (money < 10) {
            alert("Je hebt niet genoeg geld!");
            return;
        }

        money -= 10;
        tile.dataset.type = "road";
        tile.textContent = "🛣️";

        updateUI();
    });

    grid.appendChild(tile);
}

setInterval(() => {
    money += getIncome();
    updateUI();
}, 1000);

updateUI();
