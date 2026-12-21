import mongoose,{Schema} from "mongoose";

const subTaskSchema=new Schema({
    title:{  // Subtask title
        type:String,
        required:true,
        trim:true
    }, 
    task:{  // Parent task
        type:Schema.Types.ObjectId,
        ref:"Task",
        required:true
    },
    isCompleted:{  // Subtasks use a completion flag instead of a status list.
        type:Boolean,
        default:false,
    },
    createdBy:{  // Subtask author
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true,
    }
},{timestamps:true});  
 
 export const Subtask=mongoose.model("Subtask",subTaskSchema);
