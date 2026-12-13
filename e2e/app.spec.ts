import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { boot, stored, trackErrors, win } from './helpers'

let errors: string[]
test.beforeEach(({ page }) => {
  errors = trackErrors(page)
})
test.afterEach(() => {
  expect(errors, 'console errors').toEqual([])
})

const APP_NAME_RE = /Bơ Dứa và Chim/

test('boot screen loads the doll, then opens the desktop', async ({ page }) => {
  await page.goto('/')
  const bar = page.getByRole('progressbar', { name: 'Loading Bơ Dứa và Chim' })
  await expect(bar).toBeVisible()
  await expect(bar).toHaveAttribute('aria-valuenow', '100', { timeout: 15_000 })
  await expect(page.getByText('All dressed up and ready.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Start dressing/ })).toBeFocused()
  await page.getByRole('button', { name: /Start dressing/ }).click()

  await expect(win(page, 'Dressing room')).toBeVisible()
  await expect(win(page, 'My closet')).toBeVisible()
  await expect(win(page, 'Dressing room').locator('canvas')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Open windows' }).getByRole('button')).toHaveCount(2)
})

test('closet: wear, take off, and filter by category', async ({ page }) => {
  await boot(page)
  const closet = win(page, 'My closet')
  const wearing = page.getByRole('list', { name: 'Wearing now' })

  await closet.getByRole('button', { name: 'Wear Lavender puffer' }).click()
  await expect(closet.getByRole('button', { name: 'Take off Lavender puffer' })).toHaveAttribute('aria-pressed', 'true')
  await expect(wearing.getByRole('button', { name: 'Take off Lavender puffer' })).toBeVisible()

  // wearing another top replaces the current one
  await closet.getByRole('button', { name: 'Wear Lilac fuzzy sweater' }).click()
  await expect(wearing.getByRole('button', { name: 'Take off Bubblegum baby tee' })).toHaveCount(0)
  await expect(wearing.getByRole('button', { name: 'Take off Lilac fuzzy sweater' })).toBeVisible()

  // take off from the dressing room strip
  await wearing.getByRole('button', { name: 'Take off Lavender puffer' }).click()
  await expect(closet.getByRole('button', { name: 'Wear Lavender puffer' })).toHaveAttribute('aria-pressed', 'false')

  // filter
  await closet.getByRole('button', { name: /^Shoes/ }).click()
  await expect(closet.getByRole('listitem')).toHaveCount(5)
  await closet.getByRole('button', { name: /^All/ }).click()
  await expect(closet.getByRole('listitem')).toHaveCount(33)

  // undress
  await win(page, 'Dressing room').getByRole('button', { name: 'Undress' }).click()
  await expect(page.getByText('Your doll is in its undies.')).toBeVisible()
  await expect(win(page, 'Dressing room').getByRole('button', { name: /Save look/ })).toBeDisabled()
})

test('add, edit and remove a closet item', async ({ page }) => {
  await boot(page)
  const closet = win(page, 'My closet')
  await closet.getByRole('button', { name: '+ Add item' }).first().click()
  const editor = page.getByRole('dialog', { name: 'Add to closet' })
  await expect(editor).toBeVisible()

  // validation
  await editor.getByRole('button', { name: 'Add item' }).click()
  await expect(editor.getByRole('alert')).toHaveText('Give this item a name so you can find it later.')

  await editor.getByLabel('Name').fill('Grandma green cardigan')
  await editor.getByLabel('Category').selectOption('outer')
  await editor.getByLabel('Type').selectOption('cardigan')
  await editor.getByRole('button', { name: 'Color #8EEBC8' }).click()
  await editor.getByRole('button', { name: '☀ Sunny' }).click() // deselect the default
  await editor.getByRole('button', { name: 'Add item' }).click()
  await expect(editor.getByRole('alert')).toHaveText('Pick at least one kind of weather it works for.')
  await editor.getByRole('button', { name: '❄ Cold' }).click()
  await editor.getByRole('button', { name: 'Add item' }).click()
  await expect(editor).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Added Grandma green cardigan' })).toBeVisible()
  await expect(closet.getByRole('listitem')).toHaveCount(34)

  const saved = (await stored(page)).items[0]
  expect(saved).toMatchObject({ name: 'Grandma green cardigan', category: 'outer', kind: 'cardigan', color: '#8EEBC8', weather: ['cold'] })

  // edit
  await closet.getByRole('button', { name: 'Edit Grandma green cardigan' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit item' })
  await edit.getByLabel('Name').fill('Grandpa green cardigan')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(closet.getByRole('button', { name: 'Wear Grandpa green cardigan' })).toBeVisible()

  // remove (two-step confirm)
  await closet.getByRole('button', { name: 'Edit Grandpa green cardigan' }).click()
  await edit.getByRole('button', { name: 'Remove item' }).click()
  await edit.getByRole('button', { name: 'Yes, remove' }).click()
  await expect(closet.getByRole('listitem')).toHaveCount(33)
})

test('photo upload shows on the closet card', async ({ page }) => {
  await boot(page)
  await win(page, 'My closet').getByRole('button', { name: '+ Add item' }).first().click()
  const editor = page.getByRole('dialog', { name: 'Add to closet' })
  // 2x2 pink PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8/5/hPwMDAwMTAxQAAP//AwBQ5gP/oVZkJgAAAABJRU5ErkJggg==', 'base64')
  await editor.locator('input[type=file]').setInputFiles({ name: 'tee.png', mimeType: 'image/png', buffer: png })
  await expect(editor.getByRole('button', { name: 'Use drawing instead' })).toBeVisible()
  await editor.getByLabel('Name').fill('Photo tee')
  await editor.getByRole('button', { name: 'Add item' }).click()
  await expect(win(page, 'My closet').getByRole('button', { name: 'Wear Photo tee' }).locator('img')).toBeVisible()
})

test('pick for me respects weather, occasion and locks', async ({ page }) => {
  await boot(page)
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'Pick for me' }).click()
  const pick = win(page, 'Pick for me')
  await pick.getByRole('button', { name: '❄ Cold' }).click()
  await pick.getByRole('button', { name: 'School / work' }).click()
  await pick.getByRole('button', { name: 'Lock Tops' }).click()
  await expect(pick.getByRole('button', { name: 'Unlock Tops' })).toHaveAttribute('aria-pressed', 'true')

  for (let round = 0; round < 3; round++) {
    await pick.getByRole('button', { name: /Pick for me ✦/ }).click()
    await expect(pick.getByRole('button', { name: 'Spinning…' })).toBeVisible()
    await expect(pick.getByRole('button', { name: /Pick for me ✦/ })).toBeEnabled({ timeout: 6_000 })

    const s = await stored(page)
    const byId = new Map(s.items.map((i: { id: string }) => [i.id, i]))
    expect(s.outfit.top).toBe('d-tee-pink') // locked, untouched
    expect(s.outfit.outer, 'cold weather always adds outerwear').not.toBeNull()
    for (const cat of ['bottom', 'shoes', 'outer']) {
      const item = byId.get(s.outfit[cat]) as { weather: string[]; occasions: string[] }
      expect(item.weather).toContain('cold')
      expect(item.occasions).toContain('school')
    }
  }
})

test('pick for me explains when nothing fits', async ({ page }) => {
  await boot(page)
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'Pick for me' }).click()
  const pick = win(page, 'Pick for me')
  // the demo closet has no tops tagged rainy + party
  await pick.getByRole('button', { name: '☂ Rainy' }).click()
  await pick.getByRole('button', { name: 'Party' }).click()
  await pick.getByRole('button', { name: /Pick for me ✦/ }).click()
  await expect(pick.getByRole('status')).toContainText('Nothing in your closet is tagged rainy + party for tops', { timeout: 6_000 })
})

test('save a look, plan it for Monday, and wear it again', async ({ page }) => {
  await boot(page)
  const dress = win(page, 'Dressing room')
  await dress.getByRole('button', { name: /Save look/ }).click()
  await dress.getByLabel('Look name').fill('Pink Monday')
  await dress.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Saved “Pink Monday”' })).toBeVisible()

  await dress.getByRole('button', { name: 'Undress' }).click()
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'Lookbook' }).click()
  const book = win(page, 'Lookbook')
  await expect(book.getByRole('tab', { name: 'Saved looks (1)' })).toHaveAttribute('aria-selected', 'true')
  await expect(book.getByText('Pink Monday')).toBeVisible()

  await book.getByRole('tab', { name: 'This week' }).click()
  await book.getByLabel('Look for Monday').selectOption({ label: 'Pink Monday' })
  await expect((await stored(page)).week.mon).toBeTruthy()
  await book.getByRole('listitem').filter({ hasText: 'Monday' }).getByRole('button', { name: 'Wear' }).click()
  await expect(page.getByRole('list', { name: 'Wearing now' }).getByRole('button', { name: 'Take off Bubblegum baby tee' })).toBeVisible()

  // "Wear" brings the dressing room to the front; switch back via the taskbar
  await page.getByRole('navigation', { name: 'Open windows' }).getByRole('button', { name: 'Lookbook' }).click()
  // deleting a look also clears it from the week
  await book.getByRole('tab', { name: /Saved looks/ }).click()
  await book.getByRole('button', { name: 'Delete Pink Monday' }).click()
  await expect(book.getByText('No saved looks yet')).toBeVisible()
  expect((await stored(page)).week.mon).toBeUndefined()
})

test('doll settings and sound settings persist after reload', async ({ page }) => {
  await boot(page)
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'My doll' }).click()
  const me = win(page, 'My doll')
  await me.getByRole('button', { name: 'Ponytail' }).click()
  await me.getByRole('button', { name: 'Curvy' }).click()
  await me.getByRole('button', { name: 'Skin tone option 4' }).click()
  await page.getByRole('button', { name: 'Mute sound' }).click()
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await boot(page)
  expect((await stored(page)).me).toMatchObject({ hairStyle: 'pony', build: 'curvy', skin: '#C98E66' })
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'My doll' }).click()
  await expect(win(page, 'My doll').getByRole('button', { name: 'Ponytail' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
})

test('windows: close, reopen, focus from the taskbar, and drag', async ({ page }) => {
  await boot(page)
  await win(page, 'My closet').getByRole('button', { name: 'Close My closet' }).click()
  await expect(win(page, 'My closet')).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Open windows' }).getByRole('button')).toHaveCount(1)

  // Start menu
  await page.getByRole('button', { name: '✿ Start' }).click()
  await page.getByRole('menuitem', { name: 'My closet' }).click()
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(win(page, 'My closet')).toBeVisible()

  // drag the closet by its title bar
  const closet = win(page, 'My closet')
  const before = await closet.boundingBox()
  const title = closet.locator('header')
  const tb = (await title.boundingBox())!
  await page.mouse.move(tb.x + 120, tb.y + 15)
  await page.mouse.down()
  await page.mouse.move(tb.x + 20, tb.y + 115, { steps: 8 })
  await page.mouse.up()
  const after = await closet.boundingBox()
  expect(after!.x).toBeLessThan(before!.x - 50)
  expect(after!.y).toBeGreaterThan(before!.y + 50)

  // taskbar focuses the dressing room (pressed state)
  const task = page.getByRole('navigation', { name: 'Open windows' })
  await task.getByRole('button', { name: 'Dressing room' }).click()
  await expect(task.getByRole('button', { name: 'Dressing room' })).toHaveAttribute('aria-pressed', 'true')
})

test('reset demo closet from the Start menu', async ({ page }) => {
  await boot(page)
  await win(page, 'My closet').getByRole('button', { name: 'Edit Cloud white tee' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit item' })
  await edit.getByRole('button', { name: 'Remove item' }).click()
  await edit.getByRole('button', { name: 'Yes, remove' }).click()
  await expect(win(page, 'My closet').getByRole('listitem')).toHaveCount(32)
  await page.getByRole('button', { name: '✿ Start' }).click()
  await page.getByRole('menuitem', { name: 'Reset demo closet' }).click()
  await expect(win(page, 'My closet').getByRole('listitem')).toHaveCount(33)
})

test('keyboard: Escape closes the item editor', async ({ page }) => {
  await boot(page)
  await win(page, 'My closet').getByRole('button', { name: '+ Add item' }).first().click()
  await expect(page.getByRole('dialog', { name: 'Add to closet' })).toBeVisible()
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Add to closet' })).toBeHidden()
})

test('accessibility: no serious or critical axe violations', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Start dressing/ })).toBeVisible({ timeout: 15_000 })
  const bootScan = await new AxeBuilder({ page }).analyze()
  await page.getByRole('button', { name: /Start dressing/ }).click()
  // wait for the boot screen to finish fading and the windows to settle at full opacity
  await expect(page.getByRole('button', { name: /Start dressing/ })).toBeHidden({ timeout: 20_000 })
  await expect(win(page, 'My closet')).toHaveCSS('opacity', '1')
  await expect(win(page, 'Dressing room')).toHaveCSS('opacity', '1')
  await page.waitForTimeout(400)
  const deskScan = await new AxeBuilder({ page }).exclude('canvas').analyze()
  const bad = [...bootScan.violations, ...deskScan.violations]
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.help}\n   ${v.nodes.map((n) => n.target.join(' ')).join('\n   ')}`)
  expect(bad, bad.join('\n')).toEqual([])
})

test('doll is named Đặng Mai Chi, and can be renamed', async ({ page }) => {
  await boot(page)
  const tag = win(page, 'Dressing room').getByTestId('doll-name')
  await expect(tag).toHaveText('♡Đặng Mai Chi')
  // rendered in the rounded font (the pixel font has no Vietnamese glyphs)
  expect(await tag.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('M PLUS Rounded 1c')
  expect(await page.evaluate(() => document.fonts.check('700 15px "M PLUS Rounded 1c"', 'Đặng'))).toBe(true)

  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'My doll' }).click()
  const name = win(page, 'My doll').getByLabel('Name')
  await expect(name).toHaveValue('Đặng Mai Chi')
  await name.fill('Chi Chi')
  await expect(tag).toHaveText('♡Chi Chi')
  // clearing the field falls back to the default name
  await name.fill('')
  await name.blur()
  await expect(name).toHaveValue('Đặng Mai Chi')
  await name.fill('Mai Chi ✿')
  await page.reload()
  await boot(page)
  await expect(win(page, 'Dressing room').getByTestId('doll-name')).toHaveText('♡Mai Chi ✿')
})

test('older saved data keeps everything and gains the doll name', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() =>
    localStorage.setItem(
      'mudo-dressing',
      JSON.stringify({
        version: 1,
        state: { me: { skin: '#9C6644', hairStyle: 'bob', hairColor: '#A98BFF', build: 'slim' }, muted: true },
      }),
    ),
  )
  await page.reload()
  await boot(page)
  await expect(win(page, 'Dressing room').getByTestId('doll-name')).toHaveText('♡Đặng Mai Chi')
  expect((await stored(page)).me).toEqual({ name: 'Đặng Mai Chi', skin: '#9C6644', hairStyle: 'bob', hairColor: '#A98BFF', build: 'slim' })
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
})

test('cute bits: hair bows, heart bursts, and tapping the doll makes her twirl', async ({ page }) => {
  await boot(page)
  const closet = win(page, 'My closet')
  await closet.getByRole('button', { name: /^Extras/ }).click()
  await closet.getByRole('button', { name: 'Wear Pink satin bow' }).click()
  // hearts pop where you tapped
  const hearts = page.locator('.fixed.z-\\[1500\\] span')
  await expect(hearts.first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Wearing now' }).getByRole('button', { name: 'Take off Pink satin bow' })).toBeVisible()
  await expect(hearts).toHaveCount(0, { timeout: 3_000 }) // and clean themselves up

  // tap the doll's tummy
  const canvas = win(page, 'Dressing room').locator('canvas')
  const box = (await canvas.boundingBox())!
  await canvas.click({ position: { x: box.width / 2, y: box.height * 0.62 } })
  await expect(hearts.first()).toBeVisible()
})

test('street show: walk, five judges score one by one, Phễu always gives 10', async ({ page }) => {
  test.setTimeout(200_000) // a full show plus a skipped one
  await boot(page)
  const dress = win(page, 'Dressing room')
  await dress.getByRole('button', { name: '✦ Street show' }).click()
  const show = win(page, 'Street show')
  await expect(show).toBeVisible()
  await expect(show.getByText('is ready! Press Start for the judges.')).toBeVisible()
  await show.getByLabel('Weather').selectOption('cold')
  await show.getByLabel('Occasion').selectOption('school')
  await show.getByRole('button', { name: '✦ Start the show' }).click()
  await expect(show.getByRole('button', { name: 'Showtime…' })).toBeDisabled()

  // Mai Chi says hello, then judges reveal their cards in order and each one speaks
  await expect(show.getByText(APP_NAME_RE)).toBeVisible()
  await expect(show.getByText('Đặng Mai Chi:', { exact: false }).first()).toBeAttached({ timeout: 10_000 })
  for (const id of ['uyen', 'hoa', 'nhi', 'bop', 'pheu']) await expect(show.getByTestId(`score-${id}`)).toBeVisible({ timeout: 20_000 })
  await expect(show.getByTestId('score-pheu')).toContainText('10', { timeout: 5_000 })
  await expect(show.getByText(/^Phễu: /)).toBeAttached({ timeout: 5_000 })

  const results = show.getByRole('dialog', { name: 'Results' })
  await expect(results).toBeVisible({ timeout: 40_000 })
  await expect(results.getByText('New best score!')).toBeVisible()
  // the starter outfit is a summer tee on a cold day, so Bố Hòa worries
  await expect(results.getByRole('listitem').filter({ hasText: 'Bố Hòa' })).toContainText('Trời lạnh thế')
  await expect(results.getByRole('listitem').filter({ hasText: 'Phễu' })).toContainText('10')

  // total equals the sum of the five cards and is remembered
  const cards = await results.getByRole('listitem').allInnerTexts()
  const sum = cards.reduce((acc, t) => acc + Number(t.trim().split(/\s+/).pop()), 0)
  const total = Number((await results.getByTestId('total').innerText()).split('/')[0])
  expect(total).toBe(sum)
  expect((await stored(page)).bestScore).toBe(total)

  // dress warmer and walk again: Bố Hòa should be happier
  await results.getByRole('button', { name: 'Change clothes' }).click()
  await win(page, 'My closet').getByRole('button', { name: 'Wear Lavender puffer' }).click()
  await page.getByRole('navigation', { name: 'Open windows' }).getByRole('button', { name: 'Street show' }).click()
  await show.getByRole('button', { name: '↻ Walk again' }).first().click()
  await expect(results).toBeHidden() // the old results close as the new walk starts
  await show.getByRole('button', { name: 'Skip to results' }).click()
  await expect(results).toBeVisible({ timeout: 10_000 })
  await expect(show.getByRole('button', { name: 'Skip to results' })).toBeHidden()
  await expect(results.getByRole('listitem').filter({ hasText: 'Bố Hòa' })).not.toContainText('Trời lạnh thế')
})

test('dressing room: grab the doll to spin her, arrows and the Spin button spin her too', async ({ page }) => {
  await boot(page)
  const doll = win(page, 'Dressing room').getByRole('img', { name: /3D doll wearing your outfit/ })
  await expect(doll.locator('canvas')).toBeVisible()
  const box = (await doll.boundingBox())!
  const y = box.y + box.height * 0.55
  // press, hold, drag and fling
  await page.mouse.move(box.x + box.width * 0.3, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.5, y, { steps: 8 })
  await page.mouse.move(box.x + box.width * 0.85, y, { steps: 3 })
  await page.mouse.up()
  // keyboard users spin with the arrow keys
  await doll.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await expect(doll).toBeFocused()
  // the Spin button still works
  const spin = win(page, 'Dressing room').getByRole('button', { name: '↻ Spin' })
  await spin.click()
  await expect(win(page, 'Dressing room').getByRole('button', { name: '◼ Stop spin' })).toHaveAttribute('aria-pressed', 'true')
})

test('Sún the grey cat lives on the desktop: says hello, meows when tapped, cheers for saved looks', async ({ page }) => {
  test.setTimeout(90_000)
  await boot(page)
  const sun = page.getByTestId('sun-cat')
  await expect(sun).toBeVisible()
  await expect(sun).toHaveAccessibleName(/Sún the cat/)
  // she walks in and greets the doll's owner by name
  // (generous timeout: with software WebGL the first 3D shader compile can freeze the page for a while)
  await expect(page.getByRole('status').filter({ hasText: 'chị Chi' })).toBeVisible({ timeout: 45_000 })

  await sun.click()
  await expect(page.locator('.fixed.z-\\[1500\\] span').first()).toBeAttached() // a burst of hearts
  await expect(page.getByRole('status').filter({ hasText: /Meo|Sún|nhột|cằm|cá/ }).first()).toBeAttached()

  // she notices when a look is saved
  const dress = win(page, 'Dressing room')
  await dress.getByRole('button', { name: /Save look/ }).click()
  await dress.getByLabel('Look name').fill('Sún approved')
  await dress.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: /Lưu look|nhớ bộ này/ })).toBeVisible()
})

test('street show needs an outfit first', async ({ page }) => {
  await boot(page)
  await win(page, 'Dressing room').getByRole('button', { name: 'Undress' }).click()
  await page.getByRole('navigation', { name: 'Desktop' }).getByRole('button', { name: 'Street show' }).click()
  const show = win(page, 'Street show')
  await expect(show.getByText('Dress Đặng Mai Chi first')).toBeVisible()
  await expect(show.getByRole('button', { name: '✦ Start the show' })).toBeDisabled()
})
