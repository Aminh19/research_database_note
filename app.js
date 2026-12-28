(function () {
  "use strict";

  const STORAGE_KEY = "researchDesk.sources.v1";
  const THEME_KEY = "researchDesk.theme.v1";
  const DEMO_MARKER = "researchDesk.demo.v1";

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
    activeNav: "library",
    view: "card",
    confirmAction: null
  };

  const elements = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuButton: document.getElementById("menuButton"),
    themeToggle: document.getElementById("themeToggle"),
    themeIcon: document.getElementById("themeIcon"),
    themeLabel: document.getElementById("themeLabel"),
    pageTitle: document.getElementById("pageTitle"),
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
      evidenceNotes: [],
      dateAdded: new Date().toISOString(),
      dateModified: new Date().toISOString(),
      isDemo: false
    };
  }

  function normalizeSource(source) {
    const base = createDefaultSchema();
    return {
      ...base,
      ...source,
      id: source.id || base.id,
      authors: Array.isArray(source.authors) ? source.authors : String(source.authors || "").split(";").map(v => v.trim()).filter(Boolean),
      tags: Array.isArray(source.tags) ? source.tags : String(source.tags || "").split(",").map(v => v.trim()).filter(Boolean),
      projectIds: Array.isArray(source.projectIds) ? source.projectIds : [],
      evidenceNotes: Array.isArray(source.evidenceNotes) ? source.evidenceNotes : [],
      publicationYear: Number(source.publicationYear) || null,
      rating: Number(source.rating) || 0,
      favorite: Boolean(source.favorite),
      archived: Boolean(source.archived)
    };
  }

  function getDemoSources() {
    return demoSources.map(normalizeSource);
  }

  function initializeData() {
    const saved = StorageInterface.load();
    if (saved !== null) {
      state.sources = Array.isArray(saved) ? saved.map(normalizeSource) : [];
    } else {
      state.sources = getDemoSources();
      StorageInterface.save(state.sources);
    }
  }

  function persist() {
    if (!StorageInterface.save(state.sources)) {
      showToast("Changes could not be saved in this browser.", "error");
      return false;
    }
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
          source.tags.join(" "),
          source.researchNotes,
          source.evidenceNotes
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
          <span class="source-type">${escapeHtml(source.documentType || "Unspecified")}${duplicate ? '<span class="duplicate-marker" title="Potential duplicate">Potential duplicate</span>' : ""}</span>
          <div class="card-actions">
            <button class="card-action favorite${source.favorite ? " active" : ""}" type="button" data-action="favorite" aria-label="${source.favorite ? "Remove from favorites" : "Add to favorites"}" title="Favorite">${source.favorite ? "★" : "☆"}</button>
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
                  <strong>${escapeHtml(source.title)}${isPotentialDuplicate(source) ? ' <span class="duplicate-marker">Potential duplicate</span>' : ""}</strong>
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
    const sources = getFilteredSources();
    elements.resultsCount.textContent = `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;

    const titles = { library: "My Sources", favorites: "Favorites", archive: "Archived" };
    elements.pageTitle.textContent = titles[state.activeNav];
    document.querySelectorAll("[data-nav]").forEach(button => {
      button.classList.toggle("active", button.dataset.nav === state.activeNav);
    });
    document.querySelectorAll("[data-view]").forEach(button => {
      button.classList.toggle("active", button.dataset.view === state.view);
    });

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
    document.getElementById("evidenceNotes").value = Array.isArray(source.evidenceNotes) ? source.evidenceNotes.join("\n") : source.evidenceNotes;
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
      evidenceNotes: document.getElementById("evidenceNotes").value.split("\n").map(value => value.trim()).filter(Boolean)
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

    elements.searchInput.addEventListener("input", render);
    [elements.typeFilter, elements.statusFilter, elements.importanceFilter, elements.tagFilter, elements.sortSelect].forEach(control => {
      control.addEventListener("change", render);
    });
    elements.clearFilters.addEventListener("click", clearFilters);
    elements.demoDataButton.addEventListener("click", removeDemoData);

    document.querySelectorAll("[data-nav]").forEach(button => {
      button.addEventListener("click", () => {
        state.activeNav = button.dataset.nav;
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
