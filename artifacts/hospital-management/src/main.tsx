import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { configureApi } from "./lib/api-config";

configureApi();

createRoot(document.getElementById("root")!).render(<App />);
