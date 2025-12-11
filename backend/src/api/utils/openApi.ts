import axios from 'axios';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY!;

const generateTestCasesFromOpenAI = async (imageUrl: string) => {
    const model = "gpt-4o-mini";

    const messages = [
        {
            role: "system",
            content: `You are a QA Engineer responsible for generating manual test cases based on the provided Figma design image. Analyze the UI elements and generate comprehensive test cases.

Generate test cases following this exact JSON format:
[
  {
    "title": "Brief description of the test case objective",
    "description": "Detailed description of what this test validates",
    "preCondition": "Any necessary conditions before executing the test",
    "steps": [
      { "stepNumber": 1, "stepDescription": "Step 1 description" },
      { "stepNumber": 2, "stepDescription": "Step 2 description" },
      { "stepNumber": 3, "stepDescription": "Step 3 description" }
    ],
    "expectedResult": ["Expected result 1", "Expected result 2"],
    "actualResult": [""],
    "passFail": "",
    "priority": "medium",
    "typeOfTestCase": "Functional",
    "tags": ["figma", "ui", "relevant-tag"]
  }
]

Guidelines:
- Generate 3-7 comprehensive test cases covering all UI elements visible in the image
- Include positive, negative, and edge case scenarios
- Make steps clear, specific, and actionable
- Include relevant pre-conditions
- Define expected results for each test case
- Assign appropriate priority (low, medium, high) based on criticality
- Set typeOfTestCase to one of: Functional, UI/UX, API, Security, Performance
- Add relevant tags based on the UI elements and functionality being tested
- Do not add assumptions—only use information present in the image
- Ensure proper formatting and logical sequencing of test steps

Your goal is to create precise, actionable test cases suitable for manual testing.`
        },
        {
            role: "user",
            content: [
                {
                    type: "image_url",
                    image_url: {
                        url: imageUrl
                    }
                }
            ]
        }
    ];

    try {
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                messages,
                model,
                temperature: 0.1
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );
        const rawTestCases =
            response.data.choices[0].message.content;
        return rawTestCases;
    } catch (error: any) {
        console.log("res", error?.response);
        throw error;
    }
}

const generateTestCasesFromOpenAIForJiraStories = async (summary: string, description: string) => {
    const model = "gpt-4-turbo";
    
    const contentPrompt = `You are a QA Engineer responsible for generating comprehensive manual test cases based on the provided Jira story.

Jira Story Summary: ${summary}

Jira Story Description: ${description}

Generate test cases following this exact JSON format:
[
  {
    "title": "Brief description of the test case objective",
    "description": "Detailed description of what this test validates",
    "preCondition": "Any necessary conditions before executing the test",
    "steps": [
      { "stepNumber": 1, "stepDescription": "Step 1 description" },
      { "stepNumber": 2, "stepDescription": "Step 2 description" },
      { "stepNumber": 3, "stepDescription": "Step 3 description" }
    ],
    "expectedResult": ["Expected result 1", "Expected result 2"],
    "actualResult": [""],
    "passFail": "",
    "priority": "medium",
    "typeOfTestCase": "Functional",
    "tags": ["tag1", "tag2"]
  }
]

Guidelines:
- Generate 3-7 comprehensive test cases covering all scenarios from the Jira story
- Include positive, negative, and edge case scenarios
- Make steps clear, specific, and actionable
- Include relevant pre-conditions
- Define expected results for each test case
- Assign appropriate priority (low, medium, high) based on criticality
- Set typeOfTestCase to one of: Functional, UI/UX, API, Security, Performance
- Add relevant tags based on the story content (e.g., feature name, module, functionality)
- Consider error handling and validation scenarios
- Cover all acceptance criteria mentioned in the story
- Use clear, professional language
- Ensure logical flow and proper test coverage

Your goal is to create precise, actionable test cases suitable for manual testing that thoroughly validate the Jira story requirements.`;

    const messages = [
        {
            role: "system",
            content: "You are an expert QA Engineer with deep knowledge of software testing best practices. Generate comprehensive, well-structured test cases in valid JSON array format."
        },
        {
            role: "user",
            content: contentPrompt
        }
    ];

    try {
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                messages,
                model,
                temperature: 0.3,
                response_format: { type: "json_object" }
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );
        const rawContent = response.data.choices[0].message.content;
        const parsedResponse = JSON.parse(rawContent);
        
        // Handle both array and object with testCases property
        if (Array.isArray(parsedResponse)) {
            return parsedResponse;
        } else if (parsedResponse.testCases && Array.isArray(parsedResponse.testCases)) {
            return parsedResponse.testCases;
        } else {
            // Return as array if it's a single object
            return [parsedResponse];
        }
    } catch (error: any) {
        console.error("Error generating test cases from Jira:", error?.response?.data || error.message);
        throw new Error(`Failed to generate test cases from Jira: ${error.message}`);
    }
}

const generateTestCasesFromOpenAIForScreenshot = async (imageUrl: string) => {
    if (!OPENAI_API_KEY) {
        console.error('OpenAI API key is not configured');
        throw new Error('OpenAI API key is not configured');
    }

    // Validate image URL
    try {
        new URL(imageUrl);
    } catch {
        console.error('Invalid image URL:', imageUrl);
        throw new Error('Invalid image URL provided');
    }

    const model = "gpt-4-turbo";

    const messages = [
        {
            role: "system",
            content: `You are a senior QA engineer with 10+ years of experience in test automation and manual testing. Your task is to analyze the provided UI screenshot and generate comprehensive test cases following the exact format below.

CRITICAL INSTRUCTIONS:
1. You MUST generate EXACTLY 5 different test cases - no more, no less.
2. Each test case MUST focus on a different UI element, feature, or user flow visible in the screenshot.
3. Test cases should cover a mix of:
   - Functional testing
   - UI/UX testing
   - Input validation
   - Navigation
   - Edge cases
4. Be extremely thorough in your analysis of the UI elements.

REQUIRED FORMAT (JSON array of exactly 5 test cases):
[
  {
    "title": "Test Case 1: [Specific functionality being tested]",
    "description": "[Detailed description of what this test verifies]",
    "preCondition": "[Any prerequisites or setup required]",
    "steps": [
      "Step 1: [Detailed action]",
      "Step 2: [Detailed action]"
    ],
    "expectedResult": "[Clear, verifiable expected outcome]",
    "actualResult": "To be filled after execution",
    "passFail": "To be filled after execution",
    "priority": "medium",
    "typeOfTestCase": "Functional|UI/UX",
    "tags": ["ui", "screenshot", "relevant-tag"]
  },
  // ... 4 more test cases in the same format
]

IMPORTANT: Your response must be valid JSON that parses to an array of exactly 5 test case objects.`
        },
        {
            role: "user",
            content: [
                {
                    type: "text",
                    text: "Generate test cases for this screenshot:"
                },
                {
                    type: "image_url",
                    image_url: {
                        url: imageUrl,
                        detail: "high"
                    }
                }
            ]
        }
    ];

    try {
        console.log('Sending request to OpenAI API with image URL:', imageUrl);
        console.log('Sending request to OpenAI with image URL (truncated):', imageUrl.substring(0, 100) + '...');
        
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model,
                messages: [
                    ...messages,
                    {
                        role: "user",
                        content: "Remember: Generate EXACTLY 5 test cases in the specified JSON format. Each test case must be unique and test different functionality."
                    }
                ],
                temperature: 0.1,
                max_tokens: 4000,
                response_format: { type: "json_object" },
                n: 1
            },
            {
                headers: {
                    "Authorization": `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                },
                timeout: 30000 // 30 seconds timeout
            }
        );

        if (!response.data.choices?.[0]?.message?.content) {
            console.error('Invalid response format from OpenAI API:', response.data);
            throw new Error('Invalid response format from OpenAI API');
        }

        const rawTestCases = response.data.choices[0].message.content;
        console.log('Received response from OpenAI API. Raw response length:', rawTestCases.length);
        console.log('Raw response (first 500 chars):', rawTestCases.substring(0, 500));
        
        // Parse the response and ensure it's an array
        let parsedResponse;
        try {
            const parsed = JSON.parse(rawTestCases);
            
            // Handle different possible response formats
            if (Array.isArray(parsed)) {
                parsedResponse = parsed;
            } else if (typeof parsed === 'object' && parsed !== null) {
                // Check if the response has a testCases array
                if (Array.isArray(parsed.testCases)) {
                    parsedResponse = parsed.testCases;
                } else if (parsed.testCases && typeof parsed.testCases === 'object') {
                    // If testCases is an object, convert it to array
                    parsedResponse = [parsed.testCases];
                } else {
                    // If no testCases array, use the root object
                    parsedResponse = [parsed];
                }
            } else {
                throw new Error('Unexpected response format from OpenAI');
            }
            
            console.log(`Parsed ${parsedResponse.length} test cases from response`);
            
            // Ensure we have exactly 5 test cases
            if (parsedResponse.length < 5) {
                console.warn(`Only received ${parsedResponse.length} test cases, expected 5`);
                // If we got fewer than 5, duplicate the last test case to make 5
                while (parsedResponse.length < 5) {
                    const lastItem = {...parsedResponse[parsedResponse.length - 1]};
                    lastItem.title = `${lastItem.title} (${parsedResponse.length + 1})`;
                    parsedResponse.push(lastItem);
                }
            } else if (parsedResponse.length > 5) {
                // If we got more than 5, take the first 5
                parsedResponse = parsedResponse.slice(0, 5);
            }
            return JSON.stringify(parsedResponse);
        } catch (error) {
            console.error('Error parsing test cases:', error);
            throw new Error('Failed to parse test cases from AI response');
        }
    } catch (error: any) {
        console.error('Error calling OpenAI API:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status,
            url: error.config?.url
        });
        throw new Error(`Failed to generate test cases: ${error.message}`);
    }
}

const generateTestCasesFromText = async (requirements: string, userFlow?: string) => {
    const model = "gpt-4-turbo";

    let contentPrompt = `You are a QA Engineer responsible for generating comprehensive manual test cases based on the provided text requirements.

Requirements:
${requirements}`;

    if (userFlow) {
        contentPrompt += `\n\nUser Flow Context:
${userFlow}`;
    }

    contentPrompt += `\n\nGenerate test cases following this exact JSON format:
{
  "testCases": [
    {
      "title": "Brief description of the test case objective",
      "description": "Detailed description of what this test validates",
      "preConditions": ["Condition 1", "Condition 2"],
      "steps": ["Step 1", "Step 2", "Step 3"],
      "expectedResults": ["Expected result 1", "Expected result 2"],
      "priority": "High|Medium|Low",
      "type": "Functional|UI|API|Security|Performance",
      "tags": ["relevant-tag1", "relevant-tag2"]
    }
  ]
}

Guidelines:
- Generate 5-10 comprehensive test cases covering all scenarios
- Include positive, negative, and edge case scenarios
- Make steps clear, specific, and actionable
- Include relevant pre-conditions
- Define expected results for each step where applicable
- Assign appropriate priority based on criticality
- Add relevant tags based on the requirements (e.g., feature name, module, functionality)
- Consider error handling and validation scenarios
- Cover all features and functionalities mentioned
- Use clear, professional language
- Ensure logical flow and proper test coverage

Your goal is to create precise, actionable test cases suitable for manual testing that thoroughly validate the requirements.`;

    const messages = [
        {
            role: "system",
            content: "You are an expert QA Engineer with deep knowledge of software testing best practices. Generate comprehensive, well-structured test cases in valid JSON format."
        },
        {
            role: "user",
            content: contentPrompt
        }
    ];

    try {
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                messages,
                model,
                temperature: 0.3, // Slightly higher for more diverse test cases
                response_format: { type: "json_object" }
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const rawContent = response.data.choices[0].message.content;
        const parsedResponse = JSON.parse(rawContent);
        
        return parsedResponse;
    } catch (error: any) {
        console.error("Error generating test cases from text:", error?.response?.data || error.message);
        throw new Error(`Failed to generate test cases from text: ${error.message}`);
    }
};

export {
    generateTestCasesFromOpenAI,
    generateTestCasesFromOpenAIForJiraStories,
    generateTestCasesFromOpenAIForScreenshot,
    generateTestCasesFromText,
};


//     const messages = [
//         {
//             role: "system",
//             content: `You are a QA Engineer responsible for generating manual test cases based on the provided image and its UI elements. Carefully analyze the image and extract relevant test cases while maintaining accuracy and structure.

// Follow this exact output template:
// title: <A brief description of the test case objective>
// preCondition: <Any necessary conditions before executing the test>
// steps:

// <Step 1>

// <Step 2>

// <Step 3>
// ...

// expectedResult: <Describe the expected outcome if the feature is working correctly>
// actualResult: (To be filled after execution)
// passFail: (To be filled after execution).

// Guidelines:
// Extract test cases exactly as they appear in the image, keeping details accurate.

// Just one Title is enough and the test cases steps.

// Use clear, structured, and concise wording for each step.

// Do not add assumptions—only use information present in the image.

// write multiple test case scenarios without missing any of the ui elements, buttons and functionalities.

// Ensure proper formatting and logical sequencing of test steps.

// the response should be in json format.

// Your goal as a QA Engineer is to create precise and actionable test cases suitable for manual testing.`
//         },
//         {
//             role: "user",
//             content: [
//                 {
//                     type: "image_url",
//                     image_url: {
//                         url: imageUrl
//                     }
//                 }
//             ]
//         }
//     ];
