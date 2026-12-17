import { mount } from "svelte";
import "@fontsource-variable/epilogue";
import "./app.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
