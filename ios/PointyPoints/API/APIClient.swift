import Foundation

/// A failed API call. `message` is safe to show (the server writes it for people).
struct APIError: LocalizedError {
    let code: API.ErrorCode?
    let message: String
    let status: Int

    var errorDescription: String? { message }

    static let unreachable = APIError(code: nil, message: "Couldn't reach Pointy Points. Check your connection and try again.", status: 0)
}

/// Calls `/api/v1` — the same endpoints the web app runs. One typed method
/// per endpoint lives in API.generated.swift (from the OpenAPI spec); this is
/// the plumbing they share.
struct APIClient: Sendable {
    let origin: URL
    /// The signed-in user's access token (nil: signed out).
    let token: @Sendable () async throws -> String?

    private static let decoder = JSONDecoder()
    private static let encoder = JSONEncoder()

    func send<T: Decodable>(_ method: String, _ path: String, query: [(String, String?)] = []) async throws -> T {
        try await perform(method, path, query: query, body: nil)
    }

    func send<T: Decodable, B: Encodable>(_ method: String, _ path: String, query: [(String, String?)] = [], body: B) async throws -> T {
        try await perform(method, path, query: query, body: try Self.encoder.encode(body))
    }

    private struct Envelope<T: Decodable>: Decodable { let data: T }
    private struct Failure: Decodable {
        struct Detail: Decodable {
            let code: String
            let message: String
        }
        let error: Detail
    }

    private func perform<T: Decodable>(_ method: String, _ path: String, query: [(String, String?)], body: Data?) async throws -> T {
        var components = URLComponents(url: origin.appending(path: path), resolvingAgainstBaseURL: false)!
        let items = query.compactMap { name, value in value.map { URLQueryItem(name: name, value: $0) } }
        if !items.isEmpty { components.queryItems = items }
        var request = URLRequest(url: components.url!)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token = try await token() {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = body
        }

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await URLSession.shared.data(for: request)
        } catch {
            throw APIError.unreachable
        }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            if let failure = try? Self.decoder.decode(Failure.self, from: data) {
                throw APIError(code: API.ErrorCode(rawValue: failure.error.code), message: failure.error.message, status: status)
            }
            throw APIError(code: nil, message: "Something went wrong (\(status)).", status: status)
        }
        do {
            return try Self.decoder.decode(Envelope<T>.self, from: data).data
        } catch {
            #if DEBUG
            print("Decoding \(method) \(path) failed: \(error)")
            #endif
            throw APIError(code: nil, message: "Something went wrong reading the reply.", status: status)
        }
    }
}
