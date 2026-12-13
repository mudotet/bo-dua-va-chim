import { expect, type Page } from '@playwright/test'

/** Collects console errors + uncaught exceptions so every test can assert there were none. */
export function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

/** Opens the app, waits for the boot screen to finish loading, and clicks Start. */
export async function boot(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Bơ Dứa và Chim' })).toBeVisible()
  const start = page.getByRole('button', { name: /Start dressing/ })
  await expect(start).toBeVisible({ timeout: 15_000 })
  await start.click()
  await expect(start).toBeHidden({ timeout: 20_000 })
}

export const win = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true })

/** Reads the persisted Zustand state. */
export async function stored(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('mudo-dressing') ?? '{}').state)
}
