import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fashionex — STYLE AI",
    short_name: "Fashionex",
    description: "Your Style. Your Confidence. Our AI.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0c0c10",
    icons: [
      {
        src: "/images/hero-editorial.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
