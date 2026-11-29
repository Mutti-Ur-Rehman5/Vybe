import "dotenv/config"
import http from "http"
import express from "express"
import jwt from "jsonwebtoken"
import { Server } from "socket.io"
import User from "./models/user.model.js"
import Conversation from "./models/conversation.model.js"
import { getClientOrigins } from "./config/env.js"

const app=express()
const server=http.createServer(app)

const allowedOrigins=getClientOrigins()

const io=new Server(server,{
    cors:{
        origin:allowedOrigins,
        methods:["GET","POST"],
        credentials:true
    }
})

// userId -> Set of socket ids (one user can have several tabs/devices open)
const onlineUsers=new Map()

const parseToken=(socket)=>{
    const authToken=socket.handshake.auth && socket.handshake.auth.token
    if(typeof authToken==="string" && authToken.trim()) return authToken.trim()

    const header=socket.handshake.headers.authorization
    if(header && header.startsWith("Bearer ")) return header.slice(7).trim()

    const rawCookie=socket.handshake.headers.cookie||""
    const cookie=rawCookie.split(";").map((part)=>part.trim()).find((part)=>part.startsWith("token="))
    return cookie?decodeURIComponent(cookie.slice("token=".length)):null
}

// Handshake authentication: identity always comes from a verified JWT, never from client-supplied ids.
io.use(async (socket,next)=>{
    try {
        const token=parseToken(socket)
        if(!token) return next(new Error("Unauthorized"))

        let payload
        try {
            payload=jwt.verify(token,process.env.JWT_SECRET)
        } catch {
            return next(new Error("Unauthorized"))
        }

        const user=await User.findById(payload.userId).select("role isActive tokenVersion")
        if(!user || user.isActive===false) return next(new Error("Unauthorized"))
        if(Number(payload.tv||0)!==Number(user.tokenVersion||0)) return next(new Error("Unauthorized"))

        socket.userId=String(user._id)
        socket.userRole=user.role
        return next()
    } catch (error) {
        return next(new Error("Unauthorized"))
    }
})

// Presence is scoped: a user only learns about people they follow or already have a conversation with.
const buildVisibility=async (userId,role)=>{
    if(role!=="ADULT") return new Set()
    try {
        const [user,conversations]=await Promise.all([
            User.findById(userId).select("following"),
            Conversation.find({participants:userId}).select("participants")
        ])
        const visible=new Set()
        ;(user?.following||[]).forEach((id)=>visible.add(String(id)))
        conversations.forEach((conversation)=>{
            conversation.participants.forEach((id)=>visible.add(String(id)))
        })
        visible.delete(String(userId))
        return visible
    } catch {
        return new Set()
    }
}

const emitPresenceTo=(socket)=>{
    if(socket.userRole!=="ADULT" || !socket.visibility) return
    const visibleOnline=[...onlineUsers.keys()].filter((id)=>socket.visibility.has(id))
    socket.emit("getOnlineUsers",visibleOnline)
}

const broadcastPresence=()=>{
    for(const socket of io.of("/").sockets.values()){
        emitPresenceTo(socket)
    }
}

io.on("connection",async (socket)=>{
    // Private room for direct events (messages, notifications) and a role room for scoped broadcasts.
    socket.join(`user:${socket.userId}`)
    socket.join(`role:${socket.userRole}`)

    const wasOffline=!onlineUsers.has(socket.userId)
    if(wasOffline) onlineUsers.set(socket.userId,new Set())
    onlineUsers.get(socket.userId).add(socket.id)

    socket.visibility=await buildVisibility(socket.userId,socket.userRole)
    emitPresenceTo(socket)
    if(wasOffline) broadcastPresence()

    socket.on("disconnect",()=>{
        const sockets=onlineUsers.get(socket.userId)
        if(sockets){
            sockets.delete(socket.id)
            if(sockets.size===0) onlineUsers.delete(socket.userId)
        }
        broadcastPresence()
    })
})

// Send an event to every open tab/device of one user.
export const emitToUser=(userId,event,payload)=>{
    if(!userId) return
    io.to(`user:${String(userId)}`).emit(event,payload)
}

// Send an event to every connected socket of a given role (used for live feed updates).
export const emitToRole=(role,event,payload)=>{
    if(!role) return
    io.to(`role:${role}`).emit(event,payload)
}

export {app,io, server}
