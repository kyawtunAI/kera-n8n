import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app is per-user and dynamic (auth + DB reads on every request),
  // so we opt OUT of Next 16's cache-by-default model to keep behaviour predictable.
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
