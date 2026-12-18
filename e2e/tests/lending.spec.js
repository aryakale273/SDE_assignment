import { expect, test } from '@playwright/test';
import { addItem, registerNewUser } from './helpers.js';

test('full lending cycle: add, lend, extend, return, check history', async ({ page }) => {
  await registerNewUser(page);
  await addItem(page, 'Cordless drill', 'Tool');

  // Lend it from the shelf row to someone new.
  await page.getByRole('row', { name: /Cordless drill/ }).getByRole('button', { name: 'Lend' }).click();
  const lend = page.getByRole('dialog');
  await expect(lend.getByLabel('What are you lending?')).toHaveValue(/.+/); // preselected
  await lend.getByLabel('Who’s borrowing it?').selectOption({ label: 'Someone new…' });
  await lend.getByLabel('Their name').fill('Riya Sharma');
  await lend.getByRole('button', { name: '1 week' }).click();
  await lend.getByRole('button', { name: 'Lend it' }).click();
  await expect(page.getByText(/Lent Cordless drill to Riya Sharma/)).toBeVisible();

  // The ledger shows it as out.
  await page.getByRole('link', { name: 'Ledger' }).click();
  await expect(page.getByRole('heading', { name: '1 thing is out with 1 person.' })).toBeVisible();
  const card = page.getByRole('article', { name: /Cordless drill/ });
  await expect(card.getByText('Due in 7 days')).toBeVisible();

  // Extend by two weeks from the current due date.
  await card.getByRole('button', { name: 'Extend' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '+2 weeks' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Extend' }).click();
  await expect(card.getByText('Due in 21 days')).toBeVisible();

  // Mark it returned in worn condition.
  await card.getByRole('button', { name: 'Mark returned' }).click();
  const ret = page.getByRole('dialog');
  await ret.getByLabel(/Worn/).check();
  await ret.getByRole('button', { name: 'Mark returned' }).click();
  await expect(page.getByRole('heading', { name: 'Everything is home.' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Cordless drill.*Riya Sharma/ })).toBeVisible();

  // The item's lending card and the person's stats reflect it.
  await page.getByRole('link', { name: 'Cordless drill' }).first().click();
  await expect(page.getByText('Lent 1 time, back on time 1 of 1.', { exact: false })).toBeVisible();
  await expect(page.getByText('worn')).toBeVisible();

  await page.getByRole('link', { name: 'People' }).click();
  await expect(page.getByRole('row', { name: /Riya Sharma/ })).toContainText('100%');
});

test('lend form blocks a due date before the lent date', async ({ page }) => {
  await registerNewUser(page);
  await addItem(page, 'Catan', 'Game');

  await page.getByRole('button', { name: 'Lend something' }).click();
  const lend = page.getByRole('dialog');
  await lend.getByLabel('What are you lending?').selectOption({ label: 'Catan' });
  await lend.getByLabel('Who’s borrowing it?').selectOption({ label: 'Someone new…' });
  await lend.getByLabel('Their name').fill('Kabir');
  await lend.getByLabel('Lent on').fill('2026-01-10');
  await lend.getByLabel('Due back').fill('2026-01-05');
  await lend.getByRole('button', { name: 'Lend it' }).click();
  await expect(lend.getByText('The due date can’t be before the lent date.')).toBeVisible();
});

test('an item that is out cannot be deleted', async ({ page }) => {
  await registerNewUser(page);
  await addItem(page, 'Step ladder', 'Tool');
  await page.getByRole('row', { name: /Step ladder/ }).getByRole('button', { name: 'Lend' }).click();
  const lend = page.getByRole('dialog');
  await lend.getByLabel('Who’s borrowing it?').selectOption({ label: 'Someone new…' });
  await lend.getByLabel('Their name').fill('Dev');
  await lend.getByRole('button', { name: 'Lend it' }).click();
  await expect(page.getByText(/Lent Step ladder to Dev/)).toBeVisible();

  await page.getByRole('link', { name: 'Step ladder' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete item' }).click();
  await expect(page.getByRole('alert')).toHaveText('Step ladder is lent out. Mark it returned before deleting it.');
});

test('shelf filters by status and search', async ({ page }) => {
  await registerNewUser(page);
  await addItem(page, 'Dune', 'Book');
  await addItem(page, 'Sapiens', 'Book');

  await page.getByRole('row', { name: /Dune/ }).getByRole('button', { name: 'Lend' }).click();
  const lend = page.getByRole('dialog');
  await lend.getByLabel('Who’s borrowing it?').selectOption({ label: 'Someone new…' });
  await lend.getByLabel('Their name').fill('Neha');
  await lend.getByRole('button', { name: 'Lend it' }).click();
  await expect(page.getByText(/Lent Dune to Neha/)).toBeVisible();

  await page.getByRole('radio', { name: 'Lent out' }).click();
  await expect(page).toHaveURL(/status=lent/);
  await expect(page.getByRole('link', { name: 'Dune' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sapiens' })).toHaveCount(0);

  await page.getByRole('radio', { name: 'All' }).click();
  await page.getByPlaceholder('Search by name').fill('sap');
  await expect(page.getByRole('link', { name: 'Dune' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Sapiens' })).toBeVisible();
});
