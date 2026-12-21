import mongoose,{Schema} from "mongoose";

const projectSchema=new Schema({
     name:{       //name of the project 
        type:String,          
        required:true,
        unique:true,
        trim:true
     },
     description:{  // Project details
        type:String,
     },
     createdBy:{  // User who created the project
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true
     }
},{timestamps:true})

export const Project=mongoose.model("Project",projectSchema);
