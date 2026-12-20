Site.register("github-card", () => {
  document.querySelectorAll("[data-github-card]").forEach((card) => {
    hideBrokenAvatar(card);
    updateGithubCard(card);
  });
});

function hideBrokenAvatar(card) {
  const avatar = card.querySelector("[data-github-avatar]");
  if (!avatar) return;
  if (avatar.complete && avatar.naturalWidth === 0) avatar.remove();
  avatar.addEventListener("error", () => avatar.remove());
}

async function updateGithubCard(card) {
  const user = card.dataset.githubUser;
  const status = card.querySelector("[data-github-status]");
  if (!user || card.dataset.githubLive === "false" || !("fetch" in window)) return;

  try {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`, {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) throw new Error(`GitHub antwortet mit ${response.status}`);
    const data = await response.json();

    card.querySelectorAll("[data-github-field]").forEach((element) => {
      const value = data[element.dataset.githubField];
      if (value === null || value === undefined || value === "") return;
      element.textContent = typeof value === "number" ? value.toLocaleString("de-DE") : value;
    });

    if (status) {
      const today = new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
      status.textContent = `Zahlen live von GitHub, Stand ${today}.`;
    }
  } catch (error) {
    console.info("GitHub-Profil nicht live geladen:", error.message);
  }
}
