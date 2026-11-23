// Lee src/content/guias/<slug>.md: el contenido que escriben los ayudantes para cada cargo.
// Cada sección va con un título ## (Primeros pasos, Con quién trabajas, Pro tips, Ideas a realizar,
// Herramientas, Enlaces útiles, Preguntas frecuentes). Si una sección no está en el archivo, no aparece en la página.
const modulos = import.meta.glob('../content/guias/*.md', { eager: true });

export function getGuia(slug) {
  const mod = modulos[`../content/guias/${slug}.md`];
  if (!mod) return null;
  const secciones = mod.getHeadings().filter((h) => h.depth === 2);
  if (secciones.length === 0) return null;
  return { Content: mod.Content, secciones };
}
