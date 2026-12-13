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
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetWidth = Math.max(window.innerWidth - 24, 300);

          const page1 = await pdf.getPage(1);
          const p1Base = page1.getViewport({ scale: 1 });
          const defaultAspect = p1Base.height / Math.max(p1Base.width, 1);

          const renderedPages = new Set();
          const queuedPages = new Set();
          const renderQueue = [];
          let rendering = false;

          const processQueue = async () => {
            if (rendering) return;
            rendering = true;
            try {
              while (renderQueue.length > 0) {
                const { pageNum, wrap } = renderQueue.shift();
                queuedPages.delete(pageNum);
                if (renderedPages.has(pageNum)) continue;
                renderedPages.add(pageNum);

                const page = pageNum === 1 ? page1 : await pdf.getPage(pageNum);
                const baseViewport = page.getViewport({ scale: 1 });
                const scale = (targetWidth / baseViewport.width) * dpr;
                const viewport = page.getViewport({ scale });

                const canvas = document.createElement("canvas");
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                wrap.style.minHeight = "0px";
                wrap.innerHTML = "";
                wrap.appendChild(canvas);

                const ctx = canvas.getContext("2d");
                await page.render({ canvasContext: ctx, viewport }).promise;
              }
            } finally {
              rendering = false;
            }
          };

          const enqueuePage = (pageNum, wrap) => {
            if (renderedPages.has(pageNum) || queuedPages.has(pageNum)) return;
            queuedPages.add(pageNum);
            renderQueue.push({ pageNum, wrap });
            void processQueue();
          };

          const wraps = [];
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const wrap = document.createElement("div");
            wrap.className = "page-wrap";
            wrap.dataset.page = String(pageNum);
            wrap.style.minHeight = Math.round(targetWidth * defaultAspect) + "px";
            pagesEl.appendChild(wrap);
            wraps.push({ pageNum, wrap });
          }

          if (typeof IntersectionObserver !== "undefined") {
            const observer = new IntersectionObserver(
              (entries) => {
                for (const entry of entries) {
                  if (!entry.isIntersecting) continue;
                  const pageNum = Number(entry.target.dataset.page);
                  enqueuePage(pageNum, entry.target);
                  if (pageNum + 1 <= pdf.numPages) {
                    enqueuePage(pageNum + 1, wraps[pageNum].wrap);
                  }
                  observer.unobserve(entry.target);
                }
              },
              { rootMargin: "300px 0px" }
            );
            for (const item of wraps) {
              observer.observe(item.wrap);
            }
          } else {
            for (const item of wraps) {
              enqueuePage(item.pageNum, item.wrap);
            }
          }

          if (wraps.length > 0) {
            enqueuePage(1, wraps[0].wrap);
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
