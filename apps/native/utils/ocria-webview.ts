export const OCRIA_WEBVIEW_HTML = `<!doctype html>
<html>
  <head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
  <body>
    <script type="module">
      const send = (message) => window.ReactNativeWebView.postMessage(JSON.stringify(message));
      const modelFiles = [
        "det.onnx",
        "det.meta.json",
        "router.onnx",
        "rec_latin.onnx",
        "rec_latin.charset.json",
        "rec_latin.meta.json",
      ];
      const modelBytes = {};
      let nextModelFile = 0;
      let receivedChunks = [];
      let receivedBytes = 0;
      let expectedChunks = 0;

      try {
        send({ type: "status", message: "Loading OCRia-nano-1 on this device…" });
        const { default: init, LiteParse, OcriaNano } = await import(
          "https://esm.sh/@llamaindex/liteparse-wasm@2.23.3"
        );
        send({ type: "status", message: "Starting OCR engine…" });
        await init();

        const requestModelFile = () => {
          if (nextModelFile === modelFiles.length) {
            try {
              const model = OcriaNano.load({
                det: modelBytes["det.onnx"],
                detMeta: modelBytes["det.meta.json"],
                router: modelBytes["router.onnx"],
                recLatin: {
                  onnx: modelBytes["rec_latin.onnx"],
                  charset: modelBytes["rec_latin.charset.json"],
                  meta: modelBytes["rec_latin.meta.json"],
                },
              });
              const parser = LiteParse.withOcriaNano(
                { ocrEnabled: true, outputFormat: "markdown", maxPages: 30, quiet: true, dpi: 150 },
                model,
              );
              window.parseTimetable = async (base64) => {
                try {
                  const binary = atob(base64);
                  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
                  const result = await parser.parse(bytes);
                  const scorePage = (candidate) => {
                    const weekdays = new Set(
                      candidate.textItems
                        .map((item) => item.text.match(/\b(mon|tue|wed|thu|fri|sat|sun)(?:day)?\b/i)?.[1]?.toLowerCase())
                        .filter(Boolean),
                    ).size;
                    const timeRanges = candidate.textItems.reduce(
                      (count, item) =>
                        count +
                        (item.text.match(/\b\d{1,2}\s*(?:am|pm)\s*[-–—]\s*\d{1,2}\s*(?:am|pm)\b/gi)?.length ?? 0),
                      0,
                    );
                    return weekdays * 10 + timeRanges;
                  };
                  const page = result.pages.reduce(
                    (best, candidate) =>
                      !best || scorePage(candidate) > scorePage(best) ? candidate : best,
                    undefined,
                  );
                  send({
                    type: "result",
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
                    message: error instanceof Error ? error.message : String(error),
                  });
                }
              };
              send({ type: "ready" });
            } catch (error) {
              send({ type: "error", message: error instanceof Error ? error.message : String(error) });
            }
            return;
          }
          receivedChunks = [];
          receivedBytes = 0;
          expectedChunks = 0;
          send({ type: "model-file-request", name: modelFiles[nextModelFile] });
        };

        window.receiveOcriaChunk = (name, index, total, base64) => {
          try {
            if (index === 0) expectedChunks = total;
            const binary = atob(base64);
            const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
            receivedChunks.push(bytes);
            receivedBytes += bytes.length;
            if (index + 1 < expectedChunks) {
              send({ type: "model-file-next-chunk", name });
              return;
            }

            const complete = new Uint8Array(receivedBytes);
            let offset = 0;
            for (const chunk of receivedChunks) {
              complete.set(chunk, offset);
              offset += chunk.length;
            }
            modelBytes[name] = complete;
            receivedChunks = [];
            nextModelFile += 1;
            send({ type: "model-file-loaded", name });
            requestModelFile();
          } catch (error) {
            send({ type: "error", message: error instanceof Error ? error.message : String(error) });
          }
        };
        send({ type: "status", message: "Loading bundled OCRia model…" });
        requestModelFile();
      } catch (error) {
        send({ type: "error", message: error instanceof Error ? error.message : String(error) });
      }
    </script>
  </body>
</html>`;
