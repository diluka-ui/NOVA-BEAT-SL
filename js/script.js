const input = document.getElementById("videoUrl");
const message = document.getElementById("message");
const resultText = document.getElementById("resultText");

document.getElementById("pasteBtn").addEventListener("click", async () => {
try {
const text = await navigator.clipboard.readText();
input.value = text;
message.textContent = "Link pasted successfully.";
} catch {
message.textContent = "Please paste your link manually.";
}
});

document.getElementById("analyzeBtn").addEventListener("click", () => {
const value = input.value.trim();

if (!value) {
message.textContent = "Please enter a link first.";
return;
}

try {
const url = new URL(value);
const host = url.hostname.toLowerCase().replace(/^www./, "");

const platforms = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "tiktok.com": "TikTok",
  "facebook.com": "Facebook",
  "fb.watch": "Facebook",
  "instagram.com": "Instagram"
};

const platform = Object.entries(platforms)
  .find(([domain]) => host === domain || host.endsWith("." + domain));

if (!["https:", "http:"].includes(url.protocol) || !platform) {
  throw new Error("Unsupported link");
}

message.textContent = "Link checked successfully.";
resultText.textContent =
  platform[1] + " link recognized. Download availability requires an authorized media source.";

} catch {
message.textContent = "Please enter a valid supported social media link.";
resultText.textContent = "No supported link detected.";
}
});