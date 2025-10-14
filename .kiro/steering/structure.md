# Project Structure

## Root Directory Organization

```
/
├── assets/          # Static assets (images, fonts)
├── components/      # Reusable UI components
├── context/         # React context providers
├── navigations/     # Navigation configuration
├── screens/         # Screen components
├── types/           # TypeScript type definitions
├── utils/           # Utility functions and helpers
├── android/         # Android native code
├── ios/             # iOS native code
└── App.tsx          # Root application component
```

## Key Directories

### `/components`

Reusable UI components organized by feature:

- Top-level: Shared components (`EmptyState.tsx`, `FontLoader.tsx`, `LeftButton.tsx`)
- Subdirectories for feature-specific components:
  - `camera-capture/`: Camera-related UI components
  - `choose-subscrition-source/`: Subscription source selection components
  - `home/`: Home screen components

### `/screens`

Full-screen components representing app pages:

- `Home.tsx`: Main dashboard
- `CameraCapture.tsx`: Camera capture interface
- `ChooseSubscriptionSource.tsx`: Subscription source selection
- `NotificationList.tsx`: Notification management
- `Settings.tsx`: App settings

### `/navigations`

Navigation setup and configuration:

- `AppNaviContainer.tsx`: Root navigation container
- `MainStack.tsx`: Main stack navigator with route definitions

### `/context`

React context providers for global state:

- `ThemeProvider.tsx`: Theme management (light/dark mode)

### `/types`

TypeScript type definitions:

- `Theme.ts`: Color theme interface

### `/utils`

Helper functions and utilities:

- `ColorTheme.ts`: Color palette definitions for light/dark modes

## Component Architecture

### Component Structure Pattern

```typescript
// 1. Imports
import styled from "styled-components";
import { View, Text } from "react-native";

// 2. Styled components (using styled-components)
const Container = styled(View)`
  flex: 1;
`;

// 3. TypeScript interfaces
interface ComponentProps {
  // props definition
}

// 4. Component implementation
export default function Component({ props }: ComponentProps) {
  // component logic
}
```

### Styling Conventions

- Use `styled-components` for component styling
- Wrap React Native components: `styled(View)`, `styled(Text)`, etc.
- Access theme colors via `useColors()` hook
- Apply theme colors inline: `style={{ backgroundColor: theme.bg }}`
- Use `useSafeAreaInsets()` for safe area handling

### Navigation Pattern

- Define route types in navigator files (e.g., `MainStackList`)
- Use typed navigation: `NativeStackNavigationProp<MainStackList>`
- Access navigation via `useNavigation()` hook

### Theme Usage

- Access theme: `const theme = useColors()`
- Access full context: `const { theme, isDark, toggleTheme } = useTheme()`
- Theme persisted to AsyncStorage with key `@subhub_theme_preference`

## Font Usage

- Font family naming: `Paperlogy-{Weight}` (e.g., `Paperlogy-Medium`)
- Applied via `fontFamily` style property
- Loaded asynchronously via `FontLoader` component wrapper

## Naming Conventions

- Components: PascalCase (`EmptyState.tsx`)
- Files: PascalCase for components, camelCase for utilities
- Styled components: PascalCase (`Container`, `ActionButton`)
- Hooks: camelCase with `use` prefix (`useColors`, `useTheme`)
- Types/Interfaces: PascalCase with `I` prefix for interfaces (optional)
