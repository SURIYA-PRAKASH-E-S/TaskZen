class ApiError extends Error {
  constructor(statusCode, message,data=null) {   //errors and stack have default values
    super(message);

    this.statusCode = statusCode;
    this.message=message;
    this.data=data;
    this.success = false;  // Mark the response as unsuccessful.
  }
}  
export {ApiError};

// Errors include a status code and message.
