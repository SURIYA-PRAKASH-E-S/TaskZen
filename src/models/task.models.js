import mongoose,{Schema} from "mongoose";
import { AvailableTaskStatus ,TaskStatusEnum} from "../utils/constants.js";


const taskSchema=new Schema({
         title:{  // Task title
            type:String,
            required:true,
            trim:true
         },
         description:String,  // Task details
         project:{  // Associated project
            type:Schema.Types.ObjectId,
            ref:"Project",
            required:true
         },
         assignedTo:{  // Assigned member
            type:Schema.Types.ObjectId,
            ref:"User",
         },
         assignedBy:{  // User who assigned the task
            type:Schema.Types.ObjectId,
            ref:"User",
         },
         status:{  // Current task status
            type:String,
            enum:AvailableTaskStatus,
            default:TaskStatusEnum.TODO
         },
         attachment:{  // A task can have multiple attachments.
            type:[{
                url:String,
                mimetype:String,
                size:Number
            }],
            default:[]
         }
},{timestamps:true})

export const Task=mongoose.model("Task",taskSchema)
