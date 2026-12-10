import type { MetadataRoute } from "next";

// Permite instalar Atlas en el celular con su ícono (cobre sobre grafito).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atlas Finance",
    short_name: "Atlas",
    description: "Tu cartera, gráficos, noticias y un analista con IA en un solo lugar.",
    start_url: "/",
    display: "standalone",
    background_color: "#15181f",
    theme_color: "#15181f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
