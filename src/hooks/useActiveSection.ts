import { useEffect, useState } from 'react';

/**
 * Observa as seções da página e retorna o id daquela mais visível no viewport,
 * usado para destacar o item ativo da navbar. `ready` muda quando as seções
 * carregadas depois do Hero entram na página, para que passem a ser observadas.
 */
export function useActiveSection(sectionIds: string[], ready: boolean) {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? '');

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-35% 0px -55% 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionIds, ready]);

  return activeId;
}
