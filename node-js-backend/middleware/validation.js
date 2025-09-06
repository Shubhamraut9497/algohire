const { body, param, query, validationResult } = require('express-validator');
const createDOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');
const rateLimit = require('express-rate-limit');

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

// Enhanced middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value
    }));
    
    return res.status(400).json({
      error: 'Validation failed',
      details: formattedErrors,
      timestamp: new Date().toISOString()
    });
  }
  next();
};

// Enhanced content sanitization
const sanitizeContent = (content) => {
  if (!content) return content;
  return DOMPurify.sanitize(content, { 
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'u', 'br', 'p'],
    ALLOWED_ATTR: [],
    REMOVE_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
    REMOVE_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover']
  });
};

// Input sanitization middleware
const sanitizeInput = (fields) => {
  return (req, res, next) => {
    fields.forEach(field => {
      if (req.body[field]) {
        req.body[field] = sanitizeContent(req.body[field]);
      }
    });
    next();
  };
};

// Rate limiting for authentication endpoints
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: 15 * 60 * 1000
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for general API endpoints
const apiRateLimit = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: {
    error: 'Too many requests, please try again later.',
    retryAfter: 60 * 1000
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Enhanced password validation
const passwordValidation = [
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character')
    .custom((value) => {
      const commonPasswords = ['password', '123456', 'password123', 'admin', 'qwerty', 'letmein'];
      if (commonPasswords.includes(value.toLowerCase())) {
        throw new Error('This password is too common');
      }
      return true;
    })
];

// Enhanced email validation
const emailValidation = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email address is too long')
    .normalizeEmail({ gmail_remove_dots: false })
    .custom((value) => {
      const tempEmailDomains = ['10minutemail.com', 'tempmail.com', 'guerrillamail.com', 'mailinator.com'];
      const domain = value.split('@')[1];
      if (tempEmailDomains.includes(domain?.toLowerCase())) {
        throw new Error('Temporary email addresses are not allowed');
      }
      return true;
    })
];

// Enhanced name validation
const nameValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes')
    .custom((value) => {
      if (/^\s+|\s+$/.test(value)) {
        throw new Error('Name cannot start or end with spaces');
      }
      if (/\s{2,}/.test(value)) {
        throw new Error('Name cannot contain multiple consecutive spaces');
      }
      return true;
    })
];

// Enhanced user registration validation
const validateUserRegistration = [
  ...nameValidation,
  ...emailValidation,
  ...passwordValidation,
  body('role')
    .optional()
    .isIn(['recruiter', 'hiring_manager', 'admin'])
    .withMessage('Role must be recruiter, hiring_manager, or admin'),
  
  handleValidationErrors
];

// Enhanced user login validation
const validateUserLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ max: 128 })
    .withMessage('Password is too long'),
  
  handleValidationErrors
];

// Enhanced candidate creation validation
const validateCandidateCreation = [
  // Basic Information
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Candidate name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes')
    .custom((value) => {
      if (/^\s+|\s+$/.test(value)) {
        throw new Error('Name cannot start or end with spaces');
      }
      if (/\s{2,}/.test(value)) {
        throw new Error('Name cannot contain multiple consecutive spaces');
      }
      return true;
    }),
  
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('phone')
    .optional()
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Please provide a valid phone number with country code'),
    
  body('alternatePhone')
    .optional()
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Please provide a valid alternate phone number with country code'),
  
  // Professional Information
  body('position')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Position must be between 2 and 100 characters'),
    
  body('currentCompany')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Current company cannot exceed 100 characters'),
    
  body('currentJobTitle')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Current job title cannot exceed 100 characters'),
    
  body('noticePeriod')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Notice period cannot exceed 50 characters'),
  
  // Experience and Education
  body('experience.total')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Total experience must be between 0 and 50 years'),
    
  body('experience.relevant')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Relevant experience must be between 0 and 50 years'),
    
  body('education.degree')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Degree cannot exceed 100 characters'),
    
  body('education.institution')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Institution cannot exceed 100 characters'),
    
  body('education.graduationYear')
    .optional()
    .isInt({ min: 1950, max: new Date().getFullYear() + 10 })
    .withMessage('Graduation year must be between 1950 and ' + (new Date().getFullYear() + 10)),
  
  // Skills validation
  body('skills')
    .optional()
    .isArray({ max: 30 })
    .withMessage('Maximum 30 skills allowed'),
    
  body('skills.*.name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Each skill name must be between 1 and 50 characters')
    .matches(/^[a-zA-Z0-9\s+#.-]+$/)
    .withMessage('Skills can only contain letters, numbers, spaces, +, #, ., and hyphens'),
    
  body('skills.*.level')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced', 'expert'])
    .withMessage('Skill level must be beginner, intermediate, advanced, or expert'),
    
  body('skills.*.yearsOfExperience')
    .optional()
    .isInt({ min: 0, max: 50 })
    .withMessage('Years of experience for skill must be between 0 and 50'),
  
  // Location validation
  body('location.current.city')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('City cannot exceed 50 characters'),
    
  body('location.current.state')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('State cannot exceed 50 characters'),
    
  body('location.current.country')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Country cannot exceed 50 characters'),
    
  body('location.current.zipCode')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Zip code cannot exceed 20 characters'),
    
  body('location.preferred.willingToRelocate')
    .optional()
    .isBoolean()
    .withMessage('Willing to relocate must be true or false'),
    
  body('location.preferred.remoteWork')
    .optional()
    .isIn(['no', 'hybrid', 'fully-remote'])
    .withMessage('Remote work preference must be no, hybrid, or fully-remote'),
  
  // Salary validation
  body('salary.current.amount')
    .optional()
    .isInt({ min: 0, max: 100000000 })
    .withMessage('Current salary must be between 0 and 100,000,000'),
    
  body('salary.expected.amount')
    .optional()
    .isInt({ min: 0, max: 100000000 })
    .withMessage('Expected salary must be between 0 and 100,000,000'),
    
  body('salary.current.currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency code must be exactly 3 characters'),
    
  body('salary.expected.currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency code must be exactly 3 characters'),
    
  body('salary.negotiable')
    .optional()
    .isBoolean()
    .withMessage('Salary negotiable must be true or false'),
  
  // Recruitment Information
  body('status')
    .optional()
    .isIn(['new', 'contacted', 'screening', 'interviewing', 'technical-test', 'final-round', 'offered', 'hired', 'rejected', 'withdrawn', 'on-hold'])
    .withMessage('Invalid status'),
    
  body('source')
    .optional()
    .isIn(['job-board', 'referral', 'linkedin', 'company-website', 'recruiter', 'social-media', 'career-fair', 'other'])
    .withMessage('Invalid source'),
    
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be low, medium, high, or urgent'),
    
  body('recruiterNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Recruiter notes cannot exceed 1000 characters'),
  
  // Portfolio validation
  body('portfolio.url')
    .optional()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Portfolio URL must be a valid HTTPS URL'),
    
  body('portfolio.description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Portfolio description cannot exceed 200 characters'),
  
  // References validation
  body('references')
    .optional()
    .isArray({ max: 5 })
    .withMessage('Maximum 5 references allowed'),
    
  body('references.*.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Reference name must be between 2 and 100 characters'),
    
  body('references.*.email')
    .optional()
    .isEmail()
    .withMessage('Reference email must be valid'),
    
  body('references.*.phone')
    .optional()
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Reference phone must be valid'),
  
  // Tags validation
  body('tags')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 tags allowed'),
    
  body('tags.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each tag must be between 1 and 30 characters')
    .matches(/^[a-zA-Z0-9\s-]+$/)
    .withMessage('Tags can only contain letters, numbers, spaces, and hyphens'),
  
  handleValidationErrors
];

// Enhanced note creation validation
const validateNoteCreation = [
  body('content')
    .trim()
    .isLength({ min: 3, max: 5000 })
    .withMessage('Note content must be between 3 and 5000 characters')
    .custom((value) => {
      // Check for XSS patterns
      const suspiciousPatterns = [
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe/gi,
        /<object/gi,
        /<embed/gi
      ];
      
      const hasSuspiciousContent = suspiciousPatterns.some(pattern => pattern.test(value));
      if (hasSuspiciousContent) {
        throw new Error('Content contains potentially harmful code');
      }
      
      // Check minimum word count
      const wordCount = value.trim().split(/\s+/).length;
      if (wordCount < 3) {
        throw new Error('Content must contain at least 3 words');
      }
      
      return true;
    })
    .customSanitizer(sanitizeContent),
  
  body('type')
    .optional()
    .isIn(['note', 'feedback', 'interview_note', 'decision'])
    .withMessage('Invalid note type'),
  
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate must be a boolean'),
  
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),
  
  body('mentions')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Maximum 10 mentions allowed'),
  
  body('mentions.*')
    .optional()
    .isMongoId()
    .withMessage('Invalid user ID in mentions'),
  
  handleValidationErrors
];

// Enhanced MongoDB ObjectId validation
const validateObjectId = (field) => [
  param(field)
    .isMongoId()
    .withMessage(`Invalid ${field}`)
    .customSanitizer((value) => value.trim()),
  
  handleValidationErrors
];

// Enhanced pagination validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Page must be between 1 and 1000'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('sortBy')
    .optional()
    .isIn(['createdAt', 'updatedAt', 'name', 'email', 'status', 'priority'])
    .withMessage('Invalid sort field'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),
  
  handleValidationErrors
];

// Search validation
const validateSearch = [
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search term must be between 1 and 100 characters')
    .matches(/^[a-zA-Z0-9\s@.-]+$/)
    .withMessage('Search term contains invalid characters'),
  
  handleValidationErrors
];

// Profile update validation
const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  body('profilePicture')
    .optional()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Profile picture must be a valid URL'),
  
  body('phone')
    .optional()
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Please provide a valid phone number with country code'),
  
  handleValidationErrors
];

// Password change validation
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, one number, and one special character')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from current password');
      }
      return true;
    }),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),
  
  handleValidationErrors
];

// File upload validation
const validateFileUpload = [
  body('fileType')
    .optional()
    .isIn(['image/jpeg', 'image/png', 'image/gif', 'application/pdf'])
    .withMessage('Invalid file type'),
  
  body('fileSize')
    .optional()
    .isInt({ min: 1, max: 5 * 1024 * 1024 }) // 5MB
    .withMessage('File size must be between 1 byte and 5MB'),
  
  handleValidationErrors
];

// Enhanced candidate update validation
const validateCandidateUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Candidate name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Name can only contain letters, spaces, hyphens, and apostrophes'),
  
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('phone')
    .optional()
    .matches(/^\+?[1-9]\d{1,14}$/)
    .withMessage('Please provide a valid phone number with country code'),
  
  body('status')
    .optional()
    .isIn(['new', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'])
    .withMessage('Invalid status'),
  
  handleValidationErrors
];

// Note update validation
const validateNoteUpdate = [
  body('content')
    .optional()
    .trim()
    .isLength({ min: 3, max: 5000 })
    .withMessage('Note content must be between 3 and 5000 characters')
    .customSanitizer(sanitizeContent),
  
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),
  
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate must be a boolean'),
  
  handleValidationErrors
];

// Enhanced candidate ID validation
const validateCandidateId = [
  param('candidateId')
    .isMongoId()
    .withMessage('Invalid candidate ID')
    .customSanitizer((value) => value.trim()),
  
  handleValidationErrors
];

// Enhanced note ID validation
const validateNoteId = [
  param('noteId')
    .isMongoId()
    .withMessage('Invalid note ID')
    .customSanitizer((value) => value.trim()),
  
  handleValidationErrors
];

// Notification validation
const validateNotificationId = [
  param('notificationId')
    .isMongoId()
    .withMessage('Invalid notification ID')
    .customSanitizer((value) => value.trim()),
  
  handleValidationErrors
];

// User assignment validation
const validateUserAssignment = [
  body('userIds')
    .isArray({ min: 1, max: 10 })
    .withMessage('Must assign between 1 and 10 users'),
  
  body('userIds.*')
    .isMongoId()
    .withMessage('Invalid user ID'),
  
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  sanitizeContent,
  sanitizeInput,
  authRateLimit,
  apiRateLimit,
  passwordValidation,
  emailValidation,
  nameValidation,
  validateUserRegistration,
  validateUserLogin,
  validateCandidateCreation,
  validateCandidateUpdate,
  validateNoteCreation,
  validateNoteUpdate,
  validateCandidateId,
  validateNoteId,
  validateNotificationId,
  validateObjectId,
  validatePagination,
  validateSearch,
  validateProfileUpdate,
  validatePasswordChange,
  validateFileUpload,
  validateUserAssignment
};