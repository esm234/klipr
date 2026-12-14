import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import RecordingPillApp from "./RecordingPillApp";
import "./styles/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RecordingPillApp />
  </StrictMode>
);
