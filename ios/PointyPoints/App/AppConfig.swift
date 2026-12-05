import Foundation

/// Where the app talks to: the web server (for `/api/v1`) and the Supabase
/// project (for sign-in). Read from Env.plist, which `npm run ios:env`
/// writes from .env.local — the same project and server as `npm run dev`.
struct AppConfig: Sendable {
    let apiOrigin: URL
    let supabaseURL: URL
    let supabaseAnonKey: String

    static let current: AppConfig? = {
        guard let url = Bundle.main.url(forResource: "Env", withExtension: "plist"),
              let data = try? Data(contentsOf: url),
              let dict = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [String: String],
              let api = dict["API_ORIGIN"].flatMap(URL.init(string:)),
              let supabase = dict["SUPABASE_URL"].flatMap(URL.init(string:)),
              let anon = dict["SUPABASE_ANON_KEY"], !anon.isEmpty
        else { return nil }
        return AppConfig(apiOrigin: api, supabaseURL: supabase, supabaseAnonKey: anon)
    }()
}
