import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tax Beam CRM & Sales Platform",
    short_name: "Tax Beam CRM",
    description: "Tax Beam leads, calling, pipeline stages, tasks, follow-ups, and Customer Portal.",
    start_url: "/login",
    display: "standalone",
    background_color: "#F6F7F2",
    theme_color: "#D2EE39",
    icons: [
      {
        src: "/icons/taxbeam-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
