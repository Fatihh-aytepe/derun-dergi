import { requireAdmin, wireAdminChrome } from "./auth-guard.js";
requireAdmin().then(wireAdminChrome);