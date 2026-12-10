import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le bouton flottant des outils de dev recouvre le pied fixe mobile du questionnaire
  // (bouton « Précédent ») : désactivé. Les erreurs restent affichées en surimpression.
  devIndicators: false,

  webpack(config, { dev }) {
    if (dev) {
      // Les captures et rapports Playwright écrits pendant les tests ne doivent pas
      // relancer la compilation (sinon : manifestes manquants et tests instables).
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/.next/**",
          "**/tests/**",
          "**/test-results/**",
          "**/playwright-report/**",
        ],
      };
    }
    return config;
  },
};

export default nextConfig;
