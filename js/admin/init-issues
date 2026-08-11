import { requireAdmin, wireAdminChrome } from "./auth-guard.js";
import { initAdminIssues } from "./admin-issues.js";

requireAdmin().then((user) => {
  wireAdminChrome(user);
  initAdminIssues();
});