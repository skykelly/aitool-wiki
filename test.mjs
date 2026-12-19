import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--disable-gpu"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.error(e));
  await p.goto("http://127.0.0.1:3000");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "home.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "phone.png" });
  await p.setViewportSize({ width: 1330, height: 820 });
  await p.getByText("직원 없는 가전 매장").click();
  await p.locator(".skip").click();
  await p.locator(".words button").first().click({ timeout: 140000 });
  await p.locator('.pin').nth(1).click()
assert.match(await p.locator('.accent').innerText(),/달 그림/)
await p.locator('.observe button:first-of-type').click()
assert.match(await p.locator('textarea').inputValue(),/밤의 소리/)
await p.screenshot({ path: "conversation.png" });
await p.getByText('위치 조정').click()
await p.locator('.frame').click({position:{x:80,y:60}})
const point=await p.locator('.pin').nth(1).getAttribute('style')
await p.reload()
await p.getByText('대화 기록').click()
await p.locator('aside>button').first().click()
assert.equal(await p.locator('.pin').nth(1).getAttribute('style'),point)
  console.log(await p.locator(".paper").innerText());
  await p.locator(".revise").click();
  await p.locator(".editor input").first().fill("귀 기울임");
  await p.locator(".editor .new").click();
  assert.equal(await p.locator(".words button").count(), 3);
  assert.match(await p.locator(".words").innerText(), /귀 기울임/);
  await p.locator(".version").first().click();
  assert.match(await p.locator(".prose").innerText(), /냉장고/);
  await p.locator("header .new").click();
  await p
    .locator("textarea")
    .fill("직원이 없는 가전 매장에서도 개인적인 상담을 받고 싶어요.");
  await p.locator(".submit").click();
  assert.match(await p.locator(".assistant").innerText(), /손님/);
  if (!process.env.SHORT) {
    await p
      .locator("textarea")
      .fill("오후에 소음에 민감한 손님이 냉장고 두 대의 소리를 비교하는 순간.");
    await p.locator(".submit").click();
    await p.locator(".version").first().waitFor({ timeout: 140000 });
    await p.locator(".words button").nth(1).click();
    assert.equal(await p.locator(".accent").count(), 1);
    console.log(await p.locator(".paper").innerText());
    await p.screenshot({ path: "generated.png" });
    await p
      .locator("textarea")
      .fill("밤에 혼자 온 손님이 세탁기를 직접 작동해 보는 순간으로 바꿔줘.");
    await p.locator(".submit").click();
    await p.locator(".version").nth(1).waitFor({ timeout: 140000 });
    console.log(await p.locator(".paper").innerText());
    await p.screenshot({ path: "revised.png" });
    await p.reload();
    await p.getByText("대화 기록").click();
    await p.locator("aside>button").first().click();
    assert.equal(await p.locator(".version").count(), 2);
  }
} finally {
  await browser.close();
}
