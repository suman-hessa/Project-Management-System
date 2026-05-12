import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import dotenv from "dotenv"
import crypto from "node:crypto"

dotenv.config({
  path: './.env'
})

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    avatar: {
      type: String,
    },
    coverImage: {
      type: String,
      required: false
    },
    password: {
      type: String,
      required: true,
    },
    refreshToken: {
      type: String,
    },
    role: {
      type: String,
      enum: ["admin", "project_admin", "member"],
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    emailVerificationToken: {
      type: String,
    },
    emailVerificationExpiry: {
      type: Date, 
    },
    passwordResetToken: {
      type: String,
    },
    passwordResetExpiry: {
      type: Date,
    }, 
    authStatus:{
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// check if any field was changed , and if its password which was changed , then hash it using bcrypt.hash method
userSchema.pre("save", async function () {
    if(!this.isModified("password")) return;

    const hashedPassword = await bcrypt.hash(this.password, 10)
    this.password = hashedPassword;
})

// compare the password provided by the user at the time of login if the provided password and the hashed password are the same. 
userSchema.methods.isPasswordCorrect = async function (password){
  return await bcrypt.compare(password, this.password);
}

userSchema.methods.generateAccessToken = function (){
   return jwt.sign(
    {
      _id: this._id,
      username: this.username,
      email: this.email,
      role: this.role,
    }, 
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: '2d',
    }
  )
} 

userSchema.methods.generateRefreshToken = function(){
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: '7d'
    }
  )
}

// generate temporary token using crypto.randomBytes, hash it and send it to user using mailgen and when user clicks the verify button :token will come to the url as params, then compare it with emailVerificationToken stored in db, if the token matches, then redirect the user to password reset page
userSchema.methods.generateTemporaryTokens = async function(){
  const unhashedToken = crypto.randomBytes(16).toString('hex');
  const hashedToken = crypto.createHash('sha256')
                            .update(unhashedToken)
                            .digest('hex')
  const tokenExpiry = Date.now() + 20;

  return {unhashedToken, hashedToken, tokenExpiry};
}

export const User = mongoose.model("User", userSchema);
