import mongoose,{Schema} from "mongoose";  
import bcrypt from "bcrypt";  // Hash passwords with bcrypt.
import crypto from "crypto";  //for generating without data token i.e. random string
import jwt from "jsonwebtoken";  //for generate access token,refresh token 

const userSchema=new Schema({
      avatar:{
        type:{
            url:String,
            localPath:String,
        },
        default:{
            url:`https://placehold.co/200x200`,
            localPath:"",
        }
      }, //user pic 
      username:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        index:true  //search query fast 
      },
      email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        index:true
      },
      fullname:{
        type:String,
        trim:true
      },
      password:{
        type:String,
        minlength:8,
        required:[true,"Password is required"],
      },
      isEmailVerified:{
        type:Boolean,
        default:false,
      },
      refreshToken:{
        type:String
      },
      forgotPasswordToken:{
        type:String
      },
      forgotPasswordExpiry:{
        type:Date
      },
      emailVerificationToken:{
        type:String
      },
      emailVerificationExpiry:{
        type:Date
      }      
    },{
    timestamps:true,
      }, );

// Use a regular function so Mongoose can bind the document to this.
//start this hook before saving to database
userSchema.pre("save",async function(next){
  if(!this.isModified("password")) return ;  // Skip unchanged passwords.
  this.password=await bcrypt.hash(this.password,10);
})


// Check the submitted password.
userSchema.methods.isPasswordCorrect=async function (password){  
  return await bcrypt.compare(password,this.password);  // Compare the password with its stored hash.
}; 

//generating the access token
userSchema.methods.generateAccessToken=function(){
  return jwt.sign({
    _id:this._id,  //document id i.e. payload 
  },
  process.env.ACCESS_TOKEN_SECRET,
  {expiresIn:process.env.ACCESS_TOKEN_EXPIRY
      // algorithm: "HS512" expilicity mention the algorithm if wanted .. 
  }
)
};
//payload, secret,options  => header+payload+signature i.e. xxxx.yyyy.zzzz
  

//generating the refresh token
userSchema.methods.generateRefreshToken=function(){
  return jwt.sign({
    _id:this._id,
    email:this.email,
    username:this.username   //extra info for payload 
  },
  process.env.REFRESH_TOKEN_SECRET,
  {expiresIn:process.env.REFRESH_TOKEN_EXPIRY}
)
};


// Generate a temporary token.
userSchema.methods.generateTemporaryToken=function(){
  const unHashedToken=crypto.randomBytes(20).toString("hex")
  const hashedToken=crypto
        .createHash("sha256")  //which algo i want to use 
        .update(unHashedToken)    //unhashed to hashed
        .digest("hex")           
  const tokenExpiry=Date.now()+(20*60*1000)   //expiry date 
  return {unHashedToken,hashedToken,tokenExpiry}
};  // Send the original token to the user and store only its hash and expiry.

export const User=mongoose.model("User",userSchema)
