// Small in-memory fixed-window rate limiter.
// Used for unauthenticated endpoints where the existing user-based limiter does not apply
// (sign-in, sign-up, password reset, parental OTP). It is per-process, which is enough for a
// single-instance deployment; move to a shared store if the API is ever scaled horizontally.
const buckets=new Map()

const CLEANUP_INTERVAL=5*60*1000
const cleanup=setInterval(()=>{
    const now=Date.now()
    for(const [key,entry] of buckets){
        if(now-entry.windowStart>entry.windowMs){
            buckets.delete(key)
        }
    }
},CLEANUP_INTERVAL)
if(typeof cleanup.unref==="function") cleanup.unref()

export const clientIp=(req)=>{
    return req.ip||req.socket?.remoteAddress||"unknown"
}

export const normalizeKeyPart=(value)=>{
    return typeof value==="string"?value.trim().toLowerCase():""
}

const rateLimit=({windowMs=15*60*1000,max=20,bucket="default",keyGenerator=clientIp,message="Too many requests. Please try again later."})=>{
    return (req,res,next)=>{
        const now=Date.now()
        let identifier
        try {
            identifier=keyGenerator(req)
        } catch {
            identifier="unknown"
        }
        const key=`${bucket}:${identifier}`
        if(!identifier) return next()

        let entry=buckets.get(key)
        if(!entry||now-entry.windowStart>entry.windowMs){
            entry={count:1,windowStart:now,windowMs}
            buckets.set(key,entry)
            return next()
        }

        entry.count++

        if(entry.count>max){
            const retryAfter=Math.max(1,Math.ceil((entry.windowStart+entry.windowMs-now)/1000))
            res.set("Retry-After",String(retryAfter))
            return res.status(429).json({message,retryAfter})
        }

        return next()
    }
}

export default rateLimit
