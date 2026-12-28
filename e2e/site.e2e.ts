import { expect, test } from "@playwright/test";

test("accueil : titre, langue et générateur", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Kreate/);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByLabel("Adresse du site à analyser")).toBeVisible();
});

test("mega-menu au clavier", async ({ page }) => {
  await page.goto("/");
  const trigger = page.locator('button[aria-controls="mega-panel"]');
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const tabs = page.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("changement de langue vers l'anglais", async ({ page }) => {
  await page.goto("/formats");
  await page.locator('button[aria-controls="lang-menu"]').first().click();
  await page.locator('#lang-menu a[hreflang="en"]').click();
  await expect(page).toHaveURL(/\/en\/formats$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("page inconnue : 404", async ({ request }) => {
  const res = await request.get("/nope");
  expect(res.status()).toBe(404);
});

test("galerie et comparaison", async ({ page }) => {
  await page.goto("/galerie");
  await expect(page.locator("article.gal-row")).toHaveCount(6);
  const second = page.getByLabel("Second site");
  await second.selectOption({ label: "gov.uk" });
  await expect(page.locator("#comparer table thead th").nth(2)).toHaveText("gov.uk");
});

test("analyse en mode local, historique et export PNG", async ({ page }) => {
  await page.route("**/api/extract", (r) => r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "quota", fallback: "local" }) }));
  await page.route("**/api/render?**", (r) =>
    r.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html><head><base href="${new URL(r.request().url()).searchParams.get("url")}"><style>
        button:hover{background:#0847c0}
        body{margin:0;font:16px/1.5 Georgia,serif;color:#1d2433;background:#fafaf7}
        h1{font:700 48px/1.1 Georgia,serif;letter-spacing:-1px} h2{font:600 28px/1.2 Georgia,serif}
        a{color:#0b5fff} button{background:#0b5fff;color:#fff;border:0;border-radius:8px;padding:12px 20px}
        .card{background:#fff;border:1px solid #e3e3dc;border-radius:12px;padding:24px;margin:16px}
      </style></head><body><header><nav><a href="#">Accueil</a> <a href="/prix">Prix</a></nav></header>
      <main><h1>Fixture de test</h1><p>Un paragraphe de texte courant pour la mesure.</p><button>Commencer</button>
      <section class="card"><h2>Carte</h2><p>Contenu de carte.</p><a href="#">Lien</a></section></main>
      <footer><p>Pied de page</p></footer></body></html>`,
    }),
  );
  await page.goto("/");
  await page.getByLabel("Adresse du site à analyser").fill("https://fixture.example/");
  await page.getByRole("button", { name: "Générer le DESIGN.md" }).click();
  await expect(page.locator("#result-title")).toHaveText("fixture.example", { timeout: 45_000 });
  await expect(page.locator("#resultat")).toContainText("/ · /prix");
  await expect(page.locator("#resultat li", { hasText: "button-primary" }).first()).toContainText("vu 2 fois · hover");

  await page.getByRole("button", { name: "Garder sur cet appareil" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kz-history") ?? "[]").length)).toBe(1);

  const download = page.waitForEvent("download");
  await page.locator("#resultat").getByRole("button", { name: "Palette en PNG" }).click();
  expect((await download).suggestedFilename()).toBe("palette-fixture.example.png");

  await expect(page.getByRole("img", { name: /^Schéma des jetons.*primary → button-primary/ })).toBeVisible();
  const diagram = page.waitForEvent("download");
  await page.locator("#resultat").getByRole("button", { name: "Schéma en PNG" }).click();
  expect((await diagram).suggestedFilename()).toBe("diagram-fixture.example.png");

  await page.getByRole("tab", { name: "Profil diagram-design" }).click();
  await expect(page.locator("#file-panel code")).toContainText("slug: fixture-example");
  const profile = page.waitForEvent("download");
  await page.locator("#file-panel").getByRole("button", { name: "Télécharger" }).click();
  expect((await profile).suggestedFilename()).toBe("fixture-example.md");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Vos dernières analyses" })).toBeVisible();
  await page.getByRole("button", { name: "Effacer l'historique" }).click();
  await expect(page.getByRole("heading", { name: "Vos dernières analyses" })).toHaveCount(0);
});
