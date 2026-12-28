(function () {
  "use strict";

  const STORAGE_KEY = "researchDesk.sources.v1";
  const PROJECTS_KEY = "researchDesk.projects.v1";
  const DATA_VERSION_KEY = "researchDesk.schemaVersion";
  const BACKUP_KEY = "researchDesk.backup.pre-v2";
  const DATA_VERSION = 2;
  const THEME_KEY = "researchDesk.theme.v1";

  const StorageInterface = {
    load() {
      try {
        const value = localStorage.getItem(STORAGE_KEY);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        console.error("Could not read local source data.", error);
        return null;
      }
    },
    save(sources) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sources));
        return true;
      } catch (error) {
        console.error("Could not save local source data.", error);
        return false;
      }
    },
    loadProjects() {
      try {
        const value = localStorage.getItem(PROJECTS_KEY);
        return value ? JSON.parse(value) : [];
      } catch (error) {
        console.error("Could not read local project data.", error);
        return [];
      }
    },
    saveProjects(projects) {
      try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
        return true;
      } catch (error) {
        console.error("Could not save local project data.", error);
        return false;
      }
    },
    backup(rawSources, rawProjects) {
      if (localStorage.getItem(BACKUP_KEY)) return true;
      try {
        localStorage.setItem(BACKUP_KEY, JSON.stringify({
          createdAt: new Date().toISOString(),
          sourceData: rawSources,
          projectData: rawProjects,
          schemaVersion: localStorage.getItem(DATA_VERSION_KEY)
        }));
        return true;
      } catch (error) {
        console.error("Could not create the pre-migration backup.", error);
        return false;
      }
    },
    async sync() {
      // Future Google Sheets adapter: implement this interface without changing UI code.
      throw new Error("Remote synchronization is not available in Phase 1.");
    }
  };

  const demoSources = [
    {
      id: "demo-1",
      title: "Responsible AI for Environmental Decision-Making",
      authors: ["Chen, Mei", "Patel, Arjun"],
      publicationYear: 2024,
      documentType: "Journal Article",
      publicationVenue: "Journal of Environmental Informatics",
      doi: "10.1234/jei.2024.018",
      url: "https://example.org/responsible-ai",
      abstract: "A framework for evaluating transparency and accountability in environmental AI systems.",
      tags: ["artificial intelligence", "environment", "governance"],
      readingStatus: "Reading",
      rating: 5,
      importance: "Critical",
      favorite: true,
      archived: false,
      projectIds: [],
      researchNotes: "Useful framework for comparing models used in climate policy.",
      evidenceNotes: "",
      dateAdded: "2026-10-12T09:30:00.000Z",
      dateModified: "2026-10-12T09:30:00.000Z",
      isDemo: true
    },
    {
      id: "demo-2",
      title: "Mixed Methods in Social Research",
      authors: ["Ramirez, Sofia"],
      publicationYear: 2021,
      documentType: "Book",
      publicationVenue: "Academic Press",
      doi: "",
      url: "",
      abstract: "A practical overview of integrating qualitative and quantitative approaches.",
      tags: ["methodology", "mixed methods"],
      readingStatus: "Read",
      rating: 4,
      importance: "High",
      favorite: false,
      archived: false,
      projectIds: [],
      researchNotes: "Good chapter on explanatory sequential designs.",
      evidenceNotes: "",
      dateAdded: "2026-09-22T14:10:00.000Z",
      dateModified: "2026-11-03T11:20:00.000Z",
      isDemo: true
    },
    {
      id: "demo-3",
      title: "Urban Heat Islands and Public Health",
      authors: ["Okafor, Daniel", "Miller, Elise"],
      publicationYear: 2023,
      documentType: "Conference Paper",
      publicationVenue: "International Conference on Urban Systems",
      doi: "10.5555/icus.2023.42",
      url: "",
      abstract: "An analysis of heat exposure disparities across dense urban neighborhoods.",
      tags: ["urban studies", "public health", "climate"],
      readingStatus: "To Read",
      rating: 3,
      importance: "High",
      favorite: true,
      archived: false,
      projectIds: [],
      researchNotes: "",
      evidenceNotes: "",
      dateAdded: "2026-11-05T08:45:00.000Z",
      dateModified: "2026-11-05T08:45:00.000Z",
      isDemo: true
    }
  ];

  const state = {
    sources: [],
    projects: [],
    activeNav: "library",
    activeProjectId: null,
    view: "card",
    confirmAction: null,
    selectedSourceIds: new Set(),
    assignSourceIds: [],
    detailSourceId: null,
    storageError: ""
  };

  const elements = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuButton: document.getElementById("menuButton"),
    themeToggle: document.getElementById("themeToggle"),
    themeIcon: document.getElementById("themeIcon"),
    themeLabel: document.getElementById("themeLabel"),
    pageTitle: document.getElementById("pageTitle"),
    dashboardPage: document.getElementById("dashboardPage"),
    libraryPage: document.getElementById("libraryPage"),
    projectsPage: document.getElementById("projectsPage"),
    evidencePage: document.getElementById("evidencePage"),
    dashboardContainer: document.getElementById("dashboardContainer"),
    projectsContainer: document.getElementById("projectsContainer"),
    evidenceContainer: document.getElementById("evidenceContainer"),
    evidenceCount: document.getElementById("evidenceCount"),
    bulkToolbar: document.getElementById("bulkToolbar"),
    selectedCount: document.getElementById("selectedCount"),
    searchInput: document.getElementById("searchInput"),
    typeFilter: document.getElementById("typeFilter"),
    statusFilter: document.getElementById("statusFilter"),
    importanceFilter: document.getElementById("importanceFilter"),
    tagFilter: document.getElementById("tagFilter"),
    sortSelect: document.getElementById("sortSelect"),
    clearFilters: document.getElementById("clearFilters"),
    demoDataButton: document.getElementById("demoDataButton"),
    resultsCount: document.getElementById("resultsCount"),
    sourceContainer: document.getElementById("sourceContainer"),
    addSourceButton: document.getElementById("addSourceButton"),
    sourceDialog: document.getElementById("sourceDialog"),
    detailDialog: document.getElementById("detailDialog"),
    detailContainer: document.getElementById("detailContainer"),
    projectDialog: document.getElementById("projectDialog"),
    projectForm: document.getElementById("projectForm"),
    evidenceDialog: document.getElementById("evidenceDialog"),
    evidenceForm: document.getElementById("evidenceForm"),
    assignDialog: document.getElementById("assignDialog"),
    assignForm: document.getElementById("assignForm"),
    assignHelp: document.getElementById("assignHelp"),
    sourceProjectChoices: document.getElementById("sourceProjectChoices"),
    assignProjectChoices: document.getElementById("assignProjectChoices"),
    evidenceProjectFilter: document.getElementById("evidenceProjectFilter"),
    evidenceSourceFilter: document.getElementById("evidenceSourceFilter"),
    evidenceTypeFilter: document.getElementById("evidenceTypeFilter"),
    evidenceTagFilter: document.getElementById("evidenceTagFilter"),
    evidenceSourceField: document.getElementById("evidenceSourceField"),
    evidenceSourceChoice: document.getElementById("evidenceSourceChoice"),
    projectContext: document.getElementById("projectContext"),
    sourceForm: document.getElementById("sourceForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    closeDialogButton: document.getElementById("closeDialogButton"),
    cancelDialogButton: document.getElementById("cancelDialogButton"),
    saveSourceButton: document.getElementById("saveSourceButton"),
    duplicateWarning: document.getElementById("duplicateWarning"),
    confirmDialog: document.getElementById("confirmDialog"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    confirmCancel: document.getElementById("confirmCancel"),
    confirmAccept: document.getElementById("confirmAccept"),
    toastRegion: document.getElementById("toastRegion")
  };

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "source-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  function normalizeText(value) {
    return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function normalizeDoi(value) {
    return normalizeText(value).replace(/^https?:\/\/(?:dx\.)?doi\.org\//, "");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function safeHttpUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (_) {
      return "";
    }
  }

  function createDefaultSchema() {
    return {
      id: createId(),
      title: "",
      authors: [],
      publicationYear: null,
      documentType: "",
      publicationVenue: "",
      doi: "",
      url: "",
      abstract: "",
      tags: [],
      readingStatus: "To Read",
      rating: 0,
      importance: "Medium",
      favorite: false,
      archived: false,
      projectIds: [],
      researchNotes: "",
      keyFindings: "",
      methodology: "",
      limitations: "",
      personalNotes: "",
      manualReference: "",
      evidenceNotes: [],
      dateAdded: new Date().toISOString(),
      dateModified: new Date().toISOString(),
      isDemo: false
    };
  }

  function normalizeSource(source) {
    const base = createDefaultSchema();
    const rawEvidence = Array.isArray(source.evidenceNotes)
      ? source.evidenceNotes
      : String(source.evidenceNotes || "").split("\n").map(value => value.trim()).filter(Boolean);
    const evidenceNotes = rawEvidence.map(note => {
      if (typeof note === "string") {
        const now = source.dateAdded || new Date().toISOString();
        return {
          id: createId(),
          evidenceType: "Key Finding",
          content: note,
          location: "",
          supportedArgument: "",
          interpretation: "",
          tags: [],
          dateAdded: now,
          dateModified: now
        };
      }
      return {
        id: note.id || createId(),
        evidenceType: note.evidenceType || note.type || "Key Finding",
        content: String(note.content || ""),
        location: String(note.location || ""),
        supportedArgument: String(note.supportedArgument || ""),
        interpretation: String(note.interpretation || ""),
        tags: Array.isArray(note.tags) ? note.tags : [],
        dateAdded: note.dateAdded || new Date().toISOString(),
        dateModified: note.dateModified || note.dateAdded || new Date().toISOString()
      };
    });
    return {
      ...base,
      ...source,
      id: source.id || base.id,
      authors: Array.isArray(source.authors) ? source.authors : String(source.authors || "").split(";").map(v => v.trim()).filter(Boolean),
      tags: Array.isArray(source.tags) ? source.tags : String(source.tags || "").split(",").map(v => v.trim()).filter(Boolean),
      projectIds: Array.isArray(source.projectIds) ? source.projectIds : [],
      evidenceNotes,
      keyFindings: String(source.keyFindings || ""),
      methodology: String(source.methodology || ""),
      limitations: String(source.limitations || ""),
      personalNotes: String(source.personalNotes || source.researchNotes || ""),
      researchNotes: String(source.researchNotes || source.personalNotes || ""),
      manualReference: String(source.manualReference || ""),
      publicationYear: Number(source.publicationYear) || null,
      rating: Number(source.rating) || 0,
      favorite: Boolean(source.favorite),
      archived: Boolean(source.archived)
    };
  }

  function normalizeProject(project) {
    const now = new Date().toISOString();
    return {
      id: project.id || createId(),
      name: String(project.name || ""),
      courseName: String(project.courseName || ""),
      description: String(project.description || ""),
      deadline: String(project.deadline || ""),
      color: /^#[0-9a-f]{6}$/i.test(project.color || "") ? project.color : "#163C35",
      dateAdded: project.dateAdded || now,
      dateModified: project.dateModified || project.dateAdded || now,
      archived: Boolean(project.archived)
    };
  }

  function getDemoSources() {
    return demoSources.map(normalizeSource);
  }

  function initializeData() {
    const rawSources = localStorage.getItem(STORAGE_KEY);
    const rawProjects = localStorage.getItem(PROJECTS_KEY);
    const savedVersion = Number(localStorage.getItem(DATA_VERSION_KEY)) || 1;
    if (rawSources !== null && savedVersion < DATA_VERSION && !StorageInterface.backup(rawSources, rawProjects)) {
      state.storageError = "Your library could not be backed up for migration. Data was not changed.";
      return;
    }
    try {
      if (rawSources !== null) JSON.parse(rawSources);
      if (rawProjects !== null) JSON.parse(rawProjects);
    } catch (error) {
      console.error("Stored research data is invalid; it was not overwritten.", error);
      state.storageError = "Stored research data could not be read. The original browser data was left untouched.";
      return;
    }

    const saved = StorageInterface.load();
    if (saved !== null) {
      state.sources = Array.isArray(saved) ? saved.map(normalizeSource) : [];
    } else {
      state.sources = getDemoSources();
    }
    const projects = StorageInterface.loadProjects();
    state.projects = Array.isArray(projects) ? projects.map(normalizeProject) : [];

    if (savedVersion < DATA_VERSION) {
      if (!StorageInterface.save(state.sources) || !StorageInterface.saveProjects(state.projects)) {
        state.storageError = "Migration could not be saved. Your original data backup is preserved.";
        return;
      }
      localStorage.setItem(DATA_VERSION_KEY, String(DATA_VERSION));
    }
  }

  function persist() {
    if (state.storageError) return false;
    if (!StorageInterface.save(state.sources)) {
      showToast("Changes could not be saved in this browser.", "error");
      return false;
    }
    localStorage.setItem(DATA_VERSION_KEY, String(DATA_VERSION));
    return true;
  }

  function persistProjects() {
    if (state.storageError) return false;
    if (!StorageInterface.saveProjects(state.projects)) {
      showToast("Projects could not be saved in this browser.", "error");
      return false;
    }
    localStorage.setItem(DATA_VERSION_KEY, String(DATA_VERSION));
    return true;
  }

  function showToast(message, type) {
    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " error" : "");
    toast.textContent = message;
    elements.toastRegion.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3200);
  }

  function confirmAction(title, message, action) {
    elements.confirmTitle.textContent = title;
    elements.confirmMessage.textContent = message;
    state.confirmAction = action;
    elements.confirmDialog.showModal();
  }

  function closeConfirm() {
    elements.confirmDialog.close();
    state.confirmAction = null;
  }

  function findDuplicates(candidate, excludedId) {
    const candidateTitle = normalizeText(candidate.title);
    const candidateDoi = normalizeDoi(candidate.doi);
    if (!candidateTitle && !candidateDoi) return [];

    return state.sources.filter(source => {
      if (source.id === excludedId) return false;
      const sameDoi = candidateDoi && normalizeDoi(source.doi) === candidateDoi;
      const sameTitleYear = candidateTitle &&
        normalizeText(source.title) === candidateTitle &&
        Number(source.publicationYear) === Number(candidate.publicationYear);
      return sameDoi || sameTitleYear;
    });
  }

  function isPotentialDuplicate(source) {
    return findDuplicates(source, source.id).length > 0;
  }

  function allTags() {
    const tags = new Set();
    state.sources.forEach(source => source.tags.forEach(tag => {
      if (tag) tags.add(tag);
    }));
    return Array.from(tags).sort((a, b) => a.localeCompare(b));
  }

  function allTypes() {
    const types = new Set();
    state.sources.forEach(source => {
      if (source.documentType) types.add(source.documentType);
    });
    return Array.from(types).sort((a, b) => a.localeCompare(b));
  }

  function refreshFilterOptions() {
    const typeValue = elements.typeFilter.value;
    elements.typeFilter.innerHTML = '<option value="">All types</option>' +
      allTypes().map(type => '<option value="' + escapeHtml(type) + '">' + escapeHtml(type) + '</option>').join("");
    elements.typeFilter.value = allTypes().includes(typeValue) ? typeValue : "";

    const tagValue = elements.tagFilter.value;
    elements.tagFilter.innerHTML = '<option value="">All tags</option>' +
      allTags().map(tag => '<option value="' + escapeHtml(tag) + '">' + escapeHtml(tag) + '</option>').join("");
    elements.tagFilter.value = allTags().includes(tagValue) ? tagValue : "";
  }

  function getFilteredSources() {
    const query = normalizeText(elements.searchInput.value);
    const type = elements.typeFilter.value;
    const status = elements.statusFilter.value;
    const importance = elements.importanceFilter.value;
    const tag = elements.tagFilter.value;
    const [sortKey, sortDirection] = elements.sortSelect.value.split("-");
    const direction = sortDirection === "asc" ? 1 : -1;

    const sources = state.sources.filter(source => {
      if (state.activeNav === "archive" && !source.archived) return false;
      if (state.activeNav === "favorites" && (!source.favorite || source.archived)) return false;
      if (state.activeNav === "library" && source.archived) return false;
      if (state.activeProjectId && !source.projectIds.includes(state.activeProjectId)) return false;

      if (type && source.documentType !== type) return false;
      if (status && source.readingStatus !== status) return false;
      if (importance && source.importance !== importance) return false;
      if (tag && !source.tags.some(sourceTag => sourceTag === tag)) return false;

      if (query) {
        const searchable = [
          source.title,
          source.authors.join(" "),
          source.publicationVenue,
          source.doi,
          source.url,
          source.abstract,
          source.keyFindings,
          source.methodology,
          source.limitations,
          source.tags.join(" "),
          source.personalNotes,
          source.researchNotes,
          source.evidenceNotes.map(note => [note.content, note.interpretation, note.supportedArgument, note.tags.join(" ")].join(" ")).join(" "),
          source.projectIds.map(projectId => state.projects.find(project => project.id === projectId)?.name || "").join(" ")
        ].join(" ");
        if (!normalizeText(searchable).includes(query)) return false;
      }
      return true;
    });

    return sources.sort((a, b) => {
      let first;
      let second;
      if (sortKey === "title") {
        first = normalizeText(a.title);
        second = normalizeText(b.title);
        return first.localeCompare(second) * direction;
      }
      if (sortKey === "year") {
        first = Number(a.publicationYear) || 0;
        second = Number(b.publicationYear) || 0;
      } else if (sortKey === "rating") {
        first = Number(a.rating) || 0;
        second = Number(b.rating) || 0;
      } else {
        first = new Date(a.dateAdded).getTime() || 0;
        second = new Date(b.dateAdded).getTime() || 0;
      }
      return (first - second) * direction;
    });
  }

  function ratingMarkup(rating) {
    const value = Number(rating) || 0;
    if (!value) return '<span class="rating" aria-label="Unrated">—</span>';
    return '<span class="rating" aria-label="' + value + ' out of 5 stars">' +
      "★".repeat(value) + '<span style="color:var(--border)">' + "★".repeat(5 - value) + "</span></span>";
  }

  function cardMarkup(source) {
    const authors = source.authors.join("; ");
    const venue = [source.publicationVenue, source.publicationYear].filter(Boolean).join(" · ");
    const duplicate = isPotentialDuplicate(source);
    return `
      <article class="source-card${source.archived ? " archived-card" : ""}" data-id="${escapeHtml(source.id)}">
        <div class="card-top">
          <label class="select-source" aria-label="Select ${escapeHtml(source.title)}"><input type="checkbox" data-action="select" ${state.selectedSourceIds.has(source.id) ? "checked" : ""}></label>
          <span class="source-type">${escapeHtml(source.documentType || "Unspecified")}${duplicate ? '<span class="duplicate-marker" title="Potential duplicate">Potential duplicate</span>' : ""}</span>
          <div class="card-actions">
            <button class="card-action favorite${source.favorite ? " active" : ""}" type="button" data-action="favorite" aria-label="${source.favorite ? "Remove from favorites" : "Add to favorites"}" title="Favorite">${source.favorite ? "★" : "☆"}</button>
            <button class="card-action" type="button" data-action="details" aria-label="View source details" title="Details">ⓘ</button>
            <button class="card-action" type="button" data-action="edit" aria-label="Edit source" title="Edit">✎</button>
            <button class="card-action" type="button" data-action="archive" aria-label="${source.archived ? "Restore source" : "Archive source"}" title="${source.archived ? "Restore" : "Archive"}">${source.archived ? "↥" : "⌑"}</button>
            <button class="card-action" type="button" data-action="delete" aria-label="Delete source" title="Delete">×</button>
          </div>
        </div>
        <div class="card-body">
          <h2>${escapeHtml(source.title)}</h2>
          <p class="source-authors">${escapeHtml(authors)}</p>
          ${venue ? `<p class="source-venue">${escapeHtml(venue)}</p>` : ""}
          ${source.tags.length ? `<div class="tag-list">${source.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        </div>
        <div class="card-footer">
          <span class="status-badge ${escapeHtml(source.readingStatus.replace(/\s/g, "-"))}">${escapeHtml(source.readingStatus)}</span>
          ${ratingMarkup(source.rating)}
        </div>
      </article>
    `;
  }

  function tableMarkup(sources) {
    return `
      <div class="table-wrap">
        <table class="source-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Year</th>
              <th>Status</th>
              <th>Importance</th>
              <th>Rating</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            ${sources.map(source => `
              <tr data-id="${escapeHtml(source.id)}" class="${source.archived ? "archived-card" : ""}">
                <td class="table-title">
                  <label class="select-source"><input type="checkbox" data-action="select" ${state.selectedSourceIds.has(source.id) ? "checked" : ""} aria-label="Select ${escapeHtml(source.title)}"></label>
                  <strong><button class="title-link" type="button" data-action="details">${escapeHtml(source.title)}</button>${isPotentialDuplicate(source) ? ' <span class="duplicate-marker">Potential duplicate</span>' : ""}</strong>
                  <small>${escapeHtml(source.authors.join("; "))}</small>
                </td>
                <td>${escapeHtml(source.documentType)}</td>
                <td>${escapeHtml(source.publicationYear || "—")}</td>
                <td><span class="status-badge ${escapeHtml(source.readingStatus.replace(/\s/g, "-"))}">${escapeHtml(source.readingStatus)}</span></td>
                <td>${escapeHtml(source.importance)}</td>
                <td>${ratingMarkup(source.rating)}</td>
                <td>
                  <div class="table-actions">
                    <button class="card-action favorite${source.favorite ? " active" : ""}" type="button" data-action="favorite" aria-label="Toggle favorite">${source.favorite ? "★" : "☆"}</button>
                    <button class="card-action" type="button" data-action="details" aria-label="Details">ⓘ</button>
                    <button class="card-action" type="button" data-action="edit" aria-label="Edit">✎</button>
                    <button class="card-action" type="button" data-action="archive" aria-label="${source.archived ? "Restore" : "Archive"}">${source.archived ? "↥" : "⌑"}</button>
                    <button class="card-action" type="button" data-action="delete" aria-label="Delete">×</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function emptyMarkup() {
    let title = "No sources found";
    let message = "Try changing your search or filters.";
    let action = "";
    if (state.activeNav === "library" && state.sources.filter(source => !source.archived).length === 0) {
      title = "Start your research library";
      message = "Add your first academic source to begin organizing your work.";
      action = '<button class="primary-button" type="button" data-action="add-empty">Add source</button>';
    } else if (state.activeNav === "favorites") {
      title = "No favorite sources";
      message = "Mark important sources as favorites to find them here.";
    } else if (state.activeNav === "archive") {
      title = "No archived sources";
      message = "Archived sources will appear here.";
    }
    return `<div class="empty-state"><div class="empty-state-inner"><div class="empty-icon">⌕</div><h2>${title}</h2><p>${message}</p>${action}</div></div>`;
  }

  function render() {
    refreshFilterOptions();
    const titles = {
      dashboard: "Research Dashboard",
      library: state.activeProjectId ? "Project Sources" : "My Sources",
      favorites: "Favorites",
      archive: "Archived",
      projects: "Projects & Collections",
      evidence: "Evidence Bank"
    };
    elements.pageTitle.textContent = titles[state.activeNav];
    elements.dashboardPage.hidden = state.activeNav !== "dashboard";
    elements.libraryPage.hidden = !["library", "favorites", "archive"].includes(state.activeNav);
    elements.projectsPage.hidden = state.activeNav !== "projects";
    elements.evidencePage.hidden = state.activeNav !== "evidence";
    if (state.storageError && !state.errorAnnounced) {
      state.errorAnnounced = true;
      showToast(state.storageError, "error");
    }
    document.querySelectorAll("[data-nav]").forEach(button => {
      button.classList.toggle("active", button.dataset.nav === state.activeNav);
    });
    document.querySelectorAll("[data-view]").forEach(button => {
      button.classList.toggle("active", button.dataset.view === state.view);
    });

    if (state.activeNav === "dashboard") renderDashboard();
    if (state.activeNav === "projects") renderProjects();
    if (state.activeNav === "evidence") renderEvidence();
    if (!elements.libraryPage.hidden) renderLibrary();
  }

  function renderLibrary() {
    const sources = getFilteredSources();
    elements.resultsCount.textContent = `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;
    const activeProject = state.projects.find(project => project.id === state.activeProjectId);
    elements.projectContext.hidden = !activeProject;
    if (activeProject) elements.projectContext.textContent = "← " + activeProject.name;
    if (!sources.length) {
      elements.sourceContainer.className = "source-grid";
      elements.sourceContainer.innerHTML = emptyMarkup();
    } else if (state.view === "table") {
      elements.sourceContainer.className = "";
      elements.sourceContainer.innerHTML = tableMarkup(sources);
    } else {
      elements.sourceContainer.className = "source-grid";
      elements.sourceContainer.innerHTML = sources.map(cardMarkup).join("");
    }

    const hasDemo = state.sources.some(source => source.isDemo);
    elements.demoDataButton.hidden = !hasDemo;
    elements.bulkToolbar.hidden = state.selectedSourceIds.size === 0;
    elements.selectedCount.textContent = `${state.selectedSourceIds.size} selected`;
  }

  function sourceEvidence(source) {
    return source.evidenceNotes.map(note => ({ source, note }));
  }

  function allEvidence() {
    return state.sources.flatMap(sourceEvidence);
  }

  function projectSources(projectId) {
    return state.sources.filter(source => source.projectIds.includes(projectId) && !source.archived);
  }

  function progressMarkup(sources) {
    const readCount = sources.filter(source => source.readingStatus === "Read").length;
    const percent = sources.length ? Math.round((readCount / sources.length) * 100) : 0;
    return `<div class="progress-row"><div class="progress-track" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div><small>${readCount} / ${sources.length} read · ${percent}%</small></div>`;
  }

  function renderDashboard() {
    const activeSources = state.sources.filter(source => !source.archived);
    const projects = state.projects.filter(project => !project.archived);
    const upcoming = projects.filter(project => project.deadline && new Date(project.deadline + "T23:59:59") >= new Date())
      .sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5);
    const byType = new Map();
    activeSources.forEach(source => byType.set(source.documentType || "Unspecified", (byType.get(source.documentType || "Unspecified") || 0) + 1));
    const maxType = Math.max(1, ...byType.values());
    const evidenceCount = allEvidence().length;
    const recent = [...state.sources].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 5);
    const updated = [...state.sources].sort((a, b) => b.dateModified.localeCompare(a.dateModified)).slice(0, 5);
    const recentlyAddedMarkup = items => items.length
      ? `<ul class="compact-list">${items.map(source => `<li><button type="button" class="title-link" data-action="details" data-source-id="${escapeHtml(source.id)}">${escapeHtml(source.title)}</button><small>${escapeHtml(source.publicationYear || "")}</small></li>`).join("")}</ul>`
      : '<p class="muted-copy">No saved sources yet.</p>';

    elements.dashboardContainer.innerHTML = `
      ${state.storageError ? `<div class="warning-banner">${escapeHtml(state.storageError)}</div>` : ""}
      <div class="stat-grid">
        <article class="stat-card"><span>Total sources</span><strong>${state.sources.length}</strong><small>Including archived</small></article>
        <article class="stat-card"><span>Completed</span><strong>${activeSources.filter(source => source.readingStatus === "Read").length}</strong><small>Marked as read</small></article>
        <article class="stat-card"><span>Currently reading</span><strong>${activeSources.filter(source => source.readingStatus === "Reading").length}</strong><small>In progress</small></article>
        <article class="stat-card"><span>Unread</span><strong>${activeSources.filter(source => source.readingStatus === "To Read").length}</strong><small>Ready to explore</small></article>
        <article class="stat-card"><span>Active projects</span><strong>${projects.length}</strong><small>Courses and topics</small></article>
        <article class="stat-card"><span>Evidence notes</span><strong>${evidenceCount}</strong><small>Across all sources</small></article>
      </div>
      <div class="dashboard-grid">
        <section class="dashboard-panel"><h2>Reading progress by project</h2>
          ${projects.length ? projects.map(project => `<div class="project-progress"><span class="project-color-dot" style="--project-color:${escapeHtml(project.color)}"></span><strong>${escapeHtml(project.name)}</strong>${progressMarkup(projectSources(project.id))}</div>`).join("") : '<p class="muted-copy">Create a project to track reading progress.</p>'}
        </section>
        <section class="dashboard-panel"><h2>Sources by document type</h2>
          ${byType.size ? Array.from(byType.entries()).sort((a,b) => b[1]-a[1]).map(([type, count]) => `<div class="chart-row"><span>${escapeHtml(type)}</span><div class="progress-track"><span style="width:${Math.round(count / maxType * 100)}%"></span></div><strong>${count}</strong></div>`).join("") : '<p class="muted-copy">Your source distribution will appear here.</p>'}
        </section>
        <section class="dashboard-panel"><h2>Recently added</h2>${recentlyAddedMarkup(recent)}</section>
        <section class="dashboard-panel"><h2>Recently updated</h2>${recentlyAddedMarkup(updated)}</section>
        <section class="dashboard-panel"><h2>Upcoming deadlines</h2>
          ${upcoming.length ? `<ul class="compact-list">${upcoming.map(project => `<li><span class="project-color-dot" style="--project-color:${escapeHtml(project.color)}"></span><strong>${escapeHtml(project.name)}</strong><small>${escapeHtml(project.deadline)}</small></li>`).join("")}</ul>` : '<p class="muted-copy">No upcoming deadlines.</p>'}
        </section>
      </div>`;
  }

  function renderProjects() {
    const query = normalizeText(elements.searchInput.value);
    const projects = [...state.projects].filter(project => !query || normalizeText([project.name, project.courseName, project.description].join(" ")).includes(query))
      .sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name));
    elements.projectsContainer.innerHTML = projects.length ? projects.map(project => {
      const sources = projectSources(project.id);
      return `<article class="project-card${project.archived ? " project-archived" : ""}" data-project-id="${escapeHtml(project.id)}">
        <div class="project-card-top"><span class="project-color-dot large" style="--project-color:${escapeHtml(project.color)}"></span>
          <div class="project-card-actions">
            <button type="button" class="card-action" data-project-action="edit" aria-label="Edit project" title="Edit">✎</button>
            <button type="button" class="card-action" data-project-action="archive" aria-label="${project.archived ? "Restore project" : "Archive project"}" title="${project.archived ? "Restore" : "Archive"}">${project.archived ? "↥" : "⌑"}</button>
            <button type="button" class="card-action" data-project-action="delete" aria-label="Delete project" title="Delete">×</button>
          </div>
        </div>
        <button type="button" class="project-open" data-project-action="browse"><h2>${escapeHtml(project.name)}</h2></button>
        ${project.courseName ? `<p class="source-venue">${escapeHtml(project.courseName)}</p>` : ""}
        <p class="project-description">${escapeHtml(project.description || "No description added.")}</p>
        ${project.deadline ? `<p class="deadline">Deadline · ${escapeHtml(project.deadline)}</p>` : ""}
        ${progressMarkup(sources)}
        <div class="project-card-footer"><span>${sources.length} ${sources.length === 1 ? "source" : "sources"}</span><button type="button" class="text-button" data-project-action="browse">Browse sources →</button></div>
      </article>`;
    }).join("") : '<div class="empty-state"><div class="empty-state-inner"><div class="empty-icon">▤</div><h2>No projects yet</h2><p>Create a course, assignment, or research topic to organize your sources.</p><button class="primary-button" type="button" data-project-action="add">Create project</button></div></div>';
  }

  function refreshEvidenceFilters() {
    const optionMarkup = (items, label) => `<option value="">All ${label}</option>` + items.map(item => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`).join("");
    const projectValue = elements.evidenceProjectFilter.value;
    elements.evidenceProjectFilter.innerHTML = optionMarkup(state.projects.map(project => ({value: project.id, label: project.name})), "projects");
    elements.evidenceProjectFilter.value = projectValue;
    const sourceValue = elements.evidenceSourceFilter.value;
    elements.evidenceSourceFilter.innerHTML = optionMarkup(state.sources.map(source => ({value: source.id, label: source.title})), "sources");
    elements.evidenceSourceFilter.value = sourceValue;
    const types = [...new Set(allEvidence().map(entry => entry.note.evidenceType))].sort();
    const typeValue = elements.evidenceTypeFilter.value;
    elements.evidenceTypeFilter.innerHTML = optionMarkup(types.map(type => ({value: type, label: type})), "types");
    elements.evidenceTypeFilter.value = typeValue;
    const tags = [...new Set(allEvidence().flatMap(entry => entry.note.tags))].sort();
    const tagValue = elements.evidenceTagFilter.value;
    elements.evidenceTagFilter.innerHTML = optionMarkup(tags.map(tag => ({value: tag, label: tag})), "tags");
    elements.evidenceTagFilter.value = tagValue;
  }

  function evidenceMarkup(entry) {
    const {source, note} = entry;
    const isQuote = note.evidenceType === "Direct Quote";
    const originalUrl = safeHttpUrl(source.url);
    return `<article class="evidence-card" data-evidence-id="${escapeHtml(note.id)}" data-source-id="${escapeHtml(source.id)}">
      <div class="evidence-card-top"><span class="evidence-type">${escapeHtml(note.evidenceType)}</span>
        <div class="card-actions">
          <button type="button" class="card-action" data-evidence-action="copy" aria-label="Copy evidence" title="Copy evidence">▢</button>
          <button type="button" class="card-action" data-evidence-action="copy-all" aria-label="Copy evidence and source metadata" title="Copy evidence and source">⇧</button>
          <button type="button" class="card-action" data-evidence-action="edit" aria-label="Edit evidence" title="Edit">✎</button>
          <button type="button" class="card-action" data-evidence-action="delete" aria-label="Delete evidence" title="Delete">×</button>
        </div>
      </div>
      <div class="evidence-content ${isQuote ? "quoted-evidence" : ""}"><span class="evidence-label">${isQuote ? "Original quotation" : "Source evidence"}</span><p>${escapeHtml(note.content)}</p></div>
      ${note.interpretation ? `<div class="interpretation"><span class="evidence-label">My interpretation</span><p>${escapeHtml(note.interpretation)}</p></div>` : ""}
      <dl class="evidence-meta">
        ${note.location ? `<div><dt>Location</dt><dd>${escapeHtml(note.location)}</dd></div>` : ""}
        ${note.supportedArgument ? `<div><dt>Supports</dt><dd>${escapeHtml(note.supportedArgument)}</dd></div>` : ""}
      </dl>
      ${note.tags.length ? `<div class="tag-list">${note.tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
      <footer class="evidence-source"><div><strong>${escapeHtml(source.title)}</strong><small>${escapeHtml(source.authors.join("; "))} · ${escapeHtml(source.publicationYear || "")}</small></div>
        <div class="evidence-links"><button type="button" class="text-button" data-evidence-action="source">View source</button>${originalUrl ? `<a class="text-button" href="${escapeHtml(originalUrl)}" target="_blank" rel="noopener noreferrer">Open original ↗</a>` : ""}</div>
      </footer>
    </article>`;
  }

  function renderEvidence() {
    refreshEvidenceFilters();
    const query = normalizeText(elements.searchInput.value);
    const projectId = elements.evidenceProjectFilter.value;
    const sourceId = elements.evidenceSourceFilter.value;
    const type = elements.evidenceTypeFilter.value;
    const tag = elements.evidenceTagFilter.value;
    const entries = allEvidence().filter(({source, note}) => {
      if (projectId && !source.projectIds.includes(projectId)) return false;
      if (sourceId && source.id !== sourceId) return false;
      if (type && note.evidenceType !== type) return false;
      if (tag && !note.tags.includes(tag)) return false;
      const projectNames = source.projectIds.map(id => state.projects.find(project => project.id === id)?.name || "").join(" ");
      const searchable = [source.title, source.authors.join(" "), source.abstract, source.personalNotes, source.keyFindings, source.limitations, projectNames, note.evidenceType, note.content, note.location, note.supportedArgument, note.interpretation, note.tags.join(" ")].join(" ");
      return !query || normalizeText(searchable).includes(query);
    }).sort((a, b) => b.note.dateModified.localeCompare(a.note.dateModified));
    elements.evidenceCount.querySelector("p").textContent = `${entries.length} ${entries.length === 1 ? "evidence note" : "evidence notes"}`;
    elements.evidenceContainer.innerHTML = entries.length
      ? entries.map(evidenceMarkup).join("")
      : '<div class="empty-state"><div class="empty-state-inner"><div class="empty-icon">▧</div><h2>No evidence notes found</h2><p>Add evidence from a source or adjust your search and filters.</p></div></div>';
  }

  function projectChoiceMarkup(selectedIds, prefix) {
    const activeProjects = state.projects.filter(project => !project.archived);
    if (!activeProjects.length) return '<p class="muted-copy">Create a project to assign sources.</p>';
    return activeProjects.map(project => `<label class="choice-item"><input type="checkbox" name="${prefix}" value="${escapeHtml(project.id)}" ${selectedIds.includes(project.id) ? "checked" : ""}><span class="project-color-dot" style="--project-color:${escapeHtml(project.color)}"></span><span>${escapeHtml(project.name)}</span></label>`).join("");
  }

  function projectChoicesForSource(selectedIds) {
    elements.sourceProjectChoices.innerHTML = projectChoiceMarkup(selectedIds, "sourceProject");
  }

  function openProjectDialog(projectId) {
    elements.projectForm.reset();
    const nameField = document.getElementById("projectName").closest(".field");
    nameField.classList.remove("invalid");
    nameField.querySelector(".field-error").textContent = "";
    const project = state.projects.find(item => item.id === projectId);
    document.getElementById("projectId").value = project ? project.id : "";
    document.getElementById("projectName").value = project ? project.name : "";
    document.getElementById("projectCourse").value = project ? project.courseName : "";
    document.getElementById("projectDeadline").value = project ? project.deadline : "";
    document.getElementById("projectColor").value = project ? project.color : "#163C35";
    document.getElementById("projectDescription").value = project ? project.description : "";
    document.getElementById("projectDialogTitle").textContent = project ? "Edit project" : "New project";
    elements.projectDialog.showModal();
  }

  function saveProject(event) {
    event.preventDefault();
    const name = document.getElementById("projectName").value.trim();
    if (!name) {
      document.getElementById("projectName").closest(".field").classList.add("invalid");
      document.getElementById("projectName").closest(".field").querySelector(".field-error").textContent = "Project name is required.";
      return;
    }
    const id = document.getElementById("projectId").value;
    const now = new Date().toISOString();
    const data = {
      name,
      courseName: document.getElementById("projectCourse").value.trim(),
      deadline: document.getElementById("projectDeadline").value,
      color: document.getElementById("projectColor").value,
      description: document.getElementById("projectDescription").value.trim()
    };
    if (id) {
      const project = state.projects.find(item => item.id === id);
      if (!project) return;
      Object.assign(project, data, {dateModified: now});
    } else {
      state.projects.push(normalizeProject({...data, dateAdded: now, dateModified: now}));
    }
    persistProjects();
    elements.projectDialog.close();
    render();
    showToast(id ? "Project updated." : "Project created.");
  }

  function deleteProject(projectId) {
    const project = state.projects.find(item => item.id === projectId);
    if (!project) return;
    confirmAction("Delete project?", `"${project.name}" will be removed. Its sources and evidence will remain in your library.`, () => {
      state.projects = state.projects.filter(item => item.id !== projectId);
      state.sources.forEach(source => {
        const remaining = source.projectIds.filter(id => id !== projectId);
        if (remaining.length !== source.projectIds.length) source.dateModified = new Date().toISOString();
        source.projectIds = remaining;
      });
      persist();
      persistProjects();
      render();
      showToast("Project deleted; sources were kept.");
    });
  }

  function openAssignment(sourceIds) {
    if (!state.projects.some(project => !project.archived)) {
      showToast("Create a project before assigning sources.", "error");
      return;
    }
    state.assignSourceIds = sourceIds;
    const first = state.sources.find(source => source.id === sourceIds[0]);
    const selected = first && sourceIds.length === 1 ? first.projectIds : [];
    elements.assignHelp.textContent = sourceIds.length === 1
      ? `Choose projects for “${first.title}”.`
      : `Choose projects to add these ${sourceIds.length} sources to. Existing project assignments will be kept.`;
    elements.assignProjectChoices.innerHTML = projectChoiceMarkup(selected, "assignProject");
    elements.assignDialog.showModal();
  }

  function saveAssignments(event) {
    event.preventDefault();
    const chosen = Array.from(elements.assignProjectChoices.querySelectorAll("input:checked")).map(input => input.value);
    const multi = state.assignSourceIds.length > 1;
    state.assignSourceIds.forEach(sourceId => {
      const source = state.sources.find(item => item.id === sourceId);
      if (!source) return;
      source.projectIds = multi ? [...new Set([...source.projectIds, ...chosen])] : chosen;
      source.dateModified = new Date().toISOString();
    });
    persist();
    elements.assignDialog.close();
    state.selectedSourceIds.clear();
    render();
    showToast("Project assignments saved.");
  }

  function openEvidenceDialog(sourceId, noteId) {
    elements.evidenceForm.reset();
    const contentField = document.getElementById("evidenceContent").closest(".field");
    contentField.classList.remove("invalid");
    contentField.querySelector(".field-error").textContent = "";
    const source = state.sources.find(item => item.id === sourceId);
    const note = source && noteId ? source.evidenceNotes.find(item => item.id === noteId) : null;
    const global = !sourceId;
    elements.evidenceSourceField.hidden = !global;
    elements.evidenceSourceChoice.innerHTML = state.sources.filter(item => !item.archived)
      .map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)}</option>`).join("");
    document.getElementById("evidenceId").value = note ? note.id : "";
    document.getElementById("evidenceSourceId").value = source ? source.id : "";
    if (global && state.sources.length) document.getElementById("evidenceSourceId").value = elements.evidenceSourceChoice.value;
    document.getElementById("evidenceType").value = note ? note.evidenceType : "Key Finding";
    document.getElementById("evidenceContent").value = note ? note.content : "";
    document.getElementById("evidenceLocation").value = note ? note.location : "";
    document.getElementById("evidenceArgument").value = note ? note.supportedArgument : "";
    document.getElementById("evidenceInterpretation").value = note ? note.interpretation : "";
    document.getElementById("evidenceTags").value = note ? note.tags.join(", ") : "";
    document.getElementById("evidenceDialogTitle").textContent = note ? "Edit evidence" : "Add evidence";
    elements.evidenceDialog.showModal();
  }

  function saveEvidence(event) {
    event.preventDefault();
    const content = document.getElementById("evidenceContent").value.trim();
    const field = document.getElementById("evidenceContent").closest(".field");
    const error = field.querySelector(".field-error");
    field.classList.toggle("invalid", !content);
    error.textContent = content ? "" : "Evidence content is required.";
    if (!content) return;
    const sourceId = elements.evidenceSourceField.hidden
      ? document.getElementById("evidenceSourceId").value
      : elements.evidenceSourceChoice.value;
    const source = state.sources.find(item => item.id === sourceId);
    if (!source) {
      showToast("Choose a source before saving evidence.", "error");
      return;
    }
    const id = document.getElementById("evidenceId").value;
    const existing = id ? source.evidenceNotes.find(note => note.id === id) : null;
    const now = new Date().toISOString();
    const note = {
      id: existing ? existing.id : createId(),
      evidenceType: document.getElementById("evidenceType").value,
      content,
      location: document.getElementById("evidenceLocation").value.trim(),
      supportedArgument: document.getElementById("evidenceArgument").value.trim(),
      interpretation: document.getElementById("evidenceInterpretation").value.trim(),
      tags: document.getElementById("evidenceTags").value.split(",").map(value => value.trim()).filter(Boolean),
      dateAdded: existing ? existing.dateAdded : now,
      dateModified: now
    };
    if (existing) Object.assign(existing, note);
    else source.evidenceNotes.push(note);
    source.dateModified = now;
    persist();
    elements.evidenceDialog.close();
    render();
    if (elements.detailDialog.open) openSourceDetails(source.id);
    showToast(existing ? "Evidence updated." : "Evidence added.");
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        area.remove();
        if (!copied) throw new Error("Clipboard access was denied.");
      }
      showToast("Copied to clipboard.");
    } catch (error) {
      console.error("Could not copy to clipboard.", error);
      showToast("Clipboard access failed. Select and copy the text manually.", "error");
    }
  }

  function sourceMetadata(source) {
    return [
      `Title: ${source.title}`,
      `Authors: ${source.authors.join("; ")}`,
      `Year: ${source.publicationYear || ""}`,
      `Type: ${source.documentType}`,
      `Publication: ${source.publicationVenue}`,
      `DOI: ${source.doi}`,
      `URL: ${source.url}`,
      source.manualReference ? `Manually entered reference: ${source.manualReference}` : ""
    ].filter(Boolean).join("\n");
  }

  function openSourceDetails(sourceId) {
    const source = state.sources.find(item => item.id === sourceId);
    if (!source) return;
    state.detailSourceId = source.id;
    const projects = state.projects.filter(project => source.projectIds.includes(project.id));
    const originalUrl = safeHttpUrl(source.url);
    elements.detailContainer.innerHTML = `<div class="dialog-header"><div><p class="eyebrow">${escapeHtml(source.documentType)} · ${escapeHtml(source.publicationYear || "")}</p><h2>${escapeHtml(source.title)}</h2><p class="source-authors">${escapeHtml(source.authors.join("; "))}</p></div><button class="icon-button" type="button" data-detail-action="close" aria-label="Close">×</button></div>
      <div class="detail-body">
        <div class="detail-actions">
          ${originalUrl ? `<a class="secondary-button" href="${escapeHtml(originalUrl)}" target="_blank" rel="noopener noreferrer">Open Original Source ↗</a>` : ""}
          <button class="secondary-button" type="button" data-detail-action="copy">Copy Source Metadata</button>
          <button class="secondary-button" type="button" data-detail-action="evidence">＋ Add Evidence</button>
          <button class="secondary-button" type="button" data-detail-action="assign">Assign to Project</button>
          <button class="primary-button" type="button" data-detail-action="read">${source.readingStatus === "Read" ? "✓ Read" : "Mark as Read"}</button>
          <button class="text-button" type="button" data-detail-action="edit">Edit source</button>
        </div>
        <div class="detail-section"><h3>Abstract</h3><p>${escapeHtml(source.abstract || "No abstract saved.")}</p></div>
        <div class="detail-columns">
          <section class="detail-section"><h3>Key findings</h3><p>${escapeHtml(source.keyFindings || "No key findings saved.")}</p></section>
          <section class="detail-section"><h3>Research methodology</h3><p>${escapeHtml(source.methodology || "No methodology saved.")}</p></section>
          <section class="detail-section"><h3>Limitations</h3><p>${escapeHtml(source.limitations || "No limitations saved.")}</p></section>
          <section class="detail-section"><h3>Personal notes</h3><p>${escapeHtml(source.personalNotes || "No personal notes saved.")}</p></section>
        </div>
        <section class="detail-section"><h3>Projects</h3><div class="tag-list">${projects.length ? projects.map(project => `<span class="tag">${escapeHtml(project.name)}</span>`).join("") : '<span class="muted-copy">Not assigned to a project.</span>'}</div></section>
        <section class="detail-section"><div class="section-toolbar"><h3>Evidence notes (${source.evidenceNotes.length})</h3><button class="text-button" type="button" data-detail-action="evidence">＋ Add evidence</button></div>
          ${source.evidenceNotes.length ? source.evidenceNotes.map(note => `<div class="detail-evidence"><strong>${escapeHtml(note.evidenceType)}</strong><p>${escapeHtml(note.content)}</p>${note.interpretation ? `<small>My interpretation: ${escapeHtml(note.interpretation)}</small>` : ""}<div class="table-actions"><button class="text-button" type="button" data-detail-evidence="edit" data-note-id="${escapeHtml(note.id)}">Edit</button><button class="text-button" type="button" data-detail-evidence="delete" data-note-id="${escapeHtml(note.id)}">Delete</button></div></div>`).join("") : '<p class="muted-copy">No evidence notes saved.</p>'}
        </section>
        ${source.manualReference ? `<section class="detail-section"><h3>Manually entered reference</h3><p>${escapeHtml(source.manualReference)}</p></section>` : ""}
        <p class="detail-original">${originalUrl ? `Original URL: <a href="${escapeHtml(originalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(originalUrl)}</a>` : "No valid original URL saved."}</p>
      </div>`;
    if (!elements.detailDialog.open) elements.detailDialog.showModal();
  }

  function handleDetailClick(event) {
    const evidenceAction = event.target.closest("[data-detail-evidence]");
    if (evidenceAction) {
      const noteId = evidenceAction.dataset.noteId;
      const source = state.sources.find(item => item.id === state.detailSourceId);
      if (evidenceAction.dataset.detailEvidence === "edit") openEvidenceDialog(source.id, noteId);
      if (evidenceAction.dataset.detailEvidence === "delete") deleteEvidence(source.id, noteId);
      return;
    }
    const button = event.target.closest("[data-detail-action]");
    if (!button) return;
    const source = state.sources.find(item => item.id === state.detailSourceId);
    if (!source) return;
    const action = button.dataset.detailAction;
    if (action === "close") elements.detailDialog.close();
    if (action === "copy") copyText(sourceMetadata(source));
    if (action === "evidence") openEvidenceDialog(source.id);
    if (action === "assign") openAssignment([source.id]);
    if (action === "edit") {
      elements.detailDialog.close();
      openEditDialog(source.id);
    }
    if (action === "read" && source.readingStatus !== "Read") {
      source.readingStatus = "Read";
      source.dateModified = new Date().toISOString();
      persist();
      render();
      openSourceDetails(source.id);
      showToast("Marked as read.");
    }
  }

  function deleteEvidence(sourceId, noteId) {
    const source = state.sources.find(item => item.id === sourceId);
    const note = source && source.evidenceNotes.find(item => item.id === noteId);
    if (!source || !note) return;
    confirmAction("Delete evidence note?", "This note will be removed from the source and Evidence Bank.", () => {
      source.evidenceNotes = source.evidenceNotes.filter(item => item.id !== noteId);
      source.dateModified = new Date().toISOString();
      persist();
      render();
      if (elements.detailDialog.open) openSourceDetails(sourceId);
      showToast("Evidence note deleted.");
    });
  }

  function handleProjectClick(event) {
    const button = event.target.closest("[data-project-action]");
    if (!button) return;
    const action = button.dataset.projectAction;
    if (action === "add") return openProjectDialog();
    const card = button.closest("[data-project-id]");
    const project = card && state.projects.find(item => item.id === card.dataset.projectId);
    if (!project) return;
    if (action === "edit") openProjectDialog(project.id);
    if (action === "browse") {
      state.activeProjectId = project.id;
      state.activeNav = "library";
      render();
    }
    if (action === "delete") deleteProject(project.id);
    if (action === "archive") {
      const archived = !project.archived;
      confirmAction(archived ? "Archive project?" : "Restore project?", `"${project.name}" will ${archived ? "be archived" : "return to active projects"}. Its sources will remain available.`, () => {
        project.archived = archived;
        project.dateModified = new Date().toISOString();
        persistProjects();
        render();
        showToast(archived ? "Project archived." : "Project restored.");
      });
    }
  }

  function handleEvidenceClick(event) {
    const button = event.target.closest("[data-evidence-action]");
    if (!button) return;
    const card = button.closest("[data-evidence-id]");
    const source = state.sources.find(item => item.id === card.dataset.sourceId);
    const note = source && source.evidenceNotes.find(item => item.id === card.dataset.evidenceId);
    if (!source || !note) return;
    const action = button.dataset.evidenceAction;
    if (action === "edit") openEvidenceDialog(source.id, note.id);
    if (action === "delete") deleteEvidence(source.id, note.id);
    if (action === "source") openSourceDetails(source.id);
    if (action === "copy") copyText(note.content);
    if (action === "copy-all") copyText(`${note.evidenceType}\n${note.content}${note.location ? `\nLocation: ${note.location}` : ""}${note.supportedArgument ? `\nSupports: ${note.supportedArgument}` : ""}${note.interpretation ? `\nPersonal interpretation: ${note.interpretation}` : ""}\n\n${sourceMetadata(source)}`);
  }

  function clearFormValidation() {
    elements.sourceForm.querySelectorAll(".field").forEach(field => {
      field.classList.remove("invalid");
      const error = field.querySelector(".field-error");
      if (error) error.textContent = "";
    });
  }

  function setFieldError(id, message) {
    const field = document.getElementById(id).closest(".field");
    field.classList.add("invalid");
    const error = field.querySelector(".field-error");
    if (error) error.textContent = message;
  }

  function openAddDialog() {
    elements.sourceForm.reset();
    document.getElementById("sourceId").value = "";
    document.getElementById("readingStatus").value = "To Read";
    document.getElementById("importance").value = "Medium";
    document.getElementById("rating").value = "0";
    elements.dialogTitle.textContent = "Add source";
    elements.saveSourceButton.textContent = "Save source";
    elements.duplicateWarning.hidden = true;
    projectChoicesForSource([]);
    clearFormValidation();
    elements.sourceDialog.showModal();
    document.getElementById("title").focus();
  }

  function openEditDialog(sourceId) {
    const source = state.sources.find(item => item.id === sourceId);
    if (!source) return;
    document.getElementById("sourceId").value = source.id;
    document.getElementById("title").value = source.title;
    document.getElementById("authors").value = source.authors.join("; ");
    document.getElementById("publicationYear").value = source.publicationYear || "";
    document.getElementById("documentType").value = source.documentType;
    document.getElementById("publicationVenue").value = source.publicationVenue;
    document.getElementById("doi").value = source.doi;
    document.getElementById("url").value = source.url;
    document.getElementById("readingStatus").value = source.readingStatus;
    document.getElementById("importance").value = source.importance;
    document.getElementById("rating").value = String(source.rating);
    document.getElementById("tags").value = source.tags.join(", ");
    document.getElementById("abstract").value = source.abstract;
    document.getElementById("researchNotes").value = source.researchNotes;
    document.getElementById("keyFindings").value = source.keyFindings;
    document.getElementById("methodology").value = source.methodology;
    document.getElementById("limitations").value = source.limitations;
    document.getElementById("manualReference").value = source.manualReference;
    projectChoicesForSource(source.projectIds);
    elements.dialogTitle.textContent = "Edit source";
    elements.saveSourceButton.textContent = "Update source";
    clearFormValidation();
    updateDuplicateWarning(source.id);
    elements.sourceDialog.showModal();
  }

  function closeSourceDialog() {
    elements.sourceDialog.close();
  }

  function readForm() {
    return {
      title: document.getElementById("title").value.trim(),
      authors: document.getElementById("authors").value.split(";").map(value => value.trim()).filter(Boolean),
      publicationYear: Number(document.getElementById("publicationYear").value),
      documentType: document.getElementById("documentType").value,
      publicationVenue: document.getElementById("publicationVenue").value.trim(),
      doi: document.getElementById("doi").value.trim(),
      url: document.getElementById("url").value.trim(),
      readingStatus: document.getElementById("readingStatus").value,
      importance: document.getElementById("importance").value,
      rating: Number(document.getElementById("rating").value),
      tags: document.getElementById("tags").value.split(",").map(value => value.trim()).filter(Boolean),
      abstract: document.getElementById("abstract").value.trim(),
      researchNotes: document.getElementById("researchNotes").value.trim(),
      personalNotes: document.getElementById("researchNotes").value.trim(),
      keyFindings: document.getElementById("keyFindings").value.trim(),
      methodology: document.getElementById("methodology").value.trim(),
      limitations: document.getElementById("limitations").value.trim(),
      manualReference: document.getElementById("manualReference").value.trim(),
      projectIds: Array.from(elements.sourceProjectChoices.querySelectorAll("input:checked")).map(input => input.value)
    };
  }

  function validateForm(formValues) {
    clearFormValidation();
    let valid = true;
    if (!formValues.title) {
      setFieldError("title", "Title is required.");
      valid = false;
    }
    if (!formValues.authors.length) {
      setFieldError("authors", "At least one author is required.");
      valid = false;
    }
    if (!formValues.publicationYear || formValues.publicationYear < 1000 || formValues.publicationYear > 2100) {
      setFieldError("publicationYear", "Enter a valid year.");
      valid = false;
    }
    if (!formValues.documentType) {
      setFieldError("documentType", "Document type is required.");
      valid = false;
    }
    if (formValues.url) {
      try {
        const parsed = new URL(formValues.url);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      } catch (_) {
        setFieldError("url", "Enter a valid HTTP or HTTPS URL.");
        valid = false;
      }
    }
    return valid;
  }

  function updateDuplicateWarning(excludedId) {
    const candidate = readForm();
    const duplicates = findDuplicates(candidate, excludedId);
    if (duplicates.length) {
      elements.duplicateWarning.hidden = false;
      elements.duplicateWarning.textContent =
        "Potential duplicate: " + duplicates.map(source => '"' + source.title + '"').join(", ") + ".";
    } else {
      elements.duplicateWarning.hidden = true;
    }
  }

  function saveSource(event) {
    event.preventDefault();
    const values = readForm();
    if (!validateForm(values)) return;

    const sourceId = document.getElementById("sourceId").value;
    const now = new Date().toISOString();
    if (sourceId) {
      const index = state.sources.findIndex(source => source.id === sourceId);
      if (index === -1) return;
      state.sources[index] = normalizeSource({
        ...state.sources[index],
        ...values,
        dateModified: now
      });
      showToast("Source updated.");
    } else {
      const source = normalizeSource({
        ...createDefaultSchema(),
        ...values,
        dateAdded: now,
        dateModified: now
      });
      state.sources.push(source);
      showToast("Source added.");
    }
    persist();
    closeSourceDialog();
    render();
  }

  function getSourceIdFromTarget(target) {
    const row = target.closest("[data-id]");
    return row ? row.dataset.id : null;
  }

  function handleContainerClick(event) {
    const addEmpty = event.target.closest("[data-action='add-empty']");
    if (addEmpty) {
      openAddDialog();
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const sourceId = getSourceIdFromTarget(actionButton);
    if (!sourceId) return;
    const source = state.sources.find(item => item.id === sourceId);
    if (!source) return;

    const action = actionButton.dataset.action;
    if (action === "select" && event.type === "change") {
      if (actionButton.checked) state.selectedSourceIds.add(sourceId);
      else state.selectedSourceIds.delete(sourceId);
      renderLibrary();
      return;
    }
    if (action === "select") return;
    if (action === "details") {
      openSourceDetails(sourceId);
      return;
    }
    if (action === "edit") openEditDialog(sourceId);
    if (action === "favorite") {
      source.favorite = !source.favorite;
      source.dateModified = new Date().toISOString();
      persist();
      render();
      showToast(source.favorite ? "Added to favorites." : "Removed from favorites.");
    }
    if (action === "archive") {
      const nextArchived = !source.archived;
      confirmAction(
        nextArchived ? "Archive source?" : "Restore source?",
        nextArchived
          ? "This source will be moved out of the active library."
          : "This source will return to the active library.",
        () => {
          source.archived = nextArchived;
          source.dateModified = new Date().toISOString();
          persist();
          render();
          showToast(nextArchived ? "Source archived." : "Source restored.");
        }
      );
    }
    if (action === "delete") {
      confirmAction("Delete source?", '"' + source.title + '" will be permanently removed.', () => {
        state.sources = state.sources.filter(item => item.id !== sourceId);
        persist();
        render();
        showToast("Source deleted.");
      });
    }
  }

  function clearFilters() {
    elements.searchInput.value = "";
    elements.typeFilter.value = "";
    elements.statusFilter.value = "";
    elements.importanceFilter.value = "";
    elements.tagFilter.value = "";
    elements.sortSelect.value = "dateAdded-desc";
    render();
  }

  function clearEvidenceFilters() {
    elements.searchInput.value = "";
    elements.evidenceProjectFilter.value = "";
    elements.evidenceSourceFilter.value = "";
    elements.evidenceTypeFilter.value = "";
    elements.evidenceTagFilter.value = "";
    renderEvidence();
  }

  function removeDemoData() {
    const demoCount = state.sources.filter(source => source.isDemo).length;
    if (!demoCount) return;
    confirmAction("Remove demonstration data?", `${demoCount} demo ${demoCount === 1 ? "source" : "sources"} will be removed. Your own sources will remain.`, () => {
      state.sources = state.sources.filter(source => !source.isDemo);
      persist();
      render();
      showToast("Demonstration data removed.");
    });
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    elements.themeIcon.textContent = theme === "dark" ? "☀" : "◐";
    elements.themeLabel.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  function initializeTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const preferred = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    applyTheme(saved || preferred);
  }

  function setupEvents() {
    elements.addSourceButton.addEventListener("click", openAddDialog);
    elements.closeDialogButton.addEventListener("click", closeSourceDialog);
    elements.cancelDialogButton.addEventListener("click", closeSourceDialog);
    elements.sourceForm.addEventListener("submit", saveSource);
    elements.sourceContainer.addEventListener("click", handleContainerClick);
    elements.sourceContainer.addEventListener("change", event => {
      if (event.target.matches("input[data-action='select']")) handleContainerClick(event);
    });
    elements.dashboardContainer.addEventListener("click", event => {
      const button = event.target.closest("[data-action='details']");
      if (button) openSourceDetails(button.dataset.sourceId);
    });
    elements.detailContainer.addEventListener("click", handleDetailClick);
    elements.projectsContainer.addEventListener("click", handleProjectClick);
    elements.evidenceContainer.addEventListener("click", handleEvidenceClick);

    elements.searchInput.addEventListener("input", render);
    [elements.typeFilter, elements.statusFilter, elements.importanceFilter, elements.tagFilter, elements.sortSelect].forEach(control => {
      control.addEventListener("change", render);
    });
    elements.clearFilters.addEventListener("click", clearFilters);
    elements.demoDataButton.addEventListener("click", removeDemoData);
    elements.projectContext.addEventListener("click", () => {
      state.activeProjectId = null;
      render();
    });
    document.getElementById("addProjectButton").addEventListener("click", () => openProjectDialog());
    document.getElementById("addEvidenceGlobal").addEventListener("click", () => {
      if (!state.sources.some(source => !source.archived)) {
        showToast("Add a source before creating evidence.", "error");
        return;
      }
      openEvidenceDialog();
    });
    document.getElementById("clearEvidenceFilters").addEventListener("click", clearEvidenceFilters);
    [elements.evidenceProjectFilter, elements.evidenceSourceFilter, elements.evidenceTypeFilter, elements.evidenceTagFilter].forEach(control => {
      control.addEventListener("change", renderEvidence);
    });
    document.getElementById("bulkAssignButton").addEventListener("click", () => openAssignment(Array.from(state.selectedSourceIds)));
    document.getElementById("clearSelectionButton").addEventListener("click", () => {
      state.selectedSourceIds.clear();
      renderLibrary();
    });

    document.getElementById("closeProjectDialog").addEventListener("click", () => elements.projectDialog.close());
    document.getElementById("cancelProjectDialog").addEventListener("click", () => elements.projectDialog.close());
    elements.projectForm.addEventListener("submit", saveProject);
    document.getElementById("closeEvidenceDialog").addEventListener("click", () => elements.evidenceDialog.close());
    document.getElementById("cancelEvidenceDialog").addEventListener("click", () => elements.evidenceDialog.close());
    elements.evidenceForm.addEventListener("submit", saveEvidence);
    elements.evidenceSourceChoice.addEventListener("change", () => {
      document.getElementById("evidenceSourceId").value = elements.evidenceSourceChoice.value;
    });
    document.getElementById("closeAssignDialog").addEventListener("click", () => elements.assignDialog.close());
    document.getElementById("cancelAssignDialog").addEventListener("click", () => elements.assignDialog.close());
    elements.assignForm.addEventListener("submit", saveAssignments);

    document.querySelectorAll("[data-nav]").forEach(button => {
      button.addEventListener("click", () => {
        state.activeNav = button.dataset.nav;
        if (state.activeNav !== "library") state.activeProjectId = null;
        render();
        closeMobileSidebar();
      });
    });
    document.querySelectorAll("[data-view]").forEach(button => {
      button.addEventListener("click", () => {
        state.view = button.dataset.view;
        render();
      });
    });

    elements.themeToggle.addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    elements.confirmCancel.addEventListener("click", closeConfirm);
    elements.confirmAccept.addEventListener("click", () => {
      const action = state.confirmAction;
      closeConfirm();
      if (typeof action === "function") action();
    });
    elements.confirmDialog.addEventListener("cancel", closeConfirm);

    elements.sourceDialog.addEventListener("cancel", event => {
      event.preventDefault();
      closeSourceDialog();
    });
    ["title", "authors", "publicationYear", "documentType", "doi"].forEach(id => {
      document.getElementById(id).addEventListener("input", () => {
        updateDuplicateWarning(document.getElementById("sourceId").value);
      });
    });

    elements.menuButton.addEventListener("click", openMobileSidebar);
    elements.sidebarBackdrop.addEventListener("click", closeMobileSidebar);
  }

  function openMobileSidebar() {
    elements.sidebar.classList.add("open");
    elements.sidebarBackdrop.hidden = false;
    elements.menuButton.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    elements.sidebar.classList.remove("open");
    elements.sidebarBackdrop.hidden = true;
    elements.menuButton.setAttribute("aria-expanded", "false");
  }

  initializeTheme();
  initializeData();
  setupEvents();
  render();
})();
