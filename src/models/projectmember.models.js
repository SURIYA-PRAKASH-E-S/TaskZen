import mongoose,{Schema} from "mongoose";
import { userRolesEnum,AvailableUserRole } from "../utils/constants.js";
const projectMemberSchema=new Schema ({
    user:{  // Member account
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true
    }, 
    project:{  // Associated project
        type:Schema.Types.ObjectId,
        ref:"Project",
        required:true
    },  
    role:{  // New users default to the member role.
        type:String,
        enum:AvailableUserRole,
        default:userRolesEnum.MEMBER
    }

},{timestamps:true})

export const ProjectMember=mongoose.model("ProjectMember",projectMemberSchema)
