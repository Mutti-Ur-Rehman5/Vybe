import axios from 'axios'
import React, { useState } from 'react'
import { ClipLoader } from 'react-spinners'
import { serverUrl } from '../App'
import logo from "../assets/logo2.png"
import logo1 from "../assets/logo.png"
import { useNavigate } from 'react-router-dom'

function ForgotPassword() {
  const [step,setStep]=useState(1)
  const [inputClicked,setInputClicked]=useState({
    email:false,
    otp:false,
    newPassword:false,
    confirmNewPassword:false
  })
  const [email,setEmail]=useState("")
  const [otp,setOtp]=useState("")
  const [err,setErr]=useState("")
  const [info,setInfo]=useState("")
  const [newPassword,setNewPassword]=useState("")
  const [confirmNewPassword,setConfirmNewPassword]=useState("")
  const [loading,setLoading]=useState(false)
  const [resendLoading,setResendLoading]=useState(false)
  const [resetToken,setResetToken]=useState("")
  const [maskedEmail,setMaskedEmail]=useState("")
  const [cooldown,setCooldown]=useState(0)

  const navigate=useNavigate()

  React.useEffect(()=>{
    if(cooldown<=0) return undefined
    const timer=setInterval(()=>setCooldown((s)=>s-1),1000)
    return ()=>clearInterval(timer)
  },[cooldown])

  const sendOtpRequest=async ({resend=false}={})=>{
    resend ? setResendLoading(true) : setLoading(true)
    setErr("")
    if(!resend) setInfo("")
    try {
      const result=await axios.post(`${serverUrl}/api/auth/sendOtp`,{email},{withCredentials:true})
      setMaskedEmail(result.data?.maskedEmail || email)
      setInfo(`OTP sent to ${result.data?.maskedEmail || "your email"}. Please check inbox and spam/junk.`)
      setCooldown(45)
      if(!resend) setStep(2)
    } catch (error) {
      const retryAfter=error.response?.data?.retryAfter
      if(error.response?.status===429 && retryAfter){
        setErr(`Too many requests. Please try again in ${retryAfter} seconds.`)
      } else {
        setErr(error.response?.data?.message || "Could not send OTP. Please try again.")
      }
    } finally {
      resend ? setResendLoading(false) : setLoading(false)
    }
  }

  const handleStep1=async ()=>{ await sendOtpRequest({resend:false}) }

  const handleResendOtp=async ()=>{
    if(cooldown>0 || resendLoading) return
    await sendOtpRequest({resend:true})
  }

  const handleStep2=async ()=>{
    setLoading(true)
    setErr("")
    try{
      const result=await axios.post(`${serverUrl}/api/auth/verifyOtp`,{email,otp},{withCredentials:true})
      setResetToken(result.data?.resetToken||"")
      setInfo("Code verified. Set your new password.")
      setStep(3)
    } catch(error){
      setErr(error.response?.data?.message || "Could not verify the code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleStep3=async ()=>{
    if(newPassword !== confirmNewPassword){
      return setErr("Passwords do not match")
    }
    setErr("")
    setLoading(true)
    try{
      await axios.post(`${serverUrl}/api/auth/resetPassword`,{email,password:newPassword,resetToken},{withCredentials:true})
      alert("Password reset successful!")
      setStep(1)
      setEmail(""); setOtp(""); setNewPassword(""); setConfirmNewPassword(""); setResetToken(""); setMaskedEmail(""); setInfo(""); setCooldown(0)
    } catch(error){
      setErr(error.response?.data?.message || "Could not reset password. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const renderInput = (label, value, setValue, fieldName) => (
    <div className='relative w-[90%] h-12 rounded-xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300'
         onClick={()=>setInputClicked({...inputClicked,[fieldName]:true})}>
      <label htmlFor={fieldName} className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none
        ${inputClicked[fieldName] || value ? "-top-3 text-purple-500 font-semibold" : "top-3"}`}>
        {label}
      </label>
      <input
        id={fieldName}
        type={fieldName.toLowerCase().includes("password")?"password":"text"}
        className='w-full h-full px-3 bg-transparent text-gray-700 outline-none rounded-xl'
        value={value}
        onChange={e=>setValue(e.target.value)}
      />
    </div>
  )

  return (
    <div className='w-full h-screen bg-gradient-to-tr from-pink-400 via-orange-300 to-yellow-300 flex justify-center items-center'>
      <div className='w-[90%] lg:max-w-[60%] h-[600px] bg-white rounded-3xl flex overflow-hidden shadow-2xl'>

        {/* LEFT SIDE */}
        <div className='w-full lg:w-[50%] flex flex-col items-center p-6 gap-5 justify-center'>

          <div className='flex gap-2 items-center text-2xl font-bold text-purple-700 mt-4 animate-bounce'>
            <img src={logo} alt="" className='w-14'/>
            <span>{step<3 ? "Forgot Password" : "Reset Password"}</span>
          </div>

          {step===1 && renderInput("Enter Email", email, setEmail, "email")}
          {step===2 && <>
            <p className='text-sm text-gray-600 text-center px-4'>Enter the 6-digit code sent to <span className='font-semibold text-purple-700'>{maskedEmail || email}</span></p>
            {renderInput("Enter OTP", otp, setOtp, "otp")}
          </>}
          {step===3 && <>
            {renderInput("Enter New Password", newPassword, setNewPassword, "newPassword")}
            {renderInput("Confirm New Password", confirmNewPassword, setConfirmNewPassword, "confirmNewPassword")}
          </>}

          {info && <p className='text-green-600 text-sm font-medium text-center px-4'>{info}</p>}
          {err && <p className='text-red-500 text-sm font-medium text-center px-4'>{err}</p>}

          <button className='w-[60%] h-12 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold hover:scale-105 transition-all duration-300 shadow-lg disabled:opacity-60'
            disabled={loading}
            onClick={step===1 ? handleStep1 : step===2 ? handleStep2 : handleStep3}>
            {loading ? <ClipLoader size={25} color='white'/> : step===1 ? "Send OTP" : step===2 ? "Verify OTP" : "Reset Password"}
          </button>

          {step===2 && (
            <button
              type='button'
              className='text-sm text-purple-600 font-medium hover:underline disabled:text-gray-400 disabled:no-underline'
              disabled={cooldown>0 || resendLoading}
              onClick={handleResendOtp}
            >
              {resendLoading ? "Sending..." : cooldown>0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
            </button>
          )}

          <p className='text-gray-700'>
            Remember your password?
            <span className='text-purple-600 cursor-pointer ml-1 hover:underline' onClick={()=>navigate("/signin")}>
              Sign In
            </span>
          </p>

        </div>

        {/* RIGHT SIDE */}
        <div className='hidden lg:flex w-[50%] flex-col justify-center items-center text-white bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-500 p-6 rounded-l-3xl shadow-lg'>
          <img src={logo1} alt="" className='w-40 animate-pulse'/>
          <p className='mt-4 text-lg font-bold'>We'll help you get back in</p>
        </div>

      </div>
    </div>
  )
}

export default ForgotPassword
