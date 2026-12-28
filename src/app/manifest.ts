import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "سيل كاردز — كارت ولاء لمحلك",
    short_name: "سيل كاردز",
    description: "كروت ولاء رقمية للكافيهات والمحلات بدون تطبيق.",
    start_url: "/app",
    display: "standalone",
    background_color: "#FBF8F4",
    theme_color: "#A8532A",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
