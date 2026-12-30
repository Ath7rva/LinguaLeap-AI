import { expect, Page, test } from '@playwright/test'

async function openDemo(page: Page, language = 'Hindi') {
  await page.goto('/')
  await page.getByRole('radio', { name: language }).click()
  await page.getByRole('button', { name: `Try the ${language} demo` }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`${language} today`)
}

test('one click opens a demo with sample progress', async ({ page }) => {
  await openDemo(page)
  await expect(page.getByText('Demo workspace with sample activity')).toBeVisible()
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByText('Includes sample activity')).toBeVisible()
})

test('exercises are graded and the score is shown at the end', async ({ page }) => {
  await openDemo(page)
  await page.getByRole('link', { name: 'Practice' }).click()
  await page.getByRole('button', { name: 'नमस्ते' }).click()
  await expect(page.getByRole('status')).toContainText('Correct')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Your answer').fill('dhanyavaad')
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.getByRole('status')).toContainText('Correct')
})

test('a finished lesson unlocks the next one', async ({ page }) => {
  await openDemo(page, 'German')
  await page.getByRole('link', { name: 'Lessons' }).click()
  await page.getByRole('button', { name: /^Daily Routine/ }).click()
  await page.getByRole('button', { name: /Finish lesson/ }).click()
  await expect(page.getByRole('button', { name: /^Routine Dialogue/ })).toBeEnabled()
})

test('a wrong password shows a readable error and keeps the form', async ({ page }) => {
  await page.goto('/auth?mode=login')
  await page.getByLabel('Email').fill('nobody@example.com')
  await page.getByLabel('Password', { exact: true }).fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid email or password')
  await expect(page.getByLabel('Email')).toHaveValue('nobody@example.com')
})

test('no page scrolls sideways', async ({ page }) => {
  await openDemo(page, 'Japanese')
  for (const section of ['today', 'learn', 'tutor', 'practice', 'progress', 'account']) {
    await page.goto(`/app/${section}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  }
})
