// Google blocks account sign-in inside embedded browsers (Electron included).
// We do not hide the app's identity or work around that. Instead we detect sign-in
// navigations and hand the user to their default browser.
function isAuthUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname === 'accounts.google.com' || u.hostname.endsWith('.accounts.google.com');
  } catch { return false; }
}
module.exports = { isAuthUrl };
