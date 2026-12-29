
/* =========================================
   SKYRIM COMPANION
   Moteur principal - Version 1.0
   ========================================= */

"use strict";

const APP_VERSION = "1.0.0";
const DATA_VERSION = 2;
const STORAGE_KEY = "skyrim_companion_data";

function createLibraryRecord(options = {}) {
  const now = new Date().toISOString();

  const modules = Array.isArray(options.modules)
    ? [...new Set(options.modules)]
    : ["encyclopedia"];

  const primaryModule = modules.includes(options.primaryModule)
    ? options.primaryModule
    : modules[0];

  return {
    id: crypto.randomUUID(),

    modules,
    primaryModule,

    title: options.title || "",
    category: options.category || "",

    description: options.description || "",
    location: options.location || "",
    image: options.image || "",

    tags: Array.isArray(options.tags)
      ? options.tags
      : [],

    details: options.details || {},
    notes: options.notes || "",

    createdAt: now,
    updatedAt: now
  };
}

function getLibraryRecords(filters = {}) {
  const records = appData.shared.library.records;

  const search = String(filters.search || "")
    .trim()
    .toLowerCase();

  return records.filter(record => {
    const modules = Array.isArray(record.modules)
      ? record.modules
      : [record.module || "encyclopedia"];

    if (
      filters.module &&
      !modules.includes(filters.module)
    ) {
      return false;
    }

    if (
      filters.category &&
      record.category !== filters.category
    ) {
      return false;
    }

    if (!search) return true;

    const searchableText = [
      record.title,
      record.category,
      record.description,
      record.location,
      record.notes,
      ...(record.tags || [])
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(search);
  });
}

function renderLibraryRecords() {
  const container = document.getElementById(
    "library-record-list"
  );

  if (!container) return;

  const records = getLibraryRecords();

  container.replaceChildren();

  if (records.length === 0) {
    const emptyPanel = document.createElement("article");
    emptyPanel.className = "panel";

    const message = document.createElement("p");
    message.className = "muted";
    message.textContent =
      "Aucune fiche pour le moment. Créez votre première fiche pour enrichir votre bibliothèque.";

    emptyPanel.appendChild(message);
    container.appendChild(emptyPanel);

    return;
  }

  const moduleNames = {
    encyclopedia: "Encyclopédie",
    bestiary: "Bestiaire",
    alchemy: "Alchimie",
    atlas: "Atlas",
    equipment: "Équipement",
    quests: "Quêtes"
  };

  records.forEach(record => {
    const panel = document.createElement("article");
    panel.className = "panel library-record-card";

    const title = document.createElement("h3");
    title.textContent = record.title || "Fiche sans titre";

    const category = document.createElement("p");
    category.className = "eyebrow";
    category.textContent = record.category || "Sans catégorie";

    const description = document.createElement("p");
    description.className = "muted";
    description.textContent =
      record.description || "Aucune description renseignée.";

    const destinations = document.createElement("p");
    destinations.className = "muted";

    const modules = Array.isArray(record.modules)
      ? record.modules
      : [record.module || "encyclopedia"];

    destinations.textContent =
      "Modules : " +
      modules.map(module => moduleNames[module] || module).join(", ");

    panel.append(
      category,
      title,
      description,
      destinations
    );

    container.appendChild(panel);
  });
}

function initializeLibraryForm() {
  const openButton = document.getElementById(
    "add-library-record-button"
  );

  const formContainer = document.getElementById(
    "library-record-form-container"
  );

  const form = document.getElementById(
    "library-record-form"
  );

  const cancelButton = document.getElementById(
    "cancel-library-record-button"
  );

  const moduleCheckboxes = document.querySelectorAll(
    'input[name="library-module"]'
  );

  const primaryModuleSelect = document.getElementById(
    "library-record-primary-module"
  );

  if (
    !openButton ||
    !formContainer ||
    !form ||
    !cancelButton ||
    !primaryModuleSelect
  ) return;

  openButton.addEventListener("click", () => {
    formContainer.hidden = false;
    openButton.hidden = true;
  });

  cancelButton.addEventListener("click", () => {
    form.reset();
    primaryModuleSelect.replaceChildren();

    formContainer.hidden = true;
    openButton.hidden = false;
  });

  moduleCheckboxes.forEach(checkbox => {
    checkbox.addEventListener("change", () => {
      const selectedModules = Array.from(moduleCheckboxes)
        .filter(item => item.checked);

      const previousSelection = primaryModuleSelect.value;

      primaryModuleSelect.replaceChildren();

      selectedModules.forEach(checkbox => {
        const option = document.createElement("option");

        option.value = checkbox.value;
        option.textContent =
          checkbox.parentElement.textContent.trim();

        primaryModuleSelect.appendChild(option);
      });

      if (selectedModules.some(item => item.value === previousSelection)) {
        primaryModuleSelect.value = previousSelection;
      }
    });
  });

  form.addEventListener("submit", event => {
    event.preventDefault();

    const selectedModules = Array.from(moduleCheckboxes)
      .filter(item => item.checked)
      .map(item => item.value);

    if (selectedModules.length === 0) {
      alert("Sélectionnez au moins un module de destination.");
      return;
    }

    const title = document.getElementById(
      "library-record-title"
    ).value.trim();

    if (!title) return;

    const primaryModule = selectedModules.includes(
      primaryModuleSelect.value
    )
      ? primaryModuleSelect.value
      : selectedModules[0];

    const record = addLibraryRecord({
      title,

      category: document.getElementById(
        "library-record-category"
      ).value.trim(),

      description: document.getElementById(
        "library-record-description"
      ).value.trim(),

      location: document.getElementById(
        "library-record-location"
      ).value.trim(),

      tags: document.getElementById(
        "library-record-tags"
      ).value
        .split(",")
        .map(tag => tag.trim())
        .filter(Boolean),

      notes: document.getElementById(
        "library-record-notes"
      ).value.trim(),

      modules: selectedModules,
      primaryModule
    });

    if (!record) return;

    form.reset();
    primaryModuleSelect.replaceChildren();

    formContainer.hidden = true;
    openButton.hidden = false;

    renderLibraryRecords();

    alert("Fiche enregistrée dans votre bibliothèque.");
  });
}

function addLibraryRecord(options = {}) {
  const record = createLibraryRecord(options);

  appData.shared.library.records.push(record);

  if (!saveData()) {
    appData.shared.library.records.pop();
    return null;
  }

  return record;
}

function updateLibraryRecord(id, updates = {}) {
  const record = appData.shared.library.records.find(
    item => item.id === id
  );

  if (!record) return false;

  const previousRecord = { ...record };

  Object.assign(record, updates);

  record.id = previousRecord.id;
  record.createdAt = previousRecord.createdAt;
  record.updatedAt = new Date().toISOString();

  if (!Array.isArray(record.tags)) {
    record.tags = [];
  }

  if (
    !record.details ||
    typeof record.details !== "object" ||
    Array.isArray(record.details)
  ) {
    record.details = {};
  }

  if (!saveData()) {
    Object.assign(record, previousRecord);
    return false;
  }

  return true;
}

function deleteLibraryRecord(id) {
  const records = appData.shared.library.records;

  const index = records.findIndex(
    record => record.id === id
  );

  if (index === -1) return false;

  const deletedRecord = records.splice(index, 1)[0];

  if (!saveData()) {
    records.splice(index, 0, deletedRecord);
    return false;
  }

  return true;
}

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
    dataVersion: DATA_VERSION,
    activeCharacterId: character.id,

    characters: [character],

    shared: {
  favorites: [],
  encyclopediaNotes: [],
  library: {
    records: []
  }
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

function mergeMissingData(defaults, saved) {
  if (Array.isArray(defaults)) {
    return Array.isArray(saved) ? saved : defaults;
  }

  if (
    defaults !== null &&
    typeof defaults === "object"
  ) {
    if (
      saved === null ||
      typeof saved !== "object" ||
      Array.isArray(saved)
    ) {
      return defaults;
    }

    const result = {
      ...defaults,
      ...saved
    };

    for (const key of Object.keys(defaults)) {
      result[key] = mergeMissingData(
        defaults[key],
        saved[key]
      );
    }

    return result;
  }

  return saved === undefined || saved === null
    ? defaults
    : saved;
}
const DATA_MIGRATIONS = {
  1(data) {
    const shared =
      data.shared &&
      typeof data.shared === "object" &&
      !Array.isArray(data.shared)
        ? data.shared
        : {};

    return {
      ...data,
      shared: {
        ...shared,
        library:
          shared.library &&
          typeof shared.library === "object"
            ? shared.library
            : {
                records: []
              }
      }
    };
  }
};

function migrateData(data) {
  let currentVersion = Number.isInteger(data.dataVersion)
    ? data.dataVersion
    : 1;

  if (currentVersion > DATA_VERSION || currentVersion < 1) {
    throw new Error(
      "Version des données incompatible."
    );
  }

  let migratedData = { ...data };

  while (currentVersion < DATA_VERSION) {
    const migration = DATA_MIGRATIONS[currentVersion];

    if (typeof migration !== "function") {
      throw new Error(
        `Migration manquante pour la version ${currentVersion}.`
      );
    }

    migratedData = migration(migratedData);
    currentVersion++;
  }

  migratedData.dataVersion = DATA_VERSION;

  return migratedData;
}
function validateBackup(backup) {
  if (
    !backup ||
    !Array.isArray(backup.characters) ||
    backup.characters.length === 0
  ) {
    throw new Error("Sauvegarde invalide.");
  }

  const validCharacters = backup.characters.every(
    character =>
      character &&
      typeof character.id === "string" &&
      character.identity &&
      typeof character.identity === "object" &&
      character.skills &&
      typeof character.skills === "object"
  );

  if (!validCharacters) {
    throw new Error(
      "Les données des personnages sont incomplètes."
    );
  }

  const ids = backup.characters.map(
    character => character.id
  );

  if (new Set(ids).size !== ids.length) {
    throw new Error(
      "Identifiants de personnages en double."
    );
  }

  return true;
}
let dataLoadBlocked = false;

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === null) {
      return createInitialData();
    }

    const data = JSON.parse(saved);

    if (
      !data ||
      !Array.isArray(data.characters) ||
      data.characters.length === 0
    ) {
      throw new Error("Structure des données invalide.");
    }

    const migratedData = migrateData(data);

    const defaultData = createInitialData();

    const characters = migratedData.characters.map(
      (savedCharacter, index) => {
        const identity = savedCharacter?.identity || {};

        const defaultCharacter = createCharacter(
          identity.name || `Personnage ${index + 1}`,
          {
            race: identity.race,
            level: identity.level,
            difficulty: identity.difficulty,
            roleplay: identity.roleplay
          }
        );

        return mergeMissingData(
          defaultCharacter,
          savedCharacter
        );
      }
    );

    const restoredData = mergeMissingData(
      defaultData,
      {
        ...migratedData,
        characters
      }
    );

    if (
      !characters.some(
        character =>
          character.id === restoredData.activeCharacterId
      )
    ) {
      restoredData.activeCharacterId = characters[0].id;
    }

    restoredData.dataVersion = DATA_VERSION;

    return restoredData;

  } catch (error) {
    dataLoadBlocked = true;

    console.error(
      "Chargement des données interrompu pour protéger la sauvegarde :",
      error
    );

    alert(
      "Impossible de lire correctement les données enregistrées. Aucune sauvegarde existante ne sera écrasée. Utilisez votre fichier JSON de sauvegarde pour restaurer vos personnages."
    );

    return createInitialData();
  }
}
let appData = loadData();
function validateActiveCharacter() {
  const characters = appData.characters || [];

  if (characters.length === 0) {
    return;
  }

  const activeCharacterExists = characters.some(
    character => character.id === appData.activeCharacterId
  );

  if (!activeCharacterExists) {
    appData.activeCharacterId = characters[0].id;
  }
}

function saveData(options = {}) {
  if (dataLoadBlocked && !options.allowRecovery) {
    alert(
      "Sauvegarde bloquée pour protéger vos données. Restaurez un fichier JSON valide."
    );

    return false;
  }

  try {
    appData.version = APP_VERSION;
    appData.dataVersion = DATA_VERSION;

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(appData)
    );

    dataLoadBlocked = false;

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
 
   if (viewName === "library") {
    renderLibraryRecords();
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

/* =========================================
   NAVIGATION DE L'ENCYCLOPÉDIE
   ========================================= */

const encyclopediaCategories = {
  creatures: {
    title: "Créatures",
    description: "Découvrez les animaux, monstres, morts-vivants et dragons qui peuplent Bordéciel."
  },
  characters: {
    title: "Personnages",
    description: "Explorez les peuples, les factions et les figures importantes de Bordéciel."
  },
  weapons: {
    title: "Armes et armures",
    description: "Retrouvez les armes, les protections, les équipements et les artefacts."
  },
  alchemy: {
    title: "Alchimie",
    description: "Consultez les ingrédients, leurs propriétés et les recettes alchimiques."
  },
  locations: {
    title: "Lieux",
    description: "Partez à la découverte des villes, villages, ruines et donjons."
  },
  books: {
    title: "Livres et savoirs",
    description: "Découvrez les ouvrages, les légendes et l'histoire de Bordéciel."
  }
};

const encyclopediaSection = document.getElementById("view-encyclopedia");
const encyclopediaCategoryView = document.getElementById("encyclopedia-category-view");
const encyclopediaCategoryTitle = document.getElementById("encyclopedia-category-title");
const encyclopediaCategoryDescription = document.getElementById("encyclopedia-category-description");
const encyclopediaCategoryEntries = document.getElementById("encyclopedia-category-entries");
const encyclopediaBackButton = document.getElementById("encyclopedia-back-button");

document.querySelectorAll("[data-category]").forEach(button => {
  button.addEventListener("click", () => {
    const category = encyclopediaCategories[button.dataset.category];

    if (!category || !encyclopediaSection || !encyclopediaCategoryView) {
      return;
    }

    encyclopediaCategoryTitle.textContent = category.title;
    encyclopediaCategoryDescription.textContent = category.description;

    const emptyMessage = document.createElement("p");
    emptyMessage.className = "muted";
    emptyMessage.textContent = "Les fiches de cette catégorie seront ajoutées ici progressivement.";

    encyclopediaCategoryEntries.replaceChildren(emptyMessage);

    encyclopediaSection.classList.add("category-open");
    encyclopediaCategoryView.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

if (encyclopediaBackButton) {
  encyclopediaBackButton.addEventListener("click", () => {
    encyclopediaCategoryView.hidden = true;
    encyclopediaSection.classList.remove("category-open");

    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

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
   
   renderCharacterProfile();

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

function renderCharacterProfile() {
  const content = document.getElementById(
    "character-profile-content"
  );

  if (!content) return;

  const character = getActiveCharacter();

  if (!character) return;

  const identity = character.identity || {};
  const build = character.build || {};
  const skills = character.skills || {};

  content.replaceChildren();

  function addSection(title, rows) {
    const section = document.createElement("section");
    section.className = "profile-section";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const grid = document.createElement("div");
    grid.className = "profile-grid";

    rows.forEach(([label, value]) => {
      const item = document.createElement("div");
      item.className = "profile-stat";

      const name = document.createElement("span");
      name.textContent = label;

      const detail = document.createElement("strong");
      detail.textContent = value;

      item.append(name, detail);
      grid.appendChild(item);
    });

    section.append(heading, grid);
    content.appendChild(section);
  }

  addSection("Identité", [
    ["Nom", identity.name || "Non renseigné"],
    ["Race", identity.race || "Non renseignée"],
    ["Niveau", String(identity.level ?? "—")],
    ["Difficulté", identity.difficulty || "Non renseignée"],
    ["Pierre gardienne", identity.standingStone || "Non renseignée"],
    ["Roleplay", identity.roleplay || "Non renseigné"]
  ]);

  addSection("Spécialisation", [
    ["Archétype", build.archetype || "Non défini"],
    ["Style de jeu", build.playStyle || "Non renseigné"],
    [
      "Compétences principales",
      build.mainSkills?.join(", ") || "Non définies"
    ],
    [
      "Compétences secondaires",
      build.secondarySkills?.join(", ") || "Non définies"
    ]
  ]);

  const skillNames = [
    ["archery", "Archerie"],
    ["sneak", "Furtivité"],
    ["oneHanded", "Arme à une main"],
    ["twoHanded", "Arme à deux mains"],
    ["block", "Parade"],
    ["heavyArmor", "Armure lourde"],
    ["lightArmor", "Armure légère"],
    ["smithing", "Forgeage"],
    ["alchemy", "Alchimie"],
    ["enchanting", "Enchantement"],
    ["restoration", "Restauration"],
    ["destruction", "Destruction"],
    ["illusion", "Illusion"],
    ["conjuration", "Conjuration"],
    ["alteration", "Altération"],
    ["speech", "Éloquence"],
    ["lockpicking", "Crochetage"],
    ["pickpocket", "Pickpocket"]
  ];

  addSection(
    "Les 18 compétences",
    skillNames.map(([key, label]) => [
      label,
      String(skills[key] ?? "—") + (skills[key] !== undefined ? " / 100" : "")
    ])
  );
}

/* =========================================
   CRÉATION D'UN PERSONNAGE
   ========================================= */

function addCharacter() {
  const form = document.getElementById("character-form");

  if (!form) return;

  form.hidden = false;
  document.getElementById("character-name").focus();
}

function saveNewCharacter() {
  const name = document.getElementById("character-name").value.trim();
  const race = document.getElementById("character-race").value;
  const roleplay = document.getElementById("character-roleplay").value.trim();

  if (!name) {
    alert("Le personnage doit avoir un nom.");
    return;
  }

  const character = createCharacter(name, {
    race,
    roleplay
  });

  appData.characters.push(character);

  saveData();
  setActiveCharacter(character.id);

  document.getElementById("character-form").hidden = true;

  document.getElementById("character-name").value = "";
  document.getElementById("character-race").value = "";
  document.getElementById("character-roleplay").value = "";

  navigateTo("characters");
}

function cancelCharacterCreation() {
  document.getElementById("character-form").hidden = true;

  document.getElementById("character-name").value = "";
  document.getElementById("character-race").value = "";
  document.getElementById("character-roleplay").value = "";
}

document
  .getElementById("add-character-button")
  .addEventListener("click", addCharacter);

document
  .getElementById("save-character-button")
  .addEventListener("click", saveNewCharacter);

document
  .getElementById("cancel-character-button")
  .addEventListener("click", cancelCharacterCreation);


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

function exportCharacterData() {
  try {
    if (
      !appData ||
      !Array.isArray(appData.characters) ||
      appData.characters.length === 0
    ) {
      throw new Error("Aucun personnage à sauvegarder.");
    }

    const backup = {
      ...appData,
      version: APP_VERSION,
      dataVersion: DATA_VERSION,
      backupFormatVersion: 1,
      exportedAt: new Date().toISOString(),
      appName: "Skyrim Companion"
    };

    const json = JSON.stringify(backup, null, 2);

    const blob = new Blob([json], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "skyrim-companion-sauvegarde.json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    return true;

  } catch (error) {
    console.error("Erreur d'exportation :", error);

    alert(
      "Impossible de créer la sauvegarde. Tes données enregistrées n'ont pas été modifiées."
    );

    return false;
  }
}

 
async function importCharacterData(file) {
  if (!file) return;

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    const backupFormatVersion = Number.isInteger(
      backup?.backupFormatVersion
    )
      ? backup.backupFormatVersion
      : 1;

    if (backupFormatVersion !== 1) {
      throw new Error(
        "Format de sauvegarde incompatible."
      );
    }

    validateBackup(backup);

    const {
      backupFormatVersion: ignoredFormatVersion,
      exportedAt,
      appName,
      ...backupData
    } = backup;

    const migratedBackup = migrateData(backupData);

    const defaultData = createInitialData();

    const characters = migratedBackup.characters.map(
      (savedCharacter, index) => {
        const identity = savedCharacter.identity;

        const defaultCharacter = createCharacter(
          identity.name || `Personnage ${index + 1}`,
          {
            race: identity.race,
            level: identity.level,
            difficulty: identity.difficulty,
            roleplay: identity.roleplay
          }
        );

        return mergeMissingData(
          defaultCharacter,
          savedCharacter
        );
      }
    );

    const restoredData = mergeMissingData(
      defaultData,
      {
        ...migratedBackup,
        characters
      }
    );

    if (
      !characters.some(
        character =>
          character.id === restoredData.activeCharacterId
      )
    ) {
      restoredData.activeCharacterId = characters[0].id;
    }

    restoredData.dataVersion = DATA_VERSION;

    const confirmation = confirm(
      `Cette sauvegarde contient ${characters.length} personnage(s).\n\nElle remplacera les données actuellement présentes dans Skyrim Companion.\n\nContinuer ?`
    );

    if (!confirmation) return;

    const previousData = appData;
    appData = restoredData;

    if (!saveData({ allowRecovery: true })) {
      appData = previousData;
      return;
    }

    updateDashboard();
    renderCharacterList();

    alert(
      "Restauration réussie ! Tes personnages ont été récupérés."
    );

  } catch (error) {
    console.error("Erreur d'importation :", error);

    alert(
      "Impossible d'importer cette sauvegarde. Les données actuelles n'ont pas été remplacées."
    );
  }
}


document
  .getElementById("export-data-button")
  ?.addEventListener("click", exportCharacterData);
document
  .getElementById("import-data-button")
  ?.addEventListener("click", () => {
    document.getElementById("import-data-file")?.click();
  });

document
  .getElementById("import-data-file")
  ?.addEventListener("change", async event => {
    const file = event.target.files?.[0];

    if (!file) return;

    await importCharacterData(file);

    event.target.value = "";
  });

function initializeApp() {
  validateActiveCharacter();
  updateDashboard();
  renderCharacterList();
  initializeLibraryForm();
  renderLibraryRecords();
  saveData();

  console.log(
    "Skyrim Companion " + APP_VERSION + " initialisé."
  );
}


initializeApp();

if ("serviceWorker" in navigator) {
  const hadController = Boolean(
    navigator.serviceWorker.controller
  );

  let refreshing = false;

  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => {
      if (!hadController || refreshing) return;

      refreshing = true;
      window.location.reload();
    }
  );

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((registration) => {
        registration.update();

        console.log(
          "Skyrim Companion : vérification des mises à jour effectuée."
        );
      })
      .catch((error) => {
        console.error(
          "Erreur du service worker :",
          error
        );
      });
  });
}
