import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { ClerkRoot } from "@/auth/clerk-root";
import "@/styles/global.css";

const root = document.getElementById("root");
if (!root) throw new Error("Edufinity root element was not found.");

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <ClerkRoot />
    </BrowserRouter>
  </StrictMode>,
);
