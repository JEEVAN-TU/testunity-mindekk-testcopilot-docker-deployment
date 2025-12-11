import 'jira-client';

declare module 'jira-client' {
  interface JiraApi {
    // Add custom methods that we'll use
    getAllProjects(opts?: any): Promise<any[]>;
    searchJira(jql: string, opts?: any): Promise<{ issues: any[] }>;
    getProject(projectKey: string): Promise<any>;
    findIssue(issueKey: string): Promise<any>;
  }
}

export interface JiraProject {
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

export interface JiraIssue {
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

export interface JiraSearchResponse {
  issues: JiraIssue[];
  total: number;
}
