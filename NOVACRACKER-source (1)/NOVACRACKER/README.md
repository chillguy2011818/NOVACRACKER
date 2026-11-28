# NOVACRACKER
Electron app that loads the real YouTube site with a monochrome theme, animations and a customization panel.

## Get "NOVACRACKER Setup.exe" without installing anything
1. Create a free GitHub account and a new private repository.
2. Upload ALL files of this folder (including the hidden .github folder) to it.
3. Open the Actions tab -> "Build NOVACRACKER installer" -> Run workflow.
4. After ~5 minutes download the "NOVACRACKER-Setup" artifact (a zip containing NOVACRACKER Setup.exe).

## Or build locally (needs Node.js 20+)
npm install
npm run dist   -> dist/NOVACRACKER Setup.exe

## Google sign-in
Google blocks account sign-in inside embedded browsers (the "use another browser" message). NOVACRACKER does not
spoof its browser identity or bypass this. Clicking "Sign in" shows an explanation and offers to open YouTube in
your default browser. NOVACRACKER never sees or stores Google passwords.
Limitation: a session created in an external browser cannot be transferred into the embedded window, so the embedded
YouTube stays signed out (no subscriptions, history or personalised recommendations).
