import { requireAdmin, wireAdminChrome } from "./auth-guard.js";
import { initAdminSiteConfig } from "./admin-site-config.js";

requireAdmin().then((user) => {
    wireAdminChrome(user);
    initAdminSiteConfig();
});