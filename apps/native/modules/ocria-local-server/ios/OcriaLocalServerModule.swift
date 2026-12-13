import Darwin
import ExpoModulesCore
import Foundation
import Security

private let streamBufferSize = 64 * 1024

private let modelMimeTypes: [String: String] = [
  "det.onnx": "application/octet-stream",
  "det.meta.asset": "application/json; charset=utf-8",
  "router.onnx": "application/octet-stream",
  "rec_latin.onnx": "application/octet-stream",
  "rec_latin.charset.asset": "application/json; charset=utf-8",
  "rec_latin.meta.asset": "application/json; charset=utf-8",
]

public class OcriaLocalServerModule: Module {
  private let stateQueue = DispatchQueue(label: "ocria.local.server.state")
  private let workerQueue = DispatchQueue(label: "ocria.local.server.workers", attributes: .concurrent)

  private var listenFd: Int32 = -1
  private var port: UInt16 = 0
  private var token: String = ""
  private var htmlData: Data = Data()
  private var registeredFiles: [String: String] = [:]

  public func definition() -> ModuleDefinition {
    Name("OcriaLocalServer")

    AsyncFunction("startServer") { (html: String) -> [String: String] in
      try self.ensureStarted(html: html)
    }

    AsyncFunction("registerFile") { (uri: String) -> String in
      try self.stateQueue.sync {
        guard self.listenFd >= 0, self.port > 0, !self.token.isEmpty else {
          throw NSError(
            domain: "OcriaLocalServer",
            code: 1,
            userInfo: [NSLocalizedDescriptionKey: "OCRia local server is not running."]
          )
        }
        let fileId = UUID().uuidString
        self.registeredFiles[fileId] = uri
        return "http://127.0.0.1:\(self.port)/\(self.token)/files/\(fileId)"
      }
    }

    AsyncFunction("unregisterFile") { (fileUrlOrId: String) in
      let raw = fileUrlOrId.split(separator: "?").first.map(String.init) ?? fileUrlOrId
      let fileId = raw.split(separator: "/").last.map(String.init) ?? raw
      self.stateQueue.sync {
        self.registeredFiles.removeValue(forKey: fileId)
      }
    }

    AsyncFunction("stopServer") {
      self.stopServerInternal()
    }

    OnDestroy {
      self.stopServerInternal()
    }
  }

  private func ensureStarted(html: String) throws -> [String: String] {
    try stateQueue.sync {
      self.htmlData = Data(html.utf8)
      if self.listenFd >= 0, self.port > 0, !self.token.isEmpty {
        return ["baseUrl": "http://127.0.0.1:\(self.port)/\(self.token)"]
      }

      var randomBytes = [UInt8](repeating: 0, count: 16)
      let status = SecRandomCopyBytes(kSecRandomDefault, randomBytes.count, &randomBytes)
      let generatedToken: String
      if status == errSecSuccess {
        generatedToken = randomBytes.map { String(format: "%02x", $0) }.joined()
      } else {
        generatedToken = UUID().uuidString.replacingOccurrences(of: "-", with: "").lowercased()
      }

      let fd = socket(AF_INET, SOCK_STREAM, 0)
      guard fd >= 0 else {
        throw POSIXError(.EIO)
      }

      var yes: Int32 = 1
      setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &yes, socklen_t(MemoryLayout<Int32>.size))
      setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &yes, socklen_t(MemoryLayout<Int32>.size))

      var addr = sockaddr_in()
      addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
      addr.sin_family = sa_family_t(AF_INET)
      addr.sin_port = in_port_t(0)
      addr.sin_addr.s_addr = inet_addr("127.0.0.1")

      let bindResult = withUnsafePointer(to: &addr) {
        $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
          bind(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
        }
      }
      guard bindResult == 0, listen(fd, 64) == 0 else {
        close(fd)
        throw POSIXError(.EADDRNOTAVAIL)
      }

      var boundAddr = sockaddr_in()
      var len = socklen_t(MemoryLayout<sockaddr_in>.size)
      let nameResult = withUnsafeMutablePointer(to: &boundAddr) {
        $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
          getsockname(fd, $0, &len)
        }
      }
      guard nameResult == 0 else {
        close(fd)
        throw POSIXError(.EIO)
      }

      let boundPort = UInt16(bigEndian: boundAddr.sin_port)
      self.listenFd = fd
      self.port = boundPort
      self.token = generatedToken

      DispatchQueue.global(qos: .userInitiated).async { [weak self] in
        while let self = self {
          let activeFd = self.stateQueue.sync { self.listenFd }
          if activeFd != fd || activeFd < 0 { break }

          var clientAddr = sockaddr_storage()
          var clientLen = socklen_t(MemoryLayout<sockaddr_storage>.size)
          let clientFd = withUnsafeMutablePointer(to: &clientAddr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
              accept(fd, $0, &clientLen)
            }
          }
          if clientFd < 0 {
            if errno == EINTR { continue }
            break
          }

          self.workerQueue.async {
            self.handleClient(clientFd: clientFd, expectedToken: generatedToken)
          }
        }
      }

      return ["baseUrl": "http://127.0.0.1:\(boundPort)/\(generatedToken)"]
    }
  }

  private func stopServerInternal() {
    stateQueue.sync {
      if self.listenFd >= 0 {
        close(self.listenFd)
        self.listenFd = -1
      }
      self.port = 0
      self.token = ""
      self.registeredFiles.removeAll()
    }
  }

  private func handleClient(clientFd: Int32, expectedToken: String) {
    defer { close(clientFd) }
    var yes: Int32 = 1
    setsockopt(clientFd, SOL_SOCKET, SO_NOSIGPIPE, &yes, socklen_t(MemoryLayout<Int32>.size))

    guard let requestLine = readRequestLine(fd: clientFd) else { return }
    let parts = requestLine.split(separator: " ").map(String.init)
    guard parts.count >= 2 else {
      sendError(fd: clientFd, status: "400 Bad Request", message: "Bad request")
      return
    }

    let method = parts[0].uppercased()
    let isHead = method == "HEAD"
    guard method == "GET" || isHead else {
      sendError(fd: clientFd, status: "405 Method Not Allowed", message: "Method not allowed")
      return
    }

    let rawPath = parts[1].split(separator: "?", maxSplits: 1).first.map(String.init) ?? parts[1]
    let prefix = "/\(expectedToken)/"
    guard rawPath.hasPrefix(prefix) else {
      sendError(fd: clientFd, status: "403 Forbidden", message: "Forbidden")
      return
    }

    let route = String(rawPath.dropFirst(prefix.count))
    if route.isEmpty || route == "index.html" {
      let html = stateQueue.sync { self.htmlData }
      sendData(
        fd: clientFd,
        contentType: "text/html; charset=utf-8",
        cacheControl: "no-store",
        data: html,
        isHead: isHead
      )
      return
    }

    if route == "liteparse_wasm.js" {
      sendBundledResource(
        fd: clientFd,
        fileName: "liteparse_wasm.js",
        contentType: "application/javascript; charset=utf-8",
        isHead: isHead
      )
      return
    }

    if route == "liteparse_wasm_bg.wasm" {
      sendBundledResource(
        fd: clientFd,
        fileName: "liteparse_wasm_bg.wasm",
        contentType: "application/wasm",
        isHead: isHead
      )
      return
    }

    if route.hasPrefix("models/") {
      let fileName = String(route.dropFirst("models/".count))
      guard let mimeType = modelMimeTypes[fileName] else {
        sendError(fd: clientFd, status: "404 Not Found", message: "Model file not found")
        return
      }
      sendBundledResource(fd: clientFd, fileName: fileName, contentType: mimeType, isHead: isHead)
      return
    }

    if route.hasPrefix("files/") {
      let fileId = String(route.dropFirst("files/".count))
      let uriString = stateQueue.sync { self.registeredFiles[fileId] }
      guard let uriString else {
        sendError(fd: clientFd, status: "404 Not Found", message: "File not found")
        return
      }
      let fileUrl = uriString.hasPrefix("file://")
        ? URL(string: uriString)
        : URL(fileURLWithPath: uriString)
      guard let fileUrl else {
        sendError(fd: clientFd, status: "404 Not Found", message: "Invalid file URI")
        return
      }
      sendFileUrl(
        fd: clientFd,
        fileUrl: fileUrl,
        contentType: "application/octet-stream",
        cacheControl: "no-store",
        isHead: isHead
      )
      return
    }

    sendError(fd: clientFd, status: "404 Not Found", message: "Not found")
  }

  private func readRequestLine(fd: Int32) -> String? {
    var buffer = [UInt8](repeating: 0, count: 4096)
    var collected = Data()
    while collected.count < 16_384 {
      let count = recv(fd, &buffer, buffer.count, 0)
      if count <= 0 { break }
      collected.append(contentsOf: buffer[0..<count])
      if collected.range(of: Data("\r\n\r\n".utf8)) != nil { break }
    }
    guard let raw = String(data: collected, encoding: .isoLatin1),
      let firstLine = raw.components(separatedBy: "\r\n").first,
      !firstLine.isEmpty
    else {
      return nil
    }
    return firstLine
  }

  private func sendBundledResource(
    fd: Int32,
    fileName: String,
    contentType: String,
    isHead: BooleanLike
  ) {
    let url = URL(fileURLWithPath: fileName)
    let name = url.deletingPathExtension().lastPathComponent
    let ext = url.pathExtension
    let resourceUrl =
      Bundle.main.url(forResource: name, withExtension: ext, subdirectory: "ocria")
      ?? Bundle.main.url(forResource: name, withExtension: ext)
    guard let resourceUrl else {
      sendError(fd: fd, status: "404 Not Found", message: "Bundled asset missing: \(fileName)")
      return
    }
    sendFileUrl(
      fd: fd,
      fileUrl: resourceUrl,
      contentType: contentType,
      cacheControl: "max-age=3600",
      isHead: isHead
    )
  }

  private func sendFileUrl(
    fd: Int32,
    fileUrl: URL,
    contentType: String,
    cacheControl: String,
    isHead: Bool
  ) {
    guard let attrs = try? FileManager.default.attributesOfItem(atPath: fileUrl.path),
      let fileSize = attrs[.size] as? NSNumber,
      let handle = try? FileHandle(forReadingFrom: fileUrl)
    else {
      sendError(fd: fd, status: "404 Not Found", message: "Unable to open file")
      return
    }
    defer { try? handle.close() }

    let header =
      "HTTP/1.1 200 OK\r\n"
      + "Content-Type: \(contentType)\r\n"
      + "Cache-Control: \(cacheControl)\r\n"
      + "X-Content-Type-Options: nosniff\r\n"
      + "Content-Length: \(fileSize.int64Value)\r\n"
      + "Connection: close\r\n\r\n"

    guard writeAll(fd: fd, data: Data(header.utf8)), !isHead else { return }
    while true {
      let chunk = handle.readData(ofLength: streamBufferSize)
      if chunk.isEmpty { break }
      if !writeAll(fd: fd, data: chunk) { break }
    }
  }

  private func sendData(
    fd: Int32,
    contentType: String,
    cacheControl: String,
    data: Data,
    isHead: Bool
  ) {
    let header =
      "HTTP/1.1 200 OK\r\n"
      + "Content-Type: \(contentType)\r\n"
      + "Cache-Control: \(cacheControl)\r\n"
      + "X-Content-Type-Options: nosniff\r\n"
      + "Content-Length: \(data.count)\r\n"
      + "Connection: close\r\n\r\n"
    guard writeAll(fd: fd, data: Data(header.utf8)), !isHead else { return }
    _ = writeAll(fd: fd, data: data)
  }

  private func sendError(fd: Int32, status: String, message: String) {
    let body = Data(message.utf8)
    let header =
      "HTTP/1.1 \(status)\r\n"
      + "Content-Type: text/plain; charset=utf-8\r\n"
      + "Content-Length: \(body.count)\r\n"
      + "Connection: close\r\n\r\n"
    _ = writeAll(fd: fd, data: Data(header.utf8))
    _ = writeAll(fd: fd, data: body)
  }

  private func writeAll(fd: Int32, data: Data) -> Bool {
    return data.withUnsafeBytes { rawBuffer in
      guard let base = rawBuffer.baseAddress else { return true }
      var sent = 0
      while sent < rawBuffer.count {
        let written = send(fd, base.advanced(by: sent), rawBuffer.count - sent, 0)
        if written <= 0 {
          if errno == EINTR { continue }
          return false
        }
        sent += written
      }
      return true
    }
  }
}

private typealias BooleanLike = Bool
