# Chimera Inc Main Menu Setup

## What was added

A basic menu controller script was added:

- `Assets/Scripts/UI/MainMenuController.cs`

The script contains:

- Play button logic
- Settings button placeholder
- Quit button logic

## Create the Menu Scene

1. Create a new scene:
   - `File -> New Scene`

2. Save the scene as:
   - `Assets/Scenes/MainMenu.unity`

3. In the Hierarchy:
   - Right click
   - `UI -> Canvas`

4. Add a title:
   - Right click Canvas
   - `UI -> Text - TextMeshPro`
   - Set text to:
     - `Chimera Inc`

5. Add a Play button:
   - Right click Canvas
   - `UI -> Button - TextMeshPro`
   - Rename to `PlayButton`
   - Set text to `Play`

6. Add a Settings button:
   - Duplicate the Play button
   - Rename to `SettingsButton`
   - Set text to `Settings`

7. Create an empty GameObject:
   - Rename it to `MenuManager`

8. Attach:
   - `MainMenuController.cs`

9. Wire the buttons:

### Play button

- In `OnClick()`:
  - Drag `MenuManager`
  - Select:
    - `MainMenuController -> PlayGame()`

### Settings button

- In `OnClick()`:
  - Drag `MenuManager`
  - Select:
    - `MainMenuController -> OpenSettings()`

## Build Settings

Add both scenes:

- MainMenu
- GameScene

via:

- `File -> Build Profiles`

## Recommended Canvas Settings

Canvas:

- Render Mode:
  - `Screen Space - Overlay`

Canvas Scaler:

- UI Scale Mode:
  - `Scale With Screen Size`
- Reference Resolution:
  - `1920x1080`
