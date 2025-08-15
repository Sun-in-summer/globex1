import "../css/styles.css";
import { UserListApp } from "./user-list-app";

document.addEventListener("DOMContentLoaded", () => {
  const app = new UserListApp();

  window.userApp = app;
});