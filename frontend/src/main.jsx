import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=JetBrains+Mono:wght@500&family=Lexend:wght@500;600;700&family=Public+Sans:wght@400;500;600&display=swap";

// Muat Google Fonts secara non-blocking & patuh CSP (tanpa inline onload)
if (typeof document !== "undefined" && !document.querySelector(`link[href="${GOOGLE_FONTS_HREF}"]`)) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = GOOGLE_FONTS_HREF;
  document.head.appendChild(link);
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
