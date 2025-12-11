import axios from 'axios';
import { IAIConfig } from '../models/aiConfig.model';

// Detail level to test case count mapping
const DETAIL_LEVEL_COUNTS = {
    basic: { min: 3, max: 5 },
    comprehensive: { min: 8, max: 12 },
    detailed: { min: 15, max: 20 }
};

// Build dynamic prompt based on AI configuration
export function buildPrompt(config: {
    detailLevel: string;
    testCaseTypes: string[];
    aboutProject?: string;
    context?: string; // Individual image/frame context
    userFlow?: string; // User flow context
    imageUrl?: string; // For vision models
    requirements?: string; // For text-based generation
}) {
    const { detailLevel, testCaseTypes, aboutProject, context, userFlow, requirements } = config;
    const counts = DETAIL_LEVEL_COUNTS[detailLevel as keyof typeof DETAIL_LEVEL_COUNTS] || DETAIL_LEVEL_COUNTS.comprehensive;

    let systemPrompt = `You are an expert QA Engineer specializing in creating comprehensive test cases. `;
    
    // Add project context if available
    if (aboutProject) {
        systemPrompt += `\n\nProject Context: ${aboutProject}`;
    }

    // Add test case type focus
    if (testCaseTypes && testCaseTypes.length > 0) {
        systemPrompt += `\n\nFocus Areas: Generate test cases specifically for: ${testCaseTypes.join(', ')}.`;
    }

    systemPrompt += `\n\nTest Case Count: Generate ${counts.min}-${counts.max} test cases based on detail level: ${detailLevel}.`;

    let userPrompt = '';

    // Add individual context if provided
    if (context) {
        userPrompt += `\n\nAdditional Context: ${context}`;
    }

    // Add user flow if provided
    if (userFlow) {
        userPrompt += `\n\nUser Flow: ${userFlow}`;
    }

    // Add requirements for text-based generation
    if (requirements) {
        userPrompt += `\n\nRequirements:\n${requirements}`;
    }

    userPrompt += `\n\nGenerate test cases following this exact JSON format:
{
  "testCases": [
    {
      "title": "Brief description of the test case objective",
      "description": "Detailed description of what this test validates",
      "preConditions": ["Condition 1", "Condition 2"],
      "steps": ["Step 1", "Step 2", "Step 3"],
      "expectedResults": ["Expected result 1", "Expected result 2"],
      "priority": "High|Medium|Low",
      "typeOfTestCase": "One of: ${testCaseTypes.join(' | ')}"
    }
  ]
}

Guidelines:
- Cover ${testCaseTypes.join(', ')} testing aspects
- Each test case MUST have a typeOfTestCase field matching one of: ${testCaseTypes.join(', ')}
- Distribute test cases across different types (e.g., some Functional, some Security, some UI/UX, etc.)
- Include positive, negative, and edge case scenarios
- Make steps clear, specific, and actionable
- Define expected results for each critical step
- Assign appropriate priority based on business impact
- Ensure proper test coverage for all mentioned features`;

    return { systemPrompt, userPrompt };
}

// OpenAI API call
async function callOpenAI(
    model: string,
    messages: any[],
    apiKey: string,
    temperature: number = 0.3
) {
    try {
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model,
                messages,
                temperature,
                response_format: { type: "json_object" }
            },
            {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const content = response.data.choices[0].message.content;
        return JSON.parse(content);
    } catch (error: any) {
        console.error('OpenAI API error:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            code: error.code
        });
        
        // Provide more specific error messages
        if (error.response?.status === 401) {
            throw new Error('OpenAI API key is invalid or expired. Please check your API key configuration.');
        } else if (error.response?.status === 429) {
            throw new Error('OpenAI API rate limit exceeded. Please try again later.');
        } else if (error.response?.status === 500 || error.response?.status === 502 || error.response?.status === 503) {
            throw new Error('OpenAI API service is temporarily unavailable. Please try again later.');
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            throw new Error('OpenAI API request timed out. Please try again.');
        } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            throw new Error('Unable to connect to OpenAI API. Please check your network connection.');
        } else {
            const errorDetails = error.response?.data?.error?.message || error.message;
            throw new Error(`OpenAI API error: ${errorDetails}`);
        }
    }
}

// Anthropic (Claude) API call
async function callAnthropic(
    model: string,
    systemPrompt: string,
    userPrompt: string,
    apiKey: string,
    temperature: number = 0.3
) {
    try {
        const response = await axios.post(
            "https://api.anthropic.com/v1/messages",
            {
                model,
                max_tokens: 4096,
                temperature,
                system: systemPrompt,
                messages: [
                    {
                        role: "user",
                        content: userPrompt
                    }
                ]
            },
            {
                headers: {
                    "x-api-key": apiKey,
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json"
                }
            }
        );

        const content = response.data.content[0].text;
        return JSON.parse(content);
    } catch (error: any) {
        console.error('Anthropic API error:', error?.response?.data || error.message);
        // Preserve the original error so we can check its structure in the caller
        const enhancedError: any = new Error(`Anthropic API error: ${error.message}`);
        enhancedError.originalError = error;
        enhancedError.response = error?.response;
        enhancedError.responseData = error?.response?.data || error?.responseData;
        throw enhancedError;
    }
}

// Google Gemini API call
async function callGoogleGemini(
    model: string,
    systemPrompt: string,
    userPrompt: string,
    apiKey: string,
    temperature: number = 0.3
) {
    try {
        // Map UI model names to actual API model names
        // The API uses full model names like "gemini-2.5-pro" (without "models/" prefix in URL)
        let modelName: string;
        
        if (model === 'gemini-1.5-pro') {
            // Map to latest stable Pro model
            modelName = 'gemini-2.5-pro';
        } else if (model === 'gemini-1.5-flash') {
            // Map to latest stable Flash model
            modelName = 'gemini-2.5-flash';
        } else if (model === 'gemini-1.0-pro') {
            // Map to latest Pro model
            modelName = 'gemini-pro-latest';
        } else if (model.startsWith('gemini-')) {
            // For other gemini models, keep the full name but remove "models/" if present
            modelName = model.replace(/^models\//, '');
        } else {
            // Fallback: assume it's already in the correct format
            modelName = model;
        }
        
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
            {
                contents: [
                    {
                        parts: [
                            {
                                text: `${systemPrompt}\n\n${userPrompt}`
                            }
                        ]
                    }
                ],
                generationConfig: {
                    temperature,
                    responseMimeType: "application/json"
                }
            },
            {
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

        const content = response.data.candidates[0].content.parts[0].text;
        return JSON.parse(content);
    } catch (error: any) {
        console.error('Google Gemini API error:', error?.response?.data || error.message);
        // Preserve the original error so we can check its structure in the caller
        const enhancedError: any = new Error(`Google Gemini API error: ${error.message}`);
        enhancedError.originalError = error;
        enhancedError.response = error?.response;
        // Also preserve responseData if it exists (some error formats use this)
        enhancedError.responseData = error?.response?.data || error?.responseData;
        throw enhancedError;
    }
}

// Helper function to validate API key is not a placeholder
function isValidApiKey(key: string | undefined): boolean {
    if (!key) return false;
    // Check for empty or whitespace-only keys
    if (key.trim().length === 0) return false;
    const placeholderPatterns = [
        'your_',
        'your-',
        'placeholder',
        'example',
        'xxx',
        'sk-xxxxx',
        'your_google_api_key_here',
        'your_anthropic_api_key_here'
    ];
    const lowerKey = key.toLowerCase().trim();
    return !placeholderPatterns.some(pattern => lowerKey.includes(pattern));
}

// Main LLM service function
export async function generateTestCasesWithLLM(
    aiConfig: IAIConfig,
    options: {
        imageUrl?: string;
        requirements?: string;
        context?: string;
        userFlow?: string;
    }
) {
    const { systemPrompt, userPrompt } = buildPrompt({
        detailLevel: aiConfig.detailLevel,
        testCaseTypes: aiConfig.testCaseTypes,
        aboutProject: aiConfig.aboutProject,
        context: options.context,
        userFlow: options.userFlow,
        requirements: options.requirements,
        imageUrl: options.imageUrl
    });

    const model = aiConfig.llmModel;
    let result;

    // Determine provider based on model name
    if (model.startsWith('gpt-')) {
        // OpenAI - use config key or fallback to environment variable
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        if (!openaiKey || !isValidApiKey(openaiKey)) {
            throw new Error('OpenAI API key not configured or is invalid. Please set a valid OPENAI_API_KEY in your environment or AI configuration.');
        }

        const messages: any[] = [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
        ];

        // Add image for vision models
        if (options.imageUrl && (model === 'gpt-4o' || model === 'gpt-4-turbo')) {
            messages[1] = {
                role: "user",
                content: [
                    { type: "text", text: userPrompt },
                    { type: "image_url", image_url: { url: options.imageUrl } }
                ]
            };
        }

        result = await callOpenAI(model, messages, openaiKey);

    } else if (model.startsWith('claude-')) {
        // Anthropic - use config key or fallback to environment variable
        const anthropicKey = aiConfig.apiKeys.anthropic || process.env.ANTHROPIC_API_KEY;
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        
        // Helper function to fallback to OpenAI
        const fallbackToOpenAI = async () => {
            if (openaiKey && isValidApiKey(openaiKey)) {
                console.warn(`Anthropic API key is invalid or unavailable. Falling back to OpenAI (gpt-4o).`);
                const messages: any[] = [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ];
                // Add image for vision models
                if (options.imageUrl) {
                    messages[1] = {
                        role: "user",
                        content: [
                            { type: "text", text: userPrompt },
                            { type: "image_url", image_url: { url: options.imageUrl } }
                        ]
                    };
                }
                return await callOpenAI('gpt-4o', messages, openaiKey);
            } else {
                throw new Error('Anthropic API key not configured or is invalid, and OpenAI fallback is also unavailable. Please set a valid ANTHROPIC_API_KEY or OPENAI_API_KEY in your environment or AI configuration.');
            }
        };

        if (!anthropicKey || !isValidApiKey(anthropicKey)) {
            // Key is invalid at validation time - fallback immediately
            result = await fallbackToOpenAI();
        } else {
            // Key passed validation, but might still fail at API level - try Anthropic first
            try {
                result = await callAnthropic(model, systemPrompt, userPrompt, anthropicKey);
            } catch (error: any) {
                // If API call fails (e.g., invalid key, rate limit, etc.), fallback to OpenAI
                const originalError = error?.originalError || error;
                const errorData = originalError?.response?.data || 
                                 error?.response?.data || 
                                 error?.responseData || 
                                 originalError?.responseData;
                const errorMessage = error?.message || '';
                
                // Check for authentication/authorization errors
                const isInvalidKeyError = 
                    errorData?.error?.type === 'authentication_error' ||
                    errorData?.error?.message?.includes('invalid') ||
                    errorData?.error?.message?.includes('authentication') ||
                    errorMessage.includes('authentication_error') ||
                    errorMessage.includes('invalid x-api-key') ||
                    (error?.response?.status === 401);
                
                if (isInvalidKeyError && openaiKey && isValidApiKey(openaiKey)) {
                    console.warn(`Anthropic API call failed: ${errorMessage}. Attempting fallback to OpenAI.`);
                    result = await fallbackToOpenAI();
                } else {
                    // Re-throw if it's not an API key error
                    throw error;
                }
            }
        }

    } else if (model.startsWith('gemini-')) {
        // Google Gemini - use config key or fallback to environment variable
        const googleKey = aiConfig.apiKeys.google || process.env.GOOGLE_API_KEY;
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        
        // Helper function to fallback to OpenAI
        const fallbackToOpenAI = async () => {
            if (openaiKey && isValidApiKey(openaiKey)) {
                console.warn(`Google Gemini API key is invalid or unavailable. Falling back to OpenAI (gpt-4o).`);
                const messages: any[] = [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ];
                // Add image for vision models
                if (options.imageUrl) {
                    messages[1] = {
                        role: "user",
                        content: [
                            { type: "text", text: userPrompt },
                            { type: "image_url", image_url: { url: options.imageUrl } }
                        ]
                    };
                }
                return await callOpenAI('gpt-4o', messages, openaiKey);
            } else {
                throw new Error('Google API key not configured or is invalid, and OpenAI fallback is also unavailable. Please set a valid GOOGLE_API_KEY or OPENAI_API_KEY in your environment or AI configuration.');
            }
        };

        if (!googleKey || !isValidApiKey(googleKey)) {
            // Key is invalid at validation time - fallback immediately
            result = await fallbackToOpenAI();
        } else {
            // Key passed validation, but might still fail at API level - try Gemini first
            try {
                result = await callGoogleGemini(model, systemPrompt, userPrompt, googleKey);
            } catch (error: any) {
                // If API call fails (e.g., invalid key, rate limit, etc.), fallback to OpenAI
                console.log(`[Gemini Catch] Error caught, checking structure:`, {
                    hasError: !!error,
                    hasOriginalError: !!error?.originalError,
                    hasResponse: !!error?.response,
                    hasResponseData: !!error?.responseData,
                    errorKeys: Object.keys(error || {})
                });
                
                // Check both the wrapped error message and the original error structure
                const originalError = error?.originalError || error;
                // Check multiple possible error data locations
                const errorData = originalError?.response?.data || 
                                 error?.response?.data || 
                                 error?.responseData || 
                                 originalError?.responseData;
                const errorMessage = error?.message || '';
                
                console.log(`[Gemini Catch] Error data extracted:`, {
                    errorData: errorData,
                    errorMessage: errorMessage,
                    errorDataKeys: errorData ? Object.keys(errorData) : []
                });
                
                // Check multiple possible error structures
                const errorObj = errorData?.error || errorData;
                const isInvalidKeyError = 
                    errorObj?.status === 'INVALID_ARGUMENT' ||
                    errorData?.error?.status === 'INVALID_ARGUMENT' ||
                    errorObj?.message?.includes('API key not valid') ||
                    errorData?.error?.message?.includes('API key not valid') ||
                    errorMessage.includes('API key not valid') ||
                    errorMessage.includes('invalid API key') ||
                    (errorObj?.code === 400 && errorObj?.message?.includes('API key')) ||
                    (errorData?.error?.code === 400 && errorData?.error?.message?.includes('API key'));
                
                // Also check for model not found errors (404) - should fallback to OpenAI
                const isModelNotFoundError = 
                    error?.response?.status === 404 ||
                    errorObj?.status === 'NOT_FOUND' ||
                    errorData?.error?.status === 'NOT_FOUND' ||
                    errorObj?.code === 404 ||
                    errorData?.error?.code === 404 ||
                    errorObj?.message?.includes('not found') ||
                    errorData?.error?.message?.includes('not found') ||
                    errorMessage.includes('not found');
                
                console.log(`[Gemini Catch] isInvalidKeyError:`, isInvalidKeyError, `isModelNotFoundError:`, isModelNotFoundError);
                
                if (isInvalidKeyError || isModelNotFoundError) {
                    const errorType = isModelNotFoundError ? 'model not found' : 'invalid API key';
                    console.warn(`Google Gemini API call failed (${errorType}): ${errorMessage}. Attempting fallback to OpenAI.`);
                    result = await fallbackToOpenAI();
                } else {
                    // Re-throw if it's not an error we can handle (e.g., network error, rate limit, etc.)
                    console.error(`[Gemini Error] Not a fallback-able error, re-throwing:`, error);
                    throw error;
                }
            }
        }

    } else {
        throw new Error(`Unsupported model: ${model}`);
    }

    // Normalize test case data (e.g., lowercase priority)
    if (result && result.testCases && Array.isArray(result.testCases)) {
        result.testCases = result.testCases.map((testCase: any) => ({
            ...testCase,
            priority: testCase.priority ? testCase.priority.toLowerCase() : 'medium'
        }));
    }

    return result;
}

// Auto-review function
export async function reviewTestCases(
    aiConfig: IAIConfig,
    testCases: any[]
) {
    if (!aiConfig.autoReview || !aiConfig.checkerModel) {
        return testCases; // No review needed
    }

    console.log('Auto-reviewing test cases with', aiConfig.checkerModel);

    const reviewPrompt = `Review the following test cases for completeness, accuracy, and relevance. 
Suggest improvements if needed and return the reviewed test cases in the same JSON format.

Test Cases to Review:
${JSON.stringify(testCases, null, 2)}

Return improved test cases in the same format.`;

    const messages = [
        { role: "system", content: "You are a QA review expert. Review test cases for quality and completeness." },
        { role: "user", content: reviewPrompt }
    ];

    const checkerModel = aiConfig.checkerModel;
    let reviewedResult;

    // Call appropriate API based on checker model
    if (checkerModel.startsWith('gpt-')) {
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        if (!openaiKey) {
            throw new Error('OpenAI API key not configured for review');
        }
        reviewedResult = await callOpenAI(checkerModel, messages, openaiKey);
    } else if (checkerModel.startsWith('claude-')) {
        const anthropicKey = aiConfig.apiKeys.anthropic || process.env.ANTHROPIC_API_KEY;
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        
        if (!anthropicKey || !isValidApiKey(anthropicKey)) {
            // Fallback to OpenAI if Anthropic key is invalid
            if (openaiKey && isValidApiKey(openaiKey)) {
                console.warn(`Anthropic API key is invalid for review. Falling back to OpenAI (gpt-4o).`);
                reviewedResult = await callOpenAI('gpt-4o', messages, openaiKey);
            } else {
                throw new Error('Anthropic API key not configured for review, and OpenAI fallback is also unavailable');
            }
        } else {
            // Try Anthropic, with fallback to OpenAI on error
            try {
                reviewedResult = await callAnthropic(
                    checkerModel,
                    messages[0].content,
                    messages[1].content,
                    anthropicKey
                );
            } catch (error: any) {
                // If Anthropic fails, fallback to OpenAI
                const originalError = error?.originalError || error;
                const errorData = originalError?.response?.data || 
                                 error?.response?.data || 
                                 error?.responseData || 
                                 originalError?.responseData;
                const errorObj = errorData?.error || errorData;
                const isInvalidKeyError = 
                    errorObj?.type === 'authentication_error' ||
                    errorData?.error?.type === 'authentication_error' ||
                    errorObj?.message?.includes('invalid') ||
                    errorData?.error?.message?.includes('invalid') ||
                    error?.message?.includes('authentication_error') ||
                    error?.message?.includes('invalid x-api-key') ||
                    (error?.response?.status === 401);
                
                if (isInvalidKeyError && openaiKey && isValidApiKey(openaiKey)) {
                    console.warn(`Anthropic API call failed during review: ${error?.message}. Falling back to OpenAI.`);
                    reviewedResult = await callOpenAI('gpt-4o', messages, openaiKey);
                } else {
                    throw error;
                }
            }
        }
    } else if (checkerModel.startsWith('gemini-')) {
        const googleKey = aiConfig.apiKeys.google || process.env.GOOGLE_API_KEY;
        const openaiKey = aiConfig.apiKeys.openai || process.env.OPENAI_API_KEY;
        
        if (!googleKey || !isValidApiKey(googleKey)) {
            // Fallback to OpenAI if Google key is invalid
            if (openaiKey && isValidApiKey(openaiKey)) {
                console.warn(`Google Gemini API key is invalid for review. Falling back to OpenAI (gpt-4o).`);
                reviewedResult = await callOpenAI('gpt-4o', messages, openaiKey);
            } else {
                throw new Error('Google API key not configured for review, and OpenAI fallback is also unavailable');
            }
        } else {
            // Try Gemini, with fallback to OpenAI on error
            try {
        reviewedResult = await callGoogleGemini(
            checkerModel,
            messages[0].content,
            messages[1].content,
            googleKey
        );
            } catch (error: any) {
                // If Gemini fails, fallback to OpenAI
                const originalError = error?.originalError || error;
                const errorData = originalError?.response?.data || 
                                 error?.response?.data || 
                                 error?.responseData || 
                                 originalError?.responseData;
                const errorObj = errorData?.error || errorData;
                const isInvalidKeyError = 
                    errorObj?.status === 'INVALID_ARGUMENT' ||
                    errorData?.error?.status === 'INVALID_ARGUMENT' ||
                    errorObj?.message?.includes('API key not valid') ||
                    errorData?.error?.message?.includes('API key not valid') ||
                    error?.message?.includes('API key not valid');
                
                // Also check for model not found errors (404) - should fallback to OpenAI
                const isModelNotFoundError = 
                    error?.response?.status === 404 ||
                    errorObj?.status === 'NOT_FOUND' ||
                    errorData?.error?.status === 'NOT_FOUND' ||
                    errorObj?.code === 404 ||
                    errorData?.error?.code === 404 ||
                    errorObj?.message?.includes('not found') ||
                    errorData?.error?.message?.includes('not found') ||
                    error?.message?.includes('not found');
                
                if ((isInvalidKeyError || isModelNotFoundError) && openaiKey && isValidApiKey(openaiKey)) {
                    const errorType = isModelNotFoundError ? 'model not found' : 'invalid API key';
                    console.warn(`Google Gemini API call failed during review (${errorType}): ${error?.message}. Falling back to OpenAI.`);
                    reviewedResult = await callOpenAI('gpt-4o', messages, openaiKey);
                } else {
                    throw error;
                }
            }
        }
    }

    // Normalize reviewed test cases (e.g., lowercase priority)
    let finalTestCases = reviewedResult?.testCases || testCases;
    if (finalTestCases && Array.isArray(finalTestCases)) {
        finalTestCases = finalTestCases.map((testCase: any) => ({
            ...testCase,
            priority: testCase.priority ? testCase.priority.toLowerCase() : 'medium'
        }));
    }

    return finalTestCases;
}
