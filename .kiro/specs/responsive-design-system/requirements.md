# Requirements Document

## Introduction

SubHub 앱의 현재 스타일링은 고정된 픽셀 값(예: `width: 300px`, `padding: 20px`)을 사용하고 있어 다양한 화면 크기의 디바이스에서 레이아웃 문제가 발생합니다. 이 기능은 React Native의 `Dimensions` API를 활용하여 디바이스 화면 크기에 따라 동적으로 계산되는 반응형 디자인 시스템을 구현합니다.

## Glossary

- **Responsive Design (반응형 디자인)**: 디바이스의 화면 크기에 따라 레이아웃과 스타일이 자동으로 조정되는 디자인 방식
- **Dimensions API**: React Native에서 제공하는 디바이스 화면 크기를 가져오는 API
- **WIDTH**: `Dimensions.get("window").width`로 얻은 화면 너비 값
- **HEIGHT**: `Dimensions.get("window").height`로 얻은 화면 높이 값
- **Layout Constants (레이아웃 상수)**: 반응형 계산에 사용되는 상수 값 (예: `_spacing`, `_borderRadius`)
- **Base Spacing Unit (기본 간격 단위)**: 일관된 간격을 위한 기본 단위 값
- **Styled Components**: React Native 컴포넌트에 스타일을 적용하는 라이브러리

## Requirements

### Requirement 1

**User Story:** As a user, I want the app layout to adapt to my device's screen size, so that I can have a consistent and usable experience regardless of my device.

#### Acceptance Criteria

1. WHEN the app renders on any device THEN the System SHALL calculate layout dimensions based on the device's screen width and height using `Dimensions.get("window")`
2. WHEN a component uses width values THEN the System SHALL express widths as percentages of WIDTH (예: `WIDTH * 0.85` for 85% of screen width)
3. WHEN a component uses height values THEN the System SHALL express heights as percentages of HEIGHT where appropriate (예: modals, full-screen cards)
4. WHEN the device orientation changes THEN the System SHALL recalculate layout dimensions to maintain proper proportions

### Requirement 2

**User Story:** As a developer, I want a consistent spacing system, so that I can maintain visual consistency across all components.

#### Acceptance Criteria

1. WHEN defining spacing values THEN the System SHALL use a base spacing unit (예: `const _spacing = 8` or `const _spacing = 12`)
2. WHEN applying padding or margins THEN the System SHALL use multiples of the base spacing unit (예: `_spacing * 2` for 16px equivalent)
3. WHEN naming layout constants THEN the System SHALL use underscore prefix convention (예: `_spacing`, `_borderRadius`, `_cardWidth`)
4. WHEN defining layout constants THEN the System SHALL place them at the top of the file after imports

### Requirement 3

**User Story:** As a developer, I want to refactor existing hardcoded pixel values, so that the app becomes responsive across different screen sizes.

#### Acceptance Criteria

1. WHEN refactoring screen components THEN the System SHALL replace all hardcoded width values with WIDTH-based calculations
2. WHEN refactoring screen components THEN the System SHALL replace all hardcoded height values with HEIGHT-based calculations where appropriate
3. WHEN refactoring components THEN the System SHALL maintain the existing visual hierarchy and proportions
4. WHEN refactoring styled-components THEN the System SHALL use template literals with responsive constants (예: `` `width: ${_cardWidth}px` ``)

### Requirement 4

**User Story:** As a user, I want interactive elements to be appropriately sized on my device, so that I can easily tap buttons and interact with the app.

#### Acceptance Criteria

1. WHEN rendering touch targets THEN the System SHALL ensure minimum touch target size of 44x44 points for accessibility
2. WHEN rendering buttons and interactive elements THEN the System SHALL scale proportionally to screen size while maintaining minimum touch targets
3. WHEN rendering icon sizes THEN the System SHALL scale appropriately based on screen dimensions

### Requirement 5

**User Story:** As a developer, I want a standardized pattern for responsive styling, so that I can consistently apply responsive design across all components.

#### Acceptance Criteria

1. WHEN creating a new component THEN the System SHALL follow the established responsive pattern:
   - Import `Dimensions` from `react-native`
   - Define `WIDTH` and `HEIGHT` constants at file top
   - Define layout constants with underscore prefix
   - Apply constants in styled-components
2. WHEN defining responsive constants THEN the System SHALL document the percentage or ratio being used (예: `// Card takes 85% of screen width`)
3. WHEN applying responsive styles THEN the System SHALL ensure values are calculated at module load time for performance

### Requirement 6

**User Story:** As a user, I want cards and containers to be properly sized on my device, so that content is readable and well-organized.

#### Acceptance Criteria

1. WHEN rendering subscription cards THEN the System SHALL size them proportionally to screen width
2. WHEN rendering modal content THEN the System SHALL constrain maximum height to a percentage of screen height
3. WHEN rendering dashboard components THEN the System SHALL adapt padding and margins based on screen size
4. WHEN rendering bottom sheets THEN the System SHALL size them appropriately for the device screen

### Requirement 7

**User Story:** As a developer, I want to identify and refactor all files with hardcoded pixel values, so that the entire codebase follows responsive design principles.

#### Acceptance Criteria

1. WHEN scanning the codebase THEN the System SHALL identify all files in `/screens` and `/components` directories with hardcoded pixel values
2. WHEN refactoring files THEN the System SHALL prioritize high-impact screens (Home, AddSubscription, SubscriptionDetail)
3. WHEN refactoring files THEN the System SHALL ensure no regression in existing functionality
4. WHEN completing refactoring THEN the System SHALL verify layouts on multiple screen sizes (small, medium, large devices)
