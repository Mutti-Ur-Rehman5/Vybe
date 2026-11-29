import uploadOnCloudinary from "../config/cloudinary.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { emitToUser } from "../socket.js";

export const sendMessage=async (req,res)=>{
    try {
        const senderId=req.userId
        const receiverId=req.params.receiverId
        const {message}=req.body

        const receiver=await User.findById(receiverId).select("role")
        if(!receiver || receiver.role!=="ADULT"){
            return res.status(400).json({message:"you can only message adult users"})
        }

        let image;
        if(req.file){
            image=await uploadOnCloudinary(req.file.path)
        }

        const newMessage=await Message.create({
            sender:senderId,
            receiver:receiverId,
            message,
            image
        })

        let conversation=await Conversation.findOne({
            participants:{$all:[senderId,receiverId]}
        })
        if(!conversation){
            conversation=await Conversation.create({
                participants:[senderId,receiverId],
                messages:[newMessage._id]
            })
        }else{
conversation.messages.push(newMessage._id)
await conversation.save()
        }

emitToUser(receiverId,"newMessage",newMessage)

return res.status(200).json(newMessage)
    } catch (error) {
        return res.status(500).json({message:`send Message error ${error}`})
    }
}

export const getAllMessages=async (req,res)=>{
    try {
         const senderId=req.userId
        const receiverId=req.params.receiverId
        const conversation=await Conversation.findOne({
            participants:{$all:[senderId,receiverId]}
        }).populate("messages")

        return res.status(200).json(conversation?.messages)

    } catch (error) {
           return res.status(500).json({message:`get Message error ${error}`})
    }
}

export const getPrevUserChats=async (req,res)=>{
    try {
        const currentUserId=req.userId
        const conversations=await Conversation.find({
            participants:currentUserId
        }).populate("participants",{match:{role:"ADULT"}},"name userName profileImage").sort({updatedAt:-1})

        const userMap={}    //562983u9:user
        conversations.forEach(conv => {
            conv.participants.forEach(user => {
               if(user && user._id!=currentUserId) {
                 userMap[user._id]=user
               }
            });
        });

        const previousUsers=Object.values(userMap)
        return res.status(200).json(previousUsers)

    } catch (error) {
          return res.status(500).json({message:`prev user error ${error}`})
    }
}