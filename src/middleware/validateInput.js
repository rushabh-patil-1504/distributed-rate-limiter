const { body, validationResult } = require("express-validator");

const validateLoginInput = [
    body("email")
        .optional()
        .isString()
        .withMessage("Email must be a string.")
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address."),

    body("username")
        .optional()
        .isString()
        .withMessage("Username must be a string.")
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage("Username must contain 3 to 50 characters."),

    body("password")
        .exists()
        .withMessage("Password is required.")
        .bail()
        .isString()
        .withMessage("Password must be a string.")
        .bail()
        .isLength({ min: 8, max: 128 })
        .withMessage("Password must contain 8 to 128 characters."),

    (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid request input.",
                    details: errors.array().map(error => ({
                        field: error.path,
                        message: error.msg
                    }))
                }
            });
        }

        next();
    }
];

module.exports = {
    validateLoginInput
};