const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const message = document.getElementById("message");
const songList = document.getElementById("songList");
const player = document.getElementById("player");
const audio = document.getElementById("audio");
const nowTitle = document.getElementById("nowTitle");
const nowArtist = document.getElementById("nowArtist");

let songs = [];
let currentFile = null;

function setMessage(text, type) {
  message.textContent = text;
  message.className = "message" + (type ? " " + type : "");
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function isValidSong(song) {
  return (
    song &&
    typeof song.title === "string" &&
    typeof song.artist === "string" &&
    typeof song.file === "string" &&
    song.file !== "" &&
    !song.file.includes("/") &&
    !song.file.includes("..")
  );
}

function songHref(song) {
  return "assets/songs/" + encodeURIComponent(song.file);
}

function onPlayError() {
  setMessage("This song could not be played.", "error");
}

function updateButtons() {
  songList.querySelectorAll(".song-card").forEach((card) => {
    const isCurrent = card.dataset.file === currentFile;
    const isPlaying = isCurrent && !audio.paused;
    card.classList.toggle("playing", isCurrent);
    card.querySelector(".play-btn").textContent = isPlaying ? "❚❚ PAUSE" : "▶ PLAY";
  });
}

function togglePlay(song) {
  if (currentFile === song.file) {
    if (audio.paused) {
      audio.play().catch(onPlayError);
    } else {
      audio.pause();
    }
    return;
  }

  currentFile = song.file;
  audio.src = songHref(song);
  nowTitle.textContent = song.title;
  nowArtist.textContent = song.artist;
  player.hidden = false;
  audio.play().catch(onPlayError);
  updateButtons();
}

function createCard(song) {
  const card = el("article", "song-card");
  card.dataset.file = song.file;

  const info = el("div", "song-info");
  info.appendChild(el("h3", null, song.title));
  info.appendChild(el("p", "artist", song.artist));

  const license = el(
    "p",
    "license",
    song.license || "Shared with the artist's permission"
  );
  if (typeof song.source === "string" && song.source.startsWith("https://")) {
    license.append(" · ");
    const link = el("a", null, "Artist page");
    link.href = song.source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    license.append(link);
  }
  info.appendChild(license);

  const actions = el("div", "song-actions");

  const playBtn = el("button", "song-btn primary play-btn", "▶ PLAY");
  playBtn.type = "button";
  playBtn.addEventListener("click", () => togglePlay(song));

  const dl = el("a", "song-btn", "DOWNLOAD");
  dl.href = songHref(song);
  dl.setAttribute("download", song.file);

  actions.appendChild(playBtn);
  actions.appendChild(dl);

  card.appendChild(info);
  card.appendChild(actions);
  return card;
}

function render(list, query) {
  songList.textContent = "";

  if (songs.length === 0) {
    setMessage("No songs yet. Please check back soon.", "");
    return;
  }

  if (list.length === 0) {
    setMessage(query ? "No songs match your search." : "No songs yet.", "");
    return;
  }

  setMessage(list.length + (list.length === 1 ? " song" : " songs"), "success");
  list.forEach((song) => songList.appendChild(createCard(song)));
  updateButtons();
}

function applyFilter() {
  const query = searchInput.value.trim().toLowerCase();
  const list = query
    ? songs.filter((s) => (s.title + " " + s.artist).toLowerCase().includes(query))
    : songs;
  render(list, query);
}

async function loadSongs() {
  try {
    const res = await fetch("songs.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("load failed");
    const data = await res.json();
    songs = Array.isArray(data) ? data.filter(isValidSong) : [];
    applyFilter();
  } catch {
    setMessage("Could not load the song list. Please try again later.", "error");
  }
}

searchInput.addEventListener("input", applyFilter);

clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  applyFilter();
  searchInput.focus();
});

audio.addEventListener("play", updateButtons);
audio.addEventListener("pause", updateButtons);
audio.addEventListener("ended", updateButtons);
audio.addEventListener("error", () => {
  if (currentFile) onPlayError();
});

loadSongs();