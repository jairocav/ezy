/** Public pages recognize a signed-in visitor through the existing Site API. */
export async function connectCrmVisit() {
  try {
    const response = await fetch("/site-api/me");
    if (!response.ok) return;
    const { viewer, abilities } = await response.json();
    if (abilities?.viewCrm)
      document
        .querySelectorAll<HTMLElement>("[data-crm-link]")
        .forEach((a) => (a.hidden = false));
    if (viewer?.state !== "member" || viewer.preview || !viewer.profileId)
      return;
    const key = `crm-visit:${viewer.profileId}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    const saved = await fetch("/site-api/crm/member-visit", { method: "POST" });
    if (saved.ok) {
      try {
        sessionStorage.setItem(key, "1");
      } catch {}
    }
  } catch {
    /* The marketing pages remain usable when the API is unavailable. */
  }
}
