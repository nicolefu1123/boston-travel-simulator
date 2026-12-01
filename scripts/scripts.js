const travelers = {
  student: {
    name: "STUDENT TRAVELER",
    budget: 85,
    time: 630,
    deadline: 1260,
    destination: "Hotel"
  },

  friends: {
    name: "TRAVELING WITH A FRIEND",
    budget: 150,
    time: 630,
    deadline: 1260,
    destination: "Hotel"
  },

  business: {
    name: "WORKING PROFESSIONAL",
    budget: 220,
    time: 810,
    deadline: 1080,
    destination: "Logan Airport"
  }
};

const openingChoices = [
  {
    label: "Explore nearby",
    cost: 0,
    minutes: 30,
    energy: -12,
    discovery: 20,
    tag: "curious"
  },

  {
    label: "Stop for a snack",
    cost: 8,
    minutes: 20,
    energy: 12,
    discovery: 12,
    tag: "comfort"
  },

  {
    label: "Keep walking in the park",
    cost: 0,
    minutes: 25,
    energy: -8,
    discovery: 15,
    tag: "planner"
  }
];

let character = "student";
let trip = null;
let timer = null;
let secondsLeft = 5;
let paused = false;
let eventResolved = false;

function get(id) {
  return document.getElementById(id);
}

function formatTime(minutes) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  const remainingMinutes = String(minutes % 60).padStart(2, "0");

  return hours + ":" + remainingMinutes;
}

function returnLabel() {
  if (character === "business") {
    return "Go to Logan Airport";
  }

  return "Back to Hotel";
}

function returnRide() {
  if (character === "business") {
    return {
      cost: 25,
      minutes: 55,
      energy: -5
    };
  }

  return {
    cost: 10,
    minutes: 25,
    energy: -4
  };
}

function applyChange(change) {
  trip.budget -= change.cost;
  trip.time += change.minutes;

  trip.energy = Math.max(
    0,
    Math.min(100, trip.energy + change.energy)
  );

  trip.discovery = Math.min(
    100,
    trip.discovery + (change.discovery || 0)
  );
}

function checkFailure() {
  if (trip.budget <= 0) {
    return "You ran out of budget before completing the trip.";
  }

  if (trip.energy <= 0) {
    return "You ran out of energy before completing the trip.";
  }

  if (trip.time > travelers[character].deadline) {
    return "You missed your arrival deadline.";
  }

  return "";
}

function addChoice(label, cost, action) {
  const button = document.createElement("button");
  const name = document.createElement("span");
  const price = document.createElement("span");

  button.className = "choice";
  name.textContent = label;
  price.textContent = "$" + cost;

  button.append(name, price);
  button.addEventListener("click", action);

  get("choices").append(button);
}

get("characters").addEventListener("click", function(event) {
  const button = event.target.closest("[data-character]");

  if (!button) {
    return;
  }

  character = button.dataset.character;

  document.querySelectorAll("[data-character]").forEach(function(item) {
    const selected = item.dataset.character === character;

    item.classList.toggle("selected", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
});

get("start").addEventListener("click", function() {
  const person = travelers[character];

  trip = {
    budget: person.budget,
    time: person.time,
    energy: 80,
    discovery: 35,
    finalStage: false,
    explored: false,
    finished: false,
    log: [],
    route: ["Boston Common"],
    tags: {
      curious: 0,
      comfort: 0,
      planner: 0
    }
  };
  get("welcome").hidden = true;
  get("recap").hidden = true;
  get("game").hidden = false;
  get("traveler-label").textContent = person.name;
  get("last-change").textContent = "";
  renderScene();
});

function updateResources() {
  const sealed = trip.finalStage;
  get("budget").textContent = sealed ? "SEALED" : "$" + trip.budget;
  get("clock").textContent = formatTime(trip.time);
  get("energy").setAttribute("aria-valuenow", trip.energy);
  get("energy").setAttribute(
    "aria-valuetext",
    trip.energy + " out of 100"
  );

  get("energy").querySelectorAll("i").forEach(function(bar, index) {
    const empty = index >= Math.ceil(trip.energy / 20);
    bar.classList.toggle("empty", empty);
  });

  get("discovery").classList.toggle("sealed", sealed);
  get("discovery").style.setProperty(
    "--percent",
    trip.discovery + "%"
  );

  get("discovery-value").textContent = sealed
    ? "?"
    : trip.discovery + "%";

  if (sealed) {
    get("discovery").removeAttribute("aria-valuenow");
    get("discovery").setAttribute(
      "aria-valuetext",
      "Hidden until arrival"
    );
  } else {
    get("discovery").setAttribute("aria-valuenow", trip.discovery);
    get("discovery").removeAttribute("aria-valuetext");
  }

  const progress = sealed ? 85 : 25;

  get("journey-fill").style.width = progress + "%";
  get("journey-person").style.left = progress + "%";
  get("journey-track").setAttribute("aria-valuenow", progress);
  get("sealed-note").hidden = !sealed;
  get("photo-time").textContent = formatTime(trip.time);
}

function renderScene() {
  updateResources();
  get("choices").replaceChildren();

  if (!trip.finalStage) {
    get("place-name").textContent = "Boston Common";
    get("scene-location").textContent = "BOSTON COMMON";
    get("scene-title").textContent = "A break in the park";
    get("scene-text").textContent =
      "You reach Boston Common. Take a break or keep exploring?";

    openingChoices.forEach(function(choice) {
      addChoice(choice.label, choice.cost, function() {
        if (trip.finalStage || get("emergency").open) {
          return;
        }
        applyChange(choice);
        trip.tags[choice.tag]++;
        trip.log.push(choice.label + " · $" + choice.cost);
        updateResources();
        openEmergency();
      });
    });
  } else {
    get("place-name").textContent = "Copley Square";
    get("scene-location").textContent = "COPLEY SQUARE";
    get("scene-title").textContent = "Ready to head back?";

    if (character === "business") {
      get("scene-text").textContent =
        "You can take a final walk or leave for Logan Airport.";
    } else {
      get("scene-text").textContent =
        "You can take a final walk or return to your hotel.";
    }

    if (!trip.explored) {
      addChoice("Explore the next street", 0, function() {
        if (trip.explored) {
          return;
        }
        trip.explored = true;
        applyChange({
          cost: 0,
          minutes: 25,
          energy: -8,
          discovery: 18
        });

        trip.tags.curious++;
        trip.log.push("Explored the next street · $0");
        get("last-change").