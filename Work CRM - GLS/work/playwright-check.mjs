import { chromium } from 'playwright';
const urls = {
  '/': 'http://localhost:5175/',
  '/overview': 'http://localhost:5175/overview',
  '/content': 'http://localhost:5175/content',
  '/crm': 'http://localhost:5175/crm',
  '/analytics': 'http://localhost:5175/analytics',
  '/tasks': 'http://localhost:5175/tasks',
  '/knowledge': 'http://localhost:5175/knowledge',
  '/integrations': 'http://localhost:5175/integrations',
};
;(async () => {
  const browser = await chromium.launch({ headless: true });
  const desktopContext = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const mobileContext = await browser.newContext({
    viewport: { width: 375, height: 812 }
  });
  const desktopPage = await desktopContext.newPage();
  const mobilePage = await mobileContext.newPage();
  const consoleMessages = {};
  desktopPage.on('console', msg => { if (!consoleMessages.desktop) consoleMessages.desktop = []; consoleMessages.desktop.push({ type: msg.type(), text: msg.text() }); });
  mobilePage.on('console', msg => { if (!consoleMessages.mobile) consoleMessages.mobile = []; consoleMessages.mobile.push({ type: msg.type(), text: msg.text() }); });
  const urls = {
    '/': 'http://localhost:5175/',
    '/overview': 'http://localhost:5175/overview',
    '/content': 'http://localhost:5175/content',
    '/crm': 'http://localhost:5175/crm',
    '/analytics': 'http://localhost:5175/analytics',
    '/tasks': 'http://localhost:5175/tasks',
    '/knowledge': 'http://localhost:5175/knowledge',
    '/integrations': 'http://localhost:5175/integrations',
    '/settings': 'http://localhost:5175/settings'
  };
  const results = {};
  for (const [route, url] of Object.entries(urls)) {
    // Desktop
    const beforeDesktop = (consoleMessages.desktop && consoleMessages.desktop.length) || 0;
    await desktopPage.goto(url, { waitUntil: 'networkidle' });
    await desktopPage.waitForTimeout(200);
    const afterDesktop = (consoleMessages.desktop && consoleMessages.desktop.length) || 0;
    const newConsolesDesktop = (consoleMessages.desktop && consoleMessages.desktop.slice(afterDesktop - (afterDesktop - beforeDesktop))) || [];
    results[route + ':desktop'] = {
      title: await desktopPage.title(),
      visibleTextFirst100: (await desktopPage.locator('body').textContent()).substring(0, 100),
      consoleErrors: [],
      consoleWarnings: []
    };
    for (const c of newConsolesDesktop) {
      if (c.type === 'error') results[route + ':desktop'].consoleErrors.push(c.text);
      if (c.type === 'warning') results[route + ':desktop'].consoleWarnings.push(c.text);
    }
    // Mobile
    const beforeMobile = (consoleMessages.mobile && consoleMessages.mobile.length) || 0;
    await mobilePage.goto(url, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(200);
    const afterMobile = (consoleMessages.mobile && consoleMessages.mobile.length) || 0;
    const newConsolesMobile = (consoleMessages.mobile && consoleMessages.mobile.slice(afterMobile - (afterMobile - beforeMobile))) || [];
    results[route + ':mobile'] = {
      title: await mobilePage.title(),
      visibleTextFirst100: (await mobilePage.locator('body').textContent()).substring(0, 100),
      consoleErrors: [],
      consoleWarnings: []
    };
    for (const c of newConsolesMobile) {
      if (c.type === 'error') results[route + ':mobile'].consoleErrors.push(c.text);
      if (c.type === 'warning') results[route + ':mobile'].consoleWarnings.push(c.text);
    }
  }
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });