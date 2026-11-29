# RALLY — 3D Table Tennis

RALLY is a Node.js + Express + Socket.IO game. Open the 3D match on a TV/laptop, scan the QR code with a phone, and use the phone's tilt and motion sensors as a racket controller.

**Made by Onnistus Lopes**

## Files and folders

Keep this exact structure in the GitHub repository:

```text
RALLY/
├── server.js
├── package.json
├── render.yaml
├── .gitignore
├── README.md
├── test-physics.js
└── public/
    ├── index.html
    ├── about.html
    ├── tv.html
    ├── phone.html
    └── rally-core.js
```

Do not move the HTML files out of `public`. Do not rename `public` with a capital P.

## Run locally

1. Install Node.js 18 or newer.
2. Open a terminal in this project folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000` on the computer. The main game is `/tv` and the phone page is `/phone`.

Phone motion sensors require a secure HTTPS context. A plain `http://` LAN address is blocked by some iPhones and Android browsers. For motion control, use the deployed Render `https://` address. The phone's backup hit button can be used if motion permission or sensors are unavailable.

## Publish on Render

1. Upload the contents of this folder to the root of a GitHub repository. The `server.js` and `package.json` files must be at the top level; keep all five browser files inside the lowercase `public` folder.
2. In Render, choose **New + → Web Service** and connect the GitHub repository.
3. Choose the Node runtime. Use:
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
4. Deploy. Render reads `render.yaml` too, which declares the same service settings.
5. Open the public Render HTTPS URL. The landing page is `/`; the game is `/tv`; the phone controller is `/phone`; About Us is `/about`.

This must be a Render **Web Service**, not a Static Site, because the game uses a running Node server and Socket.IO/WebSocket connections. Render's free service may sleep after roughly 15 minutes without activity; the first visit after it sleeps can take around a minute to wake up. TV browsers need internet access to load the pinned Three.js and QR-code libraries from jsDelivr (with a cdnjs fallback).

## How to play

1. Open the website on the TV/laptop and choose Easy, Medium or Hard.
2. Scan the QR code using the phone. If needed, type the room code into `/phone`.
3. Tap **Enable Motion Controls** and grant the browser's Motion & Orientation permissions.
4. Tilt left/right to move the racket. Swing forward to hit. If motion is unavailable, use **Backup Hit Button**.
5. Laptop keyboard fallback: Left/Right arrows move the racket; Space makes a normal swing; Shift+Space makes a power swing.

## Rules

- First to 11 points, win by 2.
- Service changes every 2 points, and every point after 10–10.
- A serve must bounce on the server's half and then the receiver's half.
- During a rally, the ball must bounce once on the receiver's half before it is returned.
- Net, out, long, missed return and a second bounce lose the point.

## Troubleshooting

- **Motion permission denied:** Open your phone browser's site settings and allow Motion & Orientation / Motion sensors. Reload the HTTPS page and tap Enable Motion Controls again.
- **No motion events:** Check that the browser has motion permission, disable sensor-blocking privacy settings for this site, and try Chrome on Android or Safari on iOS. The page reports if no events arrive within 1.5 seconds.
- **Motion button says HTTPS required:** Use the deployed Render `https://` address. Plain HTTP LAN addresses are not secure contexts for many phone browsers.
- **QR code does not appear:** Check internet access and the cdnjs QR library. Use the room code and manual phone URL shown below the QR area if the QR library is unavailable.
- **3D scene does not appear:** The TV needs internet access to load Three.js from jsDelivr (with a cdnjs fallback). Reload after the connection is restored.
- **Phone cannot connect:** Keep the TV page open, refresh the phone page, scan the current room QR, and check that the Render service is running. A short TV disconnect is retained for 45 seconds to allow room resume.
- **First Render visit is slow:** The free service may be sleeping and needs time to wake.

## About Us

RALLY is a phone-controlled 3D table tennis project.

**Made by Onnistus Lopes**

## Release notes (patched build)
- Fixed: undeclared variables that stopped START MATCH from working and blocked all 3D rendering.
- Fixed: bot movement prediction used the wrong distance, so the bot drifted to the wrong side on fast balls.
- Fixed: legal deep balls (landing near the end line) were wrongly called LONG.
- Fixed: the player no longer returns balls that are far from the racket (move the racket with tilt).
- Fixed: ball sinking into the table, ball passing through the net, floating hands, dead ball falling through the table.
- Fixed: TV status showing "waiting" after a reconnect when the phone was still paired.
- Improved: sound effects (noise + tone hits, bounces, net, jingles, ambience); Three.js now loads from a pinned jsDelivr build.
