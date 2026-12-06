import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3398";
const require = createRequire(join(process.cwd(), "package.json"));
const esbuild = require.resolve("esbuild", { paths: [require.resolve("tsx")] });
let bundle: string;

test.beforeAll(() => {
  const entry = `import React from'react';import{createRoot}from'react-dom/client';import{EmailCodeForm}from'./apps/control/app/login/email-code-form';createRoot(document.getElementById('form')).render(<EmailCodeForm/>);`;
  const action = `export async function authenticateEmailCode(previous,data){
const intent=data.get('intent');window.otpRequests.push({intent,token:data.get('token')});await new Promise(resolve=>setTimeout(resolve,300));
if(intent==='change')return{step:'email'};
if(intent==='verify')return{...previous,error:'De code is ongeldig, verlopen of al gebruikt. Vraag een nieuwe aan.'};
return{step:'code',email:data.get('email')||previous.email,attemptId:'own-fixture-attempt',resendAt:Date.now()+60000}}`;
  const script = `const result=await require(${JSON.stringify(esbuild)}).build({stdin:{contents:${JSON.stringify(entry)},resolveDir:process.cwd(),loader:'tsx'},nodePaths:[process.cwd()+'/apps/control/node_modules'],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',plugins:[{name:'action-transport-only',setup(build){build.onResolve({filter:/actions$/},()=>({path:'action',namespace:'fixture'}));build.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:${JSON.stringify(action)},loader:'js'}))}}]});process.stdout.write(result.outputFiles[0].text);`;
  bundle = execFileSync(process.execPath, ["-e", `(async()=>{${script}})()`], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
});

for (const width of [390, 1440]) {
  test(`actual hydrated OTP form keeps six digits, safe retry and accessible controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    const css = ["tokens/veyocast-design-tokens.css", "packages/ui/src/styles.css", "apps/control/app/globals.css", "apps/control/app/fieldflow.css", "apps/control/app/sync-source.css", "apps/control/app/sync-adapter.css", "apps/control/app/sync-auth.css"].map(path => readFileSync(path, "utf8").replace(/@import[^;]+;/g, "")).join("\n");
    await page.route(`${origin}/login`, route => route.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="nl" data-design-system="fieldflow"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>OTP login</title><style>${css}</style></head><body><main class="sync-control sync-auth auth-shell"><section class="auth-panel"><h1>Inloggen</h1><div id="form"></div></section></main><script>window.otpRequests=[];${bundle.replace(/<\/script/gi, "<\\/script")}</script></body></html>` }));
    await page.goto(`${origin}/login`);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await page.getByLabel("E-mailadres", { exact: true }).fill("fixture@example.invalid");
    const request = page.getByRole("button", { name: "Inlogcode ontvangen", exact: true });
    await request.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Code aanvragen…" })).toBeDisabled();
    const code = page.getByLabel("E-mailcode van 6 cijfers");
    await expect(code).toBeVisible();
    await expect(code).toHaveAttribute("inputmode", "numeric");
    await expect(code).toHaveAttribute("autocomplete", "one-time-code");
    await expect(code).toHaveAttribute("pattern", "[0-9]{6}");
    await expect(page.getByRole("button", { name: /Nieuwe code aanvragen/ })).toBeDisabled();
    await code.fill("12345");
    await page.getByRole("button", { name: "Inloggen met code", exact: true }).click();
    expect(await page.evaluate(() => (window as unknown as { otpRequests: unknown[] }).otpRequests.length)).toBe(1);
    await code.fill("012345");
    await page.getByRole("button", { name: "Inloggen met code", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("De code is ongeldig");
    expect(await page.evaluate(() => (window as unknown as { otpRequests: { token: string }[] }).otpRequests.at(-1)?.token)).toBe("012345");
    expect(page.url()).toBe(`${origin}/login`);
    await expect(page.getByText("fixture@example.invalid", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const button of await page.getByRole("button").all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
    await page.getByRole("button", { name: "Ander e-mailadres gebruiken" }).click();
    await expect(page.getByLabel("E-mailadres", { exact: true })).toBeVisible();
    await expect(code).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
