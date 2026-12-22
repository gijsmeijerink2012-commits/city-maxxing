
let money = 100;
let houses = 0;
let income = 0;

function updateUI() {
    document.getElementById("money").textContent = "€" + money;
    document.getElementById("houses").textContent = houses;
    document.getElementById("income").textContent = income;
}

function buildHouse() {
    if (money >= 50) {
        money -= 50;
        houses++;
        income += 5;

        const city = document.getElementById("city");

        const house = document.createElement("div");
        house.className = "house";
        house.textContent = "🏠";

        city.appendChild(house);

        updateUI();
    } else {
        alert("Je hebt niet genoeg geld!");
    }
}

setInterval(() => {
    money += income;
    updateUI();
}, 1000);

updateUI();
