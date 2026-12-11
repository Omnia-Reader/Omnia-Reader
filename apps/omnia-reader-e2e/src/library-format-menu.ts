import { type Locator, type Page } from '@playwright/test';

export async function libraryFormatAction(
  page: Page,
  title: string,
  format: 'EPUB' | 'PDF',
  actionName: string,
  scope: Locator | Page = page,
): Promise<Locator> {
  const name = `Actions for ${format} of ${title}`;
  const trigger = scope.getByRole('button', { name, exact: true });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') {
    await trigger.click();
  }
  return page
    .getByRole('menu', { name, exact: true })
    .getByRole('menuitem', { name: actionName, exact: true });
}
