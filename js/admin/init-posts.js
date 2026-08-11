import { requireAdmin, wireAdminChrome } from "./auth-guard.js";
import { initAdminPosts } from "./admin-posts.js";

requireAdmin().then((user) => {
    wireAdminChrome(user);
    initAdminPosts();
});