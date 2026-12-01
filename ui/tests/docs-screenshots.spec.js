import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const out = new URL('../../docs/screenshots/', import.meta.url);
async function prepare(page, width, height) {
  await mkdir(out, { recursive: true });
  await page.setViewportSize({ width, height });
  await page.goto('/');
}
async function capture(page, name) {
  await page.screenshot({path: fileURLToPath(new URL(name, out)), fullPage:true, animations:'disabled'});
}
test('capture public demo states with synthetic input', async ({ page }) => {
  await prepare(page, 1320, 820);
  await page.getByRole('button',{name:'Valid plans',exact:true}).click();
  await page.getByRole('button',{name:'Preview merge'}).click();
  await expect(page.getByText('Ready to export · 2 rooms')).toBeVisible();
  await capture(page,'01-valid-merge.png');
  await page.getByRole('button',{name:'Duplicate room',exact:true}).click();
  await page.getByRole('button',{name:'Preview merge'}).click();
  await expect(page.getByText('Export blocked · 1 issue(s)')).toBeVisible();
  await expect(page.getByRole('button',{name:/Export XML/})).toBeDisabled();
  await capture(page,'02-duplicate-blocked.png');
  await page.setViewportSize({ width:390, height:844 });
  await capture(page,'03-mobile-review.png');
});