const asyncHandler=(requestHandler)=>{
    return (req,res,next)=>{
        Promise
        .resolve(requestHandler(req,res,next))
        .catch((err)=>next(err))  // Forward rejected promises to Express error handling.

    }
}; 
export {asyncHandler};
