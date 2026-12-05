import SwiftUI

// The app's building blocks — the SwiftUI twins of src/ui on the web, built
// only on the design tokens (Tokens.generated.swift). Grey-box until the
// designs arrive; then the tokens change and these follow.

// MARK: - Type

extension Font {
    /// Figtree at a token size (bundled; the web uses the same font).
    static func ds(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
        .custom(DS.Font.family, size: size).weight(weight)
    }
}

// MARK: - Buttons

enum ButtonVariant { case primary, secondary, quiet, danger }
enum ButtonSize { case md, sm }

struct DSButtonStyle: ButtonStyle {
    var variant: ButtonVariant = .primary
    var size: ButtonSize = .md
    var full = false
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.ds(size == .md ? DS.FontSize.md : DS.FontSize.sm, .bold))
            .underline(variant == .quiet)
            .foregroundStyle(foreground)
            .padding(.horizontal, variant == .quiet ? DS.Space.s2 : (size == .md ? DS.Space.s5 : DS.Space.s3))
            .frame(minHeight: size == .md ? DS.Size.tap : 36)
            .frame(maxWidth: full ? .infinity : nil)
            .background(background, in: RoundedRectangle(cornerRadius: DS.Radius.md))
            .overlay {
                if variant == .secondary {
                    RoundedRectangle(cornerRadius: DS.Radius.md).strokeBorder(DS.Color.line, lineWidth: 1.5)
                }
            }
            .opacity(isEnabled ? (configuration.isPressed ? 0.85 : 1) : 0.5)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .contentShape(Rectangle())
    }

    private var foreground: Color {
        switch variant {
        case .primary: DS.Color.onPrimary
        case .secondary, .quiet: DS.Color.text
        case .danger: DS.Color.danger
        }
    }

    private var background: Color {
        switch variant {
        case .primary: DS.Color.primary
        case .secondary: DS.Color.surface
        case .quiet: .clear
        case .danger: DS.Color.dangerSoft
        }
    }
}

extension ButtonStyle where Self == DSButtonStyle {
    static func ds(_ variant: ButtonVariant = .primary, size: ButtonSize = .md, full: Bool = false) -> DSButtonStyle {
        DSButtonStyle(variant: variant, size: size, full: full)
    }
}

/// A button that runs async work: shows `busy` while it runs and any error
/// underneath (the web's ActionForm + SubmitButton).
struct ActionButton: View {
    let title: String
    var busy = "…"
    var variant: ButtonVariant = .primary
    var size: ButtonSize = .md
    var full = false
    let action: () async throws -> Void

    @State private var running = false
    @State private var error: String?

    var body: some View {
        VStack(alignment: .trailing, spacing: DS.Space.s2) {
            Button {
                Task {
                    running = true
                    error = nil
                    defer { running = false }
                    do { try await action() } catch { self.error = error.localizedDescription }
                }
            } label: {
                Text(running ? busy : title)
            }
            .buttonStyle(.ds(variant, size: size, full: full))
            .disabled(running)
            if let error {
                Notice(error, tone: .danger)
            }
        }
    }
}

// MARK: - Surfaces

/// A white card on the page; `muted` for a grey box.
struct Card<Content: View>: View {
    var muted = false
    var outlined = false
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 0) { content }
            .padding(DS.Space.s4)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(muted ? DS.Color.surfaceMuted : DS.Color.surface, in: RoundedRectangle(cornerRadius: DS.Radius.lg))
            .overlay {
                if !muted {
                    RoundedRectangle(cornerRadius: DS.Radius.lg)
                        .strokeBorder(outlined ? DS.Color.primary : DS.Color.line, lineWidth: outlined ? 2 : 1)
                }
            }
    }
}

struct CardTitle<Aside: View>: View {
    let title: String
    @ViewBuilder var aside: Aside

    init(_ title: String, @ViewBuilder aside: () -> Aside = { EmptyView() }) {
        self.title = title
        self.aside = aside()
    }

    var body: some View {
        HStack(spacing: DS.Space.s3) {
            Text(title).font(.ds(DS.FontSize.lg, .bold)).foregroundStyle(DS.Color.text)
            Spacer(minLength: 0)
            aside
        }
        .padding(.bottom, DS.Space.s3)
    }
}

enum ChipTone { case neutral, strong, success, warning, danger }

struct Chip: View {
    let text: String
    var tone: ChipTone = .neutral

    init(_ text: String, tone: ChipTone = .neutral) {
        self.text = text
        self.tone = tone
    }

    var body: some View {
        Text(text)
            .font(.ds(DS.FontSize.xs, .medium).monospacedDigit())
            .foregroundStyle(colors.1)
            .padding(.horizontal, 10)
            .padding(.vertical, 2)
            .background(colors.0, in: Capsule())
    }

    private var colors: (Color, Color) {
        switch tone {
        case .neutral: (DS.Color.surfaceMuted, DS.Color.text)
        case .strong: (DS.Color.primary, DS.Color.onPrimary)
        case .success: (DS.Color.successSoft, DS.Color.success)
        case .warning: (DS.Color.warningSoft, DS.Color.warning)
        case .danger: (DS.Color.dangerSoft, DS.Color.danger)
        }
    }
}

enum NoticeTone { case info, success, warning, danger }

/// A message in a box.
struct Notice: View {
    let text: String
    var tone: NoticeTone = .info

    init(_ text: String, tone: NoticeTone = .info) {
        self.text = text
        self.tone = tone
    }

    var body: some View {
        Text(text)
            .font(.ds(DS.FontSize.sm))
            .foregroundStyle(colors.1)
            .padding(.horizontal, DS.Space.s4)
            .padding(.vertical, DS.Space.s3)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(colors.0, in: RoundedRectangle(cornerRadius: DS.Radius.md))
            .accessibilityAddTraits(tone == .danger ? .isStaticText : [])
    }

    private var colors: (Color, Color) {
        switch tone {
        case .info: (DS.Color.surfaceMuted, DS.Color.text)
        case .success: (DS.Color.successSoft, DS.Color.success)
        case .warning: (DS.Color.warningSoft, DS.Color.warning)
        case .danger: (DS.Color.dangerSoft, DS.Color.danger)
        }
    }
}

/// A grey box standing in for art that comes with the designs.
struct Placeholder: View {
    let label: String
    var height: CGFloat = 160
    var body: some View {
        Text(label)
            .font(.ds(DS.FontSize.sm))
            .foregroundStyle(DS.Color.textMuted)
            .frame(maxWidth: .infinity, minHeight: height)
            .background(DS.Color.surfaceMuted, in: RoundedRectangle(cornerRadius: DS.Radius.xl))
            .accessibilityHidden(true)
    }
}

// MARK: - Forms

/// A labelled text field, with an optional hint underneath.
struct Field: View {
    let label: String
    @Binding var text: String
    var prompt = ""
    var hint: String?
    var secure = false
    var keyboard: UIKeyboardType = .default
    var content: UITextContentType?
    var capitalization: TextInputAutocapitalization = .sentences
    var big = false
    var autocorrect = true

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label).font(.ds(DS.FontSize.sm, .medium)).foregroundStyle(DS.Color.text)
            Group {
                if secure {
                    SecureField(prompt, text: $text)
                } else {
                    TextField(prompt, text: $text)
                }
            }
            .font(big ? .ds(DS.FontSize.xxl, .bold).monospaced() : .ds(DS.FontSize.md))
            .multilineTextAlignment(big ? .center : .leading)
            .keyboardType(keyboard)
            .textContentType(content)
            .textInputAutocapitalization(capitalization)
            .autocorrectionDisabled(secure || keyboard != .default || !autocorrect || big)
            .padding(.horizontal, DS.Space.s4)
            .frame(minHeight: big ? 56 : DS.Size.tap)
            .background(DS.Color.surface, in: RoundedRectangle(cornerRadius: DS.Radius.md))
            .overlay(RoundedRectangle(cornerRadius: DS.Radius.md).strokeBorder(DS.Color.line, lineWidth: 1.5))
            if let hint {
                Text(hint).font(.ds(DS.FontSize.xs)).foregroundStyle(DS.Color.textMuted)
            }
        }
    }
}

/// A checkbox with a label (the web's Checkbox).
struct CheckboxRow: View {
    let label: String
    @Binding var isOn: Bool

    var body: some View {
        Button {
            isOn.toggle()
        } label: {
            HStack(alignment: .top, spacing: DS.Space.s3) {
                Image(systemName: isOn ? "checkmark.square.fill" : "square")
                    .font(.system(size: 22))
                    .foregroundStyle(isOn ? DS.Color.primary : DS.Color.textMuted)
                Text(label)
                    .font(.ds(DS.FontSize.sm))
                    .foregroundStyle(DS.Color.text)
                    .multilineTextAlignment(.leading)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

// MARK: - Bits

/// Placeholder avatar: a grey circle with the first letter (art comes with the designs).
struct Avatar: View {
    let name: String
    var size: CGFloat = 44

    var body: some View {
        Text(name.trimmingCharacters(in: .whitespaces).first.map { String($0).uppercased() } ?? "?")
            .font(.ds((size * 0.42).rounded(), .bold))
            .foregroundStyle(DS.Color.text)
            .frame(width: size, height: size)
            .background(DS.Color.line, in: Circle())
            .accessibilityHidden(true)
    }
}

/// A progress bar with optional markers (milestones) along it.
struct ProgressBar: View {
    let value: Int
    let max: Int
    let label: String
    var markers: [Int] = []

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            ZStack(alignment: .leading) {
                Capsule().fill(DS.Color.line)
                Capsule().fill(DS.Color.primary).frame(width: w * fraction(value))
                ForEach(Array(markers.enumerated()), id: \.offset) { _, at in
                    Circle()
                        .fill(value >= at ? DS.Color.surface : DS.Color.textMuted)
                        .frame(width: 8, height: 8)
                        .offset(x: w * fraction(at) - 4)
                }
            }
        }
        .frame(height: 12)
        .animation(.easeOut(duration: DS.Motion.slow), value: value)
        .accessibilityElement()
        .accessibilityLabel(label)
        .accessibilityValue("\(Swift.min(value, max)) of \(max)")
    }

    private func fraction(_ n: Int) -> CGFloat {
        Swift.max(0, Swift.min(1, CGFloat(n) / CGFloat(Swift.max(1, max))))
    }
}

// MARK: - Layout

/// A screen: scrolling, on the page colour, with a large title. Content is
/// capped to the content width on iPad.
struct Screen<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: DS.Space.s4) { content }
                .padding(.horizontal, DS.Space.s5)
                .padding(.bottom, DS.Space.s10)
                .frame(maxWidth: DS.Size.content)
                .frame(maxWidth: .infinity)
        }
        .background(DS.Color.page)
        .navigationTitle(title)
        .scrollDismissesKeyboard(.interactively)
    }
}

/// Two columns on iPad (the web's wide layout), one on iPhone.
struct Columns<Leading: View, Trailing: View>: View {
    var ratio: CGFloat = 0.42
    @ViewBuilder let leading: Leading
    @ViewBuilder let trailing: Trailing
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        if sizeClass == .regular {
            HStack(alignment: .top, spacing: DS.Space.s4) {
                VStack(alignment: .leading, spacing: DS.Space.s4) { leading }
                    .containerRelativeFrame(.horizontal) { w, _ in (w - DS.Space.s10) * ratio }
                VStack(alignment: .leading, spacing: DS.Space.s4) { trailing }
            }
        } else {
            VStack(alignment: .leading, spacing: DS.Space.s4) {
                leading
                trailing
            }
        }
    }
}

/// A narrow column for forms (the web's 560px form width).
struct FormColumn<Content: View>: View {
    @ViewBuilder let content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: DS.Space.s4) { content }
            .frame(maxWidth: DS.Size.form)
            .frame(maxWidth: .infinity)
    }
}

extension Text {
    static func muted(_ s: String, size: CGFloat = DS.FontSize.sm) -> Text {
        Text(s).font(.ds(size)).foregroundStyle(DS.Color.textMuted)
    }
}

/// Cards in reading order: two to a row on iPad, one on iPhone (the web's
/// `md:grid-cols-2`).
struct CardGrid<Content: View>: View {
    @ViewBuilder let content: Content
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        let columns = Array(repeating: GridItem(.flexible(), spacing: DS.Space.s4, alignment: .top), count: sizeClass == .regular ? 2 : 1)
        LazyVGrid(columns: columns, alignment: .leading, spacing: DS.Space.s4) { content }
    }
}
