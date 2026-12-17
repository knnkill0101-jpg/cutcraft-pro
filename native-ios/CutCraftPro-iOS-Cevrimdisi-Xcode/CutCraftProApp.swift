import SwiftUI
import WebKit
import UIKit

@main
struct CutCraftProApp: App {
    var body: some Scene {
        WindowGroup {
            OfflineCutCraftView()
                .ignoresSafeArea(.container, edges: .bottom)
                .preferredColorScheme(.dark)
        }
    }
}

final class OfflineBundleSchemeHandler: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(NSError(domain: "CutCraftPro", code: 400))
            return
        }
        var relPath = url.path
        if relPath.isEmpty || relPath == "/" { relPath = "/index.html" }
        let trimmed = relPath.hasPrefix("/") ? String(relPath.dropFirst()) : relPath
        guard let wwwRoot = Bundle.main.url(forResource: "www", withExtension: nil) else {
            urlSchemeTask.didFailWithError(NSError(domain: "CutCraftPro", code: 404))
            return
        }
        let fileUrl = wwwRoot.appendingPathComponent(trimmed)
        guard let data = try? Data(contentsOf: fileUrl) else {
            urlSchemeTask.didFailWithError(NSError(domain: "CutCraftPro", code: 404))
            return
        }
        let mime = Self.mimeType(for: trimmed)
        let response = URLResponse(
            url: url,
            mimeType: mime,
            expectedContentLength: data.count,
            textEncodingName: mime.hasPrefix("text/") || mime.contains("javascript") ? "utf-8" : nil
        )
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private static func mimeType(for path: String) -> String {
        let lower = path.lowercased()
        if lower.hasSuffix(".html") { return "text/html" }
        if lower.hasSuffix(".js") || lower.hasSuffix(".mjs") { return "application/javascript" }
        if lower.hasSuffix(".css") { return "text/css" }
        if lower.hasSuffix(".png") { return "image/png" }
        if lower.hasSuffix(".jpg") || lower.hasSuffix(".jpeg") { return "image/jpeg" }
        if lower.hasSuffix(".webp") { return "image/webp" }
        if lower.hasSuffix(".svg") { return "image/svg+xml" }
        if lower.hasSuffix(".json") || lower.hasSuffix(".webmanifest") { return "application/json" }
        return "application/octet-stream"
    }
}

final class NativeExportBridge: NSObject, WKScriptMessageHandler {
    private var chunkBuffers: [String: (url: URL, handle: FileHandle, received: Int)] = [:]

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let dict = message.body as? [String: Any] else { return }

        if let action = dict["action"] as? String, action == "chunk",
           let transferId = dict["transferId"] as? String,
           let filename = dict["filename"] as? String,
           let b64 = dict["base64"] as? String,
           let idx = dict["index"] as? Int,
           let totalChunks = dict["totalChunks"] as? Int,
           let data = Data(base64Encoded: b64) {

            let safe = filename.replacingOccurrences(of: "/", with: "_")
            if idx == 0 || chunkBuffers[transferId] == nil {
                let tmpUrl = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
                FileManager.default.createFile(atPath: tmpUrl.path, contents: nil)
                if let fh = try? FileHandle(forWritingTo: tmpUrl) {
                    chunkBuffers[transferId] = (tmpUrl, fh, 0)
                }
            }
            if var entry = chunkBuffers[transferId] {
                entry.handle.write(data)
                entry.received += 1
                chunkBuffers[transferId] = entry

                if entry.received >= totalChunks {
                    try? entry.handle.close()
                    let finalUrl = entry.url
                    chunkBuffers.removeValue(forKey: transferId)
                    presentShareSheet(fileUrl: finalUrl)
                }
            }
            return
        }

        // Single-shot fallback
        if let b64 = dict["base64"] as? String,
           let filename = dict["filename"] as? String,
           let data = Data(base64Encoded: b64) {
            let safe = filename.replacingOccurrences(of: "/", with: "_")
            let tmpUrl = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
            try? data.write(to: tmpUrl, options: .atomic)
            presentShareSheet(fileUrl: tmpUrl)
        }
    }

    private func presentShareSheet(fileUrl: URL) {
        DispatchQueue.main.async {
            guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
                  let rootVC = scene.windows.first?.rootViewController else { return }
            let sheet = UIActivityViewController(activityItems: [fileUrl], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = rootVC.view
            rootVC.present(sheet, animated: true)
        }
    }
}

final class NativeExternalBridge: NSObject, WKScriptMessageHandler {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let dict = message.body as? [String: Any],
              let urlStr = dict["url"] as? String,
              let url = URL(string: urlStr),
              (url.scheme == "https" || url.scheme == "http") else { return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url)
        }
    }
}

final class NativeAIBridge: NSObject, WKScriptMessageHandler {
    weak var webView: WKWebView?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let dict = message.body as? [String: Any],
              let callbackId = dict["callbackId"] as? String,
              let urlStr = dict["url"] as? String,
              let url = URL(string: urlStr) else { return }

        var req = URLRequest(url: url, timeoutInterval: 45)
        req.httpMethod = (dict["method"] as? String) ?? "POST"
        if let headers = dict["headers"] as? [String: String] {
            for (k, v) in headers { req.setValue(v, forHTTPHeaderField: k) }
        }
        if req.httpMethod?.uppercased() != "GET", let body = dict["body"] as? String {
            req.httpBody = body.data(using: .utf8)
        }

        URLSession.shared.dataTask(with: req) { [weak self] data, response, error in
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            let bodyStr = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            let ok = (200..<300).contains(code)
            let payload: [String: Any] = [
                "ok": ok,
                "status": code,
                "body": bodyStr,
                "error": error?.localizedDescription ?? (ok ? "" : "HTTP \(code)")
            ]
            if let jsonData = try? JSONSerialization.data(withJSONObject: payload),
               let jsonStr = String(data: jsonData, encoding: .utf8) {
                DispatchQueue.main.async {
                    let cbEsc = String(data: try! JSONEncoder().encode(callbackId), encoding: .utf8)!
                    let pyEsc = String(data: try! JSONEncoder().encode(jsonStr), encoding: .utf8)!
                    self?.webView?.evaluateJavaScript("window.__cutcraftNativeCallback && window.__cutcraftNativeCallback(\(cbEsc), \(pyEsc));")
                }
            }
        }.resume()
    }
}

struct OfflineCutCraftView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(OfflineBundleSchemeHandler(), forURLScheme: "cutcraft")

        let aiBridge = NativeAIBridge()
        config.userContentController.add(NativeExportBridge(), name: "cutcraftFile")
        config.userContentController.add(NativeExternalBridge(), name: "cutcraftExternal")
        config.userContentController.add(aiBridge, name: "cutcraftAI")

        let webView = WKWebView(frame: .zero, configuration: config)
        aiBridge.webView = webView
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.035, green: 0.043, blue: 0.063, alpha: 1.0)
        webView.scrollView.bounces = false
        if let url = URL(string: "cutcraft://app/index.html") {
            webView.load(URLRequest(url: url))
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
