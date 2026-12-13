package expo.modules.ocrialocalserver

import android.content.Context
import android.net.Uri
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.BufferedReader
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.io.InputStream
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.URI
import java.security.SecureRandom
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

private const val STREAM_BUFFER_SIZE = 64 * 1024

private val MODEL_MIME_TYPES = mapOf(
  "det.onnx" to "application/octet-stream",
  "det.meta.asset" to "application/json; charset=utf-8",
  "router.onnx" to "application/octet-stream",
  "rec_latin.onnx" to "application/octet-stream",
  "rec_latin.charset.asset" to "application/json; charset=utf-8",
  "rec_latin.meta.asset" to "application/json; charset=utf-8",
)

class OcriaLocalServerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.AppContextLost()

  private val serverLock = Any()
  private var serverSocket: ServerSocket? = null
  private var executor: ExecutorService? = null
  private var port: Int = 0
  private var token: String = ""

  @Volatile
  private var htmlBytes: ByteArray = ByteArray(0)

  private val registeredFiles = ConcurrentHashMap<String, String>()

  override fun definition() = ModuleDefinition {
    Name("OcriaLocalServer")

    AsyncFunction("startServer") { html: String ->
      ensureStarted(html)
    }

    AsyncFunction("registerFile") { uri: String ->
      val currentBaseUrl = synchronized(serverLock) {
        if (serverSocket == null || serverSocket!!.isClosed || port <= 0 || token.isEmpty()) {
          throw IllegalStateException("OCRia local server is not running.")
        }
        "http://127.0.0.1:$port/$token"
      }
      val fileId = UUID.randomUUID().toString()
      registeredFiles[fileId] = uri
      "$currentBaseUrl/files/$fileId"
    }

    AsyncFunction("unregisterFile") { fileUrlOrId: String ->
      val fileId = fileUrlOrId.substringAfterLast("/").substringBefore("?")
      if (fileId.isNotEmpty()) {
        registeredFiles.remove(fileId)
      }
    }

    AsyncFunction("stopServer") {
      stopServerInternal()
    }

    OnDestroy {
      stopServerInternal()
    }
  }

  private fun ensureStarted(html: String): Map<String, String> {
    synchronized(serverLock) {
      htmlBytes = html.toByteArray(Charsets.UTF_8)
      val existing = serverSocket
      if (existing != null && !existing.isClosed && port > 0 && token.isNotEmpty()) {
        return mapOf("baseUrl" to "http://127.0.0.1:$port/$token")
      }

      val randomBytes = ByteArray(16)
      SecureRandom().nextBytes(randomBytes)
      val generatedToken = randomBytes.joinToString("") { "%02x".format(it) }
      val socket = ServerSocket(0, 64, InetAddress.getByName("127.0.0.1"))
      val pool = Executors.newCachedThreadPool()

      serverSocket = socket
      executor = pool
      port = socket.localPort
      token = generatedToken

      val acceptThread = Thread {
        while (!socket.isClosed) {
          try {
            val client = socket.accept()
            pool.execute { handleClient(client, generatedToken) }
          } catch (_: IOException) {
            break
          }
        }
      }
      acceptThread.name = "OcriaLocalServerAccept"
      acceptThread.isDaemon = true
      acceptThread.start()

      return mapOf("baseUrl" to "http://127.0.0.1:$port/$generatedToken")
    }
  }

  private fun stopServerInternal() {
    synchronized(serverLock) {
      registeredFiles.clear()
      try {
        serverSocket?.close()
      } catch (_: IOException) {
        // Ignore close errors during shutdown.
      }
      serverSocket = null
      port = 0
      token = ""
      executor?.shutdownNow()
      executor = null
    }
  }

  private fun handleClient(client: Socket, expectedToken: String) {
    client.use { socket ->
      try {
        socket.soTimeout = 10_000
        val reader = BufferedReader(InputStreamReader(socket.getInputStream(), Charsets.ISO_8859_1))
        val requestLine = reader.readLine() ?: return
        while (true) {
          val line = reader.readLine() ?: break
          if (line.isEmpty()) break
        }

        val parts = requestLine.split(" ")
        if (parts.size < 2) {
          sendError(socket.getOutputStream(), "400 Bad Request", "Bad request")
          return
        }

        val method = parts[0].uppercase()
        val isHead = method == "HEAD"
        if (method != "GET" && !isHead) {
          sendError(socket.getOutputStream(), "405 Method Not Allowed", "Method not allowed")
          return
        }

        val rawPath = parts[1].substringBefore("?")
        val prefix = "/$expectedToken/"
        if (!rawPath.startsWith(prefix)) {
          sendError(socket.getOutputStream(), "403 Forbidden", "Forbidden")
          return
        }

        val route = rawPath.removePrefix(prefix)
        val out = BufferedOutputStream(socket.getOutputStream(), STREAM_BUFFER_SIZE)

        when {
          route.isEmpty() || route == "index.html" -> {
            sendBytes(
              out = out,
              contentType = "text/html; charset=utf-8",
              cacheControl = "no-store",
              bytes = htmlBytes,
              isHead = isHead,
            )
          }

          route == "liteparse_wasm.js" -> {
            sendApkAsset(
              out = out,
              assetPath = "ocria/liteparse_wasm.js",
              contentType = "application/javascript; charset=utf-8",
              isHead = isHead,
            )
          }

          route == "liteparse_wasm_bg.wasm" -> {
            sendApkAsset(
              out = out,
              assetPath = "ocria/liteparse_wasm_bg.wasm",
              contentType = "application/wasm",
              isHead = isHead,
            )
          }

          route.startsWith("models/") -> {
            val fileName = route.removePrefix("models/")
            val mimeType = MODEL_MIME_TYPES[fileName]
            if (mimeType == null) {
              sendError(out, "404 Not Found", "Model file not found")
            } else {
              sendApkAsset(
                out = out,
                assetPath = "ocria/$fileName",
                contentType = mimeType,
                isHead = isHead,
              )
            }
          }

          route.startsWith("files/") -> {
            val fileId = route.removePrefix("files/")
            val fileUri = registeredFiles[fileId]
            if (fileUri == null) {
              sendError(out, "404 Not Found", "File not found")
            } else {
              sendLocalUri(out, fileUri, isHead)
            }
          }

          else -> sendError(out, "404 Not Found", "Not found")
        }
      } catch (_: IOException) {
        // Client closed connection or aborted read.
      }
    }
  }

  private fun sendApkAsset(
    out: OutputStream,
    assetPath: String,
    contentType: String,
    isHead: Boolean,
  ) {
    val assetManager = context.assets
    val length = try {
      assetManager.openFd(assetPath).use { it.length }
    } catch (_: IOException) {
      -1L
    }

    val input = try {
      assetManager.open(assetPath)
    } catch (_: IOException) {
      sendError(out, "404 Not Found", "Asset unavailable: $assetPath")
      return
    }

    input.use { stream ->
      sendStream(
        out = out,
        contentType = contentType,
        cacheControl = "max-age=3600",
        contentLength = length,
        input = stream,
        isHead = isHead,
      )
    }
  }

  private fun sendLocalUri(out: OutputStream, uriString: String, isHead: Boolean) {
    if (uriString.startsWith("content://")) {
      val parsed = Uri.parse(uriString)
      val length = try {
        context.contentResolver.openAssetFileDescriptor(parsed, "r")?.use { it.length } ?: -1L
      } catch (_: IOException) {
        -1L
      }
      val stream = try {
        context.contentResolver.openInputStream(parsed)
      } catch (_: IOException) {
        null
      }
      if (stream == null) {
        sendError(out, "404 Not Found", "Unable to open selected file")
        return
      }
      stream.use { input ->
        sendStream(
          out = out,
          contentType = "application/octet-stream",
          cacheControl = "no-store",
          contentLength = length,
          input = input,
          isHead = isHead,
        )
      }
      return
    }

    val file = if (uriString.startsWith("file://")) {
      try {
        File(URI(uriString))
      } catch (_: Exception) {
        File(Uri.parse(uriString).path ?: "")
      }
    } else {
      File(uriString)
    }

    if (!file.exists() || !file.isFile) {
      sendError(out, "404 Not Found", "Selected file does not exist")
      return
    }

    FileInputStream(file).use { input ->
      sendStream(
        out = out,
        contentType = "application/octet-stream",
        cacheControl = "no-store",
        contentLength = file.length(),
        input = input,
        isHead = isHead,
      )
    }
  }

  private fun sendBytes(
    out: OutputStream,
    contentType: String,
    cacheControl: String,
    bytes: ByteArray,
    isHead: Boolean,
  ) {
    val header = buildString {
      append("HTTP/1.1 200 OK\r\n")
      append("Content-Type: ").append(contentType).append("\r\n")
      append("Cache-Control: ").append(cacheControl).append("\r\n")
      append("X-Content-Type-Options: nosniff\r\n")
      append("Content-Length: ").append(bytes.size).append("\r\n")
      append("Connection: close\r\n\r\n")
    }.toByteArray(Charsets.ISO_8859_1)

    out.write(header)
    if (!isHead) {
      out.write(bytes)
    }
    out.flush()
  }

  private fun sendStream(
    out: OutputStream,
    contentType: String,
    cacheControl: String,
    contentLength: Long,
    input: InputStream,
    isHead: Boolean,
  ) {
    val knownLength = contentLength >= 0L
    val header = buildString {
      append("HTTP/1.1 200 OK\r\n")
      append("Content-Type: ").append(contentType).append("\r\n")
      append("Cache-Control: ").append(cacheControl).append("\r\n")
      append("X-Content-Type-Options: nosniff\r\n")
      if (knownLength) {
        append("Content-Length: ").append(contentLength).append("\r\n")
      } else if (!isHead) {
        append("Transfer-Encoding: chunked\r\n")
      }
      append("Connection: close\r\n\r\n")
    }.toByteArray(Charsets.ISO_8859_1)

    out.write(header)
    if (!isHead) {
      val buffered = BufferedInputStream(input, STREAM_BUFFER_SIZE)
      val buffer = ByteArray(STREAM_BUFFER_SIZE)
      if (knownLength) {
        while (true) {
          val read = buffered.read(buffer)
          if (read <= 0) break
          out.write(buffer, 0, read)
        }
      } else {
        while (true) {
          val read = buffered.read(buffer)
          if (read <= 0) break
          out.write("${read.toString(16)}\r\n".toByteArray(Charsets.ISO_8859_1))
          out.write(buffer, 0, read)
          out.write("\r\n".toByteArray(Charsets.ISO_8859_1))
        }
        out.write("0\r\n\r\n".toByteArray(Charsets.ISO_8859_1))
      }
    }
    out.flush()
  }

  private fun sendError(out: OutputStream, status: String, message: String) {
    val body = message.toByteArray(Charsets.UTF_8)
    val header = buildString {
      append("HTTP/1.1 ").append(status).append("\r\n")
      append("Content-Type: text/plain; charset=utf-8\r\n")
      append("Content-Length: ").append(body.size).append("\r\n")
      append("Connection: close\r\n\r\n")
    }.toByteArray(Charsets.ISO_8859_1)
    out.write(header)
    out.write(body)
    out.flush()
  }
}
