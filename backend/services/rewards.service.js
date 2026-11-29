import KidsProfile from "../models/kidsProfile.model.js"
import RewardProfile from "../models/rewardProfile.model.js"

export const BADGE_THRESHOLDS=[
    {badgeId:"newcomer",name:"Newcomer",starsRequired:0,icon:"🌟"},
    {badgeId:"story_lover",name:"Story Lover",starsRequired:10,icon:"📚"},
    {badgeId:"quiz_whiz",name:"Quiz Whiz",starsRequired:25,icon:"🧠"},
    {badgeId:"game_rookie",name:"Game Rookie",starsRequired:15,icon:"🎲"},
    {badgeId:"artist",name:"Artist",starsRequired:40,icon:"🎨"},
    {badgeId:"game_master",name:"Game Master",starsRequired:45,icon:"🎮"},
    {badgeId:"champion",name:"Champion",starsRequired:60,icon:"🏆"},
    {badgeId:"puzzle_pro",name:"Puzzle Pro",starsRequired:75,icon:"🧩"},
    {badgeId:"superstar",name:"Superstar",starsRequired:100,icon:"⭐"}
]

export const updateBadges=async (userId,totalStars)=>{
    try {
        let reward=await RewardProfile.findOne({userId})
        if(!reward){
            reward=await RewardProfile.create({userId,totalStars,currentBadge:"newcomer"})
        }

        reward.totalStars=totalStars

        for(const threshold of BADGE_THRESHOLDS){
            if(totalStars>=threshold.starsRequired){
                const alreadyEarned=reward.badgeHistory.find(b=>b.badgeId===threshold.badgeId)
                if(!alreadyEarned){
                    reward.badgeHistory.push({
                        badgeId:threshold.badgeId,
                        name:threshold.name,
                        starsRequired:threshold.starsRequired,
                        earnedAt:new Date()
                    })
                    reward.currentBadge=threshold.badgeId

                    let profile=await KidsProfile.findOne({userId})
                    if(profile){
                        const alreadyInProfile=profile.badges.find(b=>b.badgeId===threshold.badgeId)
                        if(!alreadyInProfile){
                            profile.badges.push({badgeId:threshold.badgeId,name:threshold.name,icon:threshold.icon})
                            await profile.save()
                        }
                    }
                }
            }
        }

        await reward.save()
    } catch (error) {
        // silent fail for badge updates
    }
}

// Adds stars to a child's KidsProfile and refreshes badges. Returns the new total.
export const awardStars=async (userId,starsEarned)=>{
    let profile=await KidsProfile.findOne({userId})
    if(!profile){
        profile=await KidsProfile.create({userId})
    }

    profile.stars+=starsEarned
    await profile.save()

    await updateBadges(userId,profile.stars)

    return profile.stars
}
