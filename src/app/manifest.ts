import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Swiggy Family FlexPay",
    short_name: "FlexPay",
    description:
      "Your family supports. You decide how to pay the rest. Parent-authorised food contributions with flexible UPI and cash checkout.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#FFF8F5",
    theme_color: "#FF5200",
    categories: ["food", "finance", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
