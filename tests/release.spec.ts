import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const data = JSON.parse(readFileSync("app/chapters.json", "utf8"));
const cues: number[][] = JSON.parse(readFileSync("app/cues.json", "utf8"));
test("All 45 tracks decode and speech fits the 60 measured cue windows", async ({
  page,
}) => {
  await page.goto("/");
  const failures = await page.evaluate(async (tables) => {
    const ac = new AudioContext(),
      errors: string[] = [];
    for (const [i, times] of tables.entries()) {
      for (const suffix of ["", "-0", "-1"]) {
        const name = i + suffix;
        const buf = await ac.decodeAudioData(
          await (await fetch("/audio/" + name + ".mp3")).arrayBuffer(),
        );
        const samples = buf.getChannelData(0);
        if (!suffix && Math.abs(buf.duration - times[4]) > 0.12)
          errors.push(name + " length");
        const windows = suffix ? [0, buf.duration] : times;
        for (let j = 1; j < windows.length; j++) {
          let peak = 0,
            power = 0,
            n = 0,
            tail = 0;
          const end = Math.floor(windows[j] * buf.sampleRate);
          for (
            let x = Math.floor(windows[j - 1] * buf.sampleRate);
            x < end;
            x++
          ) {
            const v = Math.abs(samples[x]);
            peak = Math.max(peak, v);
            power += v * v;
            n++;
            if (x > end - 0.07 * buf.sampleRate) tail = Math.max(tail, v);
          }
          if (peak < 0.03 || power / n < 0.00001 || (!suffix && tail > 0.02))
            errors.push(name + " segment " + j);
        }
      }
    }
    await ac.close();
    return errors;
  }, cues);
  expect(failures).toEqual([]);
});
test("All answers and model sentences are internally consistent", () => {
  expect(data).toHaveLength(15);
  data.forEach((c: any, i: number) => {
    expect(c.lines.map((l: string[]) => l[0])).toContain(
      c.tiles.join(i >= 12 ? "" : " "),
    );
    expect(c.questions).toHaveLength(3);
    for (const q of c.questions) {
      expect(new Set(q.options).size).toBe(3);
      expect(q.options).toContain(q.answer);
    }
  });
});
test("Kana, recovery, keyboard and review persistence", async ({ page: p }) => {
  await p.addInitScript(() => {
    if (!sessionStorage.getItem("seed")) {
      sessionStorage.setItem("seed", "yes");
      localStorage.setItem(
        "atlas.reader.v1",
        JSON.stringify({
          edition: 0,
          place: { 0: 99 },
          pages: {},
          reviews: { oops: 0 },
          saved: ["99-9", "12-0"],
        }),
      );
    }
  });
  await p.goto("/#lesson/12/3");
  await p.getByText("Type instead").click();
  await p.getByRole("textbox").fill("このほんをください。");
  await p.keyboard.press("Enter");
  await expect(p.locator(".feedback")).toContainText("Correct");
  await p.getByRole("button", { name: /My words/ }).click();
  await expect(p.locator(".saved")).toHaveCount(1);
  await p.getByText("Review saved").click();
  await p.getByText("Reveal answer").click();
  await p.getByText("Practise again").click();
  await p.reload();
  await expect(p.getByText(/Review 1 due/)).toBeVisible();
});
test("Missing audio offers transcript and retry", async ({ page: p }) => {
  await p.route("**/*.mp3", (r) => r.abort());
  await p.goto("/#lesson/3/1");
  await p.getByRole("button", { name: "Play dialogue" }).click();
  await expect(p.locator("main").getByRole("alert")).toContainText(
    "Audio unavailable",
  );
  await expect(p.locator(".line")).toHaveCount(4);
});
test("Metadata and empty vocabulary", async ({ page: p }) => {
  await p.goto("/#words/0");
  await expect(p.getByText(/Use “Save word”/)).toBeVisible();
  for (const url of ["/favicon.svg", "/atlas-social.png"])
    expect((await p.request.get(url)).ok()).toBeTruthy();
  await expect(p.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /atlas-social.png/,
  );
});
