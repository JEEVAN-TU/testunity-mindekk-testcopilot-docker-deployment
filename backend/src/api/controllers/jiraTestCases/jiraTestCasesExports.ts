// Import all functions from the controller file using a wildcard import
import * as jiraController from './jiraTestCases.controller';

// Re-export all functions
export const getJiraProjects = jiraController.getJiraProjects;
export const getJiraEpicsForProject = jiraController.getJiraEpicsForProject;
export const generateTestCasesFromJiraStoryId = jiraController.generateTestCasesFromJiraStoryId;
export const updateJiraTestCases = jiraController.updateJiraTestCases;
export const deleteJiraTestCase = jiraController.deleteJiraTestCase;
export const getTestCasesGroupedById = jiraController.getTestCasesGroupedById;
