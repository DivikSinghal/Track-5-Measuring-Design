import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
// https://vitejs.dev/config/
export default defineConfig(function (_a) {
    var mode = _a.mode;
    var env = loadEnv(mode, ".", "");
    var apiKey = env.ANTHROPIC_API_KEY || "";
    return {
        plugins: [react()],
        server: {
            port: 5173,
            proxy: {
                "/api/anthropic": {
                    target: "https://api.anthropic.com",
                    changeOrigin: true,
                    rewrite: function (p) { return p.replace(/^\/api\/anthropic/, ""); },
                    configure: function (proxy) {
                        proxy.on("proxyReq", function (proxyReq) {
                            if (apiKey)
                                proxyReq.setHeader("x-api-key", apiKey);
                            proxyReq.setHeader("anthropic-version", "2023-06-01");
                        });
                    },
                },
            },
        },
    };
});
