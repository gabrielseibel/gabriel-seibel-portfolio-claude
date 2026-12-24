/**
 * Versões menores das imagens dos cards, em `assets/projects/small/`, com o
 * nome `<original>-480.webp` e `<original>-720.webp`. São opcionais: sem elas,
 * o card usa a imagem original.
 */
// no-inline: evita que o Vite embuta as menores em base64 dentro do JS.
const originals = import.meta.glob<string>('../assets/projects/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const small = import.meta.glob<string>('../assets/projects/small/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});

const ORIGINAL_WIDTH = 900;

const srcSets = new Map<string, string>();
for (const [path, url] of Object.entries(originals)) {
  const name = path.slice(path.lastIndexOf('/') + 1, -'.webp'.length);
  const candidates = [480, 720].flatMap((width) => {
    const smallUrl = small[`../assets/projects/small/${name}-${width}.webp`];
    return smallUrl ? [`${smallUrl} ${width}w`] : [];
  });
  if (candidates.length > 0) {
    srcSets.set(url, [...candidates, `${url} ${ORIGINAL_WIDTH}w`].join(', '));
  }
}

/** `srcset` para a URL de uma imagem de projeto, se houver versões menores. */
export function projectSrcSet(image: string): string | undefined {
  return srcSets.get(image);
}
