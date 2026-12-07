import React, { useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { useDispatch } from "react-redux"
import { IoArrowBack, IoCheckmarkCircle, IoEye, IoEyeOff, IoMail, IoPeople } from "react-icons/io5"
import SpatialBackground from "../../components/spatial/SpatialBackground"
import KidsPanel from "../../components/kids/KidsPanel"
import KidsInput from "../../components/kids/KidsInput"
import KidsButton from "../../components/kids/KidsButton"
import { serverUrl } from "../../App"
import { setParentToken } from "../../parentAuth"
import { setParentData } from "../../redux/parentSlice"

const STEPS = ["Email", "Verify", "Password"]

function StepDots({ step }) {
  return (
    <ol className='flex items-center gap-2 mb-5' aria-label='Setup progress'>
      {STEPS.map((label, index) => {
        const state = index < step ? "done" : index === step ? "current" : "todo"
        return (
          <li key={label} className='flex items-center gap-2 flex-1'>
            <span
              aria-current={state === "current" ? "step" : undefined}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${state === "done" ? "bg-green-500 text-white" : state === "current" ? "bg-purple-600 text-white" : "bg-white/70 text-gray-500 border border-gray-200"}`}
            >
              {state === "done" ? <IoCheckmarkCircle className='w-4 h-4'/> : index + 1}
            </span>
            <span className={`text-xs font-semibold ${state === "todo" ? "text-gray-400" : "text-gray-700"}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ParentRegister() {
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [setupToken, setSetupToken] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const requestCode = async (event) => {
    event?.preventDefault()
    setLoading(true)
    setError("")
    setNotice("")
    try {
      const result = await axios.post(`${serverUrl}/api/parent/auth/register`, { email }, { withCredentials: true })
      setNotice(result.data?.message || "If this email is linked to a child account, a verification code has been sent.")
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
      const result = await axios.post(`${serverUrl}/api/parent/auth/verify-setup`, { email, otp }, { withCredentials: true })
      setSetupToken(result.data.setupToken)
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
      const result = await axios.post(
        `${serverUrl}/api/parent/auth/complete-setup`,
        { setupToken, password, name },
        { withCredentials: true }
      )
      setParentToken(result.data.token)
      dispatch(setParentData(result.data))
      navigate("/parent", { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || "Could not create the account.")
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
          <div className='flex items-center gap-3 mb-4'>
            <span className='w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
              <IoPeople className='w-6 h-6'/>
            </span>
            <div>
              <h1 className='text-2xl font-bold text-purple-700'>Set up parent account</h1>
              <p className='text-sm text-gray-500'>Use the parent email you entered when creating your child&apos;s account.</p>
            </div>
          </div>

          <StepDots step={step}/>

          {notice && step === 1 && (
            <p className='mb-3 rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700' role='status'>{notice}</p>
          )}

          {step === 0 && (
            <form onSubmit={requestCode} className='space-y-3'>
              <div className='relative'>
                <IoMail className='absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400' aria-hidden='true'/>
                <label htmlFor='setup-email' className='sr-only'>Parent email</label>
                <KidsInput
                  id='setup-email'
                  type='email'
                  name='email'
                  autoComplete='email'
                  placeholder='Parent email'
                  aria-label='Parent email'
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className='w-full pl-11'
                />
              </div>
              <p className='text-xs text-gray-500'>
                We will only send a code if this email is already linked to a child account. For privacy, the response is the same either way.
              </p>
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full'>Send verification code</KidsButton>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={verifyCode} className='space-y-3'>
              <p className='text-sm text-gray-600'>Enter the 6-digit code sent to <b>{email}</b>.</p>
              <label htmlFor='setup-code' className='sr-only'>Verification code</label>
              <KidsInput
                id='setup-code'
                inputMode='numeric'
                pattern='[0-9]*'
                maxLength={6}
                autoComplete='one-time-code'
                placeholder='6-digit code'
                aria-label='Verification code'
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                className='w-full text-center tracking-[0.5em] text-lg'
              />
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full' disabled={otp.length !== 6}>Verify email</KidsButton>
              <div className='flex items-center justify-between text-sm'>
                <button type='button' onClick={() => { setStep(0); setOtp(""); setError("") }} className='ks-focusable min-h-[44px] px-2 rounded-full font-semibold text-gray-600 hover:text-purple-700'>Change email</button>
                <button type='button' onClick={requestCode} className='ks-focusable min-h-[44px] px-2 rounded-full font-semibold text-purple-700 hover:underline' disabled={loading}>Resend code</button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={finish} className='space-y-3'>
              <p className='text-sm text-gray-600'>Email verified. Choose a password for your parent account.</p>
              <label htmlFor='setup-name' className='sr-only'>Your name</label>
              <KidsInput
                id='setup-name'
                type='text'
                name='name'
                autoComplete='name'
                placeholder='Your name (optional)'
                aria-label='Your name'
                value={name}
                onChange={(event) => setName(event.target.value)}
                className='w-full'
              />
              <div className='relative'>
                <label htmlFor='setup-password' className='sr-only'>Password</label>
                <KidsInput
                  id='setup-password'
                  type={showPassword ? "text" : "password"}
                  name='password'
                  autoComplete='new-password'
                  placeholder='Password (8+ chars, letter and number)'
                  aria-label='Password'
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
              <label htmlFor='setup-confirm' className='sr-only'>Confirm password</label>
              <KidsInput
                id='setup-confirm'
                type='password'
                name='confirmPassword'
                autoComplete='new-password'
                placeholder='Confirm password'
                aria-label='Confirm password'
                required
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className='w-full'
              />
              {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}
              <KidsButton type='submit' loading={loading} className='w-full'>Create parent account</KidsButton>
            </form>
          )}

          <p className='mt-5 text-sm text-gray-600'>
            Already set up?{" "}
            <button type='button' onClick={() => navigate("/parent/login")} className='ks-focusable min-h-[44px] px-1 rounded-full font-semibold text-purple-700 hover:underline'>Sign in</button>
          </p>
        </KidsPanel>
      </div>
    </div>
  )
}

export default ParentRegister
