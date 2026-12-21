import mongoose,{Schema} from "mongoose";

const projectNoteSchema=new Schema({
     project:{  // Associated project
        type:Schema.Types.ObjectId,
        ref:"Project",
        required:true,
     },
     createdBy:{  // Note author
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true
     },
     content:{  // Note text
        type:String,
        required:true,
     }
},{timestamps:true})

export const ProjectNote=mongoose.model("ProjectNote",projectNoteSchema);
