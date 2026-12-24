import { expect, test } from '@playwright/test';

const pageErrors: Error[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on('pageerror', (error) => pageErrors.push(error));
  await page.goto('/');
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

test('o conteúdo é montado de imediato, sem tela de espera', async ({ page }) => {
  // Conta a partir do evento load; a antiga tela de espera levava 2,3 s fixos.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 1500 });
});

test('fontes e imagens vêm do próprio site e carregam', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(baseURL!) && !url.startsWith('data:')) external.push(url);
  });
  await page.reload();

  const fonts = await page.evaluate(async () => {
    const loaded = await Promise.all([
      document.fonts.load('400 16px Inter'),
      document.fonts.load('600 16px "Space Grotesk"'),
    ]);
    return loaded.map((faces) => faces.length);
  });
  expect(fonts).toEqual([1, 1]);

  const images = page.locator('#sobre img, #projetos img');
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  expect(external).toEqual([]);
});

test('o menu leva até a seção escolhida', async ({ page, isMobile }) => {
  if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.getByRole('banner').getByRole('button', { name: 'Contato', exact: true }).click();
  await expect(page.locator('#contato')).toBeInViewport();
});

test('o tema alterna e continua salvo ao recarregar', async ({ page, isMobile }) => {
  const root = page.locator('html');
  const before = await root.getAttribute('data-theme');
  const after = before === 'dark' ? 'light' : 'dark';

  if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.getByRole('button', { name: /Ativar modo/ }).click();
  await expect(root).toHaveAttribute('data-theme', after);

  await page.reload();
  await expect(root).toHaveAttribute('data-theme', after);
});

test('o filtro de projetos esconde e devolve os cards', async ({ page }) => {
  const projects = page.locator('#projetos');
  const commercial = projects.locator('button:has(h3)', { hasText: 'Comercial' });
  const education = projects.locator('button:has(h3)', { hasText: 'Educação' });
  await expect(education).not.toHaveCount(0);

  await projects.getByRole('button', { name: 'Comercial', exact: true }).click();
  await expect(education).toHaveCount(0);
  await expect(commercial).not.toHaveCount(0);

  await projects.getByRole('button', { name: 'Todos', exact: true }).click();
  await expect(education).not.toHaveCount(0);
});

test('o modal de projeto abre e fecha com Esc e com o botão', async ({ page }) => {
  const card = page.locator('#projetos button:has(h3)').first();
  const title = await card.locator('h3').innerText();
  const modal = page.getByRole('dialog', { name: title });

  await card.click();
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();

  await card.click();
  await modal.getByRole('button', { name: 'Fechar detalhes do projeto' }).click();
  await expect(modal).toBeHidden();
});

test('o formulário de contato aponta campos inválidos', async ({ page }) => {
  await page.getByRole('textbox', { name: 'E-mail' }).fill('invalido');
  await page.getByRole('button', { name: 'Escrever e-mail' }).click();
  await expect(page.getByText('Informe seu nome.')).toBeVisible();
  await expect(page.getByRole('status')).toBeEmpty();
  await expect(page.getByText('Informe um e-mail válido.')).toBeVisible();
  await expect(page.getByText('Escreva uma mensagem com pelo menos 10 caracteres.')).toBeVisible();

  await page.getByRole('textbox', { name: 'Nome' }).fill('Ana');
  await expect(page.getByText('Informe seu nome.')).toBeHidden();
});

test('o formulário válido abre o e-mail já preenchido', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  const opened: string[] = [];
  cdp.on('Page.frameRequestedNavigation', ({ url }) => opened.push(url));

  const message = page.getByRole('textbox', { name: 'Mensagem' });
  await page.getByRole('textbox', { name: 'Nome' }).fill('Ana & João');
  await page.getByRole('textbox', { name: 'E-mail' }).fill('ana@exemplo.com');
  await message.fill('Olá, Gabriel!\nPodemos conversar? 100% remoto.');
  await page.getByRole('button', { name: 'Escrever e-mail' }).click();

  await expect.poll(() => opened.length).toBe(1);
  const url = new URL(opened[0]);
  expect(url.protocol).toBe('mailto:');
  expect(url.pathname).toBe('gabriel.seibel@hotmail.com');
  expect(url.searchParams.get('subject')).toBe('Contato pelo portfólio: Ana & João');
  expect(url.searchParams.get('body')).toBe(
    'Olá, Gabriel!\r\nPodemos conversar? 100% remoto.\r\n\r\nAna & João\r\nana@exemplo.com',
  );

  // O texto não se perde caso o visitante não tenha app de e-mail.
  await expect(page.getByRole('status')).toContainText('Se nada abriu');
  await expect(message).not.toHaveValue('');
});

test('clicar no menu antes de as seções carregarem leva até elas depois', async ({
  page,
  isMobile,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/assets/Sections-*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: 'commit' });

  if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).click();
  const link = page.getByRole('banner').getByRole('button', { name: 'Contato', exact: true });
  await link.click();
  await expect(page.locator('#contato')).toHaveCount(0);

  release();
  await expect(page.locator('#contato')).toBeInViewport({ timeout: 10_000 });
  // O item ativo do menu acompanha seções que chegaram depois.
  if (!isMobile) await expect(link).toHaveClass(/(^| )text-\(--text-primary\)/);
});

test('se as seções não carregam, o Hero continua e há como recarregar', async ({ page }) => {
  await page.route('**/assets/Sections-*.js', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  await page.unroute('**/assets/Sections-*.js');
  await page.getByRole('button', { name: 'Recarregar página' }).click();
  await expect(page.locator('#sobre')).toBeAttached();
});

test('a imagem de compartilhamento existe em PNG e no tamanho declarado', async ({ page }) => {
  const meta = (property: string) =>
    page.locator(`meta[property="${property}"]`).getAttribute('content');
  const file = new URL((await meta('og:image'))!).pathname.split('/').pop();

  const response = await page.request.get(`/${file}`);
  expect(response.headers()['content-type']).toBe('image/png');
  const body = await response.body();
  // Largura e altura ficam nos bytes 16 a 23 de todo PNG.
  expect(body.readUInt32BE(16)).toBe(Number(await meta('og:image:width')));
  expect(body.readUInt32BE(20)).toBe(Number(await meta('og:image:height')));
  // Acima de uns 300 KB, alguns apps de mensagem podem ignorar a prévia.
  expect(body.length).toBeLessThan(300_000);
});
