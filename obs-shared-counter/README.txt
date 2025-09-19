OBS Shared Counter (Spacebar Remote → OBS Overlay)
====================================================

What this is
------------
- A tiny Node server with WebSockets.
- **Remote page**: your friend presses Space (or clicks +1) to increment.
- **Overlay page**: you load this in an OBS Browser Source and it updates live.
- Works locally (LAN) or on your website/VPS.

Quick start
-----------
1) Extract the folder.
2) Open a terminal in the folder.
3) Run:
   npm install
   npm start
4) Open these in your browser:
   - Overlay (for OBS):  http://localhost:3000/overlay.html
   - Remote (for friend): http://localhost:3000/remote.html

Rooms (multiple counters)
-------------------------
- You can run multiple independent counters using a "room" name.
- Example:
  - OBS overlay URL:  http://localhost:3000/overlay.html?room=outside
  - Remote URL:       http://localhost:3000/remote.html?room=outside

Security (optional)
-------------------
- Set an environment variable SECRET to require a shared secret on mutations:
  - Windows (PowerShell):  $env:SECRET="mysecret"; npm start
  - macOS/Linux (bash):    SECRET="mysecret" npm start
- Then give your friend the remote URL with that secret prefilled:
  http://yourhost:3000/remote.html?room=outside&secret=mysecret

Use in OBS
----------
- Add **Browser Source** → URL:
  http://localhost:3000/overlay.html?room=outside
- Set custom width/height as needed. Background is transparent by default.

Host it on your site / share over the internet
----------------------------------------------
- Deploy on any Node-friendly host (VPS, Render, Railway, Fly.io, etc.).
- Or port-forward your PC (or use Cloudflared/Ngrok) and send your friend the **remote** link.
- You point your OBS Browser Source to the **overlay** link.

API (optional)
--------------
- GET /count?room=NAME  → {"room":"NAME","count":N}

Notes
-----
- Counter values are in-memory. Restarting the server resets them to 0.
- If you need persistence, I can add a tiny JSON file save.
