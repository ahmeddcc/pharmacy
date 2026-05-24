import { chromium } from 'playwright';
import fs from 'fs';

(async () => {
  const csvContent = [
    'DrugName,Quantity,CostPrice,SellPrice,Date',
    'Aspirin,100,5,10,2023-01-01',
    'Panadol,200,3,8,2023-01-02',
    'Amoxicillin,50,10,25,2023-01-03',
    'Ibuprofen,150,4,12,2023-01-04',
    'Vitamin C,300,2,6,2023-01-05',
    'Omeprazole,80,8,20,2023-01-06',
    // Bad rows to test validation
    ',,,,,',
    'BadDrug,NOT_A_NUMBER,5,10,2023-01-07',
    'NegDrug,-5,3,8,2023-01-08',
  ].join('\n');
  fs.writeFileSync('dummy.csv', csvContent);

  const browser = await chromium.launch();
  const page = await browser.newPage();

  page.on('console', msg => console.log(`PAGE [${msg.type()}]:`, msg.text()));
  page.on('pageerror', err => console.log(`PAGE ERROR:`, err.message));

  console.log('--- Navigating ---');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });

  console.log('--- Uploading ---');
  const fileInput = await page.locator('input[type="file"]');
  await fileInput.setInputFiles('dummy.csv');
  await page.waitForTimeout(1500);

  console.log('--- Clicking Confirm ---');
  await page.click('button:has-text("Confirm & Analyze")');
  await page.waitForTimeout(3000);

  // Check error state
  const errorText = await page.evaluate(() => {
    const el = document.querySelector('.text-red-700');
    return el ? el.textContent : null;
  });
  if (errorText) {
    console.log('GLOBAL ERROR:', errorText);
  }

  // Get page content
  const bodyText = await page.evaluate(() => document.body.innerText.substring(0, 3000));
  console.log('--- PAGE CONTENT ---');
  console.log(bodyText);

  // Try clicking PDF export
  const pdfBtn = page.locator('button:has-text("Export PDF Report")');
  if (await pdfBtn.count() > 0) {
    console.log('--- Clicking Export PDF ---');
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
      pdfBtn.click(),
    ]);
    if (download) {
      console.log('PDF downloaded:', download.suggestedFilename());
    } else {
      console.log('PDF: no download event (may have saved via blob)');
    }
  }

  await page.screenshot({ path: 'screenshot_validation.png', fullPage: true });
  console.log('--- Screenshot saved ---');

  await browser.close();
})();
