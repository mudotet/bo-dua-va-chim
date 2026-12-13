import { expect, test } from '@playwright/test'
import { boot, trackErrors, win } from './helpers'

test('mobile: tabs switch between full-screen windows', async ({ page }) => {
  const errors = trackErrors(page)
  await boot(page)
  const tabs = page.getByRole('navigation', { name: 'Sections' })
  await expect(tabs.getByRole('button')).toHaveCount(6)
  await expect(page.getByRole('navigation', { name: 'Open windows' })).toHaveCount(0) // no desktop taskbar
  // Sún naps in the top bar on phones, out of the way of the windows
  const sunBox = (await page.getByTestId('sun-cat').boundingBox())!
  expect(sunBox.y + sunBox.height).toBeLessThan(60)

  for (const [tab, title] of [
    ['Dress', 'Dressing room'],
    ['Closet', 'My closet'],
    ['Pick', 'Pick for me'],
    ['Show', 'Street show'],
    ['Looks', 'Lookbook'],
    ['Me', 'My doll'],
  ]) {
    await tabs.getByRole('button', { name: tab }).click()
    await expect(win(page, title)).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1) // only one window at a time
    await expect(tabs.getByRole('button', { name: tab })).toHaveAttribute('aria-current', 'page')
    const box = (await win(page, title).boundingBox())!
    expect(box.width).toBeGreaterThan(page.viewportSize()!.width - 30)
  }

  // wear something on mobile, then see it in the dressing room
  await tabs.getByRole('button', { name: 'Closet' }).click()
  await win(page, 'My closet').getByRole('button', { name: 'Wear Cherry beanie' }).tap()
  await tabs.getByRole('button', { name: 'Dress' }).click()
  await expect(page.getByRole('list', { name: 'Wearing now' }).getByRole('button', { name: 'Take off Cherry beanie' })).toBeVisible()

  // nothing overflows horizontally
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
})
