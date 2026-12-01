import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test('valid merge keeps source measurements and exports XML', async ({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Valid plans',exact:true}).click();
 await page.getByRole('button',{name:'Preview merge'}).click();
 await expect(page.getByText('Ready to export · 2 rooms')).toBeVisible();
 await expect(page.getByRole('cell',{name:'3210.50 × 2438'})).toBeVisible();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:/Export XML/}).click();
 const file=await dl;
 expect(file.suggestedFilename()).toBe('merged-cabinet-plan.xml');
 const xml=await readFile(await file.path(),'utf8');
 expect(xml).toContain('width-mm="3210.50"');
 expect(xml).toContain('width-mm="1828"');
});
test('duplicate blocks export and shows both source files',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Duplicate room',exact:true}).click();
 await page.getByRole('button',{name:'Preview merge'}).click();
 await expect(page.getByText('Export blocked · 1 issue(s)')).toBeVisible();
 await expect(page.getByText(/duplicate room.*already defined in kitchen.xml/i)).toBeVisible();
 await expect(page.getByText(/ROOM-003 · kitchen-revision.xml/)).toBeVisible();
 await expect(page.getByRole('button',{name:/Export XML/})).toBeDisabled();
});
test('unsafe document constructs are rejected locally without export',async({request})=>{
 const safe='<cabinet-plan version="1"><room name="Bath"><measurements width-mm="500" height-mm="800"/></room></cabinet-plan>';
 const r=await request.post('/api/preview',{data:{files:[{name:'invalid.xml',xml:'<!DOCTYPE cabinet-plan><cabinet-plan version="1"/>'},{name:'safe.xml',xml:safe}]}});
 const j=await r.json();
 expect(j.outputXml).toBeNull();
 expect(j.issues.map(i=>i.rule)).toEqual(['XML-001']);
});
test('uploads the included fixtures at mobile width',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.getByLabel('Choose XML files',{exact:true}).setInputFiles(['../fixtures/kitchen.xml','../fixtures/bath.xml']);
 await page.getByRole('button',{name:'Preview merge'}).click();
 await expect(page.getByText('Ready to export · 2 rooms')).toBeVisible();
 await expect(page.getByRole('cell',{name:/Painted maple/})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await page.getByRole('button',{name:'Duplicate room',exact:true}).click();
 await expect(page.getByRole('button',{name:/Export XML/})).toBeDisabled();
});