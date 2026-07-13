import mongoose from "mongoose";

const fileOperationSchema = new mongoose.Schema(
{
    server:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Server",
        required:true,
        index:true,
    },

    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },

    operation:{
        type:String,
        enum:[
            "upload",
            "download",
            "delete",
            "rename",
            "move",
            "copy",
            "mkdir",
            "zip",
            "unzip",
            "chmod",
            "edit"
        ],
        required:true,
    },

    path:{
        type:String,
        required:true,
    },

    target:{
        type:String,
        default:"",
    },

    success:{
        type:Boolean,
        default:true,
    },

    message:{
        type:String,
        default:"",
    }

},
{
    timestamps:true,
    versionKey:false,
});

fileOperationSchema.index({
    server:1,
    createdAt:-1,
});

export default mongoose.model(
    "FileOperation",
    fileOperationSchema
);