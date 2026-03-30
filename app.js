const STORAGE_KEY = "sf6memo_v1";

const CHARACTERS = [
  ["ryu", "リュウ", "https://www.streetfighter.com/6/ja-jp/character/ryu"],
  ["luke", "ルーク", "https://www.streetfighter.com/6/ja-jp/character/luke"],
  ["jamie", "ジェイミー", "https://www.streetfighter.com/6/ja-jp/character/jamie"],
  ["chunli", "春麗", "https://www.streetfighter.com/6/ja-jp/character/chunli"],
  ["guile", "ガイル", "https://www.streetfighter.com/6/ja-jp/character/guile"],
  ["kimberly", "キンバリー", "https://www.streetfighter.com/6/ja-jp/character/kimberly"],
  ["juri", "ジュリ", "https://www.streetfighter.com/6/ja-jp/character/juri"],
  ["ken", "ケン", "https://www.streetfighter.com/6/ja-jp/character/ken"],
  ["blanka", "ブランカ", "https://www.streetfighter.com/6/ja-jp/character/blanka"],
  ["dhalsim", "ダルシム", "https://www.streetfighter.com/6/ja-jp/character/dhalsim"],
  ["ehonda", "エドモンド本田", "https://www.streetfighter.com/6/ja-jp/character/ehonda"],
  ["deejay", "ディージェイ", "https://www.streetfighter.com/6/ja-jp/character/deejay"],
  ["manon", "マノン", "https://www.streetfighter.com/6/ja-jp/character/manon"],
  ["marisa", "マリーザ", "https://www.streetfighter.com/6/ja-jp/character/marisa"],
  ["jp", "JP", "https://www.streetfighter.com/6/ja-jp/character/jp"],
  ["zangief", "ザンギエフ", "https://www.streetfighter.com/6/ja-jp/character/zangief"],
  ["lily", "リリー", "https://www.streetfighter.com/6/ja-jp/character/lily"],
  ["cammy", "キャミィ", "https://www.streetfighter.com/6/ja-jp/character/cammy"],
  ["rashid", "ラシード", "https://www.streetfighter.com/6/ja-jp/character/rashid"],
  ["aki", "A.K.I.", "https://www.streetfighter.com/6/ja-jp/character/aki"],
  ["ed", "エド", "https://www.streetfighter.com/6/ja-jp/character/ed"],
  ["gouki_akuma", "豪鬼", "https://www.streetfighter.com/6/ja-jp/character/gouki_akuma"],
  ["vega_mbison", "ベガ", "https://www.streetfighter.com/6/ja-jp/character/vega_mbison"],
  ["terry", "テリー", "https://www.streetfighter.com/6/ja-jp/character/terry"],
  ["mai", "舞", "https://www.streetfighter.com/6/ja-jp/character/mai"],
  ["elena", "エレナ", "https://www.streetfighter.com/6/ja-jp/character/elena"]
].map(([id, name, officialUrl]) => ({ id, name, officialUrl }));

const state = {
  db: loadDB(),
  selectedCharacterId: CHARACTERS[0].id,
  editingNoteId: null,
  deferredPrompt: null
};

const els = {
  characterPanel: document.querySelector("#characterPanel"),
  searchInput: document.querySelector("#searchInput"),
  tagFilterInput: document.querySelector("#tagFilterInput"),
  newNoteBtn: document.querySelector("#newNoteBtn"),
  noteList: document.querySelector("#noteList"),
  characterLink: document.querySelector("#characterLink"),
  editorPanel: document.querySelector("#editorPanel"),
  editorTitle: document.querySelector("#editorTitle"),
  noteForm: document.querySelector("#noteForm"),
  categoryInput: document.querySelector("#categoryInput"),
  titleInput: document.querySelector("#titleInput"),
  tagsInput: document.querySelector("#tagsInput"),
  bodyInput: document.querySelector("#bodyInput"),
  cancelBtn: document.querySelector("#cancelBtn"),
  deleteBtn: document.querySelector("#deleteBtn"),
  noteItemTemplate: document.querySelector("#noteItemTemplate"),
  installBtn: document.querySelector("#installBtn")
};

init();

function init() {
  syncCharacters();
  renderCharacterPanel();
  bindEvents();
  renderNotes();
  registerServiceWorker();
}

function syncCharacters() {
  const known = new Set(state.db.characters.map((c) => c.id));
  for (const character of CHARACTERS) {
    if (!known.has(character.id)) {
      state.db.characters.push(character);
    }
  }
  saveDB();
}

function renderCharacterPanel() {
  els.characterPanel.innerHTML = "";
  for (const c of state.db.characters) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "characterBtn";
    btn.dataset.characterId = c.id;
    btn.textContent = c.name;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(c.id === state.selectedCharacterId));
    if (c.id === state.selectedCharacterId) {
      btn.classList.add("active");
    }
    els.characterPanel.append(btn);
  }
  renderCharacterLink();
}

function bindEvents() {
  els.characterPanel.addEventListener("click", (event) => {
    const target = event.target.closest(".characterBtn");
    if (!target) return;
    const nextId = target.dataset.characterId;
    if (!nextId || nextId === state.selectedCharacterId) return;
    state.selectedCharacterId = nextId;
    renderCharacterPanel();
    renderNotes();
  });

  els.searchInput.addEventListener("input", renderNotes);
  els.tagFilterInput.addEventListener("input", renderNotes);

  els.newNoteBtn.addEventListener("click", () => openEditor());

  els.noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveNoteFromForm();
  });

  els.cancelBtn.addEventListener("click", closeEditor);

  els.deleteBtn.addEventListener("click", () => {
    if (!state.editingNoteId) return;
    state.db.notes = state.db.notes.filter((n) => n.id !== state.editingNoteId);
    saveDB();
    closeEditor();
    renderNotes();
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredPrompt = event;
    els.installBtn.hidden = false;
  });

  els.installBtn.addEventListener("click", async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    els.installBtn.hidden = true;
  });
}

function getVisibleNotes() {
  const q = normalize(els.searchInput.value.trim());
  const tagQ = normalize(els.tagFilterInput.value.trim());

  return state.db.notes
    .filter((note) => note.characterId === state.selectedCharacterId)
    .filter((note) => {
      if (!q) return true;
      const blob = normalize([note.title, note.body, note.category, ...note.tags].join(" "));
      return blob.includes(q);
    })
    .filter((note) => {
      if (!tagQ) return true;
      return note.tags.some((tag) => normalize(tag).includes(tagQ));
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function renderNotes() {
  const notes = getVisibleNotes();
  els.noteList.innerHTML = "";

  if (!notes.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "メモがありません。";
    els.noteList.append(empty);
    return;
  }

  for (const note of notes) {
    const fragment = els.noteItemTemplate.content.cloneNode(true);
    fragment.querySelector(".category").textContent = note.category;
    fragment.querySelector(".updatedAt").textContent = formatDate(note.updatedAt);
    fragment.querySelector(".title").textContent = note.title;
    fragment.querySelector(".body").textContent = note.body;

    const tagsEl = fragment.querySelector(".tags");
    for (const tag of note.tags) {
      const chip = document.createElement("span");
      chip.className = "tag";
      chip.textContent = tag;
      tagsEl.append(chip);
    }

    fragment.querySelector(".editBtn").addEventListener("click", () => openEditor(note.id));
    els.noteList.append(fragment);
  }
}

function renderCharacterLink() {
  const character = state.db.characters.find((c) => c.id === state.selectedCharacterId);
  if (!character) {
    els.characterLink.href = "#";
    els.characterLink.textContent = "キャラページを開く";
    return;
  }
  els.characterLink.href = character.officialUrl;
  els.characterLink.textContent = `${character.name} の公式ページ`;
}

function openEditor(noteId = null) {
  state.editingNoteId = noteId;
  els.editorPanel.hidden = false;

  if (!noteId) {
    els.editorTitle.textContent = "新規メモ";
    els.noteForm.reset();
    els.categoryInput.value = "立ち回り";
    els.deleteBtn.hidden = true;
    return;
  }

  const note = state.db.notes.find((n) => n.id === noteId);
  if (!note) return;
  els.editorTitle.textContent = "メモ編集";
  els.categoryInput.value = note.category;
  els.titleInput.value = note.title;
  els.tagsInput.value = note.tags.join(", ");
  els.bodyInput.value = note.body;
  els.deleteBtn.hidden = false;
}

function closeEditor() {
  state.editingNoteId = null;
  els.editorPanel.hidden = true;
}

function saveNoteFromForm() {
  const title = els.titleInput.value.trim();
  const body = els.bodyInput.value.trim();
  const category = els.categoryInput.value;
  const tags = parseTags(els.tagsInput.value);

  if (!title || !body) return;

  if (!state.editingNoteId) {
    state.db.notes.push({
      id: crypto.randomUUID(),
      characterId: state.selectedCharacterId,
      category,
      title,
      body,
      tags,
      updatedAt: Date.now()
    });
  } else {
    const note = state.db.notes.find((n) => n.id === state.editingNoteId);
    if (!note) return;
    note.category = category;
    note.title = title;
    note.body = body;
    note.tags = tags;
    note.updatedAt = Date.now();
  }

  saveDB();
  closeEditor();
  renderNotes();
}

function parseTags(raw) {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    )
  );
}

function formatDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function normalize(value) {
  return value.toLowerCase();
}

function loadDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      characters: CHARACTERS,
      notes: []
    };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.characters) || !Array.isArray(parsed.notes)) {
      throw new Error("invalid schema");
    }
    return parsed;
  } catch {
    return {
      characters: CHARACTERS,
      notes: []
    };
  }
}

function saveDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.db));
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
}
