// Environment validation and shared URL helpers.
// Secrets are never printed: only the names of missing variables are reported.
export const isProduction=()=>process.env.NODE_ENV==="production"

const ALWAYS_REQUIRED=["MONGODB_URL","JWT_SECRET"]
const PRODUCTION_REQUIRED=["CLIENT_URL","SERVER_PUBLIC_URL","APPROVAL_TOKEN_SECRET"]

export const validateEnv=()=>{
    const missing=[]

    for(const name of ALWAYS_REQUIRED){
        if(!process.env[name]||!String(process.env[name]).trim()) missing.push(name)
    }

    if(isProduction()){
        for(const name of PRODUCTION_REQUIRED){
            if(!process.env[name]||!String(process.env[name]).trim()) missing.push(name)
        }
    }

    if(missing.length===0){
        if(process.env.JWT_SECRET && String(process.env.JWT_SECRET).length<32){
            console.warn("[env] JWT_SECRET is shorter than 32 characters; use a long random value in production.")
        }
        return true
    }

    const message=`[env] Missing required environment variable(s): ${[...new Set(missing)].join(", ")}`

    if(isProduction()){
        // Fail fast: a misconfigured production instance must not start half-working.
        console.error(message)
        process.exit(1)
    }

    console.warn(`${message} (development will continue, but affected features will not work)`)
    return false
}

export const getClientOrigins=()=>{
    const raw=process.env.CLIENT_URL||"http://localhost:5173"
    return raw.split(",").map((origin)=>origin.trim().replace(/\/$/,"")).filter(Boolean)
}

// Public URL of THIS backend, used for links inside e-mails (parental approve/deny).
export const getServerPublicUrl=()=>{
    const configured=process.env.SERVER_PUBLIC_URL
    if(configured&&configured.trim()) return configured.trim().replace(/\/$/,"")
    return `http://localhost:${process.env.PORT||8000}`
}

// First allowed frontend origin. Used when only one URL makes sense (e.g. e-mail CTA pages).
export const getPrimaryClientUrl=()=>getClientOrigins()[0]
