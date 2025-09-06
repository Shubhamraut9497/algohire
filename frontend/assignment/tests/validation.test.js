/**
 * Validation System Test Suite
 * 
 * This file demonstrates the enhanced validation capabilities
 * and can be used for testing the validation system.
 */

// Frontend Validation Tests
import { validateForm, validationSchemas } from '../src/utils/validation';

// Test Enhanced Password Validation
console.log('=== Password Validation Tests ===');

const testPasswords = [
  'weak',           // Too short, no complexity
  'password123',    // Common password
  'Password123',    // Missing special character
  'Password123!',   // Valid strong password
  'TempPass1!',     // Valid password
];

testPasswords.forEach(password => {
  const errors = [];
  validationSchemas.register.password.forEach(rule => {
    const error = rule(password);
    if (error) errors.push(error);
  });
  
  console.log(`Password: "${password}" - ${errors.length === 0 ? 'VALID' : 'INVALID'}`);
  if (errors.length > 0) {
    console.log(`  Errors: ${errors.join(', ')}`);
  }
});

// Test Enhanced Email Validation
console.log('\n=== Email Validation Tests ===');

const testEmails = [
  'invalid-email',                    // Invalid format
  'user@tempmail.com',               // Temporary email
  'valid@company.com',               // Valid email
  'test@10minutemail.com',           // Blocked temporary email
  'user@' + 'a'.repeat(250) + '.com', // Too long email
];

testEmails.forEach(email => {
  const errors = [];
  validationSchemas.register.email.forEach(rule => {
    const error = rule(email);
    if (error) errors.push(error);
  });
  
  console.log(`Email: "${email}" - ${errors.length === 0 ? 'VALID' : 'INVALID'}`);
  if (errors.length > 0) {
    console.log(`  Errors: ${errors.join(', ')}`);
  }
});

// Test Enhanced Name Validation
console.log('\n=== Name Validation Tests ===');

const testNames = [
  'A',                    // Too short
  'John Doe',            // Valid name
  'Mary-Jane O\'Connor', // Valid with special chars
  'John  Doe',           // Multiple spaces
  ' John Doe ',          // Leading/trailing spaces
  'John123',             // Invalid characters
];

testNames.forEach(name => {
  const errors = [];
  validationSchemas.register.name.forEach(rule => {
    const error = rule(name);
    if (error) errors.push(error);
  });
  
  console.log(`Name: "${name}" - ${errors.length === 0 ? 'VALID' : 'INVALID'}`);
  if (errors.length > 0) {
    console.log(`  Errors: ${errors.join(', ')}`);
  }
});

// Test Form Validation
console.log('\n=== Complete Form Validation Test ===');

const testFormData = {
  name: 'John Doe',
  email: 'john.doe@company.com',
  password: 'SecurePass123!',
  role: 'recruiter'
};

const formValidation = validateForm(testFormData, validationSchemas.register);
console.log(`Form validation result: ${formValidation.isValid ? 'VALID' : 'INVALID'}`);
if (!formValidation.isValid) {
  console.log('Errors:', formValidation.errors);
}

// Content XSS Protection Test
console.log('\n=== XSS Protection Tests ===');

const testContent = [
  'This is normal content',
  'Hello <script>alert("xss")</script> world',
  'Normal content with <b>bold</b> text',
  'javascript:alert("xss")',
  '<iframe src="malicious.com"></iframe>',
];

testContent.forEach(content => {
  const errors = [];
  validationSchemas.note.content.forEach(rule => {
    const error = rule(content);
    if (error) errors.push(error);
  });
  
  console.log(`Content: "${content}" - ${errors.length === 0 ? 'SAFE' : 'BLOCKED'}`);
  if (errors.length > 0) {
    console.log(`  Reason: ${errors.join(', ')}`);
  }
});

export default {
  testPasswords,
  testEmails,
  testNames,
  testFormData,
  testContent
};
