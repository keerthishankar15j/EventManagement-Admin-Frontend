import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./api/axiosConfig";
import "./index.css";
import App from "./App.jsx";
import "./styles/AdminTheme.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);