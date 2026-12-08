# TV Command Centre
Copy `.env.example` to `.env`, set WEBHOOK_SECRET (openssl rand -hex 32), and set BBC_EMBED_URL to an official embeddable YouTube video URL. Run `docker compose up --build -d`. Open http://localhost:8080 in a dedicated Chromium kiosk profile. For unattended sound on a dedicated device, launch Chromium with `--kiosk --autoplay-policy=no-user-gesture-required http://localhost:8080`. Browser/YouTube policies and embedding restrictions can still prevent playback; test on the TV. No dashboard controls; OS/browser kiosk restrictions are separate. For another LAN device change the port binding to a trusted LAN interface and firewall it; no public exposure because reads are unauthenticated.

## Sales (GBP)
POST /api/webhook with X-Webhook-Secret and JSON:
`{"type":"sale","amount":125.50,"source":"Dibs","id":"order-123"}`
Amounts are incremental, not totals. Use unique stable IDs for retry deduplication. London calendar day/month, receipt time. Persistent Docker volume.

## Alerts
`{"type":"alert","severity":"critical","title":"Server offline","message":"Production health check failed","source":"Monitoring","id":"incident-123"}`
Severity info, success, warning, critical controls colour and sound. Alerts queue in arrival order, show for ten seconds each, then enter history. Latest 200 stored; deduplication only while retained. On reconnect persisted alerts appear in history without replay. Sales are not alerts. Market widgets require internet and may be delayed or blocked. The separate breaking-news API panel was removed to match the supplied TV layout. No API key needed for charts.
