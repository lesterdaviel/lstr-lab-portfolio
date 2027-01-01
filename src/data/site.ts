// Datos personales, contacto y capacidades. Un campo vacío ('') oculta su enlace en toda la web.

export const site = {
  brand: 'LSTR LAB',
  registered: false, // ← true solo si LSTR está inscrita como marca: añade ® al logotipo
  name: 'Lester Gutiérrez',
  year: '2027',
  github: 'https://github.com/lesterdaviel',
  linkedin: '', // ← pegar aquí la URL real de LinkedIn
  email: 'glester872@gmail.com', // público: también aparece en el CV
  cv: 'cv/lester-gutierrez-cv.pdf', // archivo dentro de /public
};

/** Herramientas que aparecen en el código de los proyectos publicados. */
export const tools = [
  'TypeScript', 'Astro', 'Next.js', 'React', 'Vite', 'Tailwind CSS', 'Three.js', 'GSAP', 'Phaser',
  'Blender', 'Python', 'Playwright', 'Claude Code', 'Codex',
];

type Capability = { en: string; es: string };
export const capabilities: { applied: Capability[]; background: Capability[]; learning: Capability[] } = {
  applied: [
    { en: 'Creative Development', es: 'Desarrollo creativo' },
    { en: 'AI-Assisted Workflows', es: 'Flujos de trabajo asistidos por IA' },
    { en: 'Interactive Web Experiences', es: 'Experiencias web interactivas' },
    { en: 'Game Design', es: 'Diseño de videojuegos' },
    { en: 'Real-Time Graphics', es: 'Gráficos en tiempo real' },
  ],
  background: [
    { en: 'Retail & Consumer Experience', es: 'Retail y experiencia de cliente' },
    { en: 'Digital Marketing', es: 'Marketing digital' },
  ],
  learning: [{ en: 'Data & Analytics', es: 'Datos y analítica' }],
};
