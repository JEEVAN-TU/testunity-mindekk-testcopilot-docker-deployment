# AI Configuration Implementation

## Overview

Comprehensive AI configuration system that allows projects to customize test case generation with different LLM providers, detail levels, and test case types.

## Features Implemented

### 1. AI Configuration Model (`aiConfig.model.ts`)

**Schema Fields**:
- `projectId`: Link to project
- `userId`: Configuration owner
- `detailLevel`: 'basic' (3-5 cases) | 'comprehensive' (8-12 cases) | 'detailed' (15-20 cases)
- `llmModel`: Selected AI model (e.g., 'gpt-4o', 'claude-3-5-sonnet', 'gemini-1.5-pro')
- `testCaseTypes`: Array of test types to focus on
- `aboutProject`: Project context for better test generation
- `autoReview`: Enable automatic review of generated test cases
- `checkerModel`: Model used for reviewing (can be different from generation model)
- `apiKeys`: Encrypted API keys for different providers (OpenAI, Anthropic, Google)

### 2. AI Config Controller (`aiConfig.controller.ts`)

**Endpoints**:
- `GET /api/v1/aiConfig/getAIConfig` - Get configuration for a project
- `POST /api/v1/aiConfig/saveAIConfig` - Save/update configuration
- `DELETE /api/v1/aiConfig/deleteAIConfig` - Delete configuration

**Features**:
- Auto-creates default configuration if none exists
- Updates only provided fields (partial updates supported)
- Validates project ID from headers

### 3. Unified LLM Service (`llmService.ts`)

**Supported Providers**:
1. **OpenAI**: GPT-4o, GPT-4 Turbo, GPT-4, GPT-3.5 Turbo
2. **Anthropic**: Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Sonnet, Claude 3 Haiku
3. **Google**: Gemini 1.5 Pro, Gemini 1.5 Flash, Gemini 1.0 Pro

**Key Functions**:

#### `buildPrompt(config)`
Builds dynamic prompts based on:
- Detail level (affects test case count)
- Test case types (Functional, UI/UX, Accessibility, Performance, Security, Integration)
- Project context
- Individual image/frame context
- User flow context
- Requirements (for text-based generation)

#### `generateTestCasesWithLLM(aiConfig, options)`
Main generation function that:
- Determines provider based on model name
- Calls appropriate API (OpenAI/Anthropic/Google)
- Handles vision models for image-based generation
- Returns structured test cases in JSON format

#### `reviewTestCases(aiConfig, testCases)`
Auto-review function that:
- Activates only if `autoReview` is enabled
- Uses `checkerModel` to review generated test cases
- Can use different model than generation
- Improves quality, completeness, and relevance

### 4. Integration with Test Case Controllers

**Text Test Cases** (`textTestCases.controller.ts`):
- Fetches AI config for project
- Creates default config if not exists
- Uses LLM service for generation with config
- Applies auto-review if enabled
- Saves test cases with AI-generated content

**Next: Screenshot and Figma Controllers**
(To be updated similarly)

## Configuration Priority

1. **Project-specific config** (from database)
2. **Default config** (created automatically)
3. **Fallback** (environment variables for API keys)

## Detail Level Mapping

```typescript
const DETAIL_LEVEL_COUNTS = {
    basic: { min: 3, max: 5 },          // Quick coverage
    comprehensive: { min: 8, max: 12 },  // Balanced
    detailed: { min: 15, max: 20 }       // Extensive
};
```

## API Keys Security

- Stored in encrypted format in database
- Fallback to environment variables if not configured
- Never exposed in API responses
- Each provider requires its own key

## Example Usage

### Save AI Configuration
```http
POST /api/v1/aiConfig/saveAIConfig
Headers: project-id: <projectId>

Body:
{
  "userId": "user_id",
  "detailLevel": "comprehensive",
  "llmModel": "gpt-4o",
  "testCaseTypes": ["Functional", "UI/UX", "Security"],
  "aboutProject": "E-commerce platform with payment processing",
  "autoReview": true,
  "checkerModel": "claude-3-5-sonnet",
  "apiKeys": {
    "openai": "sk-...",
    "anthropic": "sk-ant-..."
  }
}
```

### Get AI Configuration
```http
GET /api/v1/aiConfig/getAIConfig?userId=user_id
Headers: project-id: <projectId>
```

### Generate Test Cases with Config
The controllers automatically fetch and use the configuration:

```typescript
// Automatic in controllers
const aiConfig = await AIConfigModel.findOne({ projectId });
const response = await generateTestCasesWithLLM(aiConfig, {
    requirements: "User login functionality",
    userFlow: "User navigates to login page..."
});
```

## Prompt Engineering

### System Prompt Structure
- Role definition (QA Engineer expert)
- Project context (from `aboutProject`)
- Test case type focus (from `testCaseTypes`)
- Detail level instruction (from `detailLevel`)

### User Prompt Structure
- Individual context (image/frame specific)
- User flow (optional)
- Requirements (for text-based)
- JSON format specification
- Guidelines for quality

## Auto-Review Feature

When enabled:
1. Generated test cases are sent to checker model
2. Review focuses on:
   - Completeness
   - Accuracy
   - Relevance
   - Edge case coverage
3. Returns improved test cases
4. Adds 2-4 minutes to generation time

## Error Handling

- Missing project ID → 400 error
- Missing API keys → Error message with provider name
- LLM API errors → Wrapped and logged with context
- Default config creation on first use

## Benefits

1. **Flexibility**: Choose best model for your use case
2. **Cost Control**: Use cheaper models for simple tasks
3. **Quality**: Auto-review ensures high-quality output
4. **Context-Aware**: Project context improves relevance
5. **Customizable**: Control test case count and focus areas
6. **Multi-Provider**: Not locked to single AI provider

## Next Steps

1. ✅ AI Config model and controller
2. ✅ Unified LLM service
3. ✅ Text test case integration
4. ⏳ Screenshot test case integration (add context support)
5. ⏳ Figma test case integration (add context support)
6. ⏳ Flow-based test case generation
7. ⏳ Jira integration with AI config

## Environment Variables Required

```env
OPENAI_API_KEY=sk-...           # Fallback for OpenAI
ANTHROPIC_API_KEY=sk-ant-...    # Fallback for Anthropic
GOOGLE_API_KEY=...              # Fallback for Google
```

## Database Schema

```javascript
{
  projectId: ObjectId,
  userId: ObjectId,
  detailLevel: 'comprehensive',
  llmModel: 'gpt-4o',
  testCaseTypes: ['Functional', 'UI/UX'],
  aboutProject: 'Project description...',
  autoReview: false,
  checkerModel: null,
  apiKeys: {
    openai: 'encrypted_key',
    anthropic: null,
    google: null
  },
  createdAt: Date,
  updatedAt: Date
}
```
