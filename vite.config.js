import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, process.cwd(), "PORT");
  return {
    server: {
      fs: {
        deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.local/**"],
      },
      proxy: { "/api": "http://127.0.0.1:" + (PORT || 3000) },
    },
  };
});
