// Authenticate requests and attach the current user.



// Read the access token.
import {User} from "../models/users.models.js"      //TO verify accessToken and extract payload from accessToken
import {ProjectMember} from  "../models/projectmember.models.js"
import { ApiError } from "../utils/api-error.js"
import { asyncHandler } from "../utils/async-handler.js"
import jwt from "jsonwebtoken"         //To decode access token

//Method to authorize accessToken
export const verifyJWT=asyncHandler(async (req,res,next) => {
    
    //1. Access the accessToken: 2 ways- req.cookies? 
    // Or req.header("Authorization")?.replace("Bearer ","") coz accessToken stored as BearerAT

    const token=req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","")  // Accept cookies or a bearer token.

    if(!token){
        throw new ApiError(401,"Unauthoised Request")
    }

    // Verify the token signature and expiration.
    try {
        const decodedToken=jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)  // Invalid tokens throw an error.
       
        // Load current account details because token data may be stale.

        const user=await User.findById(decodedToken?._id).select(
            "-password -forgotPasswordExpiry -forgotPasswordToken -refreshToken"
        )   
    // Exclude sensitive fields.

        if(!user){
            throw new ApiError(401,"Invalid access token")
        }

    //3. Append user to request so that controllers can know which user is making request
        req.user=user  // Expose the authenticated account to controllers.
        next()  // Continue processing the request.
    } catch (error) {   
        throw new ApiError(401,"Invalid access token or expired token or wrong secret or malformed token ")
    }
})


export const validateProjectPermission=(roles=[])=>{
    return asyncHandler(async (req,res,next)=>{
        const {projectId}=req.params;
        if (!projectId) {
            throw new ApiError(400,"projectId is missing");
        }
       // Look up the current project membership.
        const member = await ProjectMember.findOne({
            project: projectId,
            user: req.user._id
        });
        // Reject nonmembers.
        if (!member) {
            throw new ApiError( 403,"You are not a member of this project");
        }
        // Check that the role grants access.
        if (!roles.includes(member.role)) {
            throw new ApiError(403,"You don't have permission to perform this action");
        }
        // Continue to the next handler.
        next();
    })
}
