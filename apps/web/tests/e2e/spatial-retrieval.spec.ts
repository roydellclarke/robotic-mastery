import { test,expect } from '@playwright/test';
test('spatial retrieval separates baseline, early practice and due recall and persists evidence',async({page})=>{
 await page.goto('/?view=spatial&lab=retrieval');
 const area=page.getByRole('region',{name:'Spatial delayed retrieval'});
 await expect(area.getByTestId('retrieval-schedule')).toContainText('Baseline needed');
 await area.getByLabel('Retrieval concept').selectOption('slerp');
 await area.getByLabel('Retrieval answer').fill('30');await area.getByRole('button',{name:'Check retrieval',exact:true}).click();
 await expect(area.getByRole('status')).toContainText('Baseline established');
 await expect(area.getByTestId('retrieval-schedule')).toContainText('0 delayed numerical passes');
 await page.reload();await area.getByLabel('Retrieval concept').selectOption('slerp');
 await area.getByLabel('Retrieval answer').fill('30');await area.getByRole('button',{name:'Check retrieval',exact:true}).click();
 await expect(area.getByRole('status')).toContainText('Early practice recorded');
 await expect(area.getByTestId('retrieval-schedule')).toContainText('0 delayed numerical passes');
 // Test fixture represents elapsed time; there is no learner clock override in the app.
 await page.evaluate(()=>{const key='academy-spatial-retrieval-v1',b=JSON.parse(localStorage.getItem(key)!);b.attempts.forEach((a:{at:number})=>a.at-=86400001);localStorage.setItem(key,JSON.stringify(b));});
 await page.reload();await area.getByLabel('Retrieval concept').selectOption('slerp');
 await expect(area.getByTestId('retrieval-schedule')).toContainText('Delayed review due');
 await area.getByLabel('Retrieval answer').fill('67.5');await area.getByRole('button',{name:'Check retrieval',exact:true}).click();
 await expect(area.getByRole('status')).toContainText('Due delayed numerical recall recorded');
 await expect(area.getByTestId('retrieval-schedule')).toContainText('1 delayed numerical passes');
 const d=page.waitForEvent('download');await area.getByRole('button',{name:'Export retrieval evidence'}).click();expect((await d).suggestedFilename()).toBe('spatial-retrieval.json');
 await page.setViewportSize({width:390,height:667});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.reload();await area.getByLabel('Retrieval concept').selectOption('slerp');await expect(area.getByTestId('retrieval-schedule')).toContainText('1 delayed numerical passes');
});
