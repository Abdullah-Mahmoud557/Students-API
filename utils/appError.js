class AppError extends Error {
    constructor(message, statusCode, statusText) {
        super(message);
        this.statusCode = statusCode;
        this.statusText = statusText;
    }
}

// Each call returns a NEW error object, so concurrent requests never share state.
module.exports = {
    create(message, statusCode, statusText) {
        return new AppError(message, statusCode, statusText);
    }
};
