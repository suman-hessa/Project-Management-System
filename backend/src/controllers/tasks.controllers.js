import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { isValidObjectId } from "mongoose";
import { Task } from "../models/tasks.models.js";
import { Project } from "../models/project.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import mongoose from "mongoose";
import { subTask } from "../models/subtasks.models.js";

export const createTask = asyncHandler(async(req, res)=>{
    const {projectId} = req.params;
    const {title, description} = req.body;
    const user = req?.user;

    if(!projectId || !isValidObjectId(projectId)){
        throw new ApiError(400, "projectId invalid or missing");
    }

    if(!title || !description){
        throw new ApiError(400, "All the fields are required");
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admin are allowed to add task")
    }

    const project = await Project.findById(projectId);

    if(!project){
        throw new ApiError(404, "project not found");
    }

    const task = await Task.create({
        title, description, assignedBy: user._id, project: projectId,status: 'todo'
    })

    if(!task){
        throw new ApiError(400, "error occured while creating new task")
    }

    return res.status(201)
              .json(new ApiResponse(201, task, "new task was created successfully"))
})

export const getTaskById = asyncHandler(async(req, res)=>{

    const {projectId, taskId} = req.params;
    if(!isValidObjectId(projectId) || !isValidObjectId(taskId)){
        throw new ApiError(400, "projectId or taskId is invalid or missing")
    }

    const task = await Task.aggregate([
        {$match: {project: new mongoose.Types.ObjectId(projectId)}}, 
        {$match: {_id: new mongoose.Types.ObjectId(taskId)}},
        {
            $lookup: {
                from: "users",
                localField: "assignedBy",
                foreignField: "_id",
                as: "assignedBy",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            fullName: 1,
                            avatar: 1,
                            coverImage: 1
                        }
                    }
                ]
            }
        }, 
        {
            $lookup: {
                from: "projects",
                localField: "project",
                foreignField: "_id",
                as: "projectDetails",
                pipeline: [
                    {
                        $project: {
                        name: 1,
                        description: 1,
                    }}
                ]
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "assignedTo",
                foreignField: "_id",
                as: "assignedTo",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            role: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                assignedBy: {$first: "$assignedBy"},
                project: {$first: "$projectDetails"},
                assignedTo: "$assignedTo",
            }
        }, 
        {
            $project: {
                project: 0
            }
        }
    ])
    

    if(task.length <  1){
        throw new ApiError(501, "error occured while finding task details")
    }

    return res.status(200)
              .json(new ApiResponse(200, task[0], "task details fetched"))
    })

export const getProjectTasks = asyncHandler(async(req, res)=>{
    const {projectId} = req.params;
    const {page=1, limit=5} = req.query;
    const pageNo = parseInt(page, 10)
    const pageSize = parseInt(limit, 10)

    if(!isValidObjectId(projectId)){
        throw new ApiError(400, "projectId invalid or missing")
    }

    const project = await Project.findById(projectId).select("id name description")

    if(!project){
        throw new ApiError(404, "project not found");
    }

    const tasks = await Task.aggregate([
        {$match: {project: new mongoose.Types.ObjectId(projectId)}},
        {$facet: {
            metadata: [{$count: "totalTasks"}],
            projectDetails: [{$limit: 1},
                        {
                            $lookup: {
                                from: "projects",
                                localField: "project",
                                foreignField: "_id",
                                as: "projectDetails",
                                pipeline: [
                                    {
                        $lookup: {
                            from: "users",
                            localField: "createdBy",
                            foreignField: "_id",
                            as: "createdBy",
                            pipeline: [
                                {
                                    $project: {
                                        username: 1,
                                        email: 1,
                                        fullName: 1,
                                        avatar: 1,
                                        coverImage: 1
                                    }
                                }
                            ]
                        }
                    }, {
                        $addFields: {
                            createdBy: {$first: "$createdBy"}
                        }
                    }
                        ]
                    }
                }, {
                    $project: {
                        _id: 0,
                        projectDetails: 1
                    }
                }, 
                {
                    $unwind: "$projectDetails"
                }, 
                {
                    $replaceRoot: {newRoot: "$projectDetails"}
                }
            ],
            data: [
                {
            $lookup: {
                from: "users",
                localField: "assignedBy",
                foreignField: "_id",
                as: "assignedBy",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            fullName: 1,
                            avatar: 1,
                            coverImage: 1
                        }
                    }
                ]
            }
        }, 
        {
            $lookup: {
                from: "users",
                localField: "assignedTo",
                foreignField: "_id",
                as: "assignedTo",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            email: 1,
                            avatar: 1,
                            fullName: 1,
                            coverImage: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields:{
                assignedBy: {$first: "$assignedBy"},
                assignedTo: "$assignedTo",
            }
        }, 
        {
            $project: {
                project: 0,
            }
        }
            ]
        }}
        
    ])

    if(tasks.length <  1){
        throw new ApiError(501, "error occured while finding task details")
    }

    return res.status(200)
              .json(new ApiResponse(200,tasks[0], "task details fetched"))
})


export const updateTask = asyncHandler(async(req, res)=>{
    const {projectId, taskId} = req.params;
    const {status, title, description} = req.body;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(taskId)){
        throw new ApiError(400, "projectId or taskId is invalid or missing")
    }

    if([status, title, description].some(field=>field.trim() === '')){
        throw new ApiError(400, "All the fields are required");
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admin is allowed to update tasks")
    }

    const project = await Project.findById(projectId);

    if(!project){
        throw new ApiError(404, "project not found")
    }

    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        {
            $set: {
                title, description, status
            }
        } ,
        {returnDocument: 'after'}
    )

    if(!updatedTask){
        throw new ApiError(501, "error occured while updating a task")
    }

    return res.status(200)
              json(new ApiResponse(200, updatedTask, "task updated successfully"))
})


export const deleteTask = asyncHandler(async(req, res)=>{
    const {projectId, taskId} = req.params;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(taskId)){
        throw new ApiError(400, "projectId or taskId invalid or missing")
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admins are allowed to delete task")
    }

    const project = await Project.findById(projectId);

    if(!project){
        throw new ApiError(404, "project not found");
    }

    const deletedTask = await Task.findByIdAndDelete(taskId)

    if(!deletedTask){
        throw new ApiError(501, "error occured while deleting task")
    }

    return res.status(200)
              .json(
                new ApiResponse(200, {}, "task deleted successfully")
              )
    
})

export const createSubTask = asyncHandler(async(req, res)=>{
    const {projectId, taskId} = req.params;
    const {title} = req.body;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(taskId)){
        throw new ApiError(400, "projectId or taskId is invalid or missing");
    }

    if(!title){
        throw new ApiError(400 ,"title is required");
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admin is allowed to create sub-task")
    }

    const project = await Project.findById(projectId);
    if(!project){
        throw new ApiError(404, "project not found")
    }

    const task = await Task.findById(taskId);
    if(!task){
        throw new ApiError(404, "task not found");
    }

    const subtask = await subTask.create({title,assignedBy: user._id, task:taskId, isCompleted: false})

    if(!subtask){
        throw new ApiError(501, "error occured while creating subtask")
    }

    return res.status(201)
              .json(new ApiResponse(201, subtask, "new subtask created successfully"))
})

export const updateSubTask = asyncHandler(async(req, res)=>{
    const {projectId, subTaskId} = req.params;
    const {title, description, isCompleted} = req.body;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(subTaskId)){
        throw new ApiError(400, "projectId or subTaskId is invalid or missing");
    }

    if(!title || !isCompleted){
        throw new ApiError(400 ,"All the fields are required");
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admin is allowed to update sub-task")
    }

    const project = await Project.findById(projectId)
    if(!project){
        throw new ApiError(404, "project not found")
    }

    const updatedSubTask = await subTask.findByIdAndUpdate(
        subTaskId,
        {
            $set: {
                title, description, isCompleted
            }
        }, 
        {
            returnDocument: 'after'
        }
    )

    if(!updatedSubTask){
        throw new ApiError(501, "error occured while updating subtask")
    }

    return res.status(200)
              .json(new ApiResponse(200, updatedSubTask, "subtask updated successfully"))
})

export const deleteSubTask = asyncHandler(async(req, res)=>{
    const {projectId, subTaskId} = req.params;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(subTaskId)){
        throw new ApiError(400, "projectId or subTaskId is invalid or missing");
    }

    if(user.role === 'member'){
        throw new ApiError(401, "only admin and project admin is allowed to delete sub-task")
    }

    const subtask = await subTask.findByIdAndDelete(subTaskId);

    if(!subtask){
        throw new ApiError(501, "error occured while updating subtask")
    }

    return res.status(200)
              .json(new ApiResponse(200, {}, "subtask deleted successfully"))
})