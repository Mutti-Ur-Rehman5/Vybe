import axios from 'axios'
import React, { useEffect } from 'react'
import { serverUrl } from '../App'
import { useDispatch, useSelector } from 'react-redux'
import { setFollowing } from '../redux/userSlice'

function getFollowingList() {
    const dispatch=useDispatch()
    const {userData}=useSelector(state=>state.user)
    const {storyData}=useSelector(state=>state.story)
  useEffect(()=>{
if(userData?.role!=="ADULT") return
const fetchUser=async ()=>{
    try {
        const result=await axios.get(`${serverUrl}/api/user/followingList`,{withCredentials:true})
         dispatch(setFollowing(result.data))
    } catch (error) {
        console.log(error)
    }
}
fetchUser()
  },[userData,storyData])
}

export default getFollowingList
