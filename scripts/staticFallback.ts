import { portfolioProjects } from "../src/portfolioProjects";
import { PORTRAIT_SIZES, PROJECT_SIZES, variantSrcSet } from "../src/imageVariants";

const escape = (text: string) => text.replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

/** Keep the selected projects and contact links available before JavaScript loads. */
export function staticFallback(base: string) {
  const srcSet = (relativePath: string, width: number, format: "avif" | "webp") =>
    variantSrcSet(relativePath, width, format, path => `${base}${path}`);

  return `<main class="static-fallback">
    <h1>Kushal Mamillapalli</h1><p>I build recommendation systems and the infrastructure behind them.</p>
    <section><picture><source type="image/avif" srcset="${srcSet("images/portrait.jpg", 960, "avif")}" sizes="${PORTRAIT_SIZES}" /><source type="image/webp" srcset="${srcSet("images/portrait.jpg", 960, "webp")}" sizes="${PORTRAIT_SIZES}" /><img src="${base}images/portrait.jpg" alt="Kushal outdoors in New York" width="280" height="280" decoding="async" /></picture><h2>Curious about how things connect.</h2><p>Data Engineer at Spotify, working on personalization pipelines. NYU Tandon CS ’26.</p><p>I enjoy working in data and ML because the problems often come down to scale and speed.</p></section>
    <section><h2>Selected work</h2><div class="project-grid">${portfolioProjects.map(project => {
      const media = project.image && project.width && project.height && project.alt
        ? `<noscript><picture><source type="image/avif" srcset="${srcSet(`images/projects/${project.image}`, project.width, "avif")}" sizes="${PROJECT_SIZES}" /><source type="image/webp" srcset="${srcSet(`images/projects/${project.image}`, project.width, "webp")}" sizes="${PROJECT_SIZES}" /><img src="${base}images/projects/${escape(project.image)}" alt="${escape(project.alt)}" width="${project.width}" height="${project.height}" loading="lazy" decoding="async" /></picture></noscript>`
        : "";
      return `<article><a href="${escape(project.href)}">${media}<h3>${escape(project.name)}</h3><p>${escape(project.description)}</p></a></article>`;
    }).join("")}</div></section>
    <section><h2>Let’s talk.</h2><p><a href="mailto:kushalmam06@gmail.com">kushalmam06@gmail.com</a></p><p><a href="${base}documents/kushal-mamillapalli-resume.pdf">Résumé (PDF)</a> · <a href="https://github.com/Techdude01">GitHub</a> · <a href="https://linkedin.com/in/kushal-mamillapalli">LinkedIn</a></p><p><a href="${base}privacy/">Privacy</a></p></section>
  </main>`;
}
