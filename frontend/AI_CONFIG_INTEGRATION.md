# AI Configuration Integration Guide

## Overview

The AI Configuration settings control how test cases are generated throughout the application. This document explains how the settings are used during test case generation.

## Configuration Options

### 1. Detail Level

Controls the number and depth of test cases generated:

- **Basic** (3-5 test cases): Quick, essential test coverage
- **Comprehensive** (8-12 test cases): Balanced coverage with common scenarios
- **Detailed** (15-20 test cases): Extensive coverage including edge cases

**Usage in API**:

```javascript
// When calling test case generation API
const response = await openApiRequest({
  method: 'post',
  url: 'api/v1/figma/generateTestCasesForFigma',
  data: {
    imageUrl,
    userId,
    figmaFrameId,
    figmaFileKey,
    // These are fetched from saved configuration
    detailLevel: aiConfig.detailLevel, // 'basic' | 'comprehensive' | 'detailed'
    llmModel: aiConfig.llmModel,
    testCaseTypes: aiConfig.testCaseTypes,
    aboutProject: aiConfig.aboutProject,
  },
});
```

### 2. LLM Model

Specifies which AI model to use for test case generation:

**Available Models**:

- **OpenAI**: GPT-4o, GPT-4 Turbo, GPT-4, GPT-3.5 Turbo
- **Anthropic**: Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Sonnet, Claude 3 Haiku
- **Google**: Gemini 1.5 Pro, Gemini 1.5 Flash, Gemini 1.0 Pro

**Backend Integration**:
The backend should:

1. Read the selected model from configuration
2. Use the corresponding API key from the saved keys
3. Route the request to the appropriate LLM provider

### 3. Test Case Types

Filter which types of test cases to generate:

- Functional
- UI UX
- Accessibility
- Performance
- Security
- Integration

**Backend Usage**: The selected types should influence the prompt sent to the LLM to focus on specific testing areas.

### 4. About Project

Contextual information about the project that helps the AI understand:

- Application domain
- User base
- Critical features
- Business requirements

This context is included in prompts to generate more relevant test cases.

### 5. Auto-Review & Checker Model

When enabled:

- Generated test cases are reviewed by a second LLM
- Checks for completeness, accuracy, and relevance
- Uses the selected Checker Model (can be different from generation model)
- Takes 2-4 minutes additional time

### 6. API Keys

Securely stored API keys for different LLM providers:

- **OpenAI**: For GPT models
- **Anthropic**: For Claude models
- **Google**: For Gemini models

## Backend API Endpoints

### Save Configuration

```
POST /api/v1/project/:projectId/ai-configuration

Body:
{
  "detailLevel": "comprehensive",
  "llmModel": "gpt-4o",
  "testCaseTypes": ["Functional", "Security"],
  "aboutProject": "E-commerce platform...",
  "autoReview": true,
  "checkerModel": "claude-3-5-sonnet",
  "apiKeys": [
    {
      "id": "...",
      "provider": "openai",
      "key": "sk-...",
      "createdAt": "..."
    }
  ]
}

Response:
{
  "success": true,
  "message": "Configuration saved successfully"
}
```

### Load Configuration

```
GET /api/v1/project/:projectId/ai-configuration

Response:
{
  "success": true,
  "data": {
    "detailLevel": "comprehensive",
    "llmModel": "gpt-4o",
    "testCaseTypes": ["Functional", "Security"],
    "aboutProject": "E-commerce platform...",
    "autoReview": true,
    "checkerModel": "claude-3-5-sonnet",
    "apiKeys": [...]
  }
}
```

## Integration Points

### 1. Figma Test Case Generation

File: `/app/(private)/figma-frames/page.tsx`

Before calling the generation API, fetch the AI configuration:

```typescript
const aiConfig = await openApiRequest({
  method: 'get',
  url: `api/v1/project/${projectId}/ai-configuration`,
});

// Use configuration in test case generation
const response = await openApiRequest({
  method: 'post',
  url: 'api/v1/figma/generateTestCasesForFigma',
  data: {
    ...frameData,
    detailLevel: aiConfig.data.detailLevel,
    llmModel: aiConfig.data.llmModel,
    testCaseTypes: aiConfig.data.testCaseTypes,
    aboutProject: aiConfig.data.aboutProject,
  },
});
```

### 2. Flow Test Case Generation

File: `/app/(private)/figma-frames/page.tsx` (Flow mode)

```typescript
const response = await openApiRequest({
  method: 'post',
  url: 'api/v1/figma/generateTestCasesFromFlow',
  data: {
    ...flowData,
    // Include AI configuration
    detailLevel: aiConfig.data.detailLevel,
    llmModel: aiConfig.data.llmModel,
    testCaseTypes: aiConfig.data.testCaseTypes,
    aboutProject: aiConfig.data.aboutProject,
  },
});
```

### 3. Auto-Review Process

If `autoReview` is enabled:

```typescript
// After test cases are generated
if (aiConfig.data.autoReview) {
  const reviewResponse = await openApiRequest({
    method: 'post',
    url: 'api/v1/testcases/review',
    data: {
      testCases: generatedTestCases,
      checkerModel: aiConfig.data.checkerModel,
      aboutProject: aiConfig.data.aboutProject,
    },
  });

  // Use reviewed and improved test cases
  finalTestCases = reviewResponse.data.reviewedTestCases;
}
```

## Backend Implementation Notes

### 1. API Key Security

- Encrypt API keys before storing in database
- Use environment variables for encryption keys
- Never expose raw API keys in frontend responses
- Mask keys when sending to frontend (show only first 4 and last 4 characters)

### 2. Model Routing

```javascript
function getModelConfig(modelValue, apiKeys) {
  const model = LLM_MODELS.find((m) => m.value === modelValue);
  const apiKey = apiKeys.find((k) => k.provider === model.provider);

  return {
    provider: model.provider,
    model: model.value,
    apiKey: decryptApiKey(apiKey.key),
  };
}
```

### 3. Prompt Construction

Use configuration to build prompts:

```javascript
const prompt = `
Generate ${detailLevel} test cases for the following:

Project Context: ${aboutProject}

Test Types to focus on: ${testCaseTypes.join(', ')}

Frame/Feature Details: ${frameContext}

Requirements:
- Detail Level: ${detailLevel}
${detailLevel === 'basic' ? '- Focus on critical paths only' : ''}
${detailLevel === 'detailed' ? '- Include edge cases and boundary conditions' : ''}
${testCaseTypes.includes('Accessibility') ? '- Ensure WCAG compliance checks' : ''}
${testCaseTypes.includes('Security') ? '- Include security vulnerability tests' : ''}

Generate test cases in the following format: [...]
`;
```

## Testing the Integration

1. **Save Configuration**: Set all options and save
2. **Generate Test Cases**: Verify configuration is used
3. **Check Output**: Ensure number of test cases matches detail level
4. **Verify Model**: Backend logs should show correct model being used
5. **Test Auto-Review**: Enable and verify review takes additional time
6. **API Key Validation**: Test with different providers

## Error Handling

Handle these scenarios:

- No configuration saved (use defaults)
- Invalid API key
- Model not available
- API rate limits
- Network failures

## Future Enhancements

1. **Custom Detail Levels**: Allow users to specify exact number of test cases
2. **Model Comparison**: A/B test different models
3. **Cost Tracking**: Monitor API usage and costs per model
4. **Quality Metrics**: Track test case quality by model
5. **Template Management**: Save and reuse project contexts
