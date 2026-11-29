export const PASSWORD_MIN_LENGTH=8

// Shared password policy: used by signup, child signup, password reset and admin reset.
// Returns an error message, or null when the password is acceptable.
export const validatePassword=(password)=>{
    if(typeof password!=="string"||password.length===0){
        return "Password is required"
    }
    if(password.length<PASSWORD_MIN_LENGTH){
        return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`
    }
    if(!/[A-Za-z]/.test(password)){
        return "Password must contain at least one letter"
    }
    if(!/[0-9]/.test(password)){
        return "Password must contain at least one number"
    }
    return null
}

export const isValidEmail=(email)=>{
    if(typeof email!=="string") return false
    const value=email.trim()
    return value.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export const normalizeEmail=(email)=>{
    return typeof email==="string"?email.trim().toLowerCase():""
}

export const escapeRegex=(value)=>{
    return String(value).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")
}

export const MAX_KID_AGE = 16
export const MIN_KID_AGE = 6

export const getAgeFromDob = (dobValue) => {
    if (!dobValue) return null
    const dob = new Date(dobValue)
    if (Number.isNaN(dob.getTime())) return null
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age -= 1
    return age
}

export const validateKidAge = (dobValue) => {
    if (!dobValue) return "Date of birth is required"
    const age = getAgeFromDob(dobValue)
    if (age === null) return "Enter a valid date of birth"
    if (age > MAX_KID_AGE) return `Kid accounts are for ages up to ${MAX_KID_AGE}`
    if (age < MIN_KID_AGE) return `Kid accounts are for ages ${MIN_KID_AGE} to ${MAX_KID_AGE}`
    return null
}
