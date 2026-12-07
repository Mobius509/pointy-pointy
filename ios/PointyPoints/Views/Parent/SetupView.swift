import SwiftUI

/// Set up the family and the first kid — or, with a family already, add a
/// kid (web: /parent/setup). Then: pair their device.
struct SetupView: View {
    /// nil: no family yet.
    var household: API.Household?
    /// Called after adding a kid to an existing family.
    var onAdded: (() -> Void)?

    @Environment(AppState.self) private var state
    @State private var family = ""
    @State private var kid = ""
    @State private var pin = ""
    @State private var consent = false

    /// A first Google / Apple sign-in hasn't given the consent the email
    /// sign-up form asks for, so it's asked here (create_household needs it).
    private var askTerms: Bool {
        if household == nil, case .parentSetup(let me) = state.phase { return !me.termsAccepted }
        return false
    }

    private var timezone: String { TimeZone.current.identifier }

    var body: some View {
        Screen(title: household == nil ? "Set up your family" : "Add a kid") {
            FormColumn {
                if household == nil {
                    Field(label: "Family name", text: $family, prompt: "The Parkers", capitalization: .words)
                    Text.muted("Time zone: \(timezone) (from this device)", size: DS.FontSize.xs)
                }
                Text(household == nil ? "Add your first kid" : "Your kid")
                    .font(.ds(DS.FontSize.lg, .bold))
                    .padding(.top, DS.Space.s2)
                Field(label: "First name", text: $kid, prompt: "Sam", capitalization: .words)
                VStack(alignment: .leading, spacing: 6) {
                    Text("Avatar").font(.ds(DS.FontSize.sm, .medium))
                    Placeholder(label: "Avatar picker (with the designs)", height: 64)
                }
                Field(label: "Kid PIN (optional)", text: $pin, prompt: "4 digits",
                      hint: "Keeps brothers and sisters out of each other's points on a shared device.", keyboard: .numberPad)
                Text.muted("A first name and an avatar is all we keep about a kid.", size: DS.FontSize.xs)
                if askTerms {
                    CheckboxRow(
                        label: "I'm the parent or guardian of the kids I'll add, I'm 18 or over, and I agree to the Terms and Privacy Policy — including that we keep only a kid's first name and avatar.",
                        isOn: $consent
                    )
                    .padding(DS.Space.s4)
                    .background(DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.md))
                }
                ActionButton(title: "Next: set up their device", busy: "Saving…", full: true) { try await save() }
            }
        }
    }

    // The web's setUpFamily.
    private func save() async throws {
        guard let api = state.api else { return }
        var householdId = household?.id
        if householdId == nil {
            if askTerms && !consent { throw AuthError(message: "Please confirm you're the parent or guardian and agree to the terms.") }
            let h = try await api.createHousehold(.init(name: family.trimmingCharacters(in: .whitespaces), timezone: timezone,
                                                        acceptTerms: askTerms ? true : nil))
            householdId = h.id
        }
        guard let householdId else { return }
        let added = try await api.addKid(householdId: householdId, .init(name: kid.trimmingCharacters(in: .whitespaces)))
        let pin = pin.trimmingCharacters(in: .whitespaces)
        if !pin.isEmpty {
            _ = try await api.setPin(kidId: added.id, .init(pin: pin))
        }
        state.showPairing = true
        if household == nil {
            await state.load()
        } else {
            onAdded?()
        }
    }
}

/// Pair a kid's device: show a short code to type on it (web: /parent/pair).
struct PairView: View {
    var onDone: () -> Void
    @Environment(AppState.self) private var state
    @State private var code: API.Code?
    @State private var making = false
    @State private var error: String?

    var body: some View {
        Screen(title: "Pair a kid's device") {
            FormColumn {
                Text.muted("On your kid's tablet or phone, open Pointy Points and choose “This is my kid's device”. Then type the code.",
                           size: DS.FontSize.md)
                Card {
                    VStack(spacing: DS.Space.s3) {
                        Placeholder(label: "QR code", height: 176)
                            .frame(width: 176)
                        if let code {
                            Text("TYPE THIS CODE")
                                .font(.ds(DS.FontSize.xs, .bold))
                                .tracking(1)
                                .foregroundStyle(DS.Color.textMuted)
                            Text("\(code.code.prefix(4)) \(code.code.dropFirst(4))")
                                .font(.ds(DS.FontSize.xxxl, .bold).monospaced())
                                .tracking(6)
                                .accessibilityLabel(code.code.map(String.init).joined(separator: " "))
                            Text.muted("Works until \(When.time(code.expiresAt))")
                        }
                        if let error { Notice(error, tone: .danger) }
                        Button(making ? "Making a code…" : code == nil ? "Show a pairing code" : "New code") {
                            Task { await make() }
                        }
                        .buttonStyle(.ds(code == nil ? .primary : .secondary))
                        .disabled(making)
                    }
                    .frame(maxWidth: .infinity)
                }
                Button("Done", action: onDone).buttonStyle(.ds(.secondary, full: true))
            }
        }
    }

    private func make() async {
        guard let api = state.api, case .parent(_, let household) = state.phase else { return }
        making = true
        defer { making = false }
        do {
            code = try await api.createPairingCode(householdId: household.id)
            error = nil
        } catch {
            self.error = error.localizedDescription
        }
    }
}
