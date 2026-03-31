# Logitech Actions SDK — C# Plugin Reference

> Complete reference for building Logitech device plugins with the C# (.NET 8) SDK.
> Source: https://logitech.github.io/actions-sdk-docs/
> Last updated: March 2026

---

## Table of Contents

1. [Overview](#1-overview)
2. [Supported Devices](#2-supported-devices)
3. [Prerequisites & Setup](#3-prerequisites--setup)
4. [Plugin Package Structure](#4-plugin-package-structure)
5. [Plugin Manifest (LoupedeckPackage.yaml)](#5-plugin-manifest-loupedeckpackageyaml)
6. [Core Classes](#6-core-classes)
7. [Commands (Button Press Actions)](#7-commands-button-press-actions)
8. [Adjustments (Dial/Encoder Actions)](#8-adjustments-dialencoder-actions)
9. [Linking to an Application](#9-linking-to-an-application)
10. [Commands with Parameters](#10-commands-with-parameters)
11. [Button Images & Icons](#11-button-images--icons)
12. [Multistate Actions](#12-multistate-actions)
13. [Action Editor Actions](#13-action-editor-actions)
14. [Dynamic Folders](#14-dynamic-folders)
15. [Plugin Settings (Persistent Storage)](#15-plugin-settings-persistent-storage)
16. [Storing Plugin Data Locally](#16-storing-plugin-data-locally)
17. [Plugin Status](#17-plugin-status)
18. [Plugin Capabilities](#18-plugin-capabilities)
19. [External Service Login / OAuth](#19-external-service-login--oauth)
20. [Profile Actions](#20-profile-actions)
21. [Haptics (MX Master 4)](#21-haptics-mx-master-4)
22. [Localization](#22-localization)
23. [Logging](#23-logging)
24. [Installation & Uninstallation Hooks](#24-installation--uninstallation-hooks)
25. [Testing & Debugging](#25-testing--debugging)
26. [Packaging & Distribution](#26-packaging--distribution)
27. [Marketplace Guidelines](#27-marketplace-guidelines)
28. [Quick Reference: Minimal Plugin](#28-quick-reference-minimal-plugin)

---

## 1. Overview

The **Logi Actions SDK** (C#) lets you build plugins that extend Logitech device functionality. Plugins are loaded by the **Logi Plugin Service (LPS)**, a background process included with **Logi Options+** and **Loupedeck** apps.

Unlike the Node.js SDK (alpha, Windows-only), the **C# SDK is production-ready and cross-platform** (Windows + macOS).

---

## 2. Supported Devices

| Device | Controls |
|--------|----------|
| MX Creative Console (Keypad + Dialpad) | Touch buttons + dials |
| Actions Ring | Virtual on-screen controller (MX devices) |
| Loupedeck CT | Touch screen + rotary encoders + buttons + wheel |
| Loupedeck Live | LCD touch buttons + rotary dials |
| Loupedeck Live S | LCD touch buttons + dials |
| Loupedeck+ | Analog dials + buttons |
| MX Master 4 | Haptic feedback only |

---

## 3. Prerequisites & Setup

**Required software:**
- Logi Options+ (https://www.logitech.com/software/logi-options-plus.html) or Loupedeck (https://loupedeck.com/downloads/)
- .NET 8 SDK (https://dotnet.microsoft.com/download/dotnet/8.0)
- A .NET IDE: Visual Studio 2022 Community+, VS Code, or JetBrains Rider

**Install the Logi Plugin Tool CLI:**
```bash
dotnet tool install --global LogiPluginTool
```

**Generate a new plugin project:**
```bash
logiplugintool generate MyPlugin
# Creates a folder named: MyPluginPlugin/
```

**Build:**
```bash
cd MyPluginPlugin
dotnet build
```

After a successful build, a `.link` file is automatically created at:
- **Windows:** `%LOCALAPPDATA%\Logi\LogiPluginService\Plugins\MyPlugin.link`
- **macOS:** `~/Library/Application Support/Logi/LogiPluginService/Plugins/MyPlugin.link`

This `.link` file tells LPS where to load your plugin from during development.

**Hot Reload (auto-rebuild on save):**
```bash
cd src
dotnet watch build
```

---

## 4. Plugin Package Structure

```
MyPlugin/
├── metadata/                         ← REQUIRED
│   ├── LoupedeckPackage.yaml         ← Plugin manifest (mandatory)
│   ├── Icon256x256.png               ← Plugin icon: 256×256 px, 192×192 centered graphic, transparent bg
│   └── DefaultIconTemplate.ict       ← Optional: default button branding template
│
├── win/                              ← Windows plugin binaries (.dll)
├── mac/                              ← macOS plugin binaries (.dll)
│
├── actionicons/                      ← Auto-discovered action button icons
│   ├── Namespace.PluginName.MyCommand.png    ← Named by action class full name
│   └── Namespace.PluginName.MyCommand.svg
│
├── icontemplates/                    ← Per-action icon templates (.ict files)
│   └── Namespace.PluginName.MyCommand.ict
│
├── actionsymbols/                    ← Small SVG icons shown in action picker UI
│   └── Namespace.PluginName.MyCommand.svg
│
├── profiles/                         ← Default device profiles (.lp5 files)
│   ├── DefaultProfile20.lp5          ← Device-specific (see naming below)
│   └── DefaultProfile50.lp5
│
├── localization/                     ← XLIFF translation files
│   ├── en-US.xliff
│   └── fr-FR.xliff
│
└── events/                           ← Haptic event definitions
    ├── DefaultEventSource.yaml
    └── extra/
        └── eventMapping.yaml
```

**Profile file naming by device:**

| File name | Device |
|-----------|--------|
| `DefaultProfile20.lp5` | Loupedeck+ |
| `DefaultProfile30.lp5` | Loupedeck Live |
| `DefaultProfile50.lp5` | Loupedeck CT |
| `DefaultProfile70.lp5` | Loupedeck Live S |
| `DefaultProfile71.lp5` | MX Creative Console Keypad |
| `DefaultProfile72.lp5` | MX Creative Console Dialpad |

Append `_win` or `_mac` for platform-specific profiles (e.g., `DefaultProfile50_win.lp5`).

---

## 5. Plugin Manifest (LoupedeckPackage.yaml)

Located at `metadata/LoupedeckPackage.yaml`.

```yaml
# ── REQUIRED ──────────────────────────────────────────────────────────────────
type: plugin4
name: my-plugin                       # Unique ID. Latin letters, digits, _ or - only.
                                      # Must NOT end in "Plugin".
displayName: My Plugin                # Shown in Marketplace and Options+ UI
version: 1.0.0                        # Semver: Major.minor[.build]
author: Your Name
supportPageUrl: mailto:you@email.com  # Or https://... URL

# ── OPTIONAL ──────────────────────────────────────────────────────────────────
copyright: "© 2026 Your Name"
homePageUrl: https://yoursite.com
license: MIT                          # MIT or Apache 2.0 only — no GPL

# Colors: ARGB hex (#AARRGGBB)
backgroundColor: "#FF1a1a2e"
foregroundColor: "#FFe94560"
textColor: "#FFFFFFFF"

# Restrict to specific devices (omit = all devices supported)
supportedDevices:
  - LoupedeckCt
  - LoupedeckLive

minimumLoupedeckVersion: "6.2.4"

# ── CAPABILITIES (optional) ───────────────────────────────────────────────────
pluginCapabilities:
  - RequiresAdminInstallation
  - RequiresAdminUninstallation
  - RequireApplicationCloseOnInstallWin
  - RequireApplicationCloseOnInstallMac

# Required if using RequireApplicationCloseOnInstall*
applicationPatterns:
  - "MyApp\\.exe"                     # .NET regex matching process name, bundle ID, etc.

# ── HAPTICS (optional) ────────────────────────────────────────────────────────
# Required if plugin uses haptic events:
pluginCapabilities:
  - HasHapticMapping
```

---

## 6. Core Classes

Every plugin requires **two** core class files.

### `{PluginName}Plugin` — inherits from `Plugin`

Plugin-level logic: loading, settings, status, preferences.

```csharp
namespace Loupedeck.MyPlugin
{
    public class MyPlugin : Plugin
    {
        // Runs when plugin is loaded by LPS
        public override void Load()
        {
            // Subscribe to events, initialize state, etc.
            PluginLog.Init(this.Log);  // Initialize logging
        }

        // Runs when plugin is unloaded
        public override void Unload()
        {
            // Cleanup, unsubscribe events
        }

        // Optional: called when plugin is installed
        public override void Install() { }

        // Optional: called just before plugin is uninstalled
        public override void Uninstall() { }

        // Optional: mark as universal (no foreground app required)
        public override Boolean HasNoApplication => true;

        // Optional: mark as API-only (not keyboard shortcut based)
        public override Boolean UsesApplicationApiOnly => true;
    }
}
```

### `{PluginName}Application` — inherits from `ClientApplication`

Application-specific logic: detecting which app is active.

```csharp
namespace Loupedeck.MyPlugin
{
    public class MyPluginApplication : ClientApplication
    {
        // Return the target process name (single app)
        protected override String GetProcessName() => "MyApp";

        // OR: multiple specific app names
        protected override String[] GetProcessNames() =>
            new[] { "Ableton Live 10 Lite", "Ableton Live 10 Standard" };

        // OR: flexible matching (case-insensitive substring)
        protected override Boolean IsProcessNameSupported(String processName) =>
            processName.ContainsNoCase("CaptureOne");
    }
}
```

---

## 7. Commands (Button Press Actions)

Inherit from `PluginDynamicCommand`. Called when a user presses a button.

```csharp
namespace Loupedeck.MyPlugin
{
    internal class ToggleMuteCommand : PluginDynamicCommand
    {
        // Constructor: set displayName, description, groupName
        public ToggleMuteCommand()
            : base(
                displayName: "Toggle Mute",
                description: "Mutes and unmutes system audio",
                groupName: "Audio")
        { }

        // Called every time the user presses the assigned button
        protected override void RunCommand(String actionParameter)
        {
            // Send a system keyboard shortcut (works on Windows + macOS)
            this.Plugin.ClientApplication.SendKeyboardShortcut(VirtualKeyCode.VolumeMute);
        }
    }
}
```

**Action grouping** — use `###` as separator, max 3 levels:
```csharp
groupName: "Media###Audio###EQ"
// Shows as: Media > Audio > EQ in the action picker
```

---

## 8. Adjustments (Dial/Encoder Actions)

Inherit from `PluginDynamicAdjustment`. Called on encoder rotation.

```csharp
namespace Loupedeck.MyPlugin
{
    internal class CounterAdjustment : PluginDynamicAdjustment
    {
        private Int32 _counter = 0;

        public CounterAdjustment()
            : base(
                displayName: "Counter",
                description: "Counts rotation ticks",
                groupName: "Adjustments",
                hasReset: true)       // true = encoder press triggers RunCommand (reset)
        { }

        // Called on encoder rotation
        // actionParameter: the parameter string (if parameterized)
        // diff: number of ticks; positive = clockwise, negative = counter-clockwise
        protected override void ApplyAdjustment(String actionParameter, Int32 diff)
        {
            this._counter += diff;
            this.AdjustmentValueChanged();  // Notify LPS to redraw display value
        }

        // Called when encoder is pressed (reset action)
        protected override void RunCommand(String actionParameter)
        {
            this._counter = 0;
            this.AdjustmentValueChanged();
            PluginLog.Info("Counter was reset");
        }

        // Returns the current value shown on the device display
        protected override String GetAdjustmentValue(String actionParameter)
            => this._counter.ToString();
    }
}
```

---

## 9. Linking to an Application

Override methods in `{PluginName}Application` to detect when a target app becomes active:

```csharp
// Option 1 — single process name (exact match)
protected override String GetProcessName() => "slack";

// Option 2 — multiple exact names
protected override String[] GetProcessNames() =>
    new[] { "Ableton Live 10 Lite", "Ableton Live 10 Standard" };

// Option 3 — flexible partial matching
protected override Boolean IsProcessNameSupported(String processName) =>
    processName.ContainsNoCase("CaptureOne");
```

In Options+/Loupedeck, users enable **"Adapt to App"** for the plugin to activate its profile when the linked app comes into focus.

---

## 10. Commands with Parameters

Use parameters when you can't know the number of similar commands at design time (e.g., a list of switches or scenes).

**Rules:**
- A command or adjustment can only have **one** string parameter.
- Parameters must be treated as opaque strings and kept unique.
- If you need to attach rich data, use the parameter as a key into an internal dictionary.

```csharp
namespace Loupedeck.MyPlugin
{
    internal class ButtonSwitchesCommand : PluginDynamicCommand
    {
        private const Int32 _switchCount = 5;
        private readonly Boolean[] _switchStates = new Boolean[_switchCount];

        public ButtonSwitchesCommand() : base()
        {
            // Add each switch as a selectable parameter
            for (var i = 0; i < _switchCount; i++)
            {
                this.AddParameter(
                    actionParameter: i.ToString(),
                    displayName: $"Switch {i}",
                    groupName: "Switches");
            }
        }

        protected override void RunCommand(String actionParameter)
        {
            if (Int32.TryParse(actionParameter, out var index) &&
                index >= 0 && index < _switchCount)
            {
                this._switchStates[index] = !this._switchStates[index];
                this.ActionImageChanged(actionParameter);  // Trigger redraw
            }
        }

        // Override to show dynamic names (e.g. "Switch 2: ON")
        protected override String GetCommandDisplayName(
            String actionParameter, PluginImageSize imageSize)
        {
            if (Int32.TryParse(actionParameter, out var index))
            {
                var state = this._switchStates[index] ? "ON" : "OFF";
                return $"Switch {index}: {state}";
            }
            return base.GetCommandDisplayName(actionParameter, imageSize);
        }
    }
}
```

---

## 11. Button Images & Icons

### Option A — `actionicons/` folder (preferred)

Drop PNG or SVG files into the `actionicons/` folder. Name them using the action's **full class name**:

```
actionicons/
└── Loupedeck.MyPlugin.ToggleMuteCommand.png
└── Loupedeck.MyPlugin.ToggleMuteCommand.svg
```

For parameterized actions, append `___` + parameter value:
```
actionicons/
└── Loupedeck.MyPlugin.ButtonSwitchesCommand___0.png
└── Loupedeck.MyPlugin.ButtonSwitchesCommand___1.png
```

### Option B — `GetCommandImage` override (runtime images)

```csharp
protected override BitmapImage GetCommandImage(
    String actionParameter, PluginImageSize imageSize)
{
    // Return an embedded resource image
    return BitmapImage.FromResource(
        this.Plugin.Assembly,
        "Loupedeck.MyPlugin.Resources.thumb_up.png");

    // OR a vector SVG:
    return BitmapImage.FromResource(
        this.Plugin.Assembly,
        "Loupedeck.MyPlugin.MyCommand.svg");
}
```

**Access embedded resources using `PluginResources`:**
```csharp
// In plugin constructor:
PluginResources.Init(this.Assembly);

// Then anywhere:
var imagePath = PluginResources.FindFile("thumb_up.png");
var image = PluginResources.ReadImage("thumb_up.png");
```

### Option C — `BitmapBuilder` (composite image with text)

```csharp
protected override BitmapImage GetCommandImage(
    String actionParameter, PluginImageSize imageSize)
{
    using (var builder = new BitmapBuilder(imageSize))
    {
        builder.SetBackgroundImage(PluginResources.ReadImage("background.png"));
        builder.DrawText("My text");
        // Note: Do NOT pass fontSize — LPS picks the best size per device
        return builder.ToImage();
    }
}
```

**To trigger a redraw at runtime**, call:
```csharp
this.ActionImageChanged(actionParameter);
```

### SVG Color Behavior

| SVG type | Behavior |
|----------|----------|
| Monochrome SVG | Colors can be overridden by icon templates and plugin color settings |
| Multicolor SVG | Original colors are preserved |
| Both types | Background and text colors change per device settings |

---

## 12. Multistate Actions

For buttons that cycle through multiple states (e.g., Off / Low / High).

```csharp
namespace Loupedeck.MyPlugin
{
    internal class TrafficLightCommand : PluginMultistateDynamicCommand
    {
        private const String StateOff = "Off";
        private const String StateOn  = "On";

        public TrafficLightCommand()
            : base(displayName: "Traffic Light", description: "Toggle light", groupName: "Demo")
        {
            // Add states in order (0-based index, cannot be changed after init)
            this.AddState(StateOff, "Light is off");
            this.AddState(StateOn,  "Light is on");
        }

        protected override void RunCommand(String actionParameter)
        {
            this.ToggleCurrentState();          // Only valid for exactly 2 states
            // this.IncrementCurrentState();    // Cycle forward through all states
            // this.DecrementCurrentState();    // Cycle backward
            // this.SetCurrentState(0);         // Jump to a specific state
        }

        // Customize display name per state
        protected override String GetCommandDisplayName(
            String actionParameter, PluginImageSize imageSize)
        {
            this.TryGetCurrentState(actionParameter, out var stateIndex);
            return stateIndex == 0 ? "Light OFF" : "Light ON";
        }

        // Customize button image per state
        protected override BitmapImage GetCommandImage(
            String actionParameter, PluginImageSize imageSize)
        {
            this.TryGetCurrentState(actionParameter, out var stateIndex);
            var imageName = stateIndex == 0 ? "light_off.png" : "light_on.png";
            return PluginResources.ReadImage(imageName);
        }
    }
}
```

**State management methods:**

| Method | Description |
|--------|-------------|
| `AddState(displayName, description)` | Define a state in the constructor |
| `TryGetCurrentState(actionParameter, out Int32 index)` | Get current state index |
| `SetCurrentState(Int32 index)` | Jump to a specific state |
| `IncrementCurrentState()` | Move to next state |
| `DecrementCurrentState()` | Move to previous state |
| `ToggleCurrentState()` | Switch between 2 states (throws if more than 2) |

---

## 13. Action Editor Actions

Allow users to configure the action through a custom UI panel when they assign it to a button.

### ActionEditorCommand

```csharp
namespace Loupedeck.MyPlugin
{
    internal class SendTextCommand : ActionEditorCommand
    {
        private const String ControlText    = "text";
        private const String ControlRepeat  = "repeat";
        private const String ControlSpeed   = "speed";

        public SendTextCommand()
            : base(displayName: "Send Text", description: "Types text", groupName: "Keyboard")
        {
            // Add controls that appear in the action editor UI
            this.ActionEditor.AddControl(
                new ActionEditorTextbox(ControlText, "Text to send")
                    .SetRequired()
                    .SetPlaceholder("Enter text here"));

            this.ActionEditor.AddControl(
                new ActionEditorCheckbox(ControlRepeat, "Repeat while held"));

            this.ActionEditor.AddControl(
                new ActionEditorSlider(ControlSpeed, "Speed", 1, 10)
                    .SetDefaultValue("5"));

            // Subscribe to events
            this.ActionEditor.ControlValueChanged += this.OnControlValueChanged;
            this.ActionEditor.ListboxItemsRequested += this.OnListboxItemsRequested;
        }

        protected override void RunCommand(ActionEditorActionParameters parameters)
        {
            var text   = parameters.GetString(ControlText);
            var repeat = parameters.GetBoolean(ControlRepeat);
            var speed  = parameters.GetInt32(ControlSpeed);
            // ... send the text
        }

        private void OnControlValueChanged(Object sender, ActionEditorControlValueChangedEventArgs e)
        {
            // Respond to user input in real time
        }

        private void OnListboxItemsRequested(Object sender, ActionEditorListboxItemsRequestedEventArgs e)
        {
            // Populate a listbox dynamically
            e.AddItem("option-1", "Option 1", "Description");
            e.AddItem("option-2", "Option 2", "Description");
        }
    }
}
```

### ActionEditorAdjustment

Same pattern as `ActionEditorCommand` but inherits from `ActionEditorAdjustment` and overrides `ApplyAdjustment` instead of `RunCommand`.

### Available Control Types

| Control Class | Description |
|---------------|-------------|
| `ActionEditorTextbox` | Free text entry with optional placeholder |
| `ActionEditorListbox` | Dropdown — populate statically or via `ListboxItemsRequested` |
| `ActionEditorCheckbox` | Boolean toggle |
| `ActionEditorFileSelector` | File browser dialog |
| `ActionEditorDirectorySelector` | Folder browser dialog |
| `ActionEditorKeyboardKey` | Keyboard shortcut capture |
| `ActionEditorButton` | Clickable button that triggers an event |
| `ActionEditorSlider` | Numeric range selector |

**Common control methods:**
- `.SetRequired()` — mark field as mandatory
- `.SetDefaultValue(string)` — set initial value
- `.SetValues(string[])` — set static listbox items
- `.SetPlaceholder(string)` — set placeholder text (textbox)

---

## 14. Dynamic Folders

A self-contained workspace that fully controls its button layout. Opens via an assigned button; closes via back button, home, or app change.

```csharp
namespace Loupedeck.MyPlugin
{
    public class TaskSwitcherFolder : PluginDynamicFolder
    {
        private String[] _windowTitles = Array.Empty<String>();

        public TaskSwitcherFolder()
        {
            this.DisplayName = "Task Switcher";
            this.GroupName   = "System";
        }

        // ── Lifecycle ──────────────────────────────────────────────────────────

        public override void Load()   { /* Initialize */ }
        public override void Unload() { /* Cleanup */ }

        // Called when folder opens on a device
        public override void Activate(DeviceInfo deviceInfo)
        {
            this._windowTitles = this.GetOpenWindows();
        }

        // Called when folder closes on a device
        public override void Deactivate(DeviceInfo deviceInfo) { }

        // ── Navigation Mode ────────────────────────────────────────────────────

        // NavigationArea.None         → you control all navigation
        // NavigationArea.ButtonArea   → auto back button in top-left (default)
        // NavigationArea.EncoderArea  → auto back button on left encoder
        public override NavigationArea GetNavigationArea(DeviceInfo deviceInfo)
            => NavigationArea.ButtonArea;

        // ── Action Declaration ─────────────────────────────────────────────────

        public override IEnumerable<String> GetButtonPressActionNames(DeviceInfo deviceInfo)
        {
            // One action name per touch button
            return this._windowTitles
                .Select((title, i) => this.CreateCommandName(i.ToString()));
        }

        public override IEnumerable<String> GetEncoderRotateActionNames(DeviceInfo deviceInfo)
            => new[] { this.CreateAdjustmentName("scroll") };

        public override IEnumerable<String> GetEncoderPressActionNames(DeviceInfo deviceInfo)
            => new[] { this.CreateCommandName("confirm") };

        // ── Display ────────────────────────────────────────────────────────────

        public override String GetButtonDisplayName(String actionName, DeviceInfo deviceInfo)
        {
            // Parse index from action name and return window title
            var idx = Int32.Parse(this.GetCommandParameter(actionName));
            return this._windowTitles[idx];
        }

        public override BitmapImage GetButtonImage(String actionName, PluginImageSize imageSize)
            => null; // Return null to use default display name text

        public override String GetCommandDisplayName(String actionName, PluginImageSize imageSize)
            => this.GetButtonDisplayName(actionName, null);

        public override BitmapImage GetCommandImage(String actionName, PluginImageSize imageSize)
            => null;

        // ── Execution ──────────────────────────────────────────────────────────

        public override void RunCommand(String actionName)
        {
            // Activate the window corresponding to this button
        }

        public override void ApplyAdjustment(String actionName, Int32 diff)
        {
            // Handle encoder rotation
        }

        // ── Low-Level Input (optional) ─────────────────────────────────────────

        // Return true if you handled the event; false to use default handling
        public override Boolean ProcessButtonEvent(String actionName, DeviceButtonEvent buttonEvent)
            => false;

        public override Boolean ProcessEncoderEvent(String actionName, DeviceEncoderEvent encoderEvent)
            => false;

        public override Boolean ProcessTouchEvent(String actionName, DeviceTouchEvent touchEvent)
            => false;

        // Close the folder programmatically
        private void CloseFolder() => this.Close();

        private String[] GetOpenWindows() => Array.Empty<String>(); // Implement as needed
    }
}
```

---

## 15. Plugin Settings (Persistent Storage)

Encrypted key-value store for plugin configuration. Values are `String` only.

**Access from a `Plugin` subclass:**
```csharp
// Read
if (this.TryGetPluginSetting("UserId", out var userId))
{
    // userId is available
}

// Write (true = also back up to cloud for logged-in users)
this.SetPluginSetting("UserId", "abc-123", backupOnline: false);

// Delete
this.DeletePluginSetting("UserId");

// List all keys
var keys = this.ListPluginSettings();
```

**Access from an action class (`PluginDynamicCommand`, etc.):**
```csharp
// Access through this.Plugin property
if (this.Plugin.TryGetPluginSetting("UserId", out var userId)) { }
this.Plugin.SetPluginSetting("UserId", "abc-123", false);
```

**Practical pattern — get or create a unique ID:**
```csharp
private String GetUserId()
{
    if (!this.TryGetPluginSetting("UserId", out var userId) || String.IsNullOrEmpty(userId))
    {
        userId = Guid.NewGuid().ToString();
        this.SetPluginSetting("UserId", userId, false);
    }
    return userId;
}
```

---

## 16. Storing Plugin Data Locally

For arbitrary binary/structured data (JSON files, databases, etc.).

```csharp
public override void Load()
{
    var pluginDataDirectory = this.GetPluginDataDirectory();

    if (IoHelpers.EnsureDirectoryExists(pluginDataDirectory))
    {
        var filePath = Path.Combine(pluginDataDirectory, "MyData.bin");
        using (var writer = new StreamWriter(filePath))
        {
            writer.Write("some data");
        }
    }
}
```

Data directory locations:
- **Windows:** `%LOCALAPPDATA%\Logi\LogiPluginService\PluginData\MyPlugin\`
- **macOS:** `~/Library/Application Support/Logi/LogiPluginService/PluginData/MyPlugin/`

---

## 17. Plugin Status

Report plugin health to Options+/Loupedeck so users know when something is wrong.

```csharp
// Normal — plugin is working correctly
this.OnPluginStatusChanged(PluginStatus.Normal, null);

// Warning — partially working (e.g., target app needs to be opened)
this.OnPluginStatusChanged(PluginStatus.Warning, "Open the application.");

// Error — not working (e.g., can't connect, not installed)
this.OnPluginStatusChanged(
    PluginStatus.Error,
    "Cannot connect to the application.",
    "https://support.example.com",   // Optional: support URL
    "Get Help");                      // Optional: link button label
```

**`PluginStatus` enum values:**

| Value | Meaning |
|-------|---------|
| `PluginStatus.Normal` | Working correctly (default) |
| `PluginStatus.Warning` | Partially working |
| `PluginStatus.Error` | Not working |

---

## 18. Plugin Capabilities

### Universal Plugin (no foreground app required)

```csharp
// In MyPlugin.cs:
public override Boolean HasNoApplication => true;
```

Connects to any profile and appears in the Action Panel (e.g., Twitch, Philips Hue).

### API-only Plugin (not keyboard shortcut based)

```csharp
public override Boolean UsesApplicationApiOnly => true;
```

### Admin & App-close flags (in YAML)

```yaml
pluginCapabilities:
  - RequiresAdminInstallation            # Installer needs admin rights
  - RequiresAdminUninstallation          # Uninstaller needs admin rights
  - RequireApplicationCloseOnInstallWin  # Must close target app on Windows before install
  - RequireApplicationCloseOnInstallMac  # Must close target app on macOS before install
  - HasHapticMapping                     # Plugin uses haptic feedback

# Required when using RequireApplicationCloseOnInstall*:
applicationPatterns:
  - "MyApp\\.exe"    # .NET regex for process name, bundle ID, display name, or exe path
```

---

## 19. External Service Login / OAuth

Allows users to authenticate with a third-party service directly from Options+.

```csharp
namespace Loupedeck.MyPlugin
{
    public class MyPlugin : Plugin
    {
        private readonly PluginPreferenceAccount _myAccount;

        public MyPlugin()
        {
            // Create account preference in the constructor
            this._myAccount = new PluginPreferenceAccount("my-service-account")
            {
                DisplayName    = "My Service Account",
                IsRequired     = true,
                LoginUrlTitle  = "Sign In",
                LogoutUrlTitle = "Sign Out"
            };
            this.PluginPreferences.Add(this._myAccount);
        }

        public override void Load()
        {
            // Subscribe in Load
            this._myAccount.LoginRequested  += this.OnLoginRequested;
            this._myAccount.LogoutRequested += this.OnLogoutRequested;
        }

        public override void Unload()
        {
            // Unsubscribe in Unload
            this._myAccount.LoginRequested  -= this.OnLoginRequested;
            this._myAccount.LogoutRequested -= this.OnLogoutRequested;
        }

        private void OnLoginRequested(Object sender, EventArgs e)
        {
            // Open your OAuth flow (browser, local server redirect, etc.)
            // When complete, report success:
            this._myAccount.ReportLogin(
                userName: "JohnDoe",
                accessToken: "short-lived-token",
                refreshToken: "long-lived-refresh-token");
        }

        private void OnLogoutRequested(Object sender, EventArgs e)
        {
            this._myAccount.ReportLogout();  // Clears stored tokens
        }
    }
}
```

**Token access (in actions):**
```csharp
var access  = this._myAccount.AccessToken;   // Short-lived credential
var refresh = this._myAccount.RefreshToken;  // Long-lived credential

// If the API returns 401:
this._myAccount.ReportLogout();
```

Tokens are **persistently stored and encrypted** between sessions.

---

## 20. Profile Actions

A special type of parameterized action where users enter parameter values at configuration time (stored in profiles), rather than choosing from a predefined list.

```csharp
internal class SendChatMessageCommand : PluginDynamicCommand
{
    public SendChatMessageCommand()
        : base(displayName: "Send Chat Message", description: "Sends a chat message", groupName: "Chat")
    {
        // "text;Label text" — label shown next to the text box
        this.MakeProfileAction("text;Enter chat message to send:");

        // Other types:
        // this.MakeProfileAction("execute");         // File picker
        // this.MakeProfileAction("list");            // Dropdown
        // this.MakeProfileAction("tree");            // Two-level dropdown
    }

    protected override void RunCommand(String actionParameter)
    {
        // actionParameter = the text the user entered at configuration time
        this.SendMessage(actionParameter);
    }

    // Required for "list" and "tree" types — supply the available options
    protected override GetProfileActionDataResult GetProfileActionData()
    {
        // Return a list of options
        return new GetProfileActionDataResult
        {
            Items = new[]
            {
                new ProfileActionDataItem("scene-1", "Scene 1"),
                new ProfileActionDataItem("scene-2", "Scene 2"),
            }
        };
    }

    private void SendMessage(String text) { /* ... */ }
}
```

**Profile action types:**

| Type string | UI | Use case |
|-------------|-----|----------|
| `"text;Label:"` | Text box | Free-form input (e.g., chat message) |
| `"execute"` | File picker | Path to an executable |
| `"list"` | Dropdown (single) | Choose from a list |
| `"tree"` | Two-level dropdown | Hierarchical selection |

---

## 21. Haptics (MX Master 4)

Haptic feedback is available on **MX Master 4 only**, via Plugin API 6.2.1+ and Logi Options+ 1.95+.

### Step 1 — Enable haptics in YAML

```yaml
# metadata/LoupedeckPackage.yaml
pluginCapabilities:
  - HasHapticMapping
```

### Step 2 — Define events

**Option A: in code**
```csharp
public override void Load()
{
    this.PluginEvents.AddEvent("scroll_tick");
    this.PluginEvents.AddEvent("item_selected");
}
```

**Option B: YAML file** at `events/DefaultEventSource.yaml`
```yaml
events:
  - name: scroll_tick
    displayName: "Scroll Tick"
    description: "Triggered on each scroll increment"
  - name: item_selected
    displayName: "Item Selected"
    description: "Triggered when an item is confirmed"
```

Event name rules: must start with a letter or underscore, followed by letters, digits, or underscores.

### Step 3 — Map events to waveforms

File: `events/extra/eventMapping.yaml`
```yaml
haptics:
  scroll_tick:
    DEFAULT: sharp_collision       # Default waveform for all devices
    MxMaster4: damp_state_change   # Override for a specific device
  item_selected:
    DEFAULT: completed
```

### Step 4 — Trigger events in code

```csharp
protected override void ApplyAdjustment(String actionParameter, Int32 diff)
{
    // Do work...
    this.Plugin.PluginEvents.RaiseEvent("scroll_tick");
}
```

### Available Waveforms

| Category | Waveforms |
|----------|-----------|
| Precision enhancers | `sharp_collision`, `damp_state_change` |
| Progress indicators | `happy_alert`, `completed` |
| Incoming events | `angry_alert`, `ringing` |
| Other | `square`, `wave`, `firework`, `mad`, `knock`, `jingle` |

---

## 22. Localization

### Language Priority (highest to lowest)

1. Forced plugin language (testing override)
2. Language set by plugin code
3. Current Logitech software language (if supported by plugin)
4. English (fallback)

### Set Language in Code

```csharp
// In Plugin.Load(), after connecting to target application:
var appLanguage = this._appApi.GetLanguage();
if (!this.Localization.SetCurrentLanguage(appLanguage))
{
    // Fall back to the SDK default language
    this.Localization.SetCurrentLanguage(LocalizationEngine.DefaultLanguage);
}
```

### XLIFF Files

Place translated `.xliff` files in `localization/` folder:
```
localization/
├── en-US.xliff
├── fr-FR.xliff
└── de-DE.xliff
```

**Language ID format:** `languagecode-countrycode`
- Language code: ISO 639-1 (lowercase, 2 letters, e.g., `en`, `fr`, `de`)
- Country code: ISO 3166-1 alpha-2 (uppercase, 2 letters, e.g., `US`, `FR`, `DE`)

**Critical rule:** English strings automatically become their own string IDs. **Never change English text after it has been translated** — it will break the link to existing translations.

### Exclude from Localization

```csharp
// Don't localize this action's display name
this.SetLocalize(false);

// Don't include runtime-generated parameters in translation files
this.SetLocalizeParameters(false);
```

---

## 23. Logging

### Setup

**New projects** (generated with Logi Plugin Tool v5.6+): logging is pre-configured.

**Existing projects:** copy `PluginLog.cs` from the DemoPlugin repo, update namespace, then initialize in the plugin constructor:
```csharp
public MyPlugin() => PluginLog.Init(this.Log);
```

### Usage

```csharp
PluginLog.Verbose("Detailed trace message");
PluginLog.Info("Counter was reset");
PluginLog.Warning("Connection lost, retrying...");
PluginLog.Error("Failed to connect to API");

// With exception:
PluginLog.Error(ex, "Unhandled exception in RunCommand");
```

### Log File Locations

- **Windows:** `%LOCALAPPDATA%\Logi\LogiPluginService\Logs\plugin_logs\`
- **macOS:** `~/Library/Application Support/Logi/LogiPluginService/Logs/plugin_logs/`

### Enable Logi Plugin Service Logs (advanced)

Create an empty file named `enablelogs` (no extension) in the LPS data directory. **Warning:** this can significantly slow down LPS.

---

## 24. Installation & Uninstallation Hooks

Override `Install()` and `Uninstall()` in your plugin class for custom setup/teardown logic.

```csharp
public override void Install()
{
    // Runs immediately after plugin is installed
    // Examples:
    // - Install a VST extension
    // - Copy preset files
    // - Open firewall ports
    // - Extract embedded resources

    var targetDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "MyApp", "Plugins");

    this.Assembly.ExtractFile("MyApp.Plugin.dll", targetDir);
}

public override void Uninstall()
{
    // Runs before plugin files are removed
    // Examples:
    // - Delete copied files
    // - Clear cache
    // - Close firewall ports
}
```

**Assembly helpers:**

| Method | Description |
|--------|-------------|
| `this.Assembly.ExtractFile(name, targetPath)` | Extract embedded resource to disk |
| `this.Assembly.FindFile(name)` | Get path of an embedded resource |
| `this.Assembly.GetFilesInFolder(folder)` | List embedded files in a folder |
| `this.Assembly.ReadTextFile(name)` | Read embedded text file as string |

### Plugin Install/Uninstall CLI

```bash
logiplugintool install MyPlugin.lplug4
logiplugintool uninstall MyPlugin
```

**Installed plugin locations:**
- **Windows:** `%LOCALAPPDATA%\Logi\LogiPluginService\Plugins\`
- **macOS:** `~/Library/Application Support/Logi/LogiPluginService/Plugins/`

---

## 25. Testing & Debugging

### Visual Studio

The generated project includes pre-configured debug settings. Start debugging with **F5** — LPS launches automatically with your plugin loaded.

- Set breakpoints anywhere in your plugin code
- Inspect variables, step through code as with any .NET project

### Hot Reload

```bash
cd src
dotnet watch build
```

LPS automatically reloads the plugin on each rebuild.

### .link File

The build process creates a `.link` file at:
```
%LOCALAPPDATA%\Logi\LogiPluginService\Plugins\MyPlugin.link  (Windows)
~/Library/.../Logi/LogiPluginService/Plugins/MyPlugin.link   (macOS)
```
This file tells LPS where to load the plugin DLL from during development. It is replaced by actual files when you `logiplugintool install` a `.lplug4`.

---

## 26. Packaging & Distribution

### Build Release

```bash
dotnet build --configuration Release
```

### Pack into .lplug4

```bash
logiplugintool pack ./bin/Release/ ./MyPlugin.lplug4
```

### Verify Package

```bash
logiplugintool verify ./MyPlugin.lplug4
```

### Naming Convention

```
pluginName_version.lplug4
# e.g. my-plugin_1.0.0.lplug4
```

### Submit to Marketplace

1. Sign the [Logitech Marketplace Developer Agreement](https://www.logitech.com/en-us/software/marketplace/developer-agreement.html)
2. Pass `logiplugintool verify` with no errors
3. Submit at: https://marketplace.logitech.com/contribute
4. Review time: ~10 business days

---

## 27. Marketplace Guidelines

| Requirement | Detail |
|-------------|--------|
| Package format | Valid `.lplug4` with correct folder structure |
| Plugin icon | `metadata/Icon256x256.png` — 256×256 px, 192×192 centered graphic, transparent background |
| Manifest | `LoupedeckPackage.yaml` with all required fields |
| Name | `name` field: letters, digits, `-`, `_` only. No "Plugin" suffix. |
| Version | `Major.minor[.build]` semver |
| License | MIT or Apache 2.0 only. **No GPL2 or GPL3.** |
| EULA | Must provide your own end-user license agreement |
| Privacy | Privacy policy required if collecting personal data |
| Links | All URLs in manifest must be reachable |
| Testing | Must be tested on real supported Logitech hardware |
| Features | Must be related to major plugin functionality; no malicious or unfair-advantage features |

---

## 28. Quick Reference: Minimal Plugin

### File Structure

```
MyPlugin/
├── metadata/
│   ├── LoupedeckPackage.yaml
│   └── Icon256x256.png
├── src/
│   ├── MyPlugin.cs              ← Plugin class (inherits Plugin)
│   ├── MyPluginApplication.cs  ← Application class (inherits ClientApplication)
│   └── Actions/
│       └── MyCommand.cs        ← Action class (inherits PluginDynamicCommand)
└── MyPlugin.csproj
```

### `LoupedeckPackage.yaml`
```yaml
type: plugin4
name: my-plugin
displayName: My Plugin
version: 1.0.0
author: Your Name
supportPageUrl: mailto:you@email.com
```

### `MyPlugin.cs`
```csharp
namespace Loupedeck.MyPlugin
{
    public class MyPlugin : Plugin
    {
        public MyPlugin() => PluginLog.Init(this.Log);

        public override void Load() { }
        public override void Unload() { }
    }
}
```

### `MyPluginApplication.cs`
```csharp
namespace Loupedeck.MyPlugin
{
    public class MyPluginApplication : ClientApplication
    {
        protected override String GetProcessName() => "MyApp";
    }
}
```

### `Actions/MyCommand.cs`
```csharp
namespace Loupedeck.MyPlugin
{
    internal class MyCommand : PluginDynamicCommand
    {
        public MyCommand()
            : base("My Command", "Does something useful", "My Group")
        { }

        protected override void RunCommand(String actionParameter)
        {
            PluginLog.Info("Button pressed!");
        }
    }
}
```

---

## Useful Links

| Resource | URL |
|----------|-----|
| Official docs | https://logitech.github.io/actions-sdk-docs/ |
| GitHub | https://github.com/Logitech/actions-sdk |
| .NET 8 SDK download | https://dotnet.microsoft.com/download/dotnet/8.0 |
| Logi Options+ download | https://www.logitech.com/software/logi-options-plus.html |
| Marketplace | https://marketplace.logi.com |
| Submit plugin | https://marketplace.logitech.com/contribute |
| Developer Agreement | https://www.logitech.com/en-us/software/marketplace/developer-agreement.html |
| Community Discord | https://discord.gg/ptV2BfHCmm |
| Free course | Codecademy: "Build Plugins for Logitech Devices with Actions SDK" |
