import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import mongoose from "mongoose";

const isValidObjectId = (id) => {
  return mongoose.isValidObjectId(id) && String(id).length === 24;
};

export const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    throw new ApiError(400, "project name is are required");
  }

  const user = req?.user;
  if (!user) {
    throw new ApiError(401, "Unauthorized request");
  }

  if (user.role !== "admin") {
    throw new ApiError(401, "Only admins are authorized to create project");
  }

  const project = await Project.create({
    name,
    description,
    createdBy: user._id,
  });

  if (!project) {
    throw new ApiError(501, "error while creating new project");
  }

  const projectMember = await ProjectMember.create({
    user: user._id,
    project: project._id,
    role: "admin",
  });

  if (!projectMember) {
    throw new ApiError(501, "error occured while creating project member");
  }

  return res
    .status(201)
    .json(new ApiResponse(200, project, "new project created successfully"));
});

export const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  if (!isValidObjectId(projectId)) {
    throw new ApiError(400, "projectId invalid or missing");
  }

  const project = await Project.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(projectId) } },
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
              coverImage: 1,
              isEmailVerified: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        createdBy: {
          $first: "$createdBy",
        },
      },
    },
  ]);

  if (!project) {
    throw new ApiError(501, "error while trying to fetch project");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, project[0], "project fetched successfully"));
});

export const addProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { userId, role } = req.body;
  const currUser = req?.user;

  if (!isValidObjectId(projectId)) {
    throw new ApiError(400, "projectId invalid or missing");
  }
  if (!isValidObjectId(userId)) {
    throw new ApiError(400, "userId invalid or missing");
  }

  if (currUser.role !== "admin") {
    throw new ApiError(
      400,
      "Only admins are authorized to add a new member to project"
    );
  }

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "project not found");
  }

  const projectMember = await ProjectMember.create({
    user: userId,
    project: projectId,
    role,
  });

  if (!projectMember) {
    throw new ApiError(
      501,
      "error occured while trying to add a project member"
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, projectMember, "memeber was added to project"));
});

export const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  if (!isValidObjectId(projectId)) {
    throw new ApiError(400, "projectId is invalid or missing");
  }

  const members = await ProjectMember.aggregate([
    { $match: { project: new mongoose.Types.ObjectId(projectId)}},
    {
      $facet: {
        metadata: [{ $count: "totalProjectMembers" }],
        projectDetails: [
          { $limit: 1 },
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
                          fullName: 1,
                          username: 1,
                          email: 1,
                          avatar: 1,
                          coverImage: 1,
                          isEmailVerified: 1,
                        },
                      },
                    ],
                  },
                },
                {
                  $addFields: {
                    createdBy: { $first: "$createdBy" },
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              projectDetails: { $first: "$projectDetails" },
            },
          },
          {
            $project: {
              _id: 0,
              projectDetails: 1,
            },
          },
          {
            $unwind: "$projectDetails",
          },
          {
            $replaceRoot: { newRoot: "$projectDetails" },
          },
        ],
        members: [
            {
                  $lookup: {
                    from: "users",
                    localField: "user",
                    foreignField: "_id",
                    as: "memberData",
                    pipeline: [
                      {
                        $project: {
                          fullName: 1,
                          username: 1,
                          email: 1,
                          avatar: 1,
                          coverImage: 1,
                          isEmailVerified: 1,
                        },
                      },
                    ],
                  },
                }, 
                {
                    $addFields: {memberData: {$first: "$memberData"}}
                }, 
                {$project: {_id: 0, memberData: 1, role: 1}},
        ]
      },
    },
  ]);

  if (members.length < 1) {
    throw new ApiError(404, "project or member not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, members[0], "members list fetched"));
});

export const getUserProjects = asyncHandler(async (req, res) => {
  const { page = 1, limit = 5 } = req.query;
  const pageNo = parseInt(page, 10);
  const pageSize = parseInt(limit, 10);
  const userId = req?.user._id;

  if (!userId || !isValidObjectId(userId)) {
    throw new ApiError(401, "Unauthorized request");
  }

  const projects = await ProjectMember.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId) } },
    {
      $facet: {
        metadata: [{ $count: "totalProjects" }],
        userData: [
          { $limit: 1 },
          {
            $lookup: {
              from: "users",
              localField: "user",
              foreignField: "_id",
              as: "userData",
              pipeline: [
                {
                  $project: {
                    fullName: 1,
                    username: 1,
                    email: 1,
                    avatar: 1,
                    coverImage: 1,
                    isEmailVerified: 1,
                    authStatus: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              userData: { $first: "$userData" },
            },
          },
          {
            $project: {
              _id: 0,
              userData: 1,
            },
          },
          {
            $unwind: "$userData",
          },
          {
            $replaceRoot: { newRoot: "$userData" },
          },
        ],
        data: [
          { $skip: (pageNo - 1) * pageSize },
          { $limit: pageSize },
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
                          fullName: 1,
                          username: 1,
                          email: 1,
                          avatar: 1,
                          coverImage: 1,
                          isEmailVerified: 1,
                        },
                      },
                    ],
                  },
                },
                {
                  $addFields: {
                    createdBy: { $first: "$createdBy" },
                  },
                },
                {
                  $project: {
                    name: 1,
                    description: 1,
                    createdBy: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              projectDetails: { $first: "$projectDetails" },
            },
          },
          {
            $project: {
              _id: 0,
              projectDetails: 1,
              role: 1,
            },
          },
        ],
      },
    },
  ]);

  if (projects.length < 1) {
    throw new ApiError(501, "error while finding user projects");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, projects[0], "user projects were fetched"));
});

export const updateProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { name, description } = req.body;
  const user = req?.user;

  if (!isValidObjectId(projectId)) {
    throw new ApiError(400, "projectId invalid or missing");
  }

  if (!name || !description) {
    throw new ApiError(400, "name and description are required");
  }

  if (user.role !== "admin") {
    throw new ApiError(400, "only admins are allowed to update project");
  }

  const updatedProject = await Project.findByIdAndUpdate(
    projectId,
    {
      $set: {
        name,
        description,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedProject) {
    throw new ApiError(501, "error occured while updating project details");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedProject, "project updated successfully"));
});

export const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const user = req?.user;

  if (!isValidObjectId(projectId)) {
    throw new ApiError(400, "projectId invalid or missing");
  }

  if (user.role !== "admin") {
    throw new ApiError(401, "only admins are allowed to delete project");
  }

  const deletedProject = await Project.findByIdAndDelete(projectId);

  const deletedProjectMember = await ProjectMember.deleteMany({project: projectId})

  if(!deletedProjectMember){
    throw new ApiError(501, "error occured while deleting project members")
  }

  if (!deletedProject) {
    throw new ApiError(501, "error occured while deleting a project");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "project deleted successfully"));
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const user = req?.user;
  const { newRole } = req.body;

  if (!isValidObjectId(projectId) || !isValidObjectId(userId)) {
    throw new ApiError(
      400,
      "Provided projectId or userId is invalid or missing"
    );
  }

  if (user.role !== "admin") {
    throw new ApiError(400, "only admins are allowed to update user role");
  }

  const project = await Project.findById(projectId);

  if(!project){
    throw new ApiError(404, "project not found");
  }

  const updatedProjectMember = await ProjectMember.updateOne({user: userId}, 
    {
      $set: {
        role: newRole
      }
    },
    {returnDocument: 'after'}
  )

  if(!updatedProjectMember){
    throw new ApiError(501, "error occured while trying to update member role")
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedProjectMember, "member role updated"));
});

export const removeProjectMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;
  const user = req?.user;

  if (!isValidObjectId(projectId) || !isValidObjectId(userId)) {
    throw new ApiError(
      400,
      "Provided projectId or userId is invalid or missing"
    );
  }

  if (user.role !== "admin") {
    throw new ApiError(400, "only admins are allowed to update user role");
  }

  const project = await Project.findById(projectId);

  if(!project){
    throw new ApiError(404, "project not found")
  }

  const deletedProjectMember = await ProjectMember.deleteOne({user: userId})

  if(!deletedProjectMember){
    throw new ApiError(501, "error occured while deleting project member")
  }

  return res
    .status(200)
    .json(new ApiResponse(200, deletedProjectMember, "project member was removed"));
});
