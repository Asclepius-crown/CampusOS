export const OCRIA_WEBVIEW_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script type="module">
      const send = (message) => {
        window.ReactNativeWebView?.postMessage(JSON.stringify(message));
      };

      const fetchBytes = async (url) => {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("Unable to load " + url + " (HTTP " + response.status + ")");
        }
        return new Uint8Array(await response.arrayBuffer());
      };

      const scorePage = (candidate) => {
        const weekdays = new Set(
          candidate.textItems
            .map((item) =>
              item.text.match(/\\b(mon|tue|wed|thu|fri|sat|sun)(?:day)?\\b/i)?.[1]?.toLowerCase(),
            )
            .filter(Boolean),
        ).size;
        const timeRanges = candidate.textItems.reduce(
          (count, item) =>
            count +
            (item.text.match(/\\b\\d{1,2}\\s*(?:am|pm)\\s*[-–—]\\s*\\d{1,2}\\s*(?:am|pm)\\b/gi)
              ?.length ?? 0),
          0,
        );
        return weekdays * 10 + timeRanges;
      };

      try {
        send({ type: "status", message: "Starting offline OCR runtime…" });
        const { default: init, LiteParse, OcriaNano } = await import("./liteparse_wasm.js");
        await init("./liteparse_wasm_bg.wasm");

        send({ type: "status", message: "Loading baked-in OCRia models…" });
        const [det, detMeta, router, recLatinOnnx, recLatinCharset, recLatinMeta] =
          await Promise.all([
            fetchBytes("./models/det.onnx"),
            fetchBytes("./models/det.meta.asset"),
            fetchBytes("./models/router.onnx"),
            fetchBytes("./models/rec_latin.onnx"),
            fetchBytes("./models/rec_latin.charset.asset"),
            fetchBytes("./models/rec_latin.meta.asset"),
          ]);

        const model = OcriaNano.load({
          det,
          detMeta,
          router,
          recLatin: {
            onnx: recLatinOnnx,
            charset: recLatinCharset,
            meta: recLatinMeta,
          },
        });

        const parser = LiteParse.withOcriaNano(
          { ocrEnabled: true, outputFormat: "markdown", maxPages: 30, quiet: true, dpi: 150 },
          model,
        );

        window.parseTimetableUrl = async (requestId, fileUrl) => {
          try {
            const bytes = await fetchBytes(fileUrl);
            const result = await parser.parse(bytes);
            const page = result.pages.reduce(
              (best, candidate) =>
                !best || scorePage(candidate) > scorePage(best) ? candidate : best,
              undefined,
            );

            send({
              type: "result",
              requestId,
              text: result.text,
              textItems:
                page?.textItems.map(({ text, x, y, width, height, words }) => ({
                  text,
                  x,
                  y,
                  width,
                  height,
                  words: words?.map(({ text, x, width }) => ({ text, x, width })),
                })) ?? [],
            });
          } catch (error) {
            send({
              type: "error",
              requestId,
              message: error instanceof Error ? error.message : String(error),
            });
          }
        };

        send({ type: "ready" });
      } catch (error) {
        send({
          type: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      }
    </script>
  </body>
</html>`;
