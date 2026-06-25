import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Track5Unified from "./Track5Unified";
import { installStorageShim } from "./storage";
import "./index.css";

// Provide a browser-local persistence backend before the app mounts.
installStorageShim();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Track5Unified />
  </StrictMode>
);
