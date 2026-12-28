
/* =========================================
   SKYRIM COMPANION
   Moteur principal - Version 1.0
   ========================================= */

"use strict";

const APP_VERSION = "1.0.0";
const STORAGE_KEY = "skyrim_companion_data";

/* =========================================
   STRUCTURE DES DONNÉES
   ========================================= */

function createCharacter(name, options = {}) {
  return {
    id: crypto.randomUUID(),

    identity: {
      name: name,
      race: options.race || "",
      level: options.level || 1,
      difficulty: options.difficulty || "Aucune préférence",
      standingStone: "",
      roleplay: options.roleplay || "",
      description: ""
    },

    build: {
      enabled: false,
      archetype: options.roleplay || "",
      mainSkills: [],
      secondarySkills: [],
      optionalSkills: [],
      selectedPerks: [],
      equipmentGoals: [],
      playStyle: "",
      notes: []
    },

    roadmap: {
      visible: true,
      objectives: [],
      recommendations: [],
      completedItems: []
    },

    skills: {
      archery: 0,
      sneak: 0,
      oneHanded: 0,
      twoHanded: 0,
      block: 0,
      heavyArmor: 0,
      lightArmor: 0,
      smithing: 0,
      alchemy: 0,
      enchanting: 0,
      restoration: 0,
      destruction: 0,
      illusion: 0,
      conjuration: 0,
      alteration: 0,
      speech: 0,
      lockpicking: 0,
      pickpocket: 0
    },

    equipment: {
      weapons: [],
      armor: [],
      enchantments: [],
      configurations: []
    },

    quests: {
      active: [],
      completed: [],
      toDiscover: []
    },

    exploration: {
      discovered: [],
      explored: [],
      completed: [],
      toExplore: [],
      personalMarkers: [],
      filters: {}
    },

    inventory: {
      importantItems: [],
      resources: [],
      properties: []
    },

    journal: {
      notes: [],
      goals: []
    },

    preferences: {
      dashboard: {
        objectives: true,
        recentDiscoveries: true,
        roadmap: true
      }
    },

    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/* =========================================
   PREMIER PERSONNAGE
   ========================================= */

function createInitialData() {
  const character = createCharacter("Mon personnage", {
    race: "Nordique",
    level: 45,
    difficulty: "Légendaire"
  });

  character.identity.roleplay = "Archer-assassin";

  character.build = {
    ...character.build,
    enabled: true,
    archetype: "Archer-assassin",
    mainSkills: [
      "Furtivité",
      "Archerie",
      "Forgeage",
      "Alchimie",
      "Enchantement"
    ],
    secondarySkills: [
      "Arme à une main",
      "Illusion"
    ],
    playStyle: "Furtivité, tir à l'arc et doubles dagues"
  };

  character.skills.archery = 88;
  character.skills.sneak = 100;
  character.skills.oneHanded = 46;
  character.skills.smithing = 80;
  character.skills.alchemy = 55;
  character.skills.enchanting = 63;
  character.skills.illusion = 30;

  return {
    version: APP_VERSION,

    activeCharacterId: character.id,

    characters: [character],

    shared: {
      favorites: [],
      encyclopediaNotes: []
    },

    settings: {
      theme: "nordic",
      language: "fr"
    }
  };
}

/* =========================================
   STOCKAGE LOCAL
   ========================================= */

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const data = JSON.parse(saved);

      if (
        data &&
        Array.isArray(data.characters) &&
        data.characters.length > 0
      ) {
        return data;
      }
    }
  } catch (error) {
    console.error("Erreur de lecture des données :", error);
  }

  return createInitialData();
}

let appData = loadData();

function saveData() {
  try {
    appData.version = APP_VERSION;

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(appData)
    );

    return true;
  } catch (error) {
    console.error("Erreur de sauvegarde :", error);
    alert(
      "Impossible d'enregistrer les données. Vérifiez l'espace disponible sur votre téléphone."
    );

    return false;
  }
}

/* =========================================
   PERSONNAGE ACTIF
   ========================================= */

function getActiveCharacter() {
  return appData.characters.find(
    character =>
      character.id === appData.activeCharacterId
  ) || appData.characters[0];
}

function setActiveCharacter(characterId) {
  const character = appData.characters.find(
    item => item.id === characterId
  );

  if (!character) return;

  appData.activeCharacterId = characterId;

  saveData();
  updateDashboard();
  renderCharacterList();
}

/* =========================================
   NAVIGATION
   ========================================= */

function navigateTo(viewName) {
  const views = document.querySelectorAll(".view");

  views.forEach(view => {
    view.classList.remove("active");
  });

  const destination = document.getElementById(
    "view-" + viewName
  );

  if (!destination) return;

  destination.classList.add("active");

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === viewName
    );
  });

  if (viewName === "characters") {
    renderCharacterList();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* Navigation principale */

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.view);
  });
});

/* Raccourcis du tableau de bord */

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    navigateTo(button.dataset.open);
  });
});

/* Paramètres */

document
  .getElementById("settings-button")
  .addEventListener("click", () => {
    navigateTo("settings");
  });

/* =========================================
   TABLEAU DE BORD
   ========================================= */

function updateDashboard() {
  const character = getActiveCharacter();

  if (!character) return;

  document.getElementById(
    "active-character-name"
  ).textContent = character.identity.name;

  const summary = [
    character.identity.race,
    "Niveau " + character.identity.level,
    character.identity.roleplay
  ].filter(Boolean);

  document.getElementById(
    "active-character-summary"
  ).textContent = summary.join(" • ");

  const roadmapPanel = document.querySelector(
    ".view.active .panel:nth-of-type(3)"
  );

  const roadmap = document.querySelector(
    "#view-home .panel:last-child"
  );

  if (roadmap) {
    roadmap.hidden = !character.roadmap.visible;
  }
}

/* =========================================
   LISTE DES PERSONNAGES
   ========================================= */

function renderCharacterList() {
  const container = document.getElementById(
    "character-list"
  );

  container.replaceChildren();

  appData.characters.forEach(character => {
    const item = document.createElement("article");
    item.className = "character-item";

    const title = document.createElement("h3");
    title.textContent = character.identity.name;

    const details = document.createElement("p");
    details.className = "muted";

    details.textContent = [
      character.identity.race || "Race non définie",
      "Niveau " + character.identity.level,
      character.identity.roleplay || "Sans roleplay"
    ].join(" • ");

    const active = document.createElement("p");
    active.className = "muted";

    active.textContent =
      character.id === appData.activeCharacterId
        ? "Personnage actuellement actif"
        : "Personnage secondaire";

    const selectButton = document.createElement("button");

    selectButton.className = "primary-button";

    selectButton.textContent =
      character.id === appData.activeCharacterId
        ? "Personnage actif"
        : "Sélectionner ce personnage";

    selectButton.disabled =
      character.id === appData.activeCharacterId;

    selectButton.addEventListener("click", () => {
      setActiveCharacter(character.id);
    });

    item.append(title, details, active, selectButton);
    container.appendChild(item);
  });
}

/* =========================================
   CRÉATION D'UN PERSONNAGE
   ========================================= */

function addCharacter() {
  const name = prompt(
    "Quel nom souhaites-tu donner à ton personnage ?"
  );

  if (name === null) return;

  if (!name.trim()) {
    alert("Le personnage doit avoir un nom.");
    return;
  }

  const race = prompt(
    "Quelle est sa race ? (Facultatif)"
  );

  const roleplay = prompt(
    "Quel est son roleplay ? Laisse vide si tu souhaites jouer librement."
  );

  const character = createCharacter(name.trim(), {
    race: race ? race.trim() : "",
    roleplay: roleplay ? roleplay.trim() : ""
  });

  appData.characters.push(character);

  saveData();
  setActiveCharacter(character.id);

  navigateTo("characters");
}

document
  .getElementById("add-character-button")
  .addEventListener("click", addCharacter);

/* =========================================
   RECHERCHE
   ========================================= */

document
  .getElementById("global-search")
  .addEventListener("keydown", event => {
    if (event.key !== "Enter") return;

    const query = event.target.value.trim();

    if (!query) return;

    alert(
      "La recherche encyclopédique sera activée dans une prochaine version.\n\nRecherche : " +
      query
    );
  });

/* =========================================
   INITIALISATION
   ========================================= */

function initializeApp() {
  updateDashboard();
  renderCharacterList();
  saveData();

  console.log(
    "Skyrim Companion " + APP_VERSION + " initialisé."
  );
}

initializeApp();if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => {
        console.log("Skyrim Companion : mode hors connexion activé.");
      })
      .catch((error) => {
        console.error("Erreur du service worker :", error);
      });
  });
}
