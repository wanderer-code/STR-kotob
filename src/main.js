import Alpine from "alpinejs";
import "@fontsource-variable/vazirmatn";
import "@fontsource/noto-naskh-arabic/500.css";
import "@fontsource/noto-naskh-arabic/700.css";
import "./styles.css";
import { libraryApp } from "./app.js";

Alpine.data("libraryApp", libraryApp);

window.Alpine = Alpine; // handy for debugging from the console
Alpine.start();
