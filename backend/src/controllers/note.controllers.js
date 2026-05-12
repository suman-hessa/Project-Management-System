import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {ProjectNote} from "../models/notes.models.js"
import mongoose, { isValidObjectId } from "mongoose";
import { Project } from "../models/project.models.js";

const createNote = asyncHandler(async(req, res)=>{
    const {projectId} = req.params;
    const {content} = req.body;
    const user = req?.user;

    if(!isValidObjectId(projectId)){
        throw new ApiError(400, "projectId inavalid or missing")
    }

    if(!content){
        throw new ApiError(404, "content not found")
    }

    if(user.role !== 'admin'){
        throw new ApiError(401, "only admin is allowed to create a note")
    }

    const project = await Project.findById(projectId)
    if(!project){
        throw new ApiError(404, "project not found");
    }

    const note = await ProjectNote.create({content, project: projectId, createdBy: user._id})

    if(!note){
        throw new ApiError(501, "error occured while creating a note")
    }

    return res.status(201)
              .json(new ApiResponse(201, note, "new note was created"))
})

const getNoteById = asyncHandler(async(req, res)=>{
    const {projectId, noteId} = req.params;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(noteId)){
        throw new ApiError(400, "projectId or noteId is invalid or missing")
    }

    const project = await Project.findById(projectId);
    if(!project){
        throw new ApiError(404, "project not found");
    }

    const note = await ProjectNote.aggregate([
      {$match: {project: new mongoose.Types.ObjectId(projectId)}},
      {$match: {_id: new mongoose.Types.ObjectId(noteId)}},
      {
        $lookup: {
            from: "users",
            localField: "createdBy", 
            foreignField: "_id",
            as: "createdBy",
            pipeline: [
                {
                    $project: {
                        fullName: 1,
                        username: 1,
                        email: 1,
                        avatar: 1,
                        coverImage: 1
                    }
                }
            ]
        }
      }, 
      {
        $addFields: {
            createdBy: {$first: "$createdBy"}
        }
      }
    ])

    return res.status(200)
              .json(new ApiResponse(200, note, "note fetched successfully"))
})


const updateNoteById = asyncHandler(async(req, res)=>{
    const {projectId, noteId} = req.params;
    const {content} = req.body;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(noteId)){
        throw new ApiError(400, "projectId or noteId is invalid or missing")
    }

    if(!content){
        throw new ApiError(404, "content not found");
    }

    if(user.role !== 'admin'){
        throw new ApiError(401, "only admin is allowed to update note")
    }

    const project = await Project.findById(projectId);
    if(!project){
        throw new ApiError(404, "project not found");
    }

    const updatedNote = await ProjectNote.findByIdAndUpdate(
        noteId,
        {
            $set: {
                content
            }
        },
        {returnDocument: 'after'}
    )

    if(!updatedNote){
        throw new ApiError(501, "error occured while updating notes")
    }

    return res.status(200)
              .json(new ApiResponse(200, updatedNote, "note updated successfully"))

})

const deleteNote = asyncHandler(async(req, res)=>{
    const {projectId, noteId} = req.params;
    const user = req?.user;

    if(!isValidObjectId(projectId) || !isValidObjectId(noteId)){
        throw new ApiError(400, "projectId or noteId is invalid or missing")
    }

    if(user.role !== 'admin'){
        throw new ApiError(401, "only admin is allowed to delete note")
    }

    const project = await Project.findById(projectId);
    if(!project){
        throw new ApiError(404, "project not found");
    }

    const deletedNote = await ProjectNote.findByIdAndDelete(noteId)

    if(!deleteNote){
        throw new ApiError(501, "error occured while deleting a note")
    }

    return res.status(200)
              .json(new ApiResponse(200, {}, "note deleted successfully"))
})

const getProjectNotes = asyncHandler(async(req, res)=>{
    const {limit = 5, pages = 1} = req.query;
    const pageNo = parseInt(pages, 10)
    const pageSize = parseInt(limit, 10)
    const {projectId} = req.params;

    if(!isValidObjectId(projectId)){
        throw new ApiError(400, "projectId invalid or missing")
    }

    const project = await Project.findById(projectId)
    if(!project){
        throw new ApiError(404, "project not found")
    }

    const notes = await ProjectNote.aggregate([
        {
            $match: {project: new mongoose.Types.ObjectId(projectId)}
        }, 
        {
            $facet: {
                metadata: [{$count: "totalNotes"}],
                data: [
                    {$skip: (pageNo - 1)* limit},
                    {$limit: pageSize},
                ]
            }
        }
    ])

    if(!notes){
        throw new ApiError(501, "error occured while fetching project notes")
    }

    return res.status(200)  
              .json(new ApiResponse(200, notes, "project notes fetched successfully"))
})

export {createNote, updateNoteById, deleteNote, getNoteById, getProjectNotes};