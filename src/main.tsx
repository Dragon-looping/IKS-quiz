import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/geist";
import App from "./App";
import "./style.css";

createRoot(document.getElementById("root")!).render(<App />);
