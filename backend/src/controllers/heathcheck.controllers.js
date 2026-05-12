import {ApiResponse} from "../utils/ApiResponse.js"

async function healthCheck(req, res){
    return res.status(200)
              .json(new ApiResponse(
                200,
                {message: "Server running smoothly"},
                "from healthchecker",
              ))
}

export {healthCheck};