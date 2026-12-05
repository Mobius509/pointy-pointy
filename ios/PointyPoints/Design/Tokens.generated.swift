// Generated from src/design/tokens.ts — don't edit; run `npm run design:tokens`.

import SwiftUI

enum DS {
    enum Color {
        static let page = SwiftUI.Color(red: 0.957, green: 0.957, blue: 0.957)
        static let surface = SwiftUI.Color(red: 1.000, green: 1.000, blue: 1.000)
        static let surfaceMuted = SwiftUI.Color(red: 0.925, green: 0.925, blue: 0.925)
        static let line = SwiftUI.Color(red: 0.839, green: 0.839, blue: 0.839)
        static let text = SwiftUI.Color(red: 0.137, green: 0.137, blue: 0.137)
        static let textMuted = SwiftUI.Color(red: 0.361, green: 0.361, blue: 0.361)
        static let primary = SwiftUI.Color(red: 0.247, green: 0.247, blue: 0.247)
        static let onPrimary = SwiftUI.Color(red: 1.000, green: 1.000, blue: 1.000)
        static let focus = SwiftUI.Color(red: 0.122, green: 0.435, blue: 0.922)
        static let success = SwiftUI.Color(red: 0.184, green: 0.420, blue: 0.227)
        static let successSoft = SwiftUI.Color(red: 0.890, green: 0.937, blue: 0.898)
        static let warning = SwiftUI.Color(red: 0.478, green: 0.353, blue: 0.000)
        static let warningSoft = SwiftUI.Color(red: 0.965, green: 0.922, blue: 0.796)
        static let danger = SwiftUI.Color(red: 0.639, green: 0.149, blue: 0.165)
        static let dangerSoft = SwiftUI.Color(red: 0.969, green: 0.882, blue: 0.882)
    }

    enum Radius {
        static let sm: CGFloat = 8
        static let md: CGFloat = 12
        static let lg: CGFloat = 16
        static let xl: CGFloat = 24
        static let pill: CGFloat = 999
    }

    enum Space {
        static let s1: CGFloat = 4
        static let s2: CGFloat = 8
        static let s3: CGFloat = 12
        static let s4: CGFloat = 16
        static let s5: CGFloat = 20
        static let s6: CGFloat = 24
        static let s8: CGFloat = 32
        static let s10: CGFloat = 40
    }

    enum FontSize {
        static let xs: CGFloat = 12
        static let sm: CGFloat = 13
        static let md: CGFloat = 15
        static let lg: CGFloat = 17
        static let xl: CGFloat = 21
        static let xxl: CGFloat = 26
        static let xxxl: CGFloat = 32
    }

    enum Size {
        static let tap: CGFloat = 44
        static let content: CGFloat = 1200
        static let form: CGFloat = 560
    }

    enum Motion {
        static let fast: Double = 0.12
        static let base: Double = 0.2
        static let slow: Double = 0.4
    }

    enum Shadow {
        /// 0 6px 24px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06)
        static let floatColor = SwiftUI.Color.black.opacity(0.08)
        static let floatRadius: CGFloat = 12
        static let floatY: CGFloat = 6
    }

    enum Font {
        /// Bundled (ios/PointyPoints/Fonts); the web uses the same.
        static let family = "Figtree"
    }
}
