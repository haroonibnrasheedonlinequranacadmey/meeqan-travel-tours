/* Meeqan public CMS reader.
   Add data-cms-key="home.hero.title" (or another page_key) to public page elements.
   Published CMS content is read-only for visitors; edits remain in the authenticated CRM. */
(function () {
  "use strict";
  const SUPABASE_URL = "https://jrzxymykwcelpxxkbwlz.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5-EyFGXY_lQqESbHGVnUUw_EHsW56lh";
  function client() {
    if (!window.supabase || !window.supabase.createClient) return null;
    return window.meeqanPublicCmsClient ||
      (window.meeqanPublicCmsClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY));
  }
  async function load() {
    let keys = [...document.querySelectorAll("[data-cms-key]")];
    if (!keys.length) {
      const candidate = document.querySelector(".hero-copy") ||
        document.querySelector(".hotel-hero .container > p") ||
        document.querySelector(".hero-content p:not(.eyebrow)");
      if (candidate) {
        candidate.setAttribute("data-cms-key", "Hero Description");
        keys = [candidate];
      }
    }
    if (!keys.length) return;
    const db = client();
    if (!db) return;
    const file = location.pathname.split("/").pop().replace(/\.html?$/i, "") || "home";
    const pageKey = document.body?.dataset.cmsPage || (file === "index" ? "home" : file);
    const { data, error } = await db.from("website_content")
      .select("page_key,title,content,status,updated_at")
      .eq("page_key", pageKey)
      .ilike("status", "published")
      .order("updated_at", { ascending: false });
    if (error || !Array.isArray(data)) {
      document.documentElement.dataset.cmsStatus = "unavailable";
      return;
    }
    const byKey = new Map(data.map(row => [row.title, row.content || ""]));
    for (const el of keys) {
      const key = el.getAttribute("data-cms-key");
      if (!key) continue;
      const content = byKey.get(key);
      if (content == null) continue;
      el.textContent = content;
    }
    document.documentElement.dataset.cmsStatus = "loaded";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load, { once: true });
  else load();
})();
