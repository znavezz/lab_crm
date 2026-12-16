import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Status Enum
enum PresenceStatus: String, CaseIterable {
    case inLab = "IN_LAB"
    case workingFromHome = "WORKING_FROM_HOME"
    case out = "OUT"
    
    var displayText: String {
        switch self {
        case .inLab: return "In Lab"
        case .workingFromHome: return "From Home"
        case .out: return "Out"
        }
    }
    
    var shortText: String {
        switch self {
        case .inLab: return "Lab"
        case .workingFromHome: return "WFH"
        case .out: return "Out"
        }
    }
    
    var color: Color {
        switch self {
        case .inLab: return Color(red: 0.298, green: 0.686, blue: 0.314) // #4CAF50
        case .workingFromHome: return Color(red: 0.129, green: 0.588, blue: 0.953) // #2196F3
        case .out: return Color(red: 0.620, green: 0.620, blue: 0.620) // #9E9E9E
        }
    }
    
    var icon: String {
        switch self {
        case .inLab: return "building.2.fill"
        case .workingFromHome: return "house.fill"
        case .out: return "moon.fill"
        }
    }
    
    // Get next status for cycling
    var next: PresenceStatus {
        switch self {
        case .inLab: return .workingFromHome
        case .workingFromHome: return .out
        case .out: return .inLab
        }
    }
}

// MARK: - Shared Storage
struct SharedStorage {
    static let suiteName = "group.com.labcrm.presence.widget"
    
    static func getStatus() -> PresenceStatus {
        guard let defaults = UserDefaults(suiteName: suiteName),
              let statusString = defaults.string(forKey: "currentStatus"),
              let status = PresenceStatus(rawValue: statusString) else {
            return .out
        }
        return status
    }
    
    static func setStatus(_ status: PresenceStatus) {
        guard let defaults = UserDefaults(suiteName: suiteName) else { return }
        defaults.set(status.rawValue, forKey: "currentStatus")
        defaults.set(Date(), forKey: "lastUpdated")
        defaults.synchronize()
    }
    
    static func getUserName() -> String {
        guard let defaults = UserDefaults(suiteName: suiteName),
              let name = defaults.string(forKey: "userName") else {
            return "Lab Member"
        }
        return name
    }
    
    static func getLastUpdated() -> Date? {
        guard let defaults = UserDefaults(suiteName: suiteName) else {
            return nil
        }
        return defaults.object(forKey: "lastUpdated") as? Date
    }
}

// MARK: - App Intent for Cycling Status
struct CycleStatusIntent: AppIntent {
    static var title: LocalizedStringResource = "Cycle Status"
    static var description = IntentDescription("Cycle to the next status")
    
    func perform() async throws -> some IntentResult {
        let currentStatus = SharedStorage.getStatus()
        let nextStatus = currentStatus.next
        SharedStorage.setStatus(nextStatus)
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

// MARK: - Timeline Provider
struct StatusProvider: TimelineProvider {
    func placeholder(in context: Context) -> StatusEntry {
        StatusEntry(date: Date(), status: .inLab, userName: "Lab Member")
    }

    func getSnapshot(in context: Context, completion: @escaping (StatusEntry) -> ()) {
        let entry = StatusEntry(
            date: Date(),
            status: SharedStorage.getStatus(),
            userName: SharedStorage.getUserName()
        )
        completion(entry)
    }
    
    func getTimeline(in context: Context, completion: @escaping (Timeline<StatusEntry>) -> ()) {
        let currentDate = Date()
        let status = SharedStorage.getStatus()
        let userName = SharedStorage.getUserName()
        
        let entry = StatusEntry(date: currentDate, status: status, userName: userName)
        
        // Refresh every 5 minutes to check for updates
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 5, to: currentDate)!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}

// MARK: - Timeline Entry
struct StatusEntry: TimelineEntry {
    let date: Date
    let status: PresenceStatus
    let userName: String
}

// MARK: - Status Avatar Component
struct StatusAvatar: View {
    let status: PresenceStatus
    let size: CGFloat
    
    var body: some View {
        ZStack {
            // Outer glow ring
            Circle()
                .fill(status.color.opacity(0.2))
                .frame(width: size + 8, height: size + 8)
            
            // Main circle
            Circle()
                .fill(status.color)
                .frame(width: size, height: size)
            
            // DNA emoji
            Text("🧬")
                .font(.system(size: size * 0.5))
        }
    }
}

// MARK: - Widget View
struct StatusWidgetEntryView: View {
    var entry: StatusProvider.Entry
    @Environment(\.widgetFamily) var family
    
    var body: some View {
        switch family {
        case .systemSmall:
            smallWidget
        case .systemMedium:
            mediumWidget
        case .accessoryCircular:
            lockScreenCircular
        case .accessoryRectangular:
            lockScreenRectangular
        default:
            smallWidget
        }
    }
    
    // Small Widget - Avatar on top, text below
    var smallWidget: some View {
        Button(intent: CycleStatusIntent()) {
            VStack(spacing: 6) {
                StatusAvatar(status: entry.status, size: 44)
                
                VStack(spacing: 1) {
                    Text(entry.userName)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(.primary)
                    
                    Text(entry.status.displayText)
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(entry.status.color)
                    
                    Text("Tap to change")
                        .font(.system(size: 9))
                        .foregroundColor(.secondary)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .buttonStyle(.plain)
    }
    
    // Medium Widget - Tap avatar to cycle
    var mediumWidget: some View {
        GeometryReader { geo in
            HStack(alignment: .center, spacing: 16) {
                // Left side - Tappable avatar
                Button(intent: CycleStatusIntent()) {
                    StatusAvatar(status: entry.status, size: 64)
                }
                .buttonStyle(.plain)
                
                // Right side - ALL text grouped together
                VStack(alignment: .leading, spacing: 0) {
                    Text(entry.userName)
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundColor(.primary)
                    
                    Text(entry.status.displayText)
                        .font(.system(size: 22, weight: .bold))
                        .foregroundColor(entry.status.color)
                        .padding(.vertical, 2)
                    
                    Text("Tap avatar to change")
                        .font(.system(size: 10))
                        .foregroundColor(.secondary)
                }
                
                Spacer()
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
        .padding()
    }
    
    // Lock Screen - Circular (tap to cycle)
    var lockScreenCircular: some View {
        Button(intent: CycleStatusIntent()) {
            ZStack {
                AccessoryWidgetBackground()
                
                VStack(spacing: 2) {
                    Image(systemName: entry.status.icon)
                        .font(.system(size: 16, weight: .semibold))
                    
                    Text(entry.status.shortText)
                        .font(.system(size: 9, weight: .medium))
                }
            }
        }
        .buttonStyle(.plain)
    }
    
    // Lock Screen - Rectangular (tap to cycle)
    var lockScreenRectangular: some View {
        Button(intent: CycleStatusIntent()) {
            HStack(spacing: 8) {
                Image(systemName: entry.status.icon)
                    .font(.system(size: 20, weight: .semibold))
                
                VStack(alignment: .leading, spacing: 2) {
                    Text("Status")
                        .font(.system(size: 10))
                        .foregroundColor(.secondary)
                    
                    Text(entry.status.displayText)
                        .font(.system(size: 14, weight: .semibold))
                }
            }
        }
        .buttonStyle(.plain)
    }
}

// MARK: - Widget Definition
struct LabStatusWidget: Widget {
    let kind: String = "LabStatusWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: StatusProvider()) { entry in
            StatusWidgetEntryView(entry: entry)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Lab Status")
        .description("Shows and changes your presence status.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

// Keep the old widget struct for compatibility
struct widget: Widget {
    var body: some WidgetConfiguration {
        LabStatusWidget().body
    }
}

// MARK: - Preview
#Preview(as: .systemSmall) {
    LabStatusWidget()
} timeline: {
    StatusEntry(date: .now, status: .inLab, userName: "Nave Zehoray")
    StatusEntry(date: .now, status: .workingFromHome, userName: "Nave Zehoray")
    StatusEntry(date: .now, status: .out, userName: "Nave Zehoray")
}

#Preview(as: .systemMedium) {
    LabStatusWidget()
} timeline: {
    StatusEntry(date: .now, status: .workingFromHome, userName: "Nave Zehoray")
}
