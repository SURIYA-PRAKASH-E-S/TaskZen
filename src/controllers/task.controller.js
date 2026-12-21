
import {User} from "../models/users.models.js"  //query anything from database 
import { Project } from "../models/project.models.js" 
import { ProjectMember } from "../models/projectmember.models.js"

import { Task } from "../models/task.models.js"
import { Subtask } from "../models/subtask.models.js"

import { generateAISubtasks } from "../services/ai.service.js";

import {ApiResponse} from "../utils/api-response.js"   
import {ApiError} from "../utils/api-error.js"   
import { asyncHandler } from "../utils/async-handler.js"


import jwt from "jsonwebtoken"      //To decode and verify jwt

import crypto from "crypto"         //To create hashedToken from unHashedToken

import mongoose from "mongoose"
import { AvailableUserRole, userRolesEnum } from "../utils/constants.js"

const createTask = asyncHandler(async (req, res) => {
    // Read the project ID from the URL.
    const { projectId } = req.params;
    // Read task details from the request body.
    const {title,description,assignedTo} = req.body;
    // Multer supplies the uploaded files.
    const files = req.files;
    // Verify that the project exists.
    const project = await Project.findById(projectId);
    if (!project) {
        throw new ApiError(404, "Project not found");
    }
    // If an assignee is specified, verify project membership.

    if (assignedTo) {
        const member = await ProjectMember.findOne({
            project: projectId,
            user: assignedTo
        });
        if (!member) {
            throw new ApiError(400,"Assigned user is not a member of this project");
        }
    }
    // Map uploaded files to the task attachment schema.
   // const attachments = files?.map((file) => ({url: file.path,mimetype: file.mimetype,size: file.size})) || [];
    // Create the task.
    const task = await Task.create({
        title:title,
        description:description,
        project: projectId,
        assignedTo:assignedTo,
        assignedBy: req.user._id,
      //  status:status,
     //   attachment: attachments
    });

    return res
        .status(201)
        .json(new ApiResponse(201,task,"Task created successfully"));
});


const getProjectTasks = asyncHandler(async (req, res) => {
    const { projectId } = req.params;
    // Check project exists
    const project = await Project.findById(projectId);
    if (!project) {
        throw new ApiError(404,"Project not found");
    }
    // Get all tasks of this project
    const tasks = await Task.find({project: projectId})
                            .populate("assignedTo", "avatar username fullName")
                            .populate("assignedBy", "avatar username fullName");

    return res
        .status(200)
        .json(
            new ApiResponse(200,tasks,"Tasks fetched successfully")
        );
});



const getTaskDetails = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params;
    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    })
    .populate("assignedTo", "avatar username fullName")
    .populate("assignedBy", "avatar username fullName");
    if (!task) {
        throw new ApiError(404,"Task not found");
    }
    return res
        .status(200)
        .json(new ApiResponse(200,task,"Task fetched successfully"));
});

const updateTask = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params;
    const {title,description,assignedTo,status} = req.body;
    // Find the task within this project.
    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    });
    if (!task) {
        throw new ApiError(404,"Task not found");
    }
    // Check project membership when changing the assignee.

    if (assignedTo) {
        const member = await ProjectMember.findOne({
            project: projectId,
            user: assignedTo
        });
        if (!member) {
            throw new ApiError(
                400,
                "User is not a member of this project"
            );
        }
    }

    // Update only the supplied fields.
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (assignedTo !== undefined) task.assignedTo = assignedTo;
    if (status !== undefined) task.status = status;
    await task.save();
    return res
        .status(200)
        .json(new ApiResponse(200,task,"Task updated successfully"));
});


const deleteTask = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params;
    // Restrict the lookup to this project.
    const task = await Task.findOneAndDelete({
        _id: taskId,
        project: projectId
    });
    if (!task) {
        throw new ApiError(404,"Task not found");
    }
    return res
        .status(200)
        .json(new ApiResponse(200,{},"Task deleted successfully"));
});


const createSubtasks = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params;
    const { title } = req.body;

    // Verify that the task belongs to this project.
    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    });

    if (!task) {
        throw new ApiError(404, "Task not found");
    }

    // Create the subtask.
    const subtask = await Subtask.create({
        title,
        task: taskId,
        createdBy: req.user._id
    });

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                subtask,
                "Subtask created successfully"
            )
        );
});

const getSubtasks = asyncHandler(async (req, res) => {
    const { projectId, taskId } = req.params;
    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    });

    if (!task) {
        throw new ApiError(404, "Task not found");
    }

    const subtasks = await Subtask.find({ task: taskId }).sort({ createdAt: 1 });
    return res
        .status(200)
        .json(new ApiResponse(200, subtasks, "Subtasks fetched successfully"));
});


const updateSubTask = asyncHandler(async (req, res) => {
    const { projectId, taskId, subTaskId } = req.params;
    const { title, isCompleted } = req.body;

    // Verify that the task belongs to the project.

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    });

    if (!task) {
        throw new ApiError(404, "Task not found");
    }

    // Verify that the subtask belongs to the task.
    const subtask = await Subtask.findOne({
        _id: subTaskId,
        task: taskId
    });

    if (!subtask) {
        throw new ApiError(404, "Subtask not found");
    }

    // Update only the supplied fields.
    if (title !== undefined) {
        subtask.title = title;
    }

    if (isCompleted !== undefined) {
        subtask.isCompleted = isCompleted;
    }

    await subtask.save();

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                subtask,
                "Subtask updated successfully"
            )
        );
});


const deleteSubTask = asyncHandler(async (req, res) => {
    const { projectId, taskId, subTaskId } = req.params;

    // Verify that the task belongs to the project.

    const task = await Task.findOne({
        _id: taskId,
        project: projectId
    });

    if (!task) {
        throw new ApiError(404, "Task not found");
    }

    // Find the subtask within this task.

    const subtask = await Subtask.findOneAndDelete({
        _id: subTaskId,
        task: taskId
    });

    if (!subtask) {
        throw new ApiError(404, "Subtask not found");
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Subtask deleted successfully"
            )
        );
});

const generateAISubtasksController = asyncHandler(async (req, res) => {
  
  const { projectId, taskId } = req.params;

  const task = await Task.findOne({
    _id: taskId,
    project: projectId
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const result = await generateAISubtasks(task.title,task.description);

  // Save each generated subtask in MongoDB.
  const subtasks = [];
  for (const subtask of result.subtasks) {
     const newSubtask = await Subtask.create({
                        title: subtask.title,
                        task: taskId,
                        createdBy: req.user._id
   });

    subtasks.push(newSubtask);
  }
  return res.status(200).json(
    new ApiResponse(
      200,
      subtasks,
      "AI subtasks generated successfully"
    )
  );
});

export {
    createTask,
    getProjectTasks,
    getTaskDetails,
    updateTask,
    deleteTask,
    createSubtasks,
    getSubtasks,
    updateSubTask,
    deleteSubTask,
    generateAISubtasksController
}
