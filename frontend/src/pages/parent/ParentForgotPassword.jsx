import React, { useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { IoArrowBack, IoEye, IoEyeOff, IoKey } from "react-icons/io5"
import SpatialBackground from "../../components/spatial/SpatialBackground"
import KidsPanel from "../../components/kids/KidsPanel"
import KidsInput from "../../components/kids/KidsInput"
import KidsButton from "../../components/kids/KidsButton"
import { serverUrl } from "../../App"

function ParentForgotPassword() {
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [resetToken, setResetToken] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const navigate = useNavigate()

  const requestCode = async (event) => {
    event?.preventDefault()
    setLoading(true)
    setError("")
    setNotice("")
    try {
      const result = await axios.post(`${serverUrl}/api/parent/auth/forgot-password`, { email }, { withCredentials: true })
      setNotice(result.data?.message || "If a parent account exists for that email, a reset code has been sent.")
      setStep(1)
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = async (event) => {
    event?.preventDefault()
    setLoading(true)
    setError("")
    try {
      const result = await axios.post(`${serverUrl}/api/parent/auth/verify-reset`, { email, otp }, { withCredentials: true })
      setResetToken(result.data.resetToken)
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired code.")
    } finally {
      setLoading(false)
    }
  }

  const finish = async (event) => {
    event?.preventDefault()
    setError("")
    if (password !== confirm) {
      setError("Passwords do not match.")
      return
    }
    setLoading(true)
    try {
      await axios.post(`${serverUrl}/api/parent/auth/reset-password`, { email, password, resetToken }, { withCredentials: true })
      navigate("/parent/login", { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset the password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='relative w-full min-h-screen overflow-x-hidden bg-gradient-to-b from-violet-50 via-sky-50 to-white flex items-center justify-center px-4 py-10'>
      <SpatialBackground/>
      <div className='relative z-10 w-full max-w-md'>
        <button
          type='button'
          onClick={() => navigate("/parent/login")}
          className='ks-focusable min-h-[44px] mb-3 inline-flex items-center gap-2 px-3 rounded-full text-sm font-semibold text-gray-600 hover:text-purple-700'
        >
          <IoArrowBack className='w-5 h-5'/> Back to parent sign in
        </button>

        <KidsPanel floating className='p-6 sm:p-8'>
          <div className='flex items-center gap-3 mb-5'>
            <span className='w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
              <IoKey className='w-6 h-6'/>
            </span>
            <div>
              <h1 className='text-2xl font-bold text-purple-700'>Reset password</h1>
              <p className='text-sm text-gray-500'>We will email a 6-digit code to your parent email.</p>
            </div>
          </div>

          {notice && step === 1 && (
            <p className='mb-3 rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700' role='status'>{notice}</p>
          )}

          {step === 0 && (
            <form onSubmit={requestCode} className='space-y-3'>
              <label htmlFor='reset-email' className='sr-only'>Parent email</label>
              <KidsInput
                id='reset-email'
                type='email'
                name='email'
                autoComplete='email'
                placeholder='Parent email'
                aria-label='Parent email'
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className='w-full'
              />
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full'>Send reset code</KidsButton>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={verifyCode} className='space-y-3'>
              <p className='text-sm text-gray-600'>Enter the 6-digit code sent to <b>{email}</b>.</p>
              <label htmlFor='reset-code' className='sr-only'>Reset code</label>
              <KidsInput
                id='reset-code'
                inputMode='numeric'
                maxLength={6}
                autoComplete='one-time-code'
                placeholder='6-digit code'
                aria-label='Reset code'
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                className='w-full text-center tracking-[0.5em] text-lg'
              />
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full' disabled={otp.length !== 6}>Verify code</KidsButton>
              <div className='flex items-center justify-between text-sm'>
                <button type='button' onClick={() => { setStep(0); setOtp(""); setError("") }} className='ks-focusable min-h-[44px] px-2 rounded-full font-semibold text-gray-600 hover:text-purple-700'>Change email</button>
                <button type='button' onClick={requestCode} className='ks-focusable min-h-[44px] px-2 rounded-full font-semibold text-purple-700 hover:underline' disabled={loading}>Resend code</button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={finish} className='space-y-3'>
              <div className='relative'>
                <label htmlFor='reset-password' className='sr-only'>New password</label>
                <KidsInput
                  id='reset-password'
                  type={showPassword ? "text" : "password"}
                  name='password'
                  autoComplete='new-password'
                  placeholder='New password (8+ chars, letter and number)'
                  aria-label='New password'
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className='w-full pr-12'
                />
                <button
                  type='button'
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className='ks-focusable absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center text-gray-500'
                >
                  {showPassword ? <IoEyeOff className='w-5 h-5'/> : <IoEye className='w-5 h-5'/>}
                </button>
              </div>
              <label htmlFor='reset-confirm' className='sr-only'>Confirm new password</label>
              <KidsInput
                id='reset-confirm'
                type='password'
                name='confirmPassword'
                autoComplete='new-password'
                placeholder='Confirm new password'
                aria-label='Confirm new password'
                required
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className='w-full'
              />
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full'>Set new password</KidsButton>
            </form>
          )}
        </KidsPanel>
      </div>
    </div>
  )
}

export default ParentForgotPassword
