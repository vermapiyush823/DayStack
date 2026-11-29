import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DayStack",
    short_name: "DayStack",
    description: "Personal command center for Work, Study, and Fitness.",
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
        name: "Quick Add",
        short_name: "Quick Add",
        description: "Capture a task, study topic, or meal",
        url: "/?quickAdd=true",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Log Workout",
        short_name: "Workout",
        description: "Jump straight to Fitness & Workout logging",
        url: "/?tab=fitness",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Weekly Review",
        short_name: "Review",
        description: "View 7-day execution recap and Brag Doc",
        url: "/review",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}
