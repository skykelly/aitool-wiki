import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  const p = await b.newPage({ viewport: { width: 1350, height: 890 } });
  p.setDefaultTimeout(4000);
  p.on("pageerror", console.error);
  const c = (s) => p.locator(s).first().click();
  await p.goto("http://127.0.0.1:3000");
  await c(".examples button");
  await c(".skip");
  await c(".pin:nth-of-type(2)");
  await c(".record");
  await p.waitForSelector(".nbOpen b");
  await c("header .new");
  await p.locator(".examples button").last().click();
  await c(".skip");
  await c(".manual");
  await c(".book .pin:nth-of-type(3)");
  await p.locator(".book .frame").click({ position: { x: 150, y: 90 } });
  await p.fill("[name=label]", "사라지는 독서 기록");
  await p.fill("[name=memo]", "다음 사람에게 흔적이 남지 않는다.");
  await c(".nbSave");
  await p.waitForSelector(".book", { state: "hidden" });
  await p.reload();
  await c(".nbOpen");
  await p.waitForSelector(".book article:nth-of-type(2)");
  await p.locator(".book select").first().selectOption("보류");
  await p.waitForFunction(
    () => document.querySelector("select").value === "보류",
  );
  await p.screenshot({ path: "notebook.png" });
  await p.locator(".tabs button").nth(2).click();
  assert.equal(await p.locator("article").count(), 1);
  await p.locator("select").selectOption("제외");
  await p.waitForSelector("article", { state: "hidden" });
  await p.locator(".tabs button").last().click();
  await p.locator("select").selectOption("관심");
  await p.waitForSelector("article", { state: "hidden" });
  await c(".tabs button");
  await p.fill(".nbSearch input", "밤의 소리");
  await c(".nbFoot button:last-child");
  assert.match(await p.locator(".accent").innerText(), /달 그림/);
  await c(".nbOpen");
  await p.fill(".nbSearch input", "독서 기록");
  await c(".nbFoot button:last-child");
  assert.match(await p.locator(".observe").innerText(), /독서 기록/);
  await p.locator(".customPoint").click();
  await p.setViewportSize({ width: 360, height: 820 });
  await c(".nbOpen");
  assert.ok(
    await p.evaluate(() => document.querySelector(".book").scrollWidth <= 360),
  );
  console.log("PASS");
} finally {
  await b.close();
}
