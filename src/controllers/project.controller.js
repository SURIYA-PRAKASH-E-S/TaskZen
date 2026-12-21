
import {User} from "../models/users.models.js"  //query anything from database 
import { Project } from "../models/project.models.js" 
import { ProjectMember } from "../models/projectmember.models.js"


import {ApiResponse} from "../utils/api-response.js"   
import {ApiError} from "../utils/api-error.js"   
import { asyncHandler } from "../utils/async-handler.js"


import {emailVerificationMailgenContent,forgotPasswordMailgenContent,sendEmail}   from "../utils/mail.js"   //To verify user by email

import jwt from "jsonwebtoken"      //To decode and verify jwt

import crypto from "crypto"         //To create hashedToken from unHashedToken

import mongoose from "mongoose"
import { AvailableUserRole, userRolesEnum } from "../utils/constants.js"
import { NetworkResources } from "inspector/promises"


const getProjects=asyncHandler(async(req,res)=>{
   const projects = await ProjectMember.aggregate([
                     {$match: {user: new mongoose.Types.ObjectId(req.user._id)} },
                     {$lookup: { from: "projects",  // Join the projects collection.
                                 localField: "project",  // Project reference
                                 foreignField: "_id",  // Project identifier
                                 as: "projects",     //simple alias of resulted query
                                 pipeline:[
                                      {
                                      $lookup:{  // Look up memberships for each project.
                                      from:"projectmembers",  // Membership collection
                                      localField:"_id",  // Project identifier
                                      foreignField:"project",  // Membership reference
                                      as:"projectmembers"
                                       },
                                      },
                                      {
                                      $addFields:{
                                         members:{  // Include the member count.
                                             $size : "$projectmembers", 
                                          },
                                       },
                                      },
                                 ],                                                                             
                                }
                     },
                     {
                       $unwind:"$projects"
                     },
                     {
                       $project:{
                              project:{
                                  _id: "$projects._id",
                                  name: "$projects.name",
                                  description: "$projects.description",
                                  members: "$projects.members",
                                  createdAt: "$projects.createdAt",
                                  createdBy: "$projects.createdBy"
                               },
                               role:1,
                                _id:0
                        }
                     }
    ]);
    return res
        .status(200)
        .json(new ApiResponse(200,projects,"Projects fetched successfully"));
}
);


const createProject=asyncHandler(async(req,res)=>{
   const {name,description}=req.body;
   const project=await Project.create({
      name:name,
      description:description,
      createdBy:new mongoose.Types.ObjectId(req.user._id),  // The signed-in user owns the project.
   });
   await ProjectMember.create({
      user:new mongoose.Types.ObjectId(req.user._id),
      project:new mongoose.Types.ObjectId(project._id),
      role:userRolesEnum.ADMIN
   }
   )   
   return res
   .status(201)
   .json(new ApiResponse(201,project,"Project created successfully"));

});


const getProjectById=asyncHandler(async(req,res)=>{
    const { projectId } = req.params;
    const project = await Project.findById(projectId);
    if (!project) {
        throw new ApiError(404, "Project not found");
    }
    return res
        .status(200)
        .json(
            new ApiResponse(200,project,"Project fetched successfully")
         );      
});


const updateProject=asyncHandler(async(req,res)=>{
   const {name,description}=req.body;
   const {projectId}=req.params;
   const project=await Project.findByIdAndUpdate(projectId,  // Find the project by ID.
      {name:name,description:description},  // Fields to update
      {new:true})  // Return the updated project.
   if(!project){
      throw new ApiError(404,"project not found")
   }
   return res
   .status(200)
   .json(new ApiResponse(200,project,"Project updated succesfully"))
});

const deleteProject=asyncHandler(async(req,res)=>{
   const {projectId}=req.params;
   const project=await Project.findOneAndDelete({_id:projectId,
         createdBy:req.user._id               
    });
    if(!project){
      throw new ApiError(
         404,"project not found "
      );
   }
    await ProjectMember.deleteMany({  // Remove all memberships for this project.
    project: projectId
    });
   return res 
        .status(200)
        .json(
         new ApiResponse(200,{},"Project deleted succesfully")
        );
});

// email , role  , projectId by frontend 
const addMembersToProject=asyncHandler(async(req,res)=>{ 
     // Read the request body.
    const { email, role } = req.body;  
    const { projectId } = req.params;
    // Find the user by email.
    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, "User does not exists");
    }
     // Find the project.
    const project = await Project.findById(projectId);
    if (!project) {
        throw new ApiError(
            404,
            "Project not found"
        );
    }
    // Check for an existing membership.
    const existingMember = await ProjectMember.findOne({
        user: user._id,
        project: projectId
    });
    if (existingMember) {
        throw new ApiError(409,"User is already a member of this project");
    }
    // Create the membership.
    const member = await ProjectMember.create({
        user: user._id,
        project: projectId,
        role: role
    });
  /*  production level code
  const member = await ProjectMember.findOneAndUpdate(
    {user: user._id,
     project: projectId
    },
    { role: role},
    { new: true,  // Return the updated membership.
      upsert: true  // Create a membership if none exists.
    }
);  */
    //  Response
    return res
        .status(201)
        .json(
            new ApiResponse(201,member,"Project Member added successfully")
        );
});

const updateMemberRole=asyncHandler(async(req,res)=>{
    // Read the requested role.
    const { newrole } = req.body;
    if (!AvailableUserRole.includes(newrole)) {
          throw new ApiError(400, "Invalid role");
    }
    // Read both identifiers from the URL.
    const { projectId, userId } = req.params;
    // Update the existing membership.
    const member = await ProjectMember.findOneAndUpdate(
        {   project: projectId,
            user: userId
        },
        {   role:newrole
        },
        {
            new: true
        }
    );
    if (!member) {
        throw new ApiError(404,"Project member not found");
    }
    return res
        .status(200)
        .json(new ApiResponse(200,member,"Member role updated successfully")
              );
});

const getProjectMembers=asyncHandler(async(req,res)=>{
     const { projectId } = req.params;
     const project = await Project.findById(projectId);
     if (!project) {
        throw new ApiError(404,"Project not found so cant find the projectMembers");
     }    
     const members = await ProjectMember.find({
        project: projectId
     });
     if (!members) {
        throw new ApiError(404, "Project members not found");
     }
    return res
        .status(200)
        .json(
            new ApiResponse(200,members,"Project members fetched successfully")
        );
});  // User and project details could also be joined in the pipeline.

const deleteMember=asyncHandler(async(req,res)=>{
      const { projectId, userId } = req.params;
    // Find and remove the membership.
    const member = await ProjectMember.findOneAndDelete({
        project: projectId,
        user: userId
    });
    if (!member) {
        throw new ApiError(
            404,
            "Project member not found"
        );
    }
    return res
        .status(200)
        .json(
             new ApiResponse(200,{},"Member deleted successfully")
             );
});       

 
export {
   addMembersToProject,
   createProject,
   deleteMember,
   getProjects,
   getProjectById,
   getProjectMembers,
   updateMemberRole,
   updateProject,
   deleteProject
}
