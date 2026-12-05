import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DayStack",
    short_name: "DayStack",
    description: "Fast daily command center for Today, Prep, Gym, and Work.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#09090B",
    theme_color: "#09090B",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Today",
        short_name: "Today",
        description: "Daily progress, essentials, and today's focus",
        url: "/",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Prep",
        short_name: "Prep",
        description: "Study roadmap tracks and 12-week heatmap",
        url: "/prep",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Gym",
        short_name: "Gym",
        description: "Workout split, fuel staples, and weight log",
        url: "/gym",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Work",
        short_name: "Work",
        description: "Fast work tasks and brain dump",
        url: "/work",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}
