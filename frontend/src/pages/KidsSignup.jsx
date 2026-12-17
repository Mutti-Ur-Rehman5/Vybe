
import React, { useState } from 'react'
import logo from "../assets/logo2.png"
import logo1 from "../assets/logo.png"
import { IoIosEye, IoIosEyeOff } from "react-icons/io";
import axios from "axios"
import { serverUrl } from '../App';
import { ClipLoader } from "react-spinners";
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { setToken } from '../auth';
import SpatialBackground from '../components/spatial/SpatialBackground';

const MAX_KID_AGE = 16;
const MIN_KID_AGE = 6;

const getAgeFromDob = (dobValue) => {
  if (!dobValue) return null;
  const dob = new Date(dobValue);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age;
};

function KidsSignup() {
  const [inputClicked, setInputClicked] = useState({
    name: false,
    userName: false,
    childEmail: false,
    parentEmail: false,
    password: false,
    dateOfBirth: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [userName, setUserName] = useState("");
  const [childEmail, setChildEmail] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [err, setErr] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const kidAge = getAgeFromDob(dateOfBirth);

  const dobError = !dateOfBirth
    ? ""
    : kidAge === null
      ? "Enter a valid date of birth"
      : kidAge > MAX_KID_AGE
        ? `Kid accounts are for ages up to ${MAX_KID_AGE}`
        : kidAge < MIN_KID_AGE
          ? `Kid accounts are for ages ${MIN_KID_AGE} to ${MAX_KID_AGE}`
          : "";

  const dobMin = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - MAX_KID_AGE);
    return d.toISOString().slice(0, 10);
  })();

  const dobMax = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - MIN_KID_AGE);
    return d.toISOString().slice(0, 10);
  })();

  const handleSignUp = async () => {
    setErr("");

    if (dobError) {
      setErr(dobError);
      return;
    }

    const age = getAgeFromDob(dateOfBirth);

    if (age === null || age > MAX_KID_AGE || age < MIN_KID_AGE) {
      setErr(
        age > MAX_KID_AGE
          ? `Kid accounts are for ages up to ${MAX_KID_AGE}`
          : `Kid accounts are for ages ${MIN_KID_AGE} to ${MAX_KID_AGE}`
      );
      return;
    }

    setLoading(true);

    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/signup/child`,
        { name, userName, childEmail, parentEmail, password, dateOfBirth },
        { withCredentials: true }
      );

      dispatch(setUserData(result.data));
      setToken(result.data.token);
      navigate("/kids");
      setLoading(false);

    } catch (error) {
      setErr(error.response?.data?.message);
      setLoading(false);
    }
  };

  return (
    <div className='kids-spatial-root relative w-full min-h-screen bg-black flex justify-center items-center overflow-x-hidden'>

      <SpatialBackground />

      <div className='relative z-10 w-[90%] lg:max-w-[60%] h-[700px] ks-glass ks-glass-strong ks-floating rounded-3xl flex overflow-hidden'>

        {/* LEFT SIDE */}
        <div className='w-full lg:w-[50%] flex flex-col items-center p-6 gap-5 justify-center'>

          <div className='flex gap-2 items-center text-2xl font-bold text-violet-700 mt-4'>
            <img src={logo} alt="Kids Sign Up" className='w-14' />
            <span>Kids Sign Up</span>
          </div>

          {/* CD TEST CHANGE */}
          <p className='text-gray-500 text-base text-center -mt-2'>
            Create an account for your child — CD TEST #17
          </p>

          {/* INPUTS */}
          {[
            { id: "name", label: "Child's Name", value: name, set: setName },
            { id: "userName", label: "Choose a Username", value: userName, set: setUserName }
          ].map((field) => (
            <div
              key={field.id}
              className='relative w-[90%] h-12 rounded-2xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300'
              onClick={() => setInputClicked({ ...inputClicked, [field.id]: true })}
            >
              <label
                htmlFor={field.id}
                className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none ${
                  inputClicked[field.id] || field.value
                    ? "-top-3 text-violet-600 font-semibold"
                    : "top-3"
                }`}
              >
                {field.label}
              </label>

              <input
                id={field.id}
                type="text"
                aria-label={field.label}
                className='w-full h-full px-3 bg-transparent text-gray-700 outline-none'
                value={field.value}
                onChange={(e) => field.set(e.target.value)}
              />
            </div>
          ))}

          {/* CHILD EMAIL */}
          <div
            className='relative w-[90%] h-12 rounded-2xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300'
            onClick={() => setInputClicked({ ...inputClicked, childEmail: true })}
          >
            <label
              htmlFor="childEmail"
              className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none ${
                inputClicked.childEmail || childEmail
                  ? "-top-3 text-violet-600 font-semibold"
                  : "top-3"
              }`}
            >
              Child's Email (for login)
            </label>

            <input
              id="childEmail"
              type="email"
              name="childEmail"
              autoComplete="off"
              aria-label="Child's Email"
              className='w-full h-full px-3 bg-transparent text-gray-700 outline-none'
              value={childEmail}
              onChange={(e) => setChildEmail(e.target.value)}
            />
          </div>

          {/* PARENT EMAIL */}
          <div className='w-[90%]'>
            <div
              className='relative h-12 rounded-2xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300'
              onClick={() => setInputClicked({ ...inputClicked, parentEmail: true })}
            >
              <label
                htmlFor="parentEmail"
                className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none ${
                  inputClicked.parentEmail || parentEmail
                    ? "-top-3 text-violet-600 font-semibold"
                    : "top-3"
                }`}
              >
                Parent/Guardian Email
              </label>

              <input
                id="parentEmail"
                type="email"
                name="parentEmail"
                autoComplete="off"
                aria-label="Parent or Guardian Email"
                className='w-full h-full px-3 bg-transparent text-gray-700 outline-none rounded-2xl'
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
              />
            </div>

            <p className='min-h-[20px] mt-1 px-3 text-xs leading-5 text-gray-500'>
              Your parent can log in with this email to manage your learning
            </p>
          </div>

          {/* DATE OF BIRTH */}
          <div className='w-[90%]'>
            <div
              className='relative h-12 rounded-2xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300'
              onClick={() => setInputClicked({ ...inputClicked, dateOfBirth: true })}
            >
              <label
                htmlFor="dateOfBirth"
                className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none ${
                  inputClicked.dateOfBirth || dateOfBirth
                    ? "-top-3 text-violet-600 font-semibold"
                    : "top-3"
                }`}
              >
                Date of Birth
              </label>

              <input
                id="dateOfBirth"
                type="date"
                min={dobMin}
                max={dobMax}
                aria-label="Date of Birth"
                className='w-full h-full px-3 bg-transparent text-gray-700 outline-none rounded-2xl'
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>

            <p className={`min-h-[20px] mt-1 px-3 text-xs leading-5 ${dobError ? 'text-red-500' : 'text-gray-500'}`}>
              {dobError || `Ages ${MIN_KID_AGE}–${MAX_KID_AGE} only`}
            </p>
          </div>

          {/* PASSWORD */}
          <div
            className='relative w-[90%] h-12 rounded-2xl border border-gray-300 bg-white hover:shadow-md transition-all duration-300 mt-2'
            onClick={() => setInputClicked({ ...inputClicked, password: true })}
          >
            <label
              htmlFor="password"
              className={`absolute left-3 px-1 bg-white text-gray-400 text-sm transition-all duration-300 pointer-events-none ${
                inputClicked.password || password
                  ? "-top-3 text-violet-600 font-semibold"
                  : "top-3"
              }`}
            >
              Create Password
            </label>

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              aria-label="Create Password"
              className='w-full h-full pl-3 pr-11 bg-transparent text-gray-700 outline-none rounded-2xl'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {!showPassword ? (
              <IoIosEye
                className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer'
                aria-label="Show password"
                onClick={() => setShowPassword(true)}
              />
            ) : (
              <IoIosEyeOff
                className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 cursor-pointer'
                aria-label="Hide password"
                onClick={() => setShowPassword(false)}
              />
            )}
          </div>

          {err && (
            <p className='text-red-500 text-base font-medium'>
              {err}
            </p>
          )}

          {/* BUTTON */}
          <button
            className='ks-btn ks-focusable w-[60%] h-12 rounded-full bg-gradient-to-r from-violet-600 to-rose-500 text-white font-bold disabled:opacity-50'
            onClick={handleSignUp}
            disabled={loading || !!dobError}
          >
            {loading ? (
              <ClipLoader size={25} color='white' />
            ) : (
              "Create Kids Account"
            )}
          </button>

          <p className='text-gray-700'>
            Already have an account?
            <span
              className='text-violet-600 cursor-pointer ml-1 hover:underline'
              onClick={() => navigate("/signin")}
            >
              Sign In
            </span>
          </p>

          <p className='text-gray-700'>
            Want to sign up as an adult?
            <span
              className='text-violet-600 cursor-pointer ml-1 hover:underline'
              onClick={() => navigate("/signup")}
            >
              Adult Sign Up
            </span>
          </p>

        </div>

        {/* RIGHT SIDE */}
        <div className='hidden lg:flex w-[50%] flex-col justify-center items-center text-white bg-gradient-to-br from-violet-600 to-rose-500 p-6 rounded-l-3xl shadow-lg'>

          <img src={logo1} alt="Flocksy Kids" className='w-40' />

          <p className='mt-4 text-lg font-bold text-center'>
            Welcome to Kids Mode!
          </p>

          <p className='mt-2 text-base text-center opacity-90'>
            Read stories, take quizzesss, play games, and earn badges!
          </p>

        </div>

      </div>
    </div>
  );
}

export default KidsSignup;
