# AI Configuration Integration - Complete ✅

## Summary

Successfully integrated AI configuration system with all test case generation endpoints. All test case generators now support:
- Multiple LLM providers (OpenAI, Anthropic, Google)
- Configurable detail levels (basic, comprehensive, detailed)
- Custom test case types focus
- Individual context for images/frames
- Auto-review with checker model
- Project-specific configuration

## ✅ Completed Integrations

### 1. Text-to-TestCase Generation
**File**: `src/api/controllers/textTestCases/textTestCases.controller.ts`

**Features**:
- ✅ Fetches AI config for project
- ✅ Creates default config if none exists
- ✅ Uses LLM service with configuration
- ✅ Supports user flow context
- ✅ Auto-review if enabled
- ✅ Dynamic prompt based on detail level and test types

**Request Body**:
```json
{
  "userId": "user_id",
  "requirements": "User login functionality...",
  "userFlow": "Optional user flow description"
}
```

**AI Config Applied**:
- Detail level → Test case count (3-5, 8-12, or 15-20)
- LLM model → Which AI provider to use
- Test case types → Focus areas (Functional, UI/UX, etc.)
- Project context → Better relevance
- Auto-review → Quality improvement

---

### 2. Screenshot Test Case Generation
**File**: `src/api/controllers/screenshotTestCases/screenshotTestCases.controller.ts`

**Features**:
- ✅ Fetches AI config for project
- ✅ Creates default config if none exists
- ✅ Uses LLM service with configuration
- ✅ **Supports individual screenshot context**
- ✅ Auto-review if enabled
- ✅ Works with vision-capable models (GPT-4o, GPT-4 Turbo)

**Request Body**:
```json
{
  "screenshotUrl": "https://...",
  "userId": "user_id",
  "context": "Login page with email/password fields" // NEW: Individual context
}
```

**AI Config Applied**:
- Detail level → Number of test cases
- LLM model → AI provider (must support vision for images)
- Test case types → Testing focus
- Project context → Domain knowledge
- Individual context → Specific screenshot description
- Auto-review → Enhanced quality

---

### 3. Figma Frame Test Case Generation
**File**: `src/api/controllers/figmaTestCases/figmaTestCases.controller.ts`

**Features**:
- ✅ Fetches AI config for project
- ✅ Creates default config if none exists
- ✅ Uses LLM service with configuration
- ✅ **Supports individual frame context**
- ✅ Auto-review if enabled
- ✅ Works with vision-capable models

**Request Body**:
```json
{
  "imageUrl": "https://...",
  "figmaFrameId": "frame_id",
  "figmaFileKey": "file_key",
  "userId": "user_id",
  "context": "Dashboard showing analytics" // NEW: Individual context
}
```

**AI Config Applied**:
- Detail level → Test case count
- LLM model → AI provider
- Test case types → Focus areas
- Project context → Better understanding
- Individual context → Frame-specific details
- Auto-review → Quality check

---

## 🎯 How Individual Context Works

### Problem Solved
Previously, all test cases were generated with generic prompts. Now users can add specific context for each image/frame to get more relevant test cases.

### Example

**Without Context**:
```
Test Case: Verify button functionality
```

**With Context** ("Login page with email/password fields"):
```
Test Case: Verify email field validates format
Test Case: Verify password field masks input
Test Case: Verify login button is enabled when both fields are filled
Test Case: Verify error message for invalid credentials
```

### Where Context is Added

1. **Frontend** (Screenshot page):
   ```tsx
   // User adds context in ContextDialog
   const context = "User login page with email and password fields";
   
   // Sent to backend
   await openApiRequest({
     url: '/api/v1/screenshot/generateTestCasesForScreenshot',
     data: {
       screenshotUrl,
       userId,
       context // Individual context
     }
   });
   ```

2. **Backend** (Controller):
   ```typescript
   const { screenshotUrl, userId, context } = req.body;
   
   // Context included in LLM prompt
   const response = await generateTestCasesWithLLM(aiConfig, {
       imageUrl: screenshotUrl,
       context: context // Used in prompt building
   });
   ```

3. **LLM Service** (Prompt):
   ```typescript
   let userPrompt = '';
   
   // Project context
   if (aboutProject) {
       userPrompt += `\n\nProject Context: ${aboutProject}`;
   }
   
   // Individual context
   if (context) {
       userPrompt += `\n\nImage Context: ${context}`;
   }
   
   // Combined for better understanding
   ```

---

## 🔄 Complete Flow Example

### Screenshot with Context

1. **User Action**:
   - Uploads screenshot of login page
   - Clicks "Add context..." button
   - Enters: "Login page with email validation and remember me checkbox"
   - Clicks "Generate Test Cases"

2. **Frontend Request**:
   ```http
   POST /api/v1/screenshot/generateTestCasesForScreenshot
   Headers: project-id: abc123
   
   Body:
   {
     "screenshotUrl": "https://s3.amazonaws.com/...",
     "userId": "user_123",
     "context": "Login page with email validation and remember me checkbox"
   }
   ```

3. **Backend Processing**:
   - Fetches AI config for project `abc123`
   - Config shows:
     - Detail level: "comprehensive" → 8-12 test cases
     - LLM model: "gpt-4o"
     - Test types: ["Functional", "UI/UX", "Security"]
     - Project: "E-commerce platform"
     - Auto-review: true, checker: "claude-3-5-sonnet"

4. **Prompt Building**:
   ```
   System: You are a QA Engineer for E-commerce platform.
   Focus on: Functional, UI/UX, Security testing.
   Generate 8-12 test cases.
   
   User: [Image of login page]
   
   Additional Context: Login page with email validation and remember me checkbox
   
   Generate comprehensive test cases...
   ```

5. **AI Generation** (GPT-4o):
   - Analyzes image
   - Reads context
   - Understands project domain
   - Generates 10 relevant test cases

6. **Auto-Review** (Claude 3.5 Sonnet):
   - Reviews the 10 test cases
   - Adds edge cases
   - Improves descriptions
   - Returns refined test cases

7. **Save to Database**:
   - Auto-generated TC IDs (TC001, TC002, etc.)
   - Includes all test case details
   - Links to screenshot URL
   - Stores context used

8. **Response to Frontend**:
   ```json
   {
     "success": true,
     "testCases": [
       {
         "testCaseId": "TC001",
         "title": "Verify email field validates invalid format",
         "steps": [...],
         "expectedResults": [...],
         "priority": "High",
         "type": "Functional"
       },
       // ... 9 more test cases
     ]
   }
   ```

---

## 📊 AI Configuration Impact

### Before AI Config
- Fixed to OpenAI GPT-4
- Always 5-8 test cases
- Generic prompts
- No project context
- No review process

### After AI Config
- Choose from 3 providers, 10+ models
- 3-5 (basic), 8-12 (comprehensive), or 15-20 (detailed) test cases
- Dynamic prompts with project context
- Individual image/frame context
- Optional auto-review with different model
- Test case type focus (Functional, Security, etc.)

### Cost & Quality Control
- Use GPT-3.5 for simple screens → Lower cost
- Use GPT-4o for complex flows → Better quality
- Use Claude for review → Different perspective
- Adjust detail level per project needs

---

## 🔐 Security Features

All controllers implement:
1. **Project validation** - Must have valid project-id
2. **User authentication** - userId required
3. **Input sanitization** - For text-based generation
4. **API key encryption** - Stored securely in database
5. **Fallback to env vars** - If no API key configured
6. **Error logging** - All AI calls logged with request IDs

---

## 🚀 Next Steps

### Flow-Based Test Case Generation (High Priority)

Need to implement:

#### 1. Multi-Image Flow (Screenshots)
**Endpoint**: `POST /api/v1/screenshot/generateFlowTestCases`

**Request**:
```json
{
  "userId": "user_id",
  "flowDescription": "User registration process",
  "images": [
    {
      "imageUrl": "https://...",
      "order": 1,
      "context": "Registration form - step 1"
    },
    {
      "imageUrl": "https://...",
      "order": 2,
      "context": "Email verification"
    },
    {
      "imageUrl": "https://...",
      "order": 3,
      "context": "Profile completion"
    }
  ]
}
```

**Implementation**:
- Create new controller function
- Fetch AI config
- Build flow-aware prompt with all images
- Generate sequential test cases
- Each step references the flow
- Auto-review entire flow

#### 2. Multi-Frame Flow (Figma)
**Endpoint**: `POST /api/v1/figma/generateFlowTestCases`

**Request**:
```json
{
  "userId": "user_id",
  "figmaFileKey": "file_key",
  "flowDescription": "Checkout process",
  "frames": [
    {
      "frameId": "frame_1",
      "imageUrl": "https://...",
      "order": 1,
      "context": "Cart review"
    },
    {
      "frameId": "frame_2",
      "imageUrl": "https://...",
      "order": 2,
      "context": "Shipping details"
    },
    {
      "frameId": "frame_3",
      "imageUrl": "https://...",
      "order": 3,
      "context": "Payment"
    }
  ]
}
```

**Implementation**:
- Create new controller function
- Fetch AI config
- Build multi-frame prompt
- Generate flow test cases
- Link test cases to all frames
- Save flow metadata

### Jira Integration Enhancement

Update Jira controller to:
- Use AI config
- Support Jira story context
- Apply test case type filtering
- Auto-review Jira-based test cases

---

## 📚 API Endpoints Summary

### AI Configuration
- `GET /api/v1/aiConfig/getAIConfig` - Get project config
- `POST /api/v1/aiConfig/saveAIConfig` - Save/update config
- `DELETE /api/v1/aiConfig/deleteAIConfig` - Delete config

### Test Case Generation (All support AI Config)
- `POST /api/v1/text/generateTestCasesFromText` - Text to test cases
- `POST /api/v1/screenshot/generateTestCasesForScreenshot` - Screenshot to test cases (supports context)
- `POST /api/v1/figma/generateTestCasesForFigma` - Figma frame to test cases (supports context)

### Coming Soon
- `POST /api/v1/screenshot/generateFlowTestCases` - Multi-image flow
- `POST /api/v1/figma/generateFlowTestCases` - Multi-frame flow
- `POST /api/v1/jira/generateTestCasesFromStory` - Jira story (with AI config)

---

## 💡 Benefits Achieved

1. **Flexibility**: Choose best AI model for each project
2. **Cost Control**: Use cheaper models when appropriate
3. **Quality**: Auto-review ensures high standards
4. **Relevance**: Project context improves understanding
5. **Specificity**: Individual context for each image/frame
6. **Consistency**: Same config across all test generation methods
7. **Scalability**: Easy to add new LLM providers
8. **Customization**: Per-project configuration

---

## 🎉 Summary

**3 Major Controllers Updated** ✅
- Text Test Cases
- Screenshot Test Cases  
- Figma Test Cases

**All Now Support**:
- ✅ AI Configuration
- ✅ Multiple LLM Providers
- ✅ Detail Level Control
- ✅ Test Type Focusing
- ✅ Project Context
- ✅ Individual Context (Screenshots & Figma)
- ✅ Auto-Review
- ✅ Default Config Creation

**Ready for**:
- Flow-based test generation
- Jira integration enhancement
- Additional LLM providers
- More sophisticated prompting strategies

The foundation is solid and extensible! 🚀
