const express = require('express');
const User = require('../models/User');
const { generateToken, authenticateToken } = require('../middleware/auth');
const { 
  validateUserRegistration, 
  validateUserLogin, 
  validateProfileUpdate,
  validatePasswordChange,
  authRateLimit,
  sanitizeInput
} = require('../middleware/validation');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', 
  authRateLimit,
  sanitizeInput(['name']),
  validateUserRegistration, 
  async (req, res) => {
    try {
      const { name, email, password, role } = req.body;

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          error: 'User with this email already exists',
          field: 'email'
        });
      }

      // Validate role for registration (recruiter, hiring_manager, and admin allowed)
      const allowedRoles = ['recruiter', 'hiring_manager', 'admin'];
      const userRole = role || 'recruiter';
      
      if (!allowedRoles.includes(userRole)) {
        return res.status(400).json({
          error: 'Invalid role. Only recruiter, hiring_manager, and admin roles are allowed for registration.',
          field: 'role'
        });
      }

      // Create user with enhanced validation
      const user = await User.createUser({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
        role: userRole
      });

      // Generate token
      const token = generateToken(user._id);

      res.status(201).json({
        message: 'User registered successfully',
        token,
        user: user.getPublicProfile()
      });
    } catch (error) {
      console.error('Registration error:', error);
      
      // Handle mongoose validation errors
      if (error.name === 'ValidationError') {
        const validationErrors = Object.keys(error.errors).map(key => ({
          field: key,
          message: error.errors[key].message
        }));
        
        return res.status(400).json({
          error: 'Validation failed',
          details: validationErrors
        });
      }
      
      // Handle duplicate key error
      if (error.code === 11000) {
        return res.status(409).json({
          error: 'Email address is already registered',
          field: 'email'
        });
      }
      
      res.status(500).json({
        error: 'Failed to register user'
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', 
  authRateLimit,
  validateUserLogin, 
  async (req, res) => {
    try {
      const { email, password } = req.body;

      // Find user by email
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({
          error: 'Invalid credentials',
          field: 'email'
        });
      }

      // Check if account is active
      if (!user.isActive) {
        return res.status(403).json({
          error: 'Account is deactivated. Please contact support.',
          field: 'account'
        });
      }

      try {
        // Check password (this will throw if account is locked)
        const isPasswordValid = await user.comparePassword(password);
        
        if (!isPasswordValid) {
          // Increment login attempts
          await user.incLoginAttempts();
          
          return res.status(401).json({
            error: 'Invalid credentials',
            field: 'password'
          });
        }

        // Successful login - update last login and reset attempts
        await user.updateLastLogin();

        // Generate token
        const token = generateToken(user._id);

        res.json({
          message: 'Login successful',
          token,
          user: user.getPublicProfile()
        });
      } catch (lockError) {
        if (lockError.message.includes('locked')) {
          return res.status(423).json({
            error: 'Account is temporarily locked due to too many failed login attempts. Please try again later.',
            field: 'account',
            lockUntil: user.lockUntil
          });
        }
        throw lockError;
      }
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        error: 'Failed to login'
      });
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticateToken, async (req, res) => {
  try {
    res.json({
      user: req.user.getPublicProfile()
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user information'
    });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', 
  authenticateToken, 
  sanitizeInput(['name']),
  validateProfileUpdate, 
  async (req, res) => {
    try {
      const { name, profilePicture, phone } = req.body;
      const user = req.user;

      // Update fields if provided
      if (name) {
        user.name = name.trim();
      }

      if (profilePicture !== undefined) {
        user.profilePicture = profilePicture;
      }

      if (phone !== undefined) {
        user.phone = phone;
      }

      await user.save();

      res.json({
        message: 'Profile updated successfully',
        user: user.getPublicProfile()
      });
    } catch (error) {
      console.error('Profile update error:', error);
      
      if (error.name === 'ValidationError') {
        const validationErrors = Object.keys(error.errors).map(key => ({
          field: key,
          message: error.errors[key].message
        }));
        
        return res.status(400).json({
          error: 'Validation failed',
          details: validationErrors
        });
      }
      
      res.status(500).json({
        error: 'Failed to update profile'
      });
    }
  }
);

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', 
  authenticateToken, 
  validatePasswordChange, 
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;

      const user = await User.findById(req.user._id);

      // Verify current password
      const isCurrentPasswordValid = await user.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          error: 'Current password is incorrect',
          field: 'currentPassword'
        });
      }

      // Update password (will be hashed by pre-save middleware)
      user.password = newPassword;
      await user.save();

      res.json({
        message: 'Password changed successfully'
      });
    } catch (error) {
      console.error('Password change error:', error);
      
      if (error.name === 'ValidationError') {
        const validationErrors = Object.keys(error.errors).map(key => ({
          field: key,
          message: error.errors[key].message
        }));
        
        return res.status(400).json({
          error: 'Validation failed',
          details: validationErrors
        });
      }
      
      res.status(500).json({
        error: 'Failed to change password'
      });
    }
  }
);

// @route   POST /api/auth/refresh
// @desc    Refresh JWT token
// @access  Private
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    const token = generateToken(req.user._id);
    
    res.json({
      message: 'Token refreshed successfully',
      token
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      error: 'Failed to refresh token'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (client should delete token)
// @access  Private
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // In a production app, you might want to blacklist the token
    // For now, we'll just send a success response
    res.json({
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Failed to logout'
    });
  }
});

module.exports = router;