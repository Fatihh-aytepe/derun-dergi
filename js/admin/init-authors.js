import { requireAdmin, wireAdminChrome } from "./auth-guard.js";
import { initAdminAuthors } from "./admin-authors.js";

requireAdmin().then((user) => {
    wireAdminChrome(user);
    initAdminAuthors();
});
