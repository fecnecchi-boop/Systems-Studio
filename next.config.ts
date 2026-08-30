import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // habilita src/app/global-not-found.tsx: com root layouts múltiplos
    // (um por idioma) não existe layout raiz para o 404 herdar, então a
    // página precisa renderizar o próprio <html>. Sem isso, o Next injeta
    // um <html> por cima e o React acusa hydration mismatch.
    globalNotFound: true,
  },
  // há outro lockfile na pasta acima; fixa a raiz neste projeto
  turbopack: { root: __dirname },
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
