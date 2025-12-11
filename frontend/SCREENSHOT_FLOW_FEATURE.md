# Screenshot Test Case Generator - Flow & Context Feature

## Overview

Enhanced the Screenshot Test Case Generator to support multiple images with context and flow creation, similar to the Figma frames feature.

## New Features Implemented

### 1. **Context Input for Each Image**

- Every uploaded screenshot now has a context input field
- Users can add descriptive context for each image
- Context is preserved and used during test case generation
- Example: "User on login page", "Dashboard after authentication"

### 2. **Flow Creation Mode**

- **Toggle Flow Mode**: New "Create Flow" button to activate/deactivate flow selection
- Visual indicators for flow mode (purple theme)
- Multiple screenshot selection with checkbox overlays
- Counter showing "X images selected"

### 3. **Multi-Image Selection**

- Click any screenshot in flow mode to select/deselect
- Purple ring highlight on selected screenshots
- Checkbox indicator in top-right corner
- "Build Flow →" button appears when screenshots are selected

### 4. **Flow Builder Modal**

- Full-featured modal for building user flows
- **Features**:
  - Frame ordering: Reorder screenshots with up/down controls
  - Individual context: Add specific context for each step
  - Flow description: Overall description of the user journey
  - Remove screenshots: Delete from the flow
  - Order numbers: Visual step numbers (1, 2, 3...)
  - Preview images: See thumbnail of each screenshot

### 5. **Enhanced Test Case Generation**

- **Single Screenshot**: Add context before generating (improved accuracy)
- **Multiple Screenshots (Flow)**: Create complete user journey
  - Add context for each step
  - Describe the overall flow
  - Generate comprehensive test cases covering the entire flow

## Technical Implementation

### New Files Created

- `ScreenshotFlowBuilder.tsx` - Complete flow builder modal component

### Updated Files

- `page.tsx` - Main screenshot generator with flow mode
- `screenShotFileAtom.ts` - New atoms for flow state management

### New State Management

```typescript
// Flow mode state
export const isFlowModeAtom = atom<boolean>(false);
export const selectedImagesForFlowAtom = atom<Set<string>>(new Set());
export const flowImagesAtom = atom<FlowImage[]>([]);
export const flowDescriptionAtom = atom<string>('');

// Enhanced image preview with context
export interface ImagePreview {
  src: string;
  filename: string;
  file: File;
  context?: string;
  order?: number;
}

export interface FlowImage {
  preview: ImagePreview;
  context: string;
  order: number;
}
```

## User Workflow

### Single Screenshot with Context:

1. Upload a screenshot
2. Add context in the input field below the image
3. Click "Generate Test Case"
4. Context is sent with the request for better results

### Multi-Screenshot Flow:

1. Upload multiple screenshots
2. Click "Create Flow" button
3. Select screenshots by clicking them (checkboxes appear)
4. Click "Build Flow →" button
5. In the Flow Builder modal:
   - Add context for each screenshot
   - Reorder screenshots if needed
   - Add overall flow description
   - Click "Generate Test Cases from Flow"

## API Integration

### Single Screenshot (existing)

```http
POST /api/v1/screenshot/generateTestCasesForScreenshot

Body:
{
  "screenshotUrl": "...",
  "userId": "...",
  "context": "User on login page" // New field
}
```

### Flow Generation (new endpoint)

```http
POST /api/v1/screenshot/generateTestCasesFromFlow

Body:
{
  "userId": "...",
  "flowDescription": "User login and dashboard navigation",
  "screenshots": [
    {
      "url": "...",
      "filename": "login.png",
      "context": "User enters credentials",
      "order": 1
    },
    {
      "url": "...",
      "filename": "dashboard.png",
      "context": "Dashboard after successful login",
      "order": 2
    }
  ]
}
```

## UI Improvements

### Flow Mode Controls

- Purple-themed flow mode toggle button
- Selection counter
- "Build Flow →" button (green)
- Contextual help text: "💡 Click images to select"

### Image Cards

- Context input field below each image
- Checkbox overlay in flow mode (top-right corner)
- Purple ring highlight for selected images
- Remove button hidden in flow mode

### Flow Builder Modal

- Clean, modern design with gradient header
- Drag-to-reorder controls (up/down buttons)
- Visual step numbers in purple circles
- Arrow indicators between steps
- Image thumbnails for quick reference
- Loading state during generation

## Visual Feedback

- **Flow Mode Active**: Purple-themed UI elements
- **Image Selected**: Purple ring and checkbox
- **Generating**: Loading dialog with progress indicators
- **Success**: Toast notification + navigation to results
- **Error**: Toast with error message

## Benefits

1. **Better Context**: Add descriptive information for more accurate test cases
2. **Complex Flows**: Test multi-step user journeys
3. **Organized Testing**: Structure test cases by user flow
4. **Flexibility**: Single or multiple screenshots based on needs
5. **Visual Clarity**: Clear indication of flow order and relationships

## Example Use Cases

### Single Screenshot + Context:

- "Login page with invalid credentials error"
- "Product detail page for item XYZ"
- "Checkout page with payment form"

### Multi-Screenshot Flow:

1. "User lands on homepage"
2. "User clicks sign up button"
3. "User fills registration form"
4. "User receives confirmation email"
5. "User verifies account"

Flow Description: "New user registration and email verification process"

## Backend Requirements

The backend needs to:

1. Accept context field for single screenshot generation
2. Create new endpoint `/api/v1/screenshot/generateTestCasesFromFlow`
3. Process multiple screenshots with context in order
4. Use flow description to generate cohesive test cases
5. Return test cases that cover the entire flow

## Future Enhancements

1. **Drag-and-drop reordering**: Visual drag-and-drop in flow builder
2. **Template flows**: Save and reuse common flows
3. **Branching flows**: Support for conditional paths
4. **Flow visualization**: Diagram view of the flow
5. **Bulk context**: Apply context to multiple screenshots at once
