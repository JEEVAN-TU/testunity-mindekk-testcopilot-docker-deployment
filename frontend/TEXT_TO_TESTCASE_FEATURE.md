# Text-to-TestCase Generation Feature

## 🎯 Overview

Secure text-based test case generation feature that allows users to input requirements or descriptions and automatically generate comprehensive test cases using AI.

## 🔒 Security Measures Implemented

### 1. **Input Validation**

- **Character Limits**:
  - Requirements: Max 5,000 characters
  - User Flow: Max 2,000 characters
  - Minimum: 50 characters (ensures meaningful input)
- **Word Count Limits**:
  - Requirements: Max 1,000 words
  - User Flow: Max 500 words

### 2. **XSS Protection**

```typescript
// Multi-layer sanitization
const sanitizeInput = (input: string): string => {
  return input
    .replace(/<[^>]*>/g, '') // Remove all HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers (onclick, onerror, etc.)
    .replace(/<script/gi, '') // Extra script tag protection
    .trim();
};
```

### 3. **Pattern Detection**

Blocks suspicious patterns before processing:

- `<script` tags
- `javascript:` protocol
- Event handlers (`onerror=`, `onclick=`, etc.)
- HTML/XML injection attempts

### 4. **Real-time Validation**

- Validates on every character input
- Blocks input when limits are reached
- Shows immediate error feedback
- Prevents form submission with invalid data

### 5. **Visual Warnings**

- Character counter turns red at 90% capacity
- Word counter highlights when approaching limit
- Clear error messages for validation failures
- Security notice banner at top of form

## 📋 Features

### Main Input Page (`/text-to-testcase`)

**Requirements Input**:

- Large textarea (200px height)
- Real-time character/word counting
- Placeholder with examples
- Required field with validation

**User Flow Input** (Optional):

- Medium textarea (120px height)
- Context for better test case generation
- Real-time character/word counting
- Optional but recommended

**Security Notice Banner**:

```
⚠️ Note: Maximum 5,000 characters (1,000 words) for requirements.
Your input is automatically sanitized for security.
```

**Validation Errors**:

- "Requirements are required"
- "Requirements must be at least 50 characters"
- "Requirements cannot exceed 5,000 characters"
- "Requirements cannot exceed 1,000 words"
- "Invalid content detected. Please remove any script-like content"

### Results Page (`/text-test-case-result`)

**Displays**:

- Test case count in header
- Numbered test cases with cards
- Priority badges (High/Medium/Low)
- Pre-conditions list
- Ordered test steps
- Expected results
- Test type badges

**Actions**:

- Generate more test cases
- View all test cases
- Back to test cases

## 🎨 UI/UX Design

### Color Scheme

- **Primary**: Purple gradient (#7C3AED to #4F46E5)
- **Background**: Soft purple-to-indigo gradient
- **Cards**: White with shadows
- **Alerts**: Purple tinted

### Layout

```
┌─────────────────────────────────────────┐
│ 📄 Generate Test Cases from Text       │
├─────────────────────────────────────────┤
│ ⚠️ Security Notice Banner               │
│                                         │
│ Requirements or Description *           │
│ ┌─────────────────────────────────────┐ │
│ │                                     │ │
│ │  Large textarea                     │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
│ 2,450 / 5,000 characters  450 / 1,000  │
│                                         │
│ User Flow Description (Optional)        │
│ ┌─────────────────────────────────────┐ │
│ │                                     │ │
│ │  Medium textarea                    │ │
│ └─────────────────────────────────────┘ │
│ 850 / 2,000 characters  180 / 500      │
│                                         │
│          [Cancel]  [✨ Generate]        │
└─────────────────────────────────────────┘
```

### Help Section

Tips for better results:

- Be specific and detailed
- Include expected behaviors
- Use clear, structured language
- Add user flow for context
- Minimum 50 characters required

## 🔌 API Integration

### Endpoint

```http
POST /api/v1/text/generateTestCasesFromText
```

### Request Body

```json
{
  "userId": "string",
  "requirements": "string (sanitized)",
  "userFlow": "string (optional, sanitized)",
  "metadata": {
    "wordCount": number,
    "hasUserFlow": boolean
  }
}
```

### Response

```json
{
  "success": true,
  "testCases": [
    {
      "_id": "string",
      "title": "string",
      "description": "string",
      "preConditions": ["string"],
      "steps": ["string"],
      "expectedResults": ["string"],
      "priority": "High|Medium|Low",
      "type": "string"
    }
  ],
  "message": "string"
}
```

## 📁 File Structure

```
src/
├── app/(private)/
│   ├── text-to-testcase/
│   │   └── page.tsx                 # Main input page
│   ├── text-test-case-result/
│   │   └── page.tsx                 # Results display page
│   └── all-test-cases/home/
│       └── top-bar.tsx              # Updated dropdown menu
│
└── context/textAtoms/
    └── textTestCaseAtom.ts          # State management
```

## 🛡️ Security Best Practices

### Client-Side Protection

1. ✅ Input length limits enforced
2. ✅ Character blacklisting (HTML, JS)
3. ✅ Pattern detection (XSS attempts)
4. ✅ Real-time sanitization
5. ✅ Form validation before submission

### Server-Side Protection (Backend Requirements)

1. ⚠️ **Re-validate all inputs** (never trust client)
2. ⚠️ **Apply server-side sanitization**
3. ⚠️ **Rate limiting** (prevent abuse)
4. ⚠️ **Authentication check** (userId validation)
5. ⚠️ **Content length limits** (database protection)
6. ⚠️ **SQL injection protection** (parameterized queries)
7. ⚠️ **Malicious pattern detection**

### Recommended Backend Validation

```typescript
// Backend should implement:
- Maximum request size limit (e.g., 10KB)
- Rate limiting: 10 requests per minute per user
- Input re-sanitization
- Malicious content detection
- Logging of suspicious attempts
- CAPTCHA for repeated failures
```

## 🚀 Usage Flow

### Step 1: Navigation

User clicks "Generate Test Case" → Selects "Text" from dropdown

### Step 2: Input

1. User enters requirements (min 50, max 5,000 chars)
2. Optionally adds user flow context
3. System validates in real-time
4. Character/word counters update

### Step 3: Validation

1. Check minimum length (50 chars)
2. Check maximum lengths (5,000 / 2,000 chars)
3. Check word counts (1,000 / 500 words)
4. Scan for malicious patterns
5. Sanitize input

### Step 4: Generation

1. Show loading state
2. Send sanitized input to backend
3. Backend generates test cases with AI
4. Return structured test cases

### Step 5: Results

1. Display test cases in cards
2. Show priority, steps, expected results
3. Allow navigation to all test cases
4. Option to generate more

## 📊 Example Input

**Requirements**:

```
User Login Functionality

- User should be able to log in with email and password
- Email validation required (must be valid email format)
- Password must be at least 8 characters
- Show error message for invalid credentials
- Lock account after 5 failed attempts
- Redirect to dashboard after successful login
- Remember me checkbox for persistent session
```

**User Flow**:

```
1. User navigates to login page
2. User enters email address
3. User enters password
4. User clicks "Log In" button
5. System validates credentials
6. User is redirected to dashboard
```

## ⚡ Performance Considerations

- **Input throttling**: Validation debounced (300ms)
- **Lazy loading**: Results page loads only when needed
- **State management**: Jotai for lightweight state
- **Route optimization**: Client-side navigation
- **Memory efficient**: Clear state after navigation

## 🔧 Configuration

### Adjustable Limits (in code)

```typescript
const MAX_REQUIREMENTS_LENGTH = 5000;
const MAX_FLOW_LENGTH = 2000;
const MIN_REQUIREMENTS_LENGTH = 50;
const MAX_WORDS = 1000;
```

### Security Patterns (in code)

```typescript
const suspiciousPatterns = /<script|javascript:|onerror=|onclick=/i;
```

## 🐛 Error Handling

### Client-Side Errors

- Input validation errors (clear messaging)
- Network errors (retry option)
- Authentication errors (redirect to login)
- Empty results (redirect back)

### Backend Errors

- API failures (toast notification)
- Timeout errors (user-friendly message)
- Server errors (error logging + fallback)

## 📝 Testing Checklist

### Functional Testing

- [ ] Can enter text in requirements field
- [ ] Can enter text in user flow field
- [ ] Character counter updates correctly
- [ ] Word counter updates correctly
- [ ] Validation errors appear correctly
- [ ] Generate button disabled when invalid
- [ ] Test cases display after generation
- [ ] Can navigate back to form
- [ ] Can navigate to all test cases

### Security Testing

- [ ] HTML tags are stripped
- [ ] JavaScript code is blocked
- [ ] Event handlers are removed
- [ ] Script tags are blocked
- [ ] XSS attempts are prevented
- [ ] Character limits enforced
- [ ] Word limits enforced
- [ ] Minimum length enforced

### UI/UX Testing

- [ ] Responsive on mobile
- [ ] Accessible (ARIA labels)
- [ ] Loading states clear
- [ ] Error messages helpful
- [ ] Colors consistent
- [ ] Typography readable
- [ ] Buttons have hover states

## 🎓 User Education

### Help Tips Provided

1. Be specific and detailed in requirements
2. Include expected behaviors and edge cases
3. Use clear, structured language
4. Add user flow for context
5. Minimum 50 characters needed

## 📈 Future Enhancements

1. **AI Model Selection**: Let users choose GPT-4, Claude, etc.
2. **Template Library**: Pre-built requirement templates
3. **Export Options**: PDF, CSV, Excel export
4. **Bulk Generation**: Upload requirements file
5. **Version History**: Track requirement changes
6. **Collaboration**: Share requirements with team
7. **Integration**: Import from Confluence, Notion, etc.

## ✅ Completion Status

- ✅ Dropdown menu updated and enabled
- ✅ Main input page created with security
- ✅ Validation and sanitization implemented
- ✅ State management with Jotai atoms
- ✅ Results page created
- ✅ Routing configured
- ✅ Security measures documented
- ⏳ Backend API endpoint needed
- ⏳ Testing required

## 🚧 Backend Implementation Required

The backend needs to create endpoint: `/api/v1/text/generateTestCasesFromText`

This endpoint should:

1. Re-validate all inputs server-side
2. Apply additional sanitization
3. Implement rate limiting
4. Use AI to generate test cases
5. Store results in database
6. Return structured test case array
7. Log requests for security auditing
