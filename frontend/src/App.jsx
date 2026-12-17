import React, { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import ForgotPassword from './pages/ForgotPassword'
import KidsSignup from './pages/KidsSignup'
import OtpEntryScreen from './pages/OtpEntryScreen'
import Home from './pages/Home'
import { useDispatch, useSelector } from 'react-redux'
import getCurrentUser from './hooks/getCurrentUser'
import getSuggestedUsers from './hooks/getSuggestedUsers'
import Profile from './pages/Profile'
import EditProfile from './pages/EditProfile'
import Upload from './pages/Upload'
import getAllPost from './hooks/getAllPost'
import Loops from './pages/Loops'
import getAllLoops from './hooks/getAllLoops'
import Story from './pages/Story'
import getAllStories from './hooks/getAllStories'
import Messages from './pages/Messages'
import MessageArea from './pages/MessageArea'
import {io} from "socket.io-client"
import { setOnlineUsers, setSocket } from './redux/socketSlice'
import getFollowingList from './hooks/getFollowingList'
import getPrevChatUsers from './hooks/getPrevChatUsers'
import Search from './pages/Search'
import getAllNotifications from './hooks/getAllNotifications'
import Notifications from './pages/Notifications'
import KidsHome from './pages/kids/KidsHome'
import KidsStoryReader from './pages/kids/KidsStoryReader'
import KidsQuiz from './pages/kids/KidsQuiz'
import KidsAssignments from './pages/kids/KidsAssignments'
import KidsAssignmentDetail from './pages/kids/KidsAssignmentDetail'
import KidsCanvas from './pages/kids/KidsCanvas'
import KidsRewards from './pages/kids/KidsRewards'
import KidsGames from './pages/kids/KidsGames'
import GuessTheAnimal from './pages/kids/KidsGames/GuessTheAnimal'
import TrueFalse from './pages/kids/KidsGames/TrueFalse'
import WordScramble from './pages/kids/KidsGames/WordScramble'
import QuickMath from './pages/kids/KidsGames/QuickMath'
import OddOneOut from './pages/kids/KidsGames/OddOneOut'
import PatternFinder from './pages/kids/KidsGames/PatternFinder'
import MemoryMatch from './pages/kids/KidsGames/MemoryMatch'
import KidsLeaderboard from './pages/kids/KidsLeaderboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminKidsContent from './pages/admin/AdminKidsContent'
import AdminFlaggedChat from './pages/admin/AdminFlaggedChat'
import AdminOtpAudit from './pages/admin/AdminOtpAudit'
import AdminUsers from './pages/admin/AdminUsers'
import AdminAdultContent from './pages/admin/AdminAdultContent'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import ParentLogin from './pages/parent/ParentLogin'
import ParentRegister from './pages/parent/ParentRegister'
import ParentForgotPassword from './pages/parent/ParentForgotPassword'
import ParentDashboard from './pages/parent/ParentDashboard'
import ParentChildren from './pages/parent/ParentChildren'
import ParentChildProgress from './pages/parent/ParentChildProgress'
import ParentSafety from './pages/parent/ParentSafety'
import ParentContent from './pages/parent/ParentContent'
import ParentAssignments from './pages/parent/ParentAssignments'
import { appendNotification } from './redux/userSlice'
import { getToken } from './auth'
<<<<<<< HEAD
// Shared API base URL. Kept here because every page already imports it from App.
// eslint-disable-next-line react-refresh/only-export-components
export const serverUrl = import.meta.env.VITE_SERVER_URL || "http://localhost:8000"
=======
export const serverUrl = import.meta.env.VITE_SERVER_URL || window.location.origin
>>>>>>> a614ec2ba9c27f5b70b3c34a024f59b48ba75f23
function App() {
   getCurrentUser()
   getSuggestedUsers()
   getAllPost()
   getAllLoops()
   getAllStories()
   getFollowingList()
   getPrevChatUsers()
   getAllNotifications()
  const {userData}=useSelector(state=>state.user)
   
    const {socket}=useSelector(state=>state.socket)
    const dispatch=useDispatch()
 useEffect(()=>{
  if(!userData){
    if(socket){
      socket.close()
      dispatch(setSocket(null))
    }
    return
  }

  // Identity is proven with the JWT in the handshake (never a client-supplied userId).
  // The auth callback is re-evaluated on every reconnect, so it always sends the latest token.
  const socketIo=io(`${serverUrl}`,{
    withCredentials:true,
    auth:(cb)=>cb({token:getToken()})
  })
  dispatch(setSocket(socketIo))

  socketIo.on('getOnlineUsers',(users)=>{
    dispatch(setOnlineUsers(users||[]))
  })

  socketIo.on('newNotification',(noti)=>{
    dispatch(appendNotification(noti))
  })

  return ()=>socketIo.close()
 },[userData,dispatch])

  return (
    <Routes>
      <Route path='/signup' element={!userData?<SignUp/>:<Navigate to={"/"}/>}/>
       <Route path='/signin' element={!userData?<SignIn/>:<Navigate to={"/"}/>}/>
        <Route path='/' element={!userData?<Navigate to={"/signin"}/>:userData.role==="ADMIN"?<Navigate to={"/admin"}/>:userData.role==="CHILD"?<Navigate to={"/kids"}/>:<Home/>}/>
       <Route path='/forgot-password' element={!userData?<ForgotPassword/>:<Navigate to={"/"}/>}/>
        <Route path='/kids-signup' element={!userData?<KidsSignup/>:(userData.role==="CHILD"?<Navigate to={"/kids"}/>:<Navigate to={"/"}/>)}/>
        <Route path='/kids/login' element={<Navigate to={"/signin"} replace/>}/>
        <Route path='/admin/login' element={<Navigate to={"/signin"} replace/>}/>
        {/* Parent Portal routes (separate from Adult/Kid/Admin sessions) */}
        <Route path='/parent/login' element={<ParentLogin/>}/>
        <Route path='/parent/register' element={<ParentRegister/>}/>
        <Route path='/parent/forgot-password' element={<ParentForgotPassword/>}/>
        <Route path='/parent' element={<ParentDashboard/>}/>
        <Route path='/parent/children' element={<ParentChildren/>}/>
        <Route path='/parent/children/:childId' element={<ParentChildProgress/>}/>
        <Route path='/parent/content' element={<ParentContent/>}/>
        <Route path='/parent/assignments' element={<ParentAssignments/>}/>
        <Route path='/parent/safety' element={<ParentSafety/>}/>
        <Route path='/otp-verify' element={userData?<OtpEntryScreen/>:<Navigate to={"/signin"}/>}/>
      <Route path='/profile/:userName' element={userData?<Profile/>:<Navigate to={"/signin"}/>}/>
      <Route path='/story/:userName' element={userData?<Story/>:<Navigate to={"/signin"}/>}/>
       <Route path='/upload' element={userData?<Upload/>:<Navigate to={"/signin"}/>}/>
        <Route path='/search' element={userData?<Search/>:<Navigate to={"/signin"}/>}/>
          <Route path='/editprofile' element={userData?<EditProfile/>:<Navigate to={"/signin"}/>}/>
            <Route path='/messages' element={userData?<Messages/>:<Navigate to={"/signin"}/>}/>
            <Route path='/messageArea' element={userData?<MessageArea/>:<Navigate to={"/signin"}/>}/>
             <Route path='/notifications' element={userData?<Notifications/>:<Navigate to={"/signin"}/>}/>
           <Route path='/loops' element={userData?<Loops/>:<Navigate to={"/signin"}/>}/>
           {/* Kids Mode Routes */}
           <Route path='/kids' element={userData?<KidsHome/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/stories' element={userData?<KidsStoryReader/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/quiz' element={userData?<KidsQuiz/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/assignments' element={userData?<KidsAssignments/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/assignments/:id' element={userData?<KidsAssignmentDetail/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games' element={userData?<KidsGames/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/animal' element={userData?<GuessTheAnimal/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/true-false' element={userData?<TrueFalse/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/word-scramble' element={userData?<WordScramble/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/quick-math' element={userData?<QuickMath/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/odd-one-out' element={userData?<OddOneOut/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/pattern-finder' element={userData?<PatternFinder/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/games/memory-match' element={userData?<MemoryMatch/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/canvas' element={userData?<KidsCanvas/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/rewards' element={userData?<KidsRewards/>:<Navigate to={"/signin"}/>}/>
           <Route path='/kids/leaderboard' element={userData?<KidsLeaderboard/>:<Navigate to={"/signin"}/>}/>
           {/* Admin Routes */}
           <Route path='/admin' element={userData?.role==="ADMIN"?<AdminDashboard/>:<Navigate to={"/"}/>}/>
           <Route path='/admin/content' element={userData?.role==="ADMIN"?<AdminKidsContent/>:<Navigate to={"/"}/>}/>
           <Route path='/admin/flagged-chat' element={userData?.role==="ADMIN"?<AdminFlaggedChat/>:<Navigate to={"/"}/>}/>
            <Route path='/admin/otp-audit' element={userData?.role==="ADMIN"?<AdminOtpAudit/>:<Navigate to={"/"}/>}/>
            <Route path='/admin/users' element={userData?.role==="ADMIN"?<AdminUsers/>:<Navigate to={"/"}/>}/>
            <Route path='/admin/adult-content' element={userData?.role==="ADMIN"?<AdminAdultContent/>:<Navigate to={"/"}/>}/>
            <Route path='/admin/analytics' element={userData?.role==="ADMIN"?<AdminAnalytics/>:<Navigate to={"/"}/>}/>
    </Routes>
  )
}

export default App
