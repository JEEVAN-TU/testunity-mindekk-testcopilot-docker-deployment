import { body, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to handle the result of express-validator validations.
 * If there are validation errors, it sends a 400 response with the errors.
 * Otherwise, it calls the next middleware in the stack.
 */
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
    }
    next();
};

/**
 * Validation rules for the user creation (signup) endpoint.
 */
export const createUserValidator = [
    body('email')
        .isEmail().withMessage('Please provide a valid email address.')
        .normalizeEmail(),
    body('password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.')
        .trim(),
    body('name')
        .notEmpty().withMessage('Name is required.')
        .trim()
        .escape(),
];

/**
 * Validation rules for the user login endpoint.
 */
export const loginUserValidator = [
    body('email')
        .isEmail().withMessage('Please provide a valid email address.')
        .normalizeEmail(),
    body('password')
        .notEmpty().withMessage('Password is required.')
];

/**
 * Validation rules for the user profile update endpoint.
 */
export const updateUserProfileValidator = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters.')
        .escape(),
    body('avatar')
        .optional()
        .isURL().withMessage('Please provide a valid URL for the avatar.'),
    body('primaryRole')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Primary role cannot exceed 100 characters.')
        .escape(),
];

/**
 * Validation rules for the password reset endpoint.
 */
export const resetPasswordValidator = [
    body('token')
        .notEmpty().withMessage('A password reset token is required.')
        .isHexadecimal().withMessage('The provided token is not in a valid format.'),
    body('newPassword')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.')
        .trim(),
];

/**
 * Validation rules for the Figma keys update endpoint.
 */
export const updateFigmaKeysValidator = [
    body('token')
        .notEmpty().withMessage('Figma token is required.')
        .isString().withMessage('Token must be a string.')
        .trim(),
    body('name')
        .optional()
        .isString().withMessage('Name must be a string.')
        .trim()
        .escape(),
];

/**
 * Validation rules for the user personalization update endpoint.
 */
export const updateUserPersonalizationValidator = [
    body('primaryRole').optional().isString().trim().escape(),
    body('testingFocus').optional().isString().trim().escape(),
    body('integrations').optional().isArray(),
    body('referralSource').optional().isString().trim().escape(),
    body('isOnboarded').optional().isBoolean(),
    body('isOnboardingTourCompleted').optional().isBoolean(),
];
