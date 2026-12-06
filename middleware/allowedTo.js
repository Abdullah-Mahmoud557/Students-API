const appError = require('../utils/appError');
const httpStatusText = require('../utils/httpStatusText');

// Higher-order middleware: allowedTo("ADMIN") only lets the listed roles through.
module.exports = (...roles) => {
    return (req, res, next) => {
        const role = req.currentUser.role;
        if (!roles.includes(role)) {
            return next(appError.create(`Role ${role} is not allowed to perform this action`, 403, httpStatusText.FAIL));
        }
        next();
    };
};
