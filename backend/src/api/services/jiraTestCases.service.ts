import { TestCaseModel } from "../models/testCases.model";
import JiraApi from 'jira-client';

// Define Jira types since we're not importing them from the jira-client package
interface JiraIssue {
    id: string;
    key: string;
    fields: {
        summary: string;
        status?: { name: string };
        assignee?: { displayName: string };
        created: string;
        updated: string;
        priority?: { name: string };
        description?: string;
        labels: string[];
        issuetype: { name: string };
        project: { key: string };
    };
}

interface JiraProject {
    id: string;
    key: string;
    name: string;
    projectTypeKey: string;
    avatarUrls: {
        '48x48': string;
        '24x24': string;
        '16x16': string;
        '32x32': string;
    };
}

interface JiraSearchResponse<T = any> {
    issues: T[];
    total: number;
    [key: string]: any;
}

// Extend JiraApi with additional methods we need
interface JiraClient extends JiraApi {
    searchJira(jql: string, options?: any): Promise<JiraSearchResponse>;
    findIssue(issueKeyOrId: string): Promise<JiraIssue>;
    getProject(projectKeyOrId: string): Promise<JiraProject>;
}

export class JiraService {
    private jira?: JiraClient;
    private normalizedHostUrl: string = '';
    private email: string = '';
    private token: string = '';

    async initJiraClient(hostUrl: string, email: string, token: string): Promise<void> {
        try {
            console.log('Initializing Jira client with:', { hostUrl, email, token: token.substring(0, 10) + '...' });
            this.jira = this.createJiraClient(hostUrl, email, token);
            console.log('Jira client created successfully');
            
            // Test the credentials by making a direct API call to the myself endpoint
            console.log('Testing Jira authentication...');
            const testResponse = await (this.jira as any).apiV3('rest/api/3/myself', 'GET');
            console.log('Jira authentication successful. User:', testResponse?.displayName || 'Unknown');
            console.log('Full test response:', testResponse);
            
            if (!testResponse) {
                throw new Error('Failed to authenticate with Jira. Please check your credentials.');
            }
        } catch (error: any) {
            console.error('Jira initialization failed:', {
                message: error.message,
                status: error.statusCode || error.status,
                details: error.errorMessages || error.errors || error,
                stack: error.stack
            });
            throw new Error(`Failed to initialize Jira client: ${error.message}. Please verify your credentials and permissions.`);
        }
    }

    private createJiraClient(hostUrl: string, email: string, token: string): JiraClient {
        const trimmed = (hostUrl || '').trim();
        const withoutProtocol = trimmed.replace(/^https?:\/\//i, '');
        const normalizedHost = withoutProtocol.endsWith('/') ? withoutProtocol.slice(0, -1) : withoutProtocol;
        
        // Store the normalized host URL and credentials for later use in API calls
        this.normalizedHostUrl = normalizedHost;
        this.email = email;
        this.token = token;
        
        // Create Jira client with proper type assertion and API v3 settings
        const jira = new JiraApi({
            protocol: 'https',
            host: normalizedHost,
            username: email,
            password: token,
            apiVersion: '3',
            strictSSL: true,
            request: {
                timeout: 10000 // 10 second timeout
            }
        }) as unknown as JiraClient;
        
        // Add typed API v3 method
        (jira as any).apiV3 = async <T = any>(endpoint: string, method: string = 'GET', body: any = null, options: { params?: Record<string, any> } = {}): Promise<T> => {
            // Build URL with query parameters if provided
            let url = `https://${this.normalizedHostUrl}/${endpoint.replace(/^\/+/, '')}`;
            
            // Add query parameters if they exist
            if (options.params) {
                const queryParams = new URLSearchParams();
                Object.entries(options.params).forEach(([key, value]) => {
                    if (value !== undefined && value !== null) {
                        queryParams.append(key, String(value));
                    }
                });
                const queryString = queryParams.toString();
                if (queryString) {
                    url += (url.includes('?') ? '&' : '?') + queryString;
                }
            }
            
            console.log(`Making ${method} request to: ${url}`);
            
            const headers = new Headers({
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Basic ${Buffer.from(`${this.email}:${this.token}`).toString('base64')}`
            });

            const requestOptions: any = {
                method,
                headers,
                // Add CORS mode for browser compatibility
                mode: 'cors',
                credentials: 'include' as RequestCredentials
            };

            // Only add body for non-GET/HEAD requests
            if (body && !['GET', 'HEAD'].includes(method.toUpperCase())) {
                requestOptions.body = JSON.stringify(body);
            } else if (body) {
                // For GET/HEAD requests, log a warning if body is provided
                console.warn('Body was provided for GET/HEAD request and will be ignored');
            }

            try {
                const response = await fetch(url, requestOptions);
                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));
                    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
                }
                return await response.json();
            } catch (error: any) {
                console.error('Jira API v3 request failed:', {
                    endpoint,
                    method,
                    error: error.message
                });
                throw error;
            }
        };
        
        // Don't override searchJira - use the original jira-client implementation
        
        return jira;
    }

    /**
     * Get all epics for a specific project
     * @param projectId The ID of the project to get epics for
     * @returns Array of Jira epics
     */
    async getEpics(projectId: string): Promise<JiraIssue[]> {
        if (!this.jira) {
            throw new Error('Jira client not initialized. Call initJiraClient first.');
        }

        try {
            console.log('Fetching real issues from Jira project ID:', projectId);
            
            // First, test basic connectivity
            console.log('Testing basic Jira connectivity...');
            try {
                const myself = await (this.jira as any).apiV3('rest/api/3/myself', 'GET');
                console.log('Basic connectivity test passed. User:', myself?.displayName || 'Unknown');
            } catch (connectivityError) {
                console.error('Basic connectivity test failed:', (connectivityError as any).message);
                throw new Error('Cannot connect to Jira. Please check your credentials.');
            }
            
            // First, get the project key from the project ID
            let projectKey = projectId;
            try {
                const projectInfo = await (this.jira as any).apiV3(`rest/api/3/project/${projectId}`, 'GET');
                projectKey = projectInfo.key;
                console.log(`Project key: ${projectKey} for project ID: ${projectId}`);
            } catch (projectError) {
                console.log(`Could not fetch project details, using ID as key: ${projectId}`);
            }
            
            // Try to fetch all issues using direct HTTP request
            console.log('Fetching all issues using direct HTTP request...');
            
            const searchUrl = `https://${this.normalizedHostUrl}/rest/api/3/search/jql`;
            const searchParams = new URLSearchParams({
                jql: `project = "${projectKey}"`,
                maxResults: '50',
                fields: 'summary,status,assignee,created,updated,priority,description,labels,issuetype,project'
            });
            
            console.log('Making direct HTTP request to:', searchUrl);
            console.log('With params:', searchParams.toString());
            
            const response = await fetch(`${searchUrl}?${searchParams.toString()}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'Authorization': `Basic ${Buffer.from(`${this.email}:${this.token}`).toString('base64')}`
                }
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('HTTP request failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    errorText: errorText
                });
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }
            
            const responseData = await response.json();
            console.log('Direct HTTP request successful, found issues:', responseData.issues?.length || 0);
            
            const issues = responseData?.issues || [];
            console.log(`Found ${issues.length} real issues from Jira project ${projectKey}`);
            
            if (issues.length === 0) {
                console.log('No issues found in the project. This might be because:');
                console.log('1. The project has no issues');
                console.log('2. The user does not have permission to view issues');
                console.log('3. The project key/ID is incorrect');
            }
            
            return issues;
            
        } catch (error: any) {
            console.error('Error fetching real Jira issues:', {
                message: error.message,
                status: error.statusCode || error.status,
                details: error.errorMessages || error.errors,
                stack: error.stack
            });
            
            // Provide more helpful error messages
            if (error.message.includes('401')) {
                throw new Error('Authentication failed. Please check your Jira credentials.');
            } else if (error.message.includes('403')) {
                throw new Error('Permission denied. Your account may not have access to view issues in this project.');
            } else if (error.message.includes('404')) {
                throw new Error('Project not found. Please check the project ID.');
            } else {
                throw new Error(`Failed to fetch issues from Jira: ${error.message}`);
            }
        }
    }

    async getProjects(): Promise<JiraProject[]> {
        if (!this.jira) {
            throw new Error('Jira client not initialized. Call initJiraClient first.');
        }
        
        // First, try to get the list of accessible projects using the project permissions API
        try {
            console.log('Checking accessible projects using permissions API...');
            const permissionsResponse = await (this.jira as any).apiV3('rest/api/3/mypermissions', 'GET');
            console.log('Project permissions:', JSON.stringify(permissionsResponse, null, 2));
            
            if (permissionsResponse?.permissions?.['BROWSE_PROJECTS']?.havePermission === false) {
                throw new Error('User does not have permission to browse projects');
            }
        } catch (permError) {
            console.warn('Failed to check project permissions:', permError);
            // Continue with project fetching even if permission check fails
        }

        try {
            console.log('Fetching projects from Jira...');
            
            // Try to get projects using the API v3 endpoint
            try {
                console.log('Attempting to fetch projects using API v3...');
                
                // First try with API v3 search with view permissions
                const queryParams = new URLSearchParams({
                    maxResults: '100',
                    expand: 'description,lead,url,projectKeys',
                    status: 'live',
                    orderBy: 'name'
                });
                
                console.log('Making request to:', `rest/api/3/project/search?${queryParams}`);
                const response = await (this.jira as any).apiV3(`rest/api/3/project/search?${queryParams}`, 'GET');
                
                console.log('API v3 projects response:', JSON.stringify(response, null, 2));
                
                if (response?.values?.length) {
                    const projects = response.values.map((project: any) => ({
                        id: project.id,
                        key: project.key,
                        name: project.name || project.key,
                        projectTypeKey: project.projectTypeKey || 'unknown',
                        avatarUrls: {
                            '48x48': project.avatarUrls?.['48x48'] || '',
                            '24x24': project.avatarUrls?.['24x24'] || '',
                            '16x16': project.avatarUrls?.['16x16'] || '',
                            '32x32': project.avatarUrls?.['32x32'] || ''
                        }
                    }));
                    
                    console.log(`Successfully fetched ${projects.length} projects`);
                    return projects;
                } else {
                    console.warn('No projects found in API v3 response, but request was successful');
                }
            } catch (error: any) {
                console.warn('API v3 projects fetch failed:', {
                    message: error.message,
                    status: error.statusCode,
                    error: error.errorMessages || error.errors || error
                });
                // Continue to fallback method
            }

            // Fallback to API v2 if v3 doesn't work
            try {
                console.log('Falling back to API v2 with different parameters...');
                
                // Try with different parameters that might bypass permission issues
                const v2Response = await (this.jira as any).apiV3('rest/api/2/project', 'GET', null, {
                    params: {
                        expand: 'lead,url,projectKeys',
                        recent: 50  // Try to get recently accessed projects
                    }
                });
                
                console.log('API v2 projects response:', JSON.stringify(v2Response, null, 2));
                
                if (Array.isArray(v2Response) && v2Response.length > 0) {
                    const projects = v2Response.map((project: any) => ({
                        id: project.id,
                        key: project.key,
                        name: project.name || project.key,
                        projectTypeKey: project.projectTypeKey || 'unknown',
                        avatarUrls: {
                            '48x48': project.avatarUrls?.['48x48'] || '',
                            '24x24': project.avatarUrls?.['24x24'] || '',
                            '16x16': project.avatarUrls?.['16x16'] || '',
                            '32x32': project.avatarUrls?.['32x32'] || ''
                        }
                    }));
                    
                    console.log(`Successfully fetched ${projects.length} projects from API v2`);
                    return projects;
                } else {
                    console.warn('No projects found in API v2 response');
                }
                
                // If we still don't have projects, try a search with a simple JQL using API v3
                console.log('Trying search with simple JQL using API v3...');
                try {
                    const searchResponse = await (this.jira as any).apiV3('rest/api/3/search', 'GET', null, {
                        params: {
                            jql: 'order by created DESC',
                            maxResults: 1,
                            fields: 'project',
                            expand: 'project'
                        }
                    });
                    
                    const projectsMap = new Map();
                    for (const issue of searchResponse.issues) {
                        const project = issue.fields?.project;
                        if (project?.key && !projectsMap.has(project.key)) {
                            projectsMap.set(project.key, {
                                id: project.id,
                                key: project.key,
                                name: project.name || project.key,
                                projectTypeKey: project.projectTypeKey || 'unknown',
                                avatarUrls: {
                                    '48x48': project.avatarUrls?.['48x48'] || '',
                                    '24x24': project.avatarUrls?.['24x24'] || '',
                                    '16x16': project.avatarUrls?.['16x16'] || '',
                                    '32x32': project.avatarUrls?.['32x32'] || ''
                                }
                            });
                        }
                    }
                    
                    const projects = Array.from(projectsMap.values());
                    console.log(`Extracted ${projects.length} unique projects from issues`);
                    return projects;
                } catch (searchError) {
                    console.error('Search API also failed:', searchError);
                    throw new Error('No valid project data could be retrieved from Jira');
                }
            } catch (finalError) {
                console.error('Final fallback also failed:', finalError);
                throw new Error('No valid project data could be retrieved from Jira');
            }

            // If we get here, no projects were found
            console.warn('No projects found using any method');
            return [];
        } catch (error: any) {
            console.error('Error in getProjects:', {
                message: error.message,
                status: error.statusCode || error.status,
                details: error.errorMessages || error.errors,
                stack: error.stack
            });
            
            // Return an empty array instead of throwing to prevent UI from breaking
            console.warn('Returning empty projects array due to error');
            return [];
        }
    }




    /**
     * Get a single Jira issue by its key or ID
     * @param issueKeyOrId The issue key (e.g., 'PROJ-123') or ID
     * @returns The Jira issue details
     */
    public async getIssue(issueKeyOrId: string): Promise<JiraIssue> {
        if (!this.jira) {
            throw new Error('Jira client not initialized. Call initJiraClient first.');
        }

        console.log(`[getIssue] Starting to fetch issue with ID: ${issueKeyOrId}`);
        
        try {
            // If the issueKeyOrId is just a number, it might be an issue ID without project key
            let issueKey = issueKeyOrId;
            
            if (/^\d+$/.test(issueKeyOrId)) {
                console.log(`[getIssue] Numeric issue ID detected (${issueKeyOrId}), attempting to find full issue key...`);
                
                try {
                    console.log(`[getIssue] Attempting to find issue with ID: ${issueKeyOrId}`);
                    
                    // First, try the direct REST API approach
                    try {
                        console.log(`[getIssue] Trying direct API fetch for issue ${issueKeyOrId}`);
                        const directIssue = await (this.jira as any).apiV3(`rest/api/3/issue/${issueKeyOrId}`, 'GET', null, {
                            params: {
                                fields: ['key', 'summary', 'issuetype']
                            }
                        });
                        
                        if (directIssue && directIssue.key) {
                            issueKey = directIssue.key;
                            console.log(`[getIssue] Found issue using direct API: ${issueKey}`);
                            return directIssue; // Return early since we have the full issue
                        }
                    } catch (directError: any) {
                        console.log(`[getIssue] Direct API fetch failed (${directError.statusCode || 'no-status'}), falling back to JQL search`);
                    }
                    
                    // If direct fetch fails, try with JQL search
                    try {
                        console.log(`[getIssue] Falling back to JQL search for issue ID: ${issueKeyOrId}`);
                        const searchResults = await (this.jira as any).apiV3('rest/api/3/search', 'GET', null, {
                            params: {
                                jql: `id = ${issueKeyOrId}`,
                                maxResults: 1,
                                fields: ['key', 'summary', 'issuetype']
                            }
                        });
                        
                        console.log(`[getIssue] Search API response:`, {
                            total: searchResults.total,
                            issues: searchResults.issues ? searchResults.issues.length : 0,
                            firstIssueKey: searchResults.issues?.[0]?.key
                        });
                        
                        if (searchResults.issues && searchResults.issues.length > 0) {
                            issueKey = searchResults.issues[0].key;
                            console.log(`[getIssue] Found issue with key: ${issueKey}`);
                            
                            // Get the full issue details
                            const fullIssue = await (this.jira as any).apiV3(`rest/api/3/issue/${issueKey}`, 'GET');
                            return fullIssue;
                        } else {
                            throw new Error(`No issue found with ID ${issueKeyOrId}`);
                        }
                    } catch (jqlError: any) {
                        console.error(`[getIssue] JQL search failed for issue ${issueKeyOrId}:`, {
                            statusCode: jqlError.statusCode,
                            message: jqlError.message,
                            error: jqlError.error || jqlError
                        });
                        
                        if (jqlError.statusCode === 410) {
                            throw new Error(`The requested resource is no longer available (HTTP 410). The issue may have been deleted or archived.`);
                        }
                        
                        throw new Error(`Failed to find issue ${issueKeyOrId}: ${jqlError.message || 'Unknown error'}`);
                    }
                } catch (searchError: any) {
                    console.error(`[getIssue] Error processing issue ${issueKeyOrId}:`, {
                        message: searchError.message,
                        statusCode: searchError.statusCode,
                        error: searchError.error || searchError
                    });
                    
                    // Re-throw with a more user-friendly message
                    const errorMessage = searchError.statusCode === 410 
                        ? `The issue ${issueKeyOrId} is no longer available. It may have been deleted or archived.`
                        : `Failed to retrieve issue ${issueKeyOrId}: ${searchError.message}`;
                        
                    const enhancedError = new Error(errorMessage);
                    (enhancedError as any).statusCode = searchError.statusCode;
                    throw enhancedError;
                }
            }
            
            try {
                console.log(`[getIssue] Fetching issue with key: ${issueKey}`);
                // Use the direct API endpoint to get full issue details
                const issue = await (this.jira as any).apiV3(`rest/api/3/issue/${issueKey}`, 'GET');
                
                if (!issue) {
                    throw new Error(`Issue ${issueKey} not found`);
                }
                
                console.log(`[getIssue] Successfully retrieved issue ${issueKey}`);
                return issue;
                
            } catch (fetchError: any) {
                console.error(`[getIssue] Error fetching issue ${issueKey}:`, {
                    message: fetchError.message,
                    statusCode: fetchError.statusCode,
                    error: fetchError.error || fetchError,
                    url: fetchError.url
                });
                
                throw new Error(`Failed to fetch issue ${issueKey}: ${fetchError.message || 'Unknown error'}`);
            }
            
        } catch (error: any) {
            console.error(`[getIssue] Critical error processing issue ${issueKeyOrId}:`, {
                message: error.message,
                statusCode: error.statusCode,
                error: error.error || error,
                stack: error.stack
            });
            
            let errorMessage = `Failed to fetch issue ${issueKeyOrId}`;
            
            if (error.statusCode === 401 || error.statusCode === 403) {
                errorMessage = 'Authentication failed. Please check your Jira credentials and ensure your account has permission to access this issue.';
            } else if (error.statusCode === 404) {
                errorMessage = `Issue ${issueKeyOrId} not found. Please verify the issue key/ID and try again.`;
            } else if (error.message) {
                errorMessage += `: ${error.message}`;
            }
            
            const enhancedError = new Error(errorMessage);
            (enhancedError as any).originalError = error;
            throw enhancedError;
        }
    }

    /**
     * Get user stories for a project
     * @param projectKeyOrId The project key or ID
     * @returns Array of user stories
     */
    async getUserStories(projectKeyOrId: string): Promise<{ Stories: Array<{
        id: string;
        key: string;
        summary: string;
        status?: string;
        assignee?: string;
        created: string;
        updated: string;
        priority?: string;
        description?: string;
        labels: string[];
    }> }> {
        if (!this.jira) {
            throw new Error('Jira client not initialized. Call initJiraClient first.');
        }

        try {
            // Use the project key directly or get it from the project
            let projectKey = projectKeyOrId;
            if (projectKeyOrId.length > 10) {
                // If it's a project ID, try to get the project key
                try {
                    const project = await (this.jira as any).apiV3(`rest/api/3/project/${projectKeyOrId}`, 'GET');
                    projectKey = project.key;
                } catch (error) {
                    console.warn('Could not fetch project details, using ID as key');
                }
            }
            
            const jqlQuery = `project = "${projectKey}" AND issuetype = Story ORDER BY created DESC`;
            console.log('Fetching user stories with JQL:', jqlQuery);

            const response = await (this.jira as any).apiV3('rest/api/3/search', 'GET', null, {
                params: {
                    jql: jqlQuery,
                    maxResults: 100,
                    fields: [
                        'summary',
                        'status',
                        'assignee',
                        'created',
                        'updated',
                        'priority',
                        'description',
                        'labels',
                        'issuetype',
                        'project'
                    ].join(',')
                }
            });

            const issues = response?.issues || [];
            console.log(`Found ${issues.length} user stories`);
            
            return {
                Stories: issues.map((issue: any) => ({
                    id: issue.id,
                    key: issue.key,
                    summary: issue.fields.summary,
                    status: issue.fields.status?.name,
                    assignee: issue.fields.assignee?.displayName,
                    created: issue.fields.created,
                    updated: issue.fields.updated,
                    priority: issue.fields.priority?.name,
                    description: issue.fields.description,
                    labels: issue.fields.labels
                }))
            };
        } catch (error: any) {
            console.error("Error in getUserStories:", error);
            const errorMessage = error.response?.data?.errorMessages?.join(', ') || 
                              error.message || 
                              'Unknown error';
            throw new Error(`Failed to fetch user stories: ${errorMessage}`);
        }
    }


    private async apiV3<T = any>(endpoint: string, options: {
        method?: string;
        params?: Record<string, any>;
        data?: any;
        headers?: Record<string, string>;
    } = {}): Promise<T> {
        if (!this.jira) {
            throw new Error('Jira client not initialized. Call initJiraClient first.');
        }

        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint.substring(1) : endpoint;
        const method = options.method || 'GET';
        const requestUrl = `/rest/api/3/${normalizedEndpoint}`;

        try {
            // Type assertion to access private doRequest method
            const jiraAny = this.jira as any;
            
            // Add base URL logging for debugging
            const baseUrl = (jiraAny.baseURL || jiraAny.host || 'Jira Instance').toString();
            console.log(`Making ${method} request to ${baseUrl}${requestUrl}`);

            // Make the request
            return await jiraAny.doRequest({
                method,
                uri: requestUrl,  // Using 'uri' instead of 'url'
                qs: options.params,
                json: true,
                body: options.data,
                headers: {
                    'Content-Type': 'application/json',
                    ...(options.headers || {})
                }
            } as any);
        } catch (error: any) {
            console.error('API request failed:', {
                url: requestUrl,
                method,
                error: error.message,
                statusCode: error.statusCode,
                response: error.response?.body
            });
            throw error;
        }
    }
}

// Re-export the centralized test case ID generation functions
export { generateNextTestCaseId, getMaxTestCaseNumber } from './testCases.service';