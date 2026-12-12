import { expect, test } from '@playwright/test';
import { createEpubFixture } from './publication-fixtures';

test('finds multilingual titles and authors in the library', async ({
  page,
}) => {
  const title = 'Été & 東京';
  const author = 'Zoë Жукова';
  const otherTitle = 'Crème Αθήνα';
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles([
    {
      name: 'first.epub',
      mimeType: 'application/epub+zip',
      buffer: await createEpubFixture({ title, author }),
    },
    {
      name: 'second.epub',
      mimeType: 'application/epub+zip',
      buffer: await createEpubFixture({
        title: otherTitle,
        author: 'Amélie 山田',
      }),
    },
  ]);

  const cards = page.getByTestId('library-book');
  const headings = cards.getByRole('heading', { level: 2 });
  await expect(cards).toHaveCount(2);
  await expect(
    cards.getByRole('heading', { name: title, exact: true }),
  ).toBeVisible();
  await expect(
    cards.getByRole('heading', { name: otherTitle, exact: true }),
  ).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search library' });
  for (const [query, expected] of [
    ['ETE & 東京', title],
    ['ZOE ЖУКОВА', title],
    ['Cre\u0300me ΑΘΗΝΑ', otherTitle],
    ['amelie 山田', otherTitle],
  ]) {
    await search.fill(query);
    await expect(headings).toHaveText([expected]);
  }
  await search.fill('');
  await expect(cards).toHaveCount(2);
  await expect(search).toBeFocused();
});
