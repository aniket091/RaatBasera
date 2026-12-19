import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Raat Basera",
    short_name: "Raat Basera",
    description: "Report someone sleeping out in the cold and get them to a night shelter with a free bed.",
    start_url: "/",
    display: "standalone",
    background_color: "#101114",
    theme_color: "#101114",
    id: "/",
    lang: "en",
    orientation: "portrait",
    categories: ["social", "utilities"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Report someone", url: "/report/" },
      { name: "Volunteer map", url: "/volunteer/" },
    ],
  };
}
