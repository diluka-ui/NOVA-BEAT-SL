const input = document.getElementById("videoUrl");
const message = document.getElementById("message");
const resultText = document.getElementById("resultText");
const resultCard = document.getElementById("result");
const pasteBtn = document.getElementById("pasteBtn");
const analyzeBtn = document.getElementById("analyzeBtn");

const PLATFORMS = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "tiktok.com": "TikTok",
  "facebook.com": "Facebook",
  "fb.watch": "Facebook",
  "instagram.com": "Instagram"
};

function setStatus(type, msg, detail) {
  message.textContent = msg;
  message.className = "message" + (type ? " " + type : "");
  resultCard.className = "result-card" + (type ? " " + type : "");
  if (detail !== undefined) {
    resultText.textContent = detail;
  }
}

function checkLink(value) {
  if (!value) {
    return { ok: false, reason: "empty" };
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "invalid" };
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    return { ok: false, reason: "invalid" };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const match = Object.entries(PLATFORMS).find(
    ([domain]) => host === domain || host.endsWith("." + domain)
  );

  if (!match) {
    return { ok: false, reason: "unsupported" };
  }

  return { ok: true, platform: match[1] };
}

pasteBtn.addEventListener("click", async () => {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (!text) {
      setStatus("error", "Clipboard is empty. Copy a link first.");
      return;
    }
    input.value = text;
    setStatus("", "Link pasted successfully.");
  } catch {
    setStatus("", "Please paste your link manually.");
  }
});

function analyze() {
  const result = checkLink(input.value.trim());

  if (result.ok) {
    setStatus(
      "success",
      "Link checked successfully.",
      result.platform +
        " link recognized. This tool only checks links for now. " +
        "Downloading is not available yet."
    );
    return;
  }

  if (result.reason === "empty") {
    setStatus("error", "Please enter a link first.", "No link to check yet.");
  } else if (result.reason === "unsupported") {
    setStatus(
      "error",
      "This website is not supported.",
      "Supported: YouTube, TikTok, Facebook and Instagram."
    );
  } else {
    setStatus(
      "error",
      "This does not look like a valid link.",
      "Links should start with https://"
    );
  }
}

analyzeBtn.addEventListener("click", analyze);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    analyze();
  }
});