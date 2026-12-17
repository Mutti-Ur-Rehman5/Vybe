import React from 'react'
import { useNavigate } from 'react-router-dom'
import KidsButton from '../../../components/kids/KidsButton'
import KidsScreen from '../../../components/kids/KidsScreen'
import KidsPanel from '../../../components/kids/KidsPanel'

function GameResult({icon="🎉",title,score,total,starsEarned,totalStars,capped,results,reviews,onPlayAgain,onBack,backLabel="More Games",assignment,tint="purple"}){
  const navigate=useNavigate()
  const perfect=total>0&&score===total
  const message=perfect?"Perfect! You're a star! 🏆":score>=Math.ceil(total/2)?"Great job! 👏":"Keep practicing! 💪"

  return (
    <KidsScreen tint={tint}>
      <div className='text-center'>
        <span className='text-6xl inline-block mb-4 kids-star-pop'>{icon}</span>
        <h1 className='text-3xl font-bold text-purple-700 mb-2'>Game Over!</h1>
        <p className='text-gray-600 text-lg mb-6'>{title}</p>

        <KidsPanel level="raised" solid className='p-6 mb-6'>
          <p className='text-5xl font-bold text-purple-600'>{score}/{total}</p>
          <p className='text-gray-600 text-lg mt-2'>{message}</p>
        </KidsPanel>

        {Array.isArray(results)&&results.length>0&&(
          <div className='flex flex-wrap justify-center gap-2 mb-6'>
            {results.map((ok,i)=>(
              <span key={i} className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shadow-sm ring-1 ring-white ${ok?"bg-green-100":"bg-red-100"}`}>{ok?"✅":"❌"}</span>
            ))}
          </div>
        )}

        <KidsPanel className='p-4 mb-6 kids-pop'>
          <p className='text-amber-700 font-bold text-lg'>⭐ You earned {starsEarned} stars!</p>
          {typeof totalStars==="number"&&<p className='text-gray-600 text-base'>Total: {totalStars} stars</p>}
          {capped&&<p className='text-gray-500 text-base mt-1'>Daily star limit reached — keep playing for fun!</p>}
        </KidsPanel>

        {assignment&&(
          <KidsPanel className={`p-4 mb-6 ${assignment.completed?"bg-green-50":"bg-amber-50"}`}>
            {assignment.completed?(
              <>
                <p className='text-green-700 font-bold text-lg'>
                  {assignment.awardedNow===false?"Assignment already completed ✅":"Assignment complete! 🎯"}
                </p>
                {assignment.awardedNow&&<p className='text-green-700 text-base mt-1'>+{assignment.starReward} bonus stars</p>}
                {!assignment.awardedNow&&<p className='text-green-700 text-base mt-1'>You already earned the bonus for this one.</p>}
              </>
            ):(
              <>
                <p className='text-amber-700 font-bold text-lg'>Almost there!</p>
                <p className='text-amber-700 text-base mt-1'>
                  Score {score} of {assignment.targetScore} to finish this assignment. Try again!
                </p>
              </>
            )}
          </KidsPanel>
        )}

        {Array.isArray(reviews)&&reviews.filter(Boolean).length>0&&(
          <KidsPanel className='p-4 mb-6 text-left'>
            <p className='text-blue-600 font-bold text-base mb-2'>💡 Did you know?</p>
            <ul className='flex flex-col gap-2'>
              {reviews.filter(Boolean).map((r,i)=>(
                <li key={i} className='text-blue-700 text-base leading-relaxed'>• {r}</li>
              ))}
            </ul>
          </KidsPanel>
        )}

        <div className='flex flex-col gap-3'>
          {onPlayAgain&&<KidsButton onClick={onPlayAgain}>Play Again</KidsButton>}
          <KidsButton onClick={onBack||(()=>navigate("/kids/games"))} variant="glass">{backLabel}</KidsButton>
        </div>
      </div>
    </KidsScreen>
  )
}

export default GameResult
