import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import DockApp from "./DockApp";
import "./styles/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DockApp />
  </StrictMode>
);
