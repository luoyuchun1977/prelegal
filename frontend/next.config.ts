import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static: templates are read at build time and nothing the user types leaves the browser.
  output: "export",
  // Exports /platform/index.html, which the backend can serve at /platform/.
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
