import {body, param} from 'express-validator'

const userRegistrationValidator = ()=>{
    return[
      body("email")
      .trim()
      .toLowerCase()
      .notEmpty().withMessage("Email is required")
      .isEmail().withMessage("Invalid email"),
      body("fullName").trim().notEmpty().withMessage("fullName is required"),
      body("username").trim().notEmpty().withMessage("username is required").toLowerCase(),
      body("password").notEmpty().withMessage("Password is required").trim().isLength({min: 5})
    ]
}

const userLoginValidator = ()=>{
  return [
    body("email").notEmpty().withMessage("email is required").toLowerCase().isEmail().withMessage("Invalid Email"),
    body("password").notEmpty().withMessage("password is required").isLength({min: 8}).withMessage("password cannot be less than 8 characters long.")
  ]
}

export {userRegistrationValidator, 
        userLoginValidator};