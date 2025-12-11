// Quick verification script to test if generateNextTestCaseId is accessible
// Run with: node verify-fix.js

const path = require('path');

console.log('Verifying generateNextTestCaseId fix...');
console.log('');

// Check if the service file exists and has the export
const fs = require('fs');
const servicePath = path.join(__dirname, 'src/api/services/testCases.service.ts');

if (fs.existsSync(servicePath)) {
  const content = fs.readFileSync(servicePath, 'utf8');
  
  if (content.includes('export const generateNextTestCaseId')) {
    console.log('✓ generateNextTestCaseId is exported in service file');
  } else {
    console.log('✗ generateNextTestCaseId is NOT exported in service file');
  }
  
  if (content.includes('export const generateNextTestCaseIds')) {
    console.log('✓ generateNextTestCaseIds is exported in service file');
  } else {
    console.log('✗ generateNextTestCaseIds is NOT exported in service file');
  }
} else {
  console.log('✗ Service file not found at:', servicePath);
}

console.log('');

// Check if the controller imports it
const controllerPath = path.join(__dirname, 'src/api/controllers/testCases/testCases.controller.ts');

if (fs.existsSync(controllerPath)) {
  const content = fs.readFileSync(controllerPath, 'utf8');
  
  if (content.includes('import { generateNextTestCaseId')) {
    console.log('✓ generateNextTestCaseId is imported in controller');
  } else {
    console.log('✗ generateNextTestCaseId is NOT imported in controller');
  }
  
  if (content.includes('await generateNextTestCaseId(projectId)')) {
    console.log('✓ generateNextTestCaseId is used correctly in createManualTestCase');
  } else {
    console.log('✗ generateNextTestCaseId is NOT used correctly in createManualTestCase');
  }
} else {
  console.log('✗ Controller file not found at:', controllerPath);
}

console.log('');
console.log('If all checks pass, the fix is in place.');
console.log('Make sure to restart the server (Ctrl+C then npm run dev) for changes to take effect.');






