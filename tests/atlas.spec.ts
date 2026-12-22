import { test, expect, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const chapters: typeof import("../app/chapters.json") = JSON.parse(
  readFileSync("app/chapters.json", "utf8"),
);
const editions = ["English", "French", "Spanish", "German", "Japanese"].map(
  (name) => ({ name }),
);
const key = "atlas.reader.v1";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function enter(p: Page) {
  await p.goto("/");
  await p.waitForFunction((k) => !!localStorage.getItem(k), key);
  await p.evaluate(() => document.fonts.ready);
}
async function shot(p: Page, name: string) {
  await p.waitForTimeout(700);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "work/" + name + ".png" });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
}
test("Desktop and mobile spreads", async ({ page: p }) => {
  await enter(p);
  await shot(p, "desktop");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "mobile");
  await btn(p, "Open English").click();
  await shot(p, "phoneLesson");
  await p.setViewportSize({ width: 1440, height: 960 });
  await shot(p, "lesson");
  await btn(p, "Contents").click();
  await shot(p, "contents");
});
for (let e = 0; e < 5; e++) {
  test("Three chapters · " + editions[e].name, async ({ page: p }) => {
    const errors: string[] = [];
    p.on("pageerror", (error) => errors.push(error.message));
    if (e % 2) await p.setViewportSize({ width: 375, height: 812 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await enter(p);
    await p.getByRole("radio").nth(e).click();
    await btn(p, "Open " + editions[e].name).click();
    for (let id = e * 3; id < e * 3 + 3; id++) {
      const ch = chapters[id];
      await expect(p.locator("h1")).toHaveText(ch.title);
      await p.locator(".options button").nth(1).click();
      await expect(p.locator(".gloss").first()).toHaveText(ch.lines[0][1]);
      await btn(p, "Save word").first().click();
      await btn(p, "Play dialogue").click();
      await expect
        .poll(() =>
          p.locator("audio").evaluate((a: HTMLAudioElement) => a.currentTime),
        )
        .toBeGreaterThan(0.1);
      await expect(p.locator(".speaking")).toHaveCount(1);
      await btn(p, "Pause dialogue").click();
      await btn(p, "Start listening").click();
      for (let i = 0; i < 3; i++) {
        if (i === 1) {
          for (let w = 0; w < 2; w++) {
            await btn(p, "Reveal answer").click();
            await expect(p.locator(".reveal h2")).toHaveText(ch.words[w][0]);
            await btn(p, "Listen to word").click();
            await expect
              .poll(() =>
                p
                  .locator("audio")
                  .evaluate((a: HTMLAudioElement) => a.currentTime),
              )
              .toBeGreaterThan(0.02);
            await btn(p, "I knew it").click();
          }
          await p.locator("#piece1").click();
          await btn(p, "Check reply").click();
          await expect(p.locator(".feedback")).toContainText("Try again");
          await btn(p, "Undo last piece").click();
          for (let j = 0; j < ch.tiles.length; j++)
            await p.locator("#piece" + j).click();
          await btn(p, "Check reply").click();
          await btn(p, "Continue").click();
        }
        let q = ch.questions[i];
        await p
          .locator(".answer")
          .nth(q.options.findIndex((s) => s !== q.answer))
          .click();
        await expect(p.locator(".feedback")).toContainText("Try again");
        await p.locator(".answer").nth(q.options.indexOf(q.answer)).click();
        await expect(p.locator(".feedback")).toContainText("Correct");
        await btn(p, "Continue").click();
      }
      await expect(p.locator("h1")).toHaveText("Chapter complete");
      if (id % 3 < 2) await btn(p, "Next chapter").click();
    }
    await btn(p, "View contents").click();
    await expect(p.getByText("3 of 3 chapters complete")).toBeVisible();
    await p.reload();
    await expect(p.getByText("3 of 3 chapters complete")).toBeVisible();
    await p.locator("nav button").last().click();
    await expect(p.locator(".saved")).toHaveCount(3);
    expect(errors).toEqual([]);
  });
}
test("Keyboard, seek, playback rate, resume, clear", async ({ page: p }) => {
  await enter(p);
  await p.keyboard.press("Tab");
  await expect(btn(p, "ATLAS home")).toBeFocused();
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect(p.getByRole("dialog")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Tab");
  await expect(p.getByRole("radio").first()).toBeFocused();
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Enter");
  await expect(p.locator("h1")).toHaveText("Outdoor cinema");
  await expect(p.locator("h1")).toBeFocused();
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await expect(btn(p, "Pause dialogue")).toBeVisible();
  await p.getByRole("combobox").selectOption("1.25");
  await expect(p.locator("audio")).toHaveJSProperty("playbackRate", 1.25);
  await expect(p.locator('[data-line="1"]')).toHaveAttribute(
    "aria-current",
    "true",
  );
  await btn(p, "Pause dialogue").click();
  const range = p.getByRole("slider");
  await range.focus();
  await p.keyboard.press("Home");
  await expect
    .poll(() =>
      p.locator("audio").evaluate((a: HTMLAudioElement) => a.currentTime),
    )
    .toBeLessThan(0.1);
  await btn(p, "Replay line").click();
  await expect(btn(p, "Pause dialogue")).toBeVisible();
  await btn(p, "Save word").first().click();
  await btn(p, "Start listening").click();
  await p.goto("/");
  await btn(p, "Resume French").click();
  await expect(p.locator(".quiz h2")).toHaveText(
    chapters[3].questions[0].prompt,
  );
  await p.locator("nav button").last().click();
  await expect(p.locator(".saved")).toHaveCount(1);
  await btn(p, "Review saved").click();
  await btn(p, "Reveal answer").click();
  await btn(p, "I knew it").click();
  await btn(p, "Reset demo").click();
  await btn(p, "Clear all progress").click();
  await p.reload();
  await expect(btn(p, "Open English")).toBeVisible();
  expect(
    await p.evaluate((k) => JSON.parse(localStorage.getItem(k)!).saved, key),
  ).toEqual([]);
});
test("Small screens and motion preference", async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await enter(p);
  for (let width of [320, 375, 600, 768, 900, 1024, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width);
  }
  await p.setViewportSize({ width: 320, height: 720 });
  await p.getByRole("radio").nth(4).click();
  await btn(p, "Open Japanese").click();
  await expect(p.locator(".travelling")).toHaveCount(0);
  await btn(p, "Readings").click();
  await expect(p.locator(".gloss").first()).toContainText("このほん");
  await btn(p, "Contents").click();
  await p.locator(".chapter").nth(2).click();
  await expect(p.locator("h1")).toHaveText("Posting a letter");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("Waveform bounds, image crop and lesson navigation", async ({
  page: p,
}) => {
  await enter(p);
  await btn(p, "Open English").click();
  await p.waitForTimeout(720);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 850 });
    const wave = await p.locator(".soundline i").last().boundingBox();
    const time = await p.locator(".tabular-nums").boundingBox();
    expect(wave!.x + wave!.width).toBeLessThan(time!.x);
    if (width < 600) {
      const visible = await p
        .locator(".scene img")
        .evaluate((img) => getComputedStyle(img).objectPosition);
      expect(visible).toContain("84%");
    }
  }
  await p.locator(".paperWord").first().click();
  await expect(p.locator(".definition")).toHaveText("parapluie");
  await btn(p, "ATLAS home").click();
  await p.setViewportSize({ width: 1280, height: 720 });
  await shot(p, "laptop");
  await expect(btn(p, "Resume English")).toBeInViewport();
});
test("Recall position after reload and alternate typing", async ({
  page: p,
}) => {
  await enter(p);
  await btn(p, "Open English").click();
  await btn(p, "Start listening").click();
  await p.locator(".answer").filter({ hasText: "Yellow" }).click();
  await btn(p, "Continue").click();
  await btn(p, "Reveal answer").click();
  await btn(p, "Practise again").click();
  await p.reload();
  await expect(p.locator(".prompt")).toHaveText(chapters[0].words[1][2]);
  await btn(p, "Reveal answer").click();
  await btn(p, "I knew it").click();
  await btn(p, "Type instead").click();
  await p.getByRole("textbox").fill("The orange one.");
  await btn(p, "Check reply").click();
  await expect(p.locator(".feedback")).toContainText("Try again");
  await p.getByRole("textbox").fill("the yellow one please");
  await btn(p, "Check reply").click();
  await expect(p.locator(".feedback")).toContainText("Correct.");
});
