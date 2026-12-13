export const NOTICES_PDF_VIEWER_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; worker-src https://cdn.jsdelivr.net blob:; connect-src https://cdn.jsdelivr.net blob: data:; style-src 'unsafe-inline'; img-src blob: data:;"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
    <style>
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: #f5f5f5;
        font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
        color: #212123;
      }
      #pages {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 12px;
      }
      .page-wrap {
        width: 100%;
        background: #ffffff;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
      }
      canvas {
        display: block;
        width: 100%;
        height: auto;
      }
      #status {
        padding: 24px 16px;
        text-align: center;
        font-size: 13px;
        color: #5c5c5c;
      }
    </style>
  </head>
  <body>
    <div id="status">Preparing PDF viewer…</div>
    <div id="pages"></div>
    <script type="module">
      const send = (payload) => window.ReactNativeWebView?.postMessage(JSON.stringify(payload));
      const statusEl = document.getElementById("status");
      const pagesEl = document.getElementById("pages");
      let pdfjsLib = null;

      async function ensurePdfJs() {
        if (pdfjsLib) return pdfjsLib;
        const mod = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs");
        mod.GlobalWorkerOptions.workerSrc =
          "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";
        pdfjsLib = mod;
        return pdfjsLib;
      }

      window.renderPdfBase64 = async (base64) => {
        try {
          statusEl.style.display = "block";
          statusEl.textContent = "Rendering PDF…";
          pagesEl.innerHTML = "";

          const lib = await ensurePdfJs();
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }

          const pdf = await lib.getDocument({ data: bytes }).promise;
          const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          const targetWidth = Math.max(window.innerWidth - 24, 300);

          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const baseViewport = page.getViewport({ scale: 1 });
            const scale = (targetWidth / baseViewport.width) * dpr;
            const viewport = page.getViewport({ scale });

            const wrap = document.createElement("div");
            wrap.className = "page-wrap";
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            wrap.appendChild(canvas);
            pagesEl.appendChild(wrap);

            const ctx = canvas.getContext("2d");
            await page.render({ canvasContext: ctx, viewport }).promise;
          }

          statusEl.style.display = "none";
          send({ type: "loaded", numPages: pdf.numPages });
        } catch (err) {
          statusEl.style.display = "block";
          statusEl.textContent = "Unable to render PDF.";
          send({ type: "error", message: String(err?.message || err) });
        }
      };

      send({ type: "ready" });
    </script>
  </body>
</html>`;
