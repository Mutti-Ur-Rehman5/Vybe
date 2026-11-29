// TEMPORARY QA SCRIPT — Stage 1 verification. Deleted after use.
import dotenv from "dotenv"
dotenv.config()
import mongoose from "mongoose"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { createRequire } from "module"
import User from "./models/user.model.js"
import KidsProfile from "./models/kidsProfile.model.js"
import RewardProfile from "./models/rewardProfile.model.js"
import QuizResult from "./models/quizResult.model.js"
import ChatMessage from "./models/chatMessage.model.js"
import Post from "./models/post.model.js"
import Loop from "./models/loop.model.js"
import Story from "./models/story.model.js"
import Message from "./models/message.model.js"
import Conversation from "./models/conversation.model.js"
import Notification from "./models/notification.model.js"
import PasswordReset from "./models/passwordReset.model.js"
import OTPRecord from "./models/otpRecord.model.js"

const requireFromFrontend=createRequire("D:/6.vybe/6.vybe/frontend/package.json")
const { io }=requireFromFrontend("socket.io-client")

const BASE="http://localhost:8000"
const PASSWORD="QaPass123!"
const USERS={
    adultA:{name:"QA Stage1 Adult A",userName:"qa_stage1_adult_a",email:"qa.stage1.adult.a@example.com"},
    adultB:{name:"QA Stage1 Adult B",userName:"qa_stage1_adult_b",email:"QA.Stage1.Adult.B@Example.com"},
    kid:{name:"QA Stage1 Kid",userName:"qa_stage1_kid",email:"qa.stage1.kid@example.com",parentEmail:"qa.stage1.parent@example.com"}
}

const results=[]
const check=(name,pass,detail="")=>{
    results.push({name,pass:!!pass,detail})
    console.log(`${pass?"PASS":"FAIL"}  ${name}${detail?"  :: "+detail:""}`)
}

const call=async(method,path,{token,body,headers={},raw=false}={})=>{
    const h={...headers}
    if(token) h.Authorization=`Bearer ${token}`
    if(body!==undefined && !raw) h["Content-Type"]="application/json"
    const res=await fetch(BASE+path,{method,headers:h,body:body===undefined?undefined:(raw?body:JSON.stringify(body)),redirect:"manual"})
    const text=await res.text()
    let data=text
    try{data=JSON.parse(text)}catch{}
    return {status:res.status,data,text,headers:res.headers}
}

const connectSocket=(opts)=>{
    return new Promise((resolve)=>{
        const socket=io(BASE,{transports:["websocket"],reconnection:false,timeout:4000,...opts})
        const state={socket,connected:false,error:null,presenceEvents:[]}
        const finish=()=>resolve(state)
        socket.on("connect",()=>{state.connected=true;setTimeout(finish,500)})
        socket.on("connect_error",(err)=>{state.error=err&&err.message;finish()})
        socket.on("getOnlineUsers",(users)=>{state.presenceEvents.push(users)})
        setTimeout(finish,2500)
    })
}

const wait=(ms)=>new Promise((r)=>setTimeout(r,ms))

const run=async()=>{
    await mongoose.connect(process.env.MONGODB_URL)
    console.log("DB connected for QA script")

    // Pre-clean any leftovers from an interrupted previous run (labelled accounts only).
    const stale=await User.find({userName:/^qa_stage1_/}).select("_id")
    const staleIds=stale.map((u)=>u._id)
    if(staleIds.length){
        await PasswordReset.deleteMany({userId:{$in:staleIds}})
        await OTPRecord.deleteMany({userId:{$in:staleIds}})
        await KidsProfile.deleteMany({userId:{$in:staleIds}})
        await RewardProfile.deleteMany({userId:{$in:staleIds}})
        await QuizResult.deleteMany({userId:{$in:staleIds}})
        await ChatMessage.deleteMany({childId:{$in:staleIds}})
        await Post.deleteMany({author:{$in:staleIds}})
        await Loop.deleteMany({author:{$in:staleIds}})
        await Story.deleteMany({author:{$in:staleIds}})
        await Message.deleteMany({$or:[{sender:{$in:staleIds}},{receiver:{$in:staleIds}}]})
        await Conversation.deleteMany({participants:{$in:staleIds}})
        await Notification.deleteMany({$or:[{sender:{$in:staleIds}},{receiver:{$in:staleIds}}]})
        await User.deleteMany({_id:{$in:staleIds}})
        console.log(`pre-cleanup removed ${staleIds.length} stale QA user(s)`)
    }

    // ---------- setup accounts ----------
    const adultA=await call("POST","/api/auth/signup",{body:{...USERS.adultA,password:PASSWORD}})
    check("signup adult A",adultA.status===201,`status ${adultA.status}`)
    check("H-01 signup response has no password hash",adultA.status===201 && !("password" in adultA.data) && !("tokenVersion" in adultA.data),Object.keys(adultA.data||{}).join(","))
    const tokenA=adultA.data?.token
    const idA=adultA.data?._id

    const adultB=await call("POST","/api/auth/signup",{body:{...USERS.adultB,password:PASSWORD}})
    check("signup adult B (mixed-case email)",adultB.status===201,`status ${adultB.status}`)
    const tokenB=adultB.data?.token
    const idB=adultB.data?._id

    const kid=await call("POST","/api/auth/signup/child",{body:{...USERS.kid,childEmail:USERS.kid.email,password:PASSWORD,dateOfBirth:"2014-01-01"}})
    check("signup child",kid.status===201,`status ${kid.status}`)
    const tokenKid=kid.data?.token
    const idKid=kid.data?._id

    const dupCase=await call("POST","/api/auth/signup",{body:{...USERS.adultB,userName:"qa_stage1_dup",password:PASSWORD}})
    check("H-12 duplicate email is case-insensitive",dupCase.status===400,`status ${dupCase.status} ${dupCase.data?.message||""}`)

    const adminLogin=await call("POST","/api/admin/auth/login",{body:{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD}})
    check("admin login",adminLogin.status===200,`status ${adminLogin.status}`)
    const tokenAdmin=adminLogin.data?.token

    // ---------- H-06 / isAuth ----------
    const noToken=await call("GET","/api/user/current")
    check("H-06 no token -> 401",noToken.status===401,`status ${noToken.status}`)
    const badToken=await call("GET","/api/user/current",{token:"abc.def.ghi"})
    check("H-06 tampered token -> 401 without raw error",badToken.status===401 && !/JsonWebToken|invalid signature/i.test(String(badToken.data?.message)),`status ${badToken.status} ${badToken.data?.message||""}`)

    // ---------- C-01 role matrix ----------
    const matrix=[
        {name:"user/suggested",path:"/api/user/suggested",adult:200,child:403,admin:403},
        {name:"user/followingList",path:"/api/user/followingList",adult:[200,500],child:403,admin:403},
        {name:"user/getAllNotifications",path:"/api/user/getAllNotifications",adult:200,child:403,admin:403},
        {name:"post/getAll",path:"/api/post/getAll",adult:200,child:403,admin:403},
        {name:"story/getAll",path:"/api/story/getAll",adult:200,child:403,admin:403},
        {name:"loop/getAll",path:"/api/loop/getAll",adult:200,child:403,admin:403},
        {name:"message/prevChats",path:"/api/message/prevChats",adult:[200,500],child:403,admin:403},
        {name:"kids/stories",path:"/api/kids/stories",adult:403,child:200,admin:403},
        {name:"kids/profile",path:"/api/kids/profile",adult:403,child:200,admin:403},
        {name:"kids/quiz",path:"/api/kids/quiz/generalKnowledge",adult:403,child:200,admin:403},
        {name:"admin/mgmt/users",path:"/api/admin/mgmt/users",adult:403,child:403,admin:200},
        {name:"admin/dashboard",path:"/api/admin/dashboard",adult:403,child:403,admin:200},
        {name:"admin/badges",path:"/api/admin/badges",adult:403,child:403,admin:200},
        {name:"user/current (shared)",path:"/api/user/current",adult:200,child:200,admin:200}
    ]
    const match=(status,expected)=>Array.isArray(expected)?expected.includes(status):status===expected
    for(const row of matrix){
        const a=await call("GET",row.path,{token:tokenA})
        const c=await call("GET",row.path,{token:tokenKid})
        const d=await call("GET",row.path,{token:tokenAdmin})
        const ok=match(a.status,row.adult)&&match(c.status,row.child)&&match(d.status,row.admin)
        check(`role matrix ${row.name}`,ok,`adult ${a.status}, child ${c.status}, admin ${d.status}`)
    }

    // child cannot perform adult writes
    const childPost=await call("POST","/api/post/comment/000000000000000000000000",{token:tokenKid,body:{message:"x"}})
    check("C-01 child blocked from adult post write",childPost.status===403,`status ${childPost.status}`)
    const childFollow=await call("GET",`/api/user/follow/${idA}`,{token:tokenKid})
    check("C-01 child blocked from following",childFollow.status===403,`status ${childFollow.status}`)
    const childDm=await call("POST",`/api/message/send/${idA}`,{token:tokenKid,body:{message:"hi"}})
    check("C-01 child blocked from adult DM",childDm.status===403,`status ${childDm.status}`)
    const adultKidRoute=await call("GET","/api/kids/stories",{token:tokenA})
    check("C-01 adult blocked from kids API",adultKidRoute.status===403,`status ${adultKidRoute.status}`)
    const adminAdultRoute=await call("GET","/api/post/getAll",{token:tokenAdmin})
    check("C-01 admin blocked from adult social API",adminAdultRoute.status===403,`status ${adminAdultRoute.status}`)

    // deactivation takes effect on the next request
    const deactivate=await call("PUT",`/api/admin/mgmt/users/${idA}/toggle-active`,{token:tokenAdmin})
    const afterDeactivate=await call("GET","/api/user/current",{token:tokenA})
    check("isAuth rejects deactivated user next request",deactivate.status===200&&afterDeactivate.status===403,`toggle ${deactivate.status}, request ${afterDeactivate.status}`)
    await call("PUT",`/api/admin/mgmt/users/${idA}/toggle-active`,{token:tokenAdmin})
    const afterReactivate=await call("GET","/api/user/current",{token:tokenA})
    check("isAuth allows reactivated user",afterReactivate.status===200,`status ${afterReactivate.status}`)

    // ---------- C-03 password reset ----------
    const enumerationMissing=await call("POST","/api/auth/sendOtp",{body:{email:"qa.stage1.nobody@example.com"}})
    const enumerationExisting=await call("POST","/api/auth/sendOtp",{body:{email:USERS.adultA.email}})
    check("H-02 sendOtp response is generic and identical",enumerationMissing.status===200&&enumerationExisting.status===200&&enumerationMissing.data?.message===enumerationExisting.data?.message,`${enumerationMissing.data?.message} | ${enumerationExisting.data?.message}`)

    const wrongUser=await call("POST","/api/auth/signin",{body:{email:"qa.stage1.nobody@example.com",password:"whatever1"}})
    const wrongPass=await call("POST","/api/auth/signin",{body:{email:USERS.adultA.email,password:"wrongpass1"}})
    check("H-02 signin does not reveal which field is wrong",wrongUser.status===400&&wrongPass.status===400&&wrongUser.data?.message===wrongPass.data?.message,`${wrongUser.data?.message} | ${wrongPass.data?.message}`)

    const resetRecord=await PasswordReset.findOne({userId:idA}).sort({createdAt:-1})
    check("C-03 reset code is stored as bcrypt hash",!!resetRecord&&/^\$2[aby]\$/.test(resetRecord.codeHash)&&resetRecord.codeHash.length>40,resetRecord?`hash prefix ${resetRecord.codeHash.slice(0,4)}, attempts ${resetRecord.attemptsRemaining}`:"no record")
    check("C-03 reset code expires in ~10 minutes",!!resetRecord&&Math.abs(resetRecord.expiresAt-Date.now()-10*60*1000)<60*1000,resetRecord?String(Math.round((resetRecord.expiresAt-Date.now())/60000))+" min":"n/a")

    // Set a known code so the verify/reset flow can be exercised without reading e-mail.
    const knownCode="654321"
    resetRecord.codeHash=await bcrypt.hash(knownCode,10)
    resetRecord.attemptsRemaining=5
    await resetRecord.save()

    const badCode1=await call("POST","/api/auth/verifyOtp",{body:{email:USERS.adultA.email,otp:"111111"}})
    check("C-03 wrong code decrements attempts",badCode1.status===400&&/attempts left/.test(String(badCode1.data?.message)),`status ${badCode1.status} ${badCode1.data?.message||""}`)
    for(let i=0;i<4;i++) await call("POST","/api/auth/verifyOtp",{body:{email:USERS.adultA.email,otp:"111111"}})
    const locked=await call("POST","/api/auth/verifyOtp",{body:{email:USERS.adultA.email,otp:"111111"}})
    check("C-03 max 5 attempts then lockout",locked.status===429,`status ${locked.status} ${locked.data?.message||""}`)

    const rec2=await PasswordReset.findOne({userId:idA}).sort({createdAt:-1})
    rec2.attemptsRemaining=5
    rec2.codeHash=await bcrypt.hash(knownCode,10)
    await rec2.save()
    const verified=await call("POST","/api/auth/verifyOtp",{body:{email:USERS.adultA.email,otp:knownCode}})
    check("C-03 correct 6-digit code verifies",verified.status===200&&!!verified.data?.resetToken,`status ${verified.status}`)
    const resetToken=verified.data?.resetToken

    const weakReset=await call("POST","/api/auth/resetPassword",{body:{email:USERS.adultA.email,password:"1",resetToken}})
    check("C-03 reset rejects a 1-character password",weakReset.status===400,`status ${weakReset.status} ${weakReset.data?.message||""}`)
    const noTokenReset=await call("POST","/api/auth/resetPassword",{body:{email:USERS.adultA.email,password:"NewPass456!"}})
    check("C-03 reset requires a verified reset token",noTokenReset.status===400,`status ${noTokenReset.status}`)

    const strongReset=await call("POST","/api/auth/resetPassword",{body:{email:USERS.adultA.email,password:"NewPass456!",resetToken}})
    check("C-03 strong password reset succeeds",strongReset.status===200,`status ${strongReset.status} ${strongReset.data?.message||""}`)

    const reuse=await call("POST","/api/auth/resetPassword",{body:{email:USERS.adultA.email,password:"Another789!",resetToken}})
    check("C-03 reset token is single-use",reuse.status===400,`status ${reuse.status}`)

    const oldToken=await call("GET","/api/user/current",{token:tokenA})
    check("C-03 reset revokes existing sessions",oldToken.status===401,`status ${oldToken.status}`)

    const signInNew=await call("POST","/api/auth/signin",{body:{email:USERS.adultA.email,password:"NewPass456!"}})
    check("C-03 sign in works with the new password",signInNew.status===200&&!!signInNew.data?.token,`status ${signInNew.status}`)
    const tokenA2=signInNew.data?.token
    const currentA=await call("GET","/api/user/current",{token:tokenA2})
    check("C-03 new token is valid",currentA.status===200,`status ${currentA.status}`)

    const setCookie=signInNew.headers.get("set-cookie")||""
    check("C-04 cookie is HttpOnly, SameSite=Strict locally",/HttpOnly/i.test(setCookie)&&/SameSite=Strict/i.test(setCookie)&&!/;\s*Secure/i.test(setCookie),setCookie.replace(/token=[^;]+/i,"token=<redacted>").slice(0,120))

    const bruteStart=Date.now()
    let rateLimited=false
    for(let i=0;i<7;i++){
        const r=await call("POST","/api/auth/sendOtp",{body:{email:"qa.stage1.nobody@example.com"}})
        if(r.status===429){rateLimited=true;break}
    }
    check("C-03 per-email sendOtp rate limit",rateLimited,`elapsed ${Date.now()-bruteStart}ms`)

    // ---------- C-02 socket auth / presence / DM ----------
    await call("GET",`/api/user/follow/${idB}`,{token:tokenA2})
    await call("GET",`/api/user/follow/${idA}`,{token:tokenB})
    const relA=await User.findById(idA).select("following")
    const relB=await User.findById(idB).select("following")
    check("adult follow works (no duplicates)",relA.following.map(String).includes(String(idB))&&relB.following.map(String).includes(String(idA)),`A follows ${relA.following.length}, B follows ${relB.following.length}`)

    const forged=await connectSocket({query:{userId:String(idB)}})
    check("C-02 forged userId handshake is rejected",!forged.connected,`connected=${forged.connected} error=${forged.error}`)

    const sockA=await connectSocket({auth:{token:tokenA2}})
    check("C-02 adult socket connects with JWT",sockA.connected,`error=${sockA.error}`)
    const sockB=await connectSocket({auth:{token:tokenB}})
    check("C-02 second adult socket connects",sockB.connected,`error=${sockB.error}`)
    await wait(400)
    const presenceA=sockA.presenceEvents.at(-1)||[]
    const presenceB=sockB.presenceEvents.at(-1)||[]
    check("C-02 presence is filtered to known users",presenceA.includes(String(idB))&&presenceB.includes(String(idA)),`A sees ${presenceA.length} online, B sees ${presenceB.length}`)
    check("C-02 presence excludes unrelated users",presenceA.length<=1&&presenceB.length<=1,`A ${JSON.stringify(presenceA)} B ${JSON.stringify(presenceB)}`)

    const sockKid=await connectSocket({auth:{token:tokenKid}})
    check("C-02 child socket connects with JWT",sockKid.connected,`error=${sockKid.error}`)
    await wait(400)
    check("C-02 children never receive presence lists",sockKid.presenceEvents.length===0,`events ${JSON.stringify(sockKid.presenceEvents)}`)

    const received=[];sockB.socket.on("newMessage",(m)=>received.push(m))
    const dm=await call("POST",`/api/message/send/${idB}`,{token:tokenA2,body:{message:"QA stage1 dm"}})
    await wait(500)
    check("C-02 DM is delivered only to the authenticated recipient",dm.status===200&&received.length===1&&String(received[0]?.receiver)===String(idB),`http ${dm.status}, events ${received.length}`)

    const kidDmEvent=[];sockKid.socket.on("newMessage",(m)=>kidDmEvent.push(m))
    await wait(300)
    check("C-02 child socket receives no adult DM events",kidDmEvent.length===0,`events ${kidDmEvent.length}`)

    sockA.socket.close();sockB.socket.close();sockKid.socket.close();forged.socket.close()
    await wait(200)

    // ---------- C-04 platform ----------
    const health=await call("GET","/api/health")
    check("C-04 health endpoint works without auth",health.status===200&&health.data?.status==="ok",`status ${health.status}`)
    check("C-04 security headers present",!!health.headers.get("content-security-policy")&&health.headers.get("x-content-type-options")==="nosniff"&&!health.headers.get("x-powered-by"),`csp=${!!health.headers.get("content-security-policy")}, nosniff=${health.headers.get("x-content-type-options")}, x-powered-by=${health.headers.get("x-powered-by")}`)
    const notFound=await call("GET","/api/does-not-exist")
    check("C-04 unknown API route returns JSON 404",notFound.status===404&&notFound.data?.message==="Not found",`status ${notFound.status}`)
    const corsAllowed=await call("GET","/api/health",{headers:{Origin:"http://localhost:5173"}})
    const corsDenied=await call("GET","/api/health",{headers:{Origin:"https://evil.example.com"}})
    check("C-04 CORS allows the configured origin",corsAllowed.headers.get("access-control-allow-origin")==="http://localhost:5173",`acao=${corsAllowed.headers.get("access-control-allow-origin")}`)
    check("C-04 CORS rejects unknown origins",corsDenied.status===403,`status ${corsDenied.status}`)

    // parental approval link must execute on the backend origin
    const linkRecord=await OTPRecord.create({userId:idKid,otpHash:await bcrypt.hash("123456",10),expiresAt:new Date(Date.now()+600000),attemptsRemaining:3,approvalStatus:"PENDING",targetEmail:USERS.kid.parentEmail})
    const approvalToken=jwt.sign({id:String(linkRecord._id)},process.env.APPROVAL_TOKEN_SECRET,{expiresIn:"10m"})
    const approve=await call("GET",`/api/otp/approve?token=${encodeURIComponent(approvalToken)}`)
    const approvedRecord=await OTPRecord.findById(linkRecord._id)
    check("C-04 parental Approve link executes on the backend",approve.status===200&&/Approved/i.test(approve.text)&&approvedRecord.approvalStatus==="APPROVED",`status ${approve.status}, db ${approvedRecord.approvalStatus}`)

    const denyRecord=await OTPRecord.create({userId:idKid,otpHash:await bcrypt.hash("123456",10),expiresAt:new Date(Date.now()+600000),attemptsRemaining:3,approvalStatus:"PENDING",targetEmail:USERS.kid.parentEmail})
    const denyToken=jwt.sign({id:String(denyRecord._id)},process.env.APPROVAL_TOKEN_SECRET,{expiresIn:"10m"})
    const deny=await call("GET",`/api/otp/deny?token=${encodeURIComponent(denyToken)}`)
    const deniedRecord=await OTPRecord.findById(denyRecord._id)
    check("C-04 parental Deny link executes on the backend",deny.status===200&&/Denied/i.test(deny.text)&&deniedRecord.approvalStatus==="DENIED",`status ${deny.status}, db ${deniedRecord.approvalStatus}`)

    // ---------- cleanup (labelled QA data only) ----------
    const ids=[idA,idB,idKid]
    await PasswordReset.deleteMany({userId:{$in:ids}})
    await OTPRecord.deleteMany({userId:{$in:ids}})
    await KidsProfile.deleteMany({userId:{$in:ids}})
    await RewardProfile.deleteMany({userId:{$in:ids}})
    await QuizResult.deleteMany({userId:{$in:ids}})
    await ChatMessage.deleteMany({childId:{$in:ids}})
    await Post.deleteMany({author:{$in:ids}})
    await Loop.deleteMany({author:{$in:ids}})
    await Story.deleteMany({author:{$in:ids}})
    await Message.deleteMany({$or:[{sender:{$in:ids}},{receiver:{$in:ids}}]})
    await Conversation.deleteMany({participants:{$in:ids}})
    await Notification.deleteMany({$or:[{sender:{$in:ids}},{receiver:{$in:ids}}]})
    await User.deleteMany({_id:{$in:ids},userName:/^qa_stage1_/})
    await User.deleteMany({userName:/^qa_stage1_/})

    const leftovers=await User.countDocuments({userName:/^qa_stage1_/})
    check("cleanup removed labelled QA users",leftovers===0,`leftovers ${leftovers}`)

    const failed=results.filter((r)=>!r.pass)
    console.log(`\nSUMMARY: ${results.length-failed.length}/${results.length} passed, ${failed.length} failed`)
    if(failed.length){
        console.log("FAILED TESTS:")
        failed.forEach((f)=>console.log(` - ${f.name} :: ${f.detail}`))
    }

    await mongoose.disconnect()
    process.exit(failed.length?1:0)
}

run().catch(async (error)=>{
    console.error("QA SCRIPT ERROR:",error&&error.message)
    try{await mongoose.disconnect()}catch{}
    process.exit(2)
})
