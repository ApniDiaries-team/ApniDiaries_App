let lastNavKey = null;
let lastNavTime = 0;

const SINGLETON_PATHS = new Set([
  "/landing",
  "/community-posts",
  "/chat-list",
  "/search-user",
  "/personal-profile",
  "/trips",
  "/my-trips",
  "/cities",
  "/packages",
  "/bike-rentals",
  "/hostels",
  "/notifications",
  "/settings",
  "/contact-us",
  "/create-post",
  "/edit-personal-details",
  "/(protected)/pair-device",
  "/(protected)/calls",
  "/calls",
  "/login",
  "/signup",
  "/forgot-password",
  "/forgotPassword",
  "/home",
]);

function getPathname(target) {
  if (typeof target === "string") return target.split("?")[0];
  if (target && typeof target === "object") return target.pathname || "";
  return "";
}

/**
 * Serializes an Expo Router href (string or { pathname, params }) into a stable key.
 */
function buildNavKey(target) {
  if (typeof target === "string") return target;
  if (!target || typeof target !== "object") return String(target);
  const pathname = target.pathname || "";
  const params = target.params || {};
  const sortedParams = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k] ?? ""}`)
    .join("&");
  return sortedParams ? `${pathname}?${sortedParams}` : pathname;
}

/**
 * Guarded navigation that prevents stacking duplicate copies of the same page
 * when a button is tapped multiple times while a screen is opening.
 *
 * Uses `router.navigate` for singleton screens (or repeated identical keys) so
 * React Navigation never stacks multiple identical routes on top of each other.
 */
export function safePush(
  router,
  target,
  { cooldownMs = 2500, burstMs = 550 } = {},
) {
  if (!router || !target) return false;
  const now = Date.now();
  const key = buildNavKey(target);
  const pathname = getPathname(target);

  if (key === lastNavKey && now - lastNavTime < cooldownMs) {
    return false;
  }
  if (now - lastNavTime < burstMs) {
    return false;
  }

  const shouldUseNavigate =
    SINGLETON_PATHS.has(pathname) || key === lastNavKey;

  lastNavKey = key;
  lastNavTime = now;

  if (shouldUseNavigate && typeof router.navigate === "function") {
    router.navigate(target);
  } else {
    router.push(target);
  }
  return true;
}

/**
 * Guarded router.navigate for tab/singleton routes.
 */
export function safeNavigate(router, target, { cooldownMs = 600 } = {}) {
  if (!router || !target) return false;
  const now = Date.now();
  const key = buildNavKey(target);

  if (key === lastNavKey && now - lastNavTime < cooldownMs) {
    return false;
  }

  lastNavKey = key;
  lastNavTime = now;
  router.navigate(target);
  return true;
}
