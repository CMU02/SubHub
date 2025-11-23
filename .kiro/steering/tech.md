# Technical Stack

## Framework & Runtime

- **React Native**: 0.81.4
- **Expo**: 54.0.13 (with new architecture enabled)
- **React**: 19.1.0
- **TypeScript**: 5.9.2 (strict mode enabled)
- **Node Package Manager**: npm

## Core Libraries

### Navigation

- `@react-navigation/native`: 7.1.17
- `@react-navigation/native-stack`: 7.3.26
- `react-native-screens`: 4.16.0
- `react-native-safe-area-context`: 5.6.0

### Styling

- `styled-components`: 6.1.19
- `@expo/vector-icons`: 15.0.2 (Ionicons)

### Backend & Storage

- `@supabase/supabase-js`: 2.58.0
- `@react-native-async-storage/async-storage`: 2.2.0

**Supabase Configuration:**

- Project URL: Available via `mcp_Supabase_SubHub_get_project_url`
- Anon Key: Available via `mcp_Supabase_SubHub_get_anon_key`
- Client setup: `utils/supabase.ts`
- Migrations: `supabase/migrations/`
- **Important**: Use Supabase MCP tools for database operations (see `.kiro/steering/supabase-mcp.md`)

### Camera & ML

- `expo-camera`: 17.0.8
- `expo-image-picker`: 17.0.8
- `@react-native-ml-kit/text-recognition`: 2.0.0

### Other Expo Modules

- `expo-font`: 14.0.8
- `expo-notifications`: 0.32.12
- `expo-splash-screen`: 31.0.10
- `expo-status-bar`: 3.0.8
- `expo-build-properties`: 1.0.9

## Build System

### Common Commands

```bash
# Start development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run web version
npm run web
```

### iOS Build

- Uses CocoaPods for dependency management
- Podfile located at `ios/Podfile`
- Requires Xcode with iOS 16.0+ SDK

### Android Build

- Uses Gradle build system
- Edge-to-edge display enabled
- Predictive back gesture disabled

## TypeScript Configuration

- Extends `expo/tsconfig.base`
- Strict mode enabled
- Entry point: `index.ts`

## Custom Fonts

The app uses the Paperlogy font family with 9 weights:

- Thin, ExtraLight, Light, Regular, Medium, SemiBold, Bold, ExtraBold, Black
- Located in `assets/fonts/`
- Loaded via `FontLoader` component
