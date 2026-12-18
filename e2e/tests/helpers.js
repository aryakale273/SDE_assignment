import { expect } from '@playwright/test';

/** Creates a brand-new account through the UI so every test starts with an empty shelf. */
export async function registerNewUser(page) {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.dev`;
  await page.goto('/register');
  await page.getByLabel('Your name').fill('Test Lender');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Your shelf is empty.' })).toBeVisible();
  return { email, password: 'password123' };
}

export async function addItem(page, name, category = 'Book') {
  await page.goto('/shelf');
  await page.getByRole('button', { name: 'Add item' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill(name);
  await dialog.getByLabel('Category').selectOption({ label: category });
  await dialog.getByRole('button', { name: 'Add item' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();
}
