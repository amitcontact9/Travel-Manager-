# Travel Manager

A personal business-travel app: trips across countries and cities, forex requisition, bill scanning, expenses,
daily allowance and policy caps, settlement, Excel/PDF statements with signature, forex return letter.

- **Works offline** after the first visit (install: Safari → Share → Add to Home Screen).
- **Private by design:** everything is saved only on the device that uses it (IndexedDB). Nothing is sent to any
  server. Each person who opens the link gets their own empty app. Use *Backup & restore* to keep a copy.
- **Online extras:** free weather (Open-Meteo) and exchange rates (ECB via Frankfurter, open.er-api.com).
- **Smart features (optional):** add your own Anthropic API key under *Smart features* to let Claude read bills and
  tickets, search hotels with ratings, prepare meeting briefs and run the Concierge. The key stays on the device.

Libraries (bundled in `lib/`): ExcelJS, jsPDF, jsPDF-AutoTable, JSZip, PDF.js. Fonts: Archivo, Playfair Display (SIL OFL).
