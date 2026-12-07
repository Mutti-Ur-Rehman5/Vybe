import React, { useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { useDispatch } from "react-redux"
import { IoArrowBack, IoEye, IoEyeOff, IoPeople } from "react-icons/io5"
import SpatialBackground from "../../components/spatial/SpatialBackground"
import KidsPanel from "../../components/kids/KidsPanel"
import KidsInput from "../../components/kids/KidsInput"
import KidsButton from "../../components/kids/KidsButton"
import { serverUrl } from "../../App"
import { setParentToken } from "../../parentAuth"
import { setParentData } from "../../redux/parentSlice"

function ParentLogin() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError("")
    try {
      const result = await axios.post(
        `${serverUrl}/api/parent/auth/login`,
        { email, password },
        { withCredentials: true }
      )
      setParentToken(result.data.token)
      dispatch(setParentData(result.data))
      navigate("/parent", { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || "Could not sign in. Please try again.")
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
          onClick={() => navigate("/signin")}
          className='ks-focusable min-h-[44px] mb-3 inline-flex items-center gap-2 px-3 rounded-full text-sm font-semibold text-gray-600 hover:text-purple-700'
        >
          <IoArrowBack className='w-5 h-5'/> Back to sign in
        </button>

        <KidsPanel floating className='p-6 sm:p-8'>
          <div className='flex items-center gap-3 mb-5'>
            <span className='w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
              <IoPeople className='w-6 h-6'/>
            </span>
            <div>
              <h1 className='text-2xl font-bold text-purple-700'>Parent Portal</h1>
              <p className='text-sm text-gray-500'>Sign in with the parent email linked to your child.</p>
            </div>
          </div>

          <form onSubmit={submit} className='space-y-3'>
            <div>
              <label htmlFor='parent-email' className='sr-only'>Parent email</label>
              <KidsInput
                id='parent-email'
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
            </div>
            <div className='relative'>
              <label htmlFor='parent-password' className='sr-only'>Password</label>
              <KidsInput
                id='parent-password'
                type={showPassword ? "text" : "password"}
                name='password'
                autoComplete='current-password'
                placeholder='Password'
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

            {error && <p className='text-sm font-medium text-red-600' role='alert'>{error}</p>}

            <KidsButton type='submit' loading={loading} className='w-full' size='md'>
              Sign in
            </KidsButton>
          </form>

          <div className='mt-5 space-y-2 text-sm'>
            <button
              type='button'
              onClick={() => navigate("/parent/forgot-password")}
              className='ks-focusable min-h-[44px] px-2 rounded-full text-purple-700 font-semibold hover:underline'
            >
              Forgot password?
            </button>
            <p className='text-gray-600'>
              First time here?{" "}
              <button
                type='button'
                onClick={() => navigate("/parent/register")}
                className='ks-focusable min-h-[44px] px-1 rounded-full text-pink-600 font-semibold hover:underline'
              >
                Set up parent account
              </button>
            </p>
          </div>
        </KidsPanel>

        <p className='mt-4 text-center text-xs text-gray-500'>
          Parents only. Kids and adults keep using the main sign in.
        </p>
      </div>
    </div>
  )
}

export default ParentLogin
