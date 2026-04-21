import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { StartupErrorBoundary } from "./components/startup/StartupErrorBoundary";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <StartupErrorBoundary>
      <App />
    </StartupErrorBoundary>
  </React.StrictMode>,
);
