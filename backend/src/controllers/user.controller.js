import { User } from "../models/user.models.js";
import {asyncHandler} from '../utils/asyncHandler.js'
import { ApiResponse } from "../utils/ApiResponse.js";
import {ApiError} from "../utils/ApiError.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { sendEmail, emailVerificationMailgenContent, passwordResetMailgenContent } from "../utils/mail.utils.js";
import jwt from "jsonwebtoken"
import crypto from 'node:crypto'

const generateAccessAndRefreshTokens = async (userId)=>{
  const user = await User.findById(userId);

  if(!user){
    throw new ApiError(400, "user does not exists");
  }

  const accessToken = await user.generateAccessToken();
  const refreshToken = await user.generateRefreshToken();

  return {accessToken, refreshToken};
}


const  registerUser = asyncHandler(async(req, res)=>{

  const {fullName, email, password, username, role} = req.body;
  const avatarLocalFilePath = req.files?.avatar[0].path;
  const coverImageLocalFilePath = req.files?.coverImage[0].path;
  
  if([fullName, email, password, username, role].some(field=>field.trim() === '')){
    throw new ApiError(400, "all the fields are required");
  }

  const existedUser = await User.findOne({
    $or: [{email}, {username}]
  })

  if(existedUser){
    throw new ApiError(409, "user with same email or username already exists");
  }

  const avatar = await uploadOnCloudinary(avatarLocalFilePath);
  let coverImage = ''
  if(coverImageLocalFilePath){
    coverImage = await uploadOnCloudinary(coverImageLocalFilePath);
  }

  const avatarFile = avatar.url;
  const coverImageFile = coverImage.url;

  const user = await User.create({
    fullName,
    email,
    password,
    username,
    isEmailVerified: false,
    avatar: avatarFile,
    coverImage: coverImageFile, 
    role
  })

    const {unhashedToken, hashedToken, tokenExpiry} = await user.generateTemporaryTokens();

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    user.refreshToken = ''
    await user.save({validateBeforeSave: false});

  const createdUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry");

    if(!createdUser){
    throw new ApiError(400, "there was some error while creating a new user");
  }

  await sendEmail({
    email: user?.email,
    subject: "Verify your email", 
    mailgenContent: emailVerificationMailgenContent(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/user/email-verification/${unhashedToken}`
    )
  })


  return res.status(200)
            .json(new ApiResponse(
              200,
              createdUser,
              "user registration successful"
            ))
})

const loginUser = asyncHandler(async(req, res)=>{

  const options = {
    httpOnly: true,
    secure: true
  }

  const {email, password} = req.body;

  if(!email || !password){
    throw new ApiError(400, "email and password are required");
  }

  const user = await User.findOne({email});

  if(user.authStatus){
    throw new ApiError(400, "user already logged in");
  }

  if(!user){
    throw new ApiError(400, "user does not exists");
  }

  const isPassCorrect = await user.isPasswordCorrect(password);

  if(!isPassCorrect){
    throw new ApiError(400, "Unauthorized request");
  }

  const {accessToken, refreshToken} = await generateAccessAndRefreshTokens(user._id);

    user.refreshToken = refreshToken;
    await user.save({validateBeforeSave: false});

  const loggedInUser = await User.findById(user._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry")

  if(!loggedInUser){
    throw new ApiError(400, "there was some error while finding the user");}

  return res.status(200)
            .cookie('accessToken', accessToken, options)
            .cookie('refreshToken', refreshToken, options)
            .json(
              new ApiResponse(
                200,
                loggedInUser,
                "user logged in"
              )
            )
})

const logoutUser = asyncHandler(async(req, res)=>{

    const options = {
    httpOnly: true,
    secure: true}

  const userId = req?.user?._id;

  if(!userId){
    throw new ApiError(400, "userId not found");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $unset: {
        refreshToken: 1
      }
    },
    {new: true}
  )

  if(!user){
    throw new ApiError(400, "user not found!");
  }

  return res.status(200)
            .clearCookie('accessToken', options)
            .clearCookie('refreshToken', options)
            .json(
              new ApiResponse(
                200,
                {},
                "user logged out"
              )
            )
})

const getCurrentUser = asyncHandler(async(req, res)=>{
  const userId = req?.user._id;

  const user = await User.findById(userId).select("-password -emailVerificationToken -emailVerificationExpiry -refreshToken")

  if(!user){
    console.log("user not found");
  } 

  return res.status(200)
            .json(
              new ApiResponse(
                200,
                {user},
                "user found successfully"
              )
            )
})

const refreshAccessToken = asyncHandler(async(req, res)=>{

  const options = {
    httpOnly: true,
    secure: true}

  const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken; 
  
  if(!incomingRefreshToken){
    throw new ApiError(400, "refreshToken not found");
  }

  const decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)

  if(!decoded){
    throw new ApiError(400, "Invalid refresh token or refresh token has expired.");
  }

  const user = await User.findById(decoded?.id)

  if(!user){
    throw new ApiError(400, "user not found")
  };

  const {accessToken, refreshToken} = await generateAccessAndRefreshTokens(user._id);

  console.log(accessToken);

  user.refreshToken = refreshToken;
  await user.save({validateBeforeSave: false});

  return res.status(200)
            .cookie('accessToken', accessToken, options)
            .cookie('refreshToken', refreshToken, options)
            .json(
              new ApiResponse(200,
                {accessToken, refreshToken},
                "access token refreshed"
              )
            )
  
})

const verifyEmail = asyncHandler(async (req, res)=>{
  const {verificationToken} = req.params;
  const userId = req?.user._id;

  const user = await User.findById(userId);
  if(!user){
    throw new ApiError(400, "user not found!");
  }

  const hashedVerificationToken = crypto.createHash('sha256')
                                        .update(verificationToken)
                                        .digest('hex')

  // check if emailVerificationToken matches the db or has not expired
  if(!user.emailVerificationToken === hashedVerificationToken || !user.emailVerificationExpiry > Date.now()) {
    throw new ApiError(400, "invalid token or token has expired")
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = ''
  user.emailVerificationExpiry = ''
  user.save({validateBeforeSave: false})

  return res.status(200)
            .json(
              new ApiResponse(
                200,
                {},
                "email verified successfully"
              )
            )
})

const resendEmailVerificationToken = asyncHandler(async(req, res)=>{

  const userId = req?.user._id;

  const user = await User.findById(userId);
  if(!user){
    throw new ApiError(400, "user does not exist");
  }

  if(user?.isEmailVerified == true){
    throw new ApiError(400, "email already verified");
  }

  const {unhashedToken, hashedToken, tokenExpiry} = await user.generateTemporaryTokens()

  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpiry = tokenExpiry;
  user.save({validateBeforeSave: false});

  await sendEmail({
    email: user?.email,
    subject: "Verify your Email",
    mailgenContent: emailVerificationMailgenContent(
      user?.username,
      `${req.protocol}://${req.get("host")}/api/v1/users/email-verification/:${unhashedToken}`
    )
  })


  return res.status(200)
            .json(
              new ApiResponse(
                200,
                {},
                "email verfication token sent successfully"
              )
            )
})

 const forgotPasswordRequest = asyncHandler(async(req, res)=>{
  
  const userId = req?.user._id;
  const user = await User.findById(userId);

  if(!user){
    throw new ApiError(400, "user does not exist");
  }

  const {unhashedToken, hashedToken, tokenExpiry} = await user.generateTemporaryTokens();

  user.passwordResetToken = hashedToken;
  user.passwordResetExpiry = tokenExpiry;
  user.save({validateBeforeSave: false})

  await sendEmail({
    email: user?.email,
    subject: "Reset password request from project management system",
    mailgenContent: passwordResetMailgenContent(
      user?.username,
      `${req.protocol}://${req.get("host")}/api/v1/users/reset-password/:${unhashedToken}`
    )
  })

  return res.status(200)
            .json(
              new ApiResponse(
                200,
                {},
                "password reset request sent successfully"
              )
            )

 })

 const resetPassword = asyncHandler(async(req, res)=>{
  const {resetToken} = req.params;
  const {newPassword} = req.body;
  const userId = req?.user._id;

  const user = await User.findById(userId);

  if(!user){
    throw new ApiError(400, "user does not exist");
  }

  const hashedToken = crypto.createHash('sha256')
                            .update(resetToken)
                            .digest('hex')

  if(!user.passwordResetToken === hashedToken || !user.passwordResetExpiry > Date.now()) {
    throw new ApiError("invalid token or token has expired");
  }

  user.password = newPassword;
  user.passwordResetToken = ''
  user.passwordResetExpiry = ''

  user.save({validateBeforeSave: false});

  const loggedInUser = await User.findById(user._id).select("-password -emailVerificationToken -emailVerificationExpiry -passwordResetToken -passwordResetExpiry")

  return res.status(200)
            .json(
              new ApiResponse(
                200,
                loggedInUser,
                "password was reset successfully"
              )
            )

 })

 const updatePassword = asyncHandler(async(req, res)=>{
  const {oldPassword, newPassword} = req.body;
  const userId = req?.user._id;

  const user = await User.findById(userId);
  if(!user){
    throw new ApiError(400, "user not found");
  }

  const isPasswordCorrect = user.isPasswordCorrect(oldPassword);

  if(!isPasswordCorrect){
    throw new ApiError(400, "invalid credentials");
  }
  user.password = newPassword;
  user.save({validateBeforeSave: false});

  return res.status(200)
            .json(
              new ApiResponse(
                200,
                {}, 
                "password updated successfully"
              )
            )
 })

export {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  refreshAccessToken,
  verifyEmail, 
  resendEmailVerificationToken,
  forgotPasswordRequest, 
  resetPassword, 
  updatePassword
}