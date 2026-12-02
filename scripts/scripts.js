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

  if (sealed) {
    get("budget").textContent = "SEALED";
  } else {
    get("budget").textContent = "$" + trip.budget;
  }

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

  if (sealed) {
    get("discovery-value").textContent = "?";
    get("discovery").removeAttribute("aria-valuenow");

    get("discovery").setAttribute(
      "aria-valuetext",
      "Hidden until arrival"
    );
  } else {
    get("discovery-value").textContent = trip.discovery + "%";
    get("discovery").setAttribute("aria-valuenow", trip.discovery);
    get("discovery").removeAttribute("aria-valuetext");
  }

  let progress = 25;

  if (sealed) {
    progress = 85;
  }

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

        get("last-change").textContent =
          "You took a short walk near Copley Square.";

        const reason = checkFailure();

        if (reason) {
          finishTrip(false, reason);
        } else {
          renderScene();
        }
      });
    }

    addChoice(returnLabel(), returnRide().cost, openReturnDialog);
  }
}

function openEmergency() {
  eventResolved = false;
  secondsLeft = 5;
  paused = false;

  get("pause-timer").textContent = "Pause timer";

  updateTimer();
  get("emergency").showModal();

  timer = window.setInterval(function() {
    if (paused) {
      return;
    }

    secondsLeft--;
    updateTimer();

    if (secondsLeft <= 0) {
      resolveEvent("timeout");
    }
  }, 1000);
}

function updateTimer() {
  get("countdown").textContent = "00:0" + secondsLeft;
  get("timer-fill").style.width = (secondsLeft / 5) * 100 + "%";
}

get("pause-timer").addEventListener("click", function() {
  paused = !paused;

  if (paused) {
    get("pause-timer").textContent = "Resume timer";
  } else {
    get("pause-timer").textContent = "Pause timer";
  }
});

get("emergency").addEventListener("cancel", function(event) {
  event.preventDefault();
});

get("event-choices").addEventListener("click", function(event) {
  const button = event.target.closest("[data-event]");

  if (button) {
    resolveEvent(button.dataset.event);
  }
});

function resolveEvent(answer) {
  if (eventResolved) {
    return;
  }

  eventResolved = true;
  window.clearInterval(timer);

  const outcomes = {
    protect: {
      cost: 0,
      minutes: 5,
      energy: -2,
      discovery: 3,
      note: "You protected the remaining snacks.",
      tag: "planner"
    },

    photo: {
      cost: 0,
      minutes: 5,
      energy: -3,
      discovery: 8,
      note: "You took a photo of the squirrel.",
      tag: "curious"
    },

    buy: {
      cost: 8,
      minutes: 10,
      energy: 12,
      discovery: 2,
      note: "You bought another snack.",
      tag: "comfort"
    },

    timeout: {
      cost: 0,
      minutes: 10,
      energy: -10,
      discovery: 0,
      note: "Time ran out. You lost the snack and some energy.",
      tag: "planner"
    }
  };

  const outcome = outcomes[answer];

  applyChange(outcome);
  trip.log.push(outcome.note);
  trip.tags[outcome.tag]++;

  get("emergency").close();

  trip.finalStage = true;
  trip.route.push("Copley Square");

  applyChange({
    cost: 0,
    minutes: 20,
    energy: -5,
    discovery: 0
  });

  get("last-change").textContent = outcome.note;

  const reason = checkFailure();

  if (reason) {
    finishTrip(false, reason);
  } else {
    renderScene();
  }
}

function openReturnDialog() {
  const ride = returnRide();

  get("return-title").textContent = returnLabel() + "?";

  get("return-description").textContent =
    "Return transport: $" + ride.cost +
    " · " + ride.minutes + " minutes.";

  get("confirm-return").textContent = returnLabel();
  get("return-dialog").showModal();
}

get("cancel-return").addEventListener("click", function() {
  get("return-dialog").close();
});

get("confirm-return").addEventListener("click", function() {
  if (trip.finished) {
    return;
  }

  get("return-dialog").close();

  const ride = returnRide();

  applyChange(ride);

  trip.route.push(travelers[character].destination);
  trip.log.push(returnLabel() + " · $" + ride.cost);

  let reason = checkFailure();

  if (!reason && trip.discovery < 60) {
    reason = "You arrived safely, but Discovery did not reach 60%.";
  }

  if (reason) {
    finishTrip(false, reason);
  } else {
    finishTrip(
      true,
      "You arrived on time with enough Discovery, budget, and energy."
    );
  }
});

function finishTrip(success, reason) {
  trip.finished = true;
  window.clearInterval(timer);

  get("game").hidden = true;
  get("recap").hidden = false;

  if (success) {
    get("result-badge").textContent = "✓ TRIP SUCCESSFUL";

    if (character === "business") {
      get("recap-title").textContent = "You reached the airport.";
    } else {
      get("recap-title").textContent =
        "You made it back to the hotel.";
    }
  } else {
    get("result-badge").textContent = "× TRIP FAILED";
    get("recap-title").textContent =
      "Your trip was not completed.";
  }

  get("result-badge").classList.toggle("failure", !success);
  get("recap-reason").textContent = reason;
  get("recap-stats").replaceChildren();

  const stats = [
    ["ENERGY", trip.energy + "/100"],
    ["BUDGET", "$" + trip.budget],
    ["TIME", formatTime(trip.time)],
    ["DISCOVERY", trip.discovery + "%"]
  ];

  stats.forEach(function(stat) {
    const box = document.createElement("div");
    const label = document.createElement("small");
    const value = document.createElement("strong");

    label.textContent = stat[0];
    value.textContent = stat[1];

    box.append(label, value);
    get("recap-stats").append(box);
  });

  get("recap-route").textContent = trip.route.join(" → ");
  get("recap-log").replaceChildren();

  trip.log.forEach(function(entry) {
    const item = document.createElement("li");

    item.textContent = entry;
    get("recap-log").append(item);
  });

  let style = "curious";

  if (trip.tags.comfort > trip.tags[style]) {
    style = "comfort";
  }

  if (trip.tags.planner > trip.tags[style]) {
    style = "planner";
  }

  const personalities = {
    curious: [
      "Curious explorer",
      "You chose discovery and new places."
    ],

    comfort: [
      "Comfort traveler",
      "You made time for food and rest."
    ],

    planner: [
      "Practical traveler",
      "You favored practical decisions."
    ]
  };

  get("personality-title").textContent = personalities[style][0];
  get("personality-text").textContent = personalities[style][1];
}

get("replay").addEventListener("click", function() {
  get("recap").hidden = true;
  get("welcome").hidden = false;

  get("traveler-label").textContent = "CHOOSE YOUR TRAVELER";
});

get("open-how-to").addEventListener("click", function() {
  get("how-to-dialog").showModal();
});

get("open-about").addEventListener("click", function() {
  get("about-dialog").showModal();
});

