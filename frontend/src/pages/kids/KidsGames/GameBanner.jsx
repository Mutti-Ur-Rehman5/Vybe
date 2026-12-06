import React from 'react'
import KidsImage from '../../../components/kids/KidsImage'
import { KIDS_IMAGES } from '../../../components/kids/kidsImages'

const ALT = {
  animal: "Paw prints and leaves for the animal guessing game.",
  "true-false": "Green check and red cross cards for the true or false game.",
  "word-scramble": "Letter tiles for the word scramble game.",
  "quick-math": "A friendly maths card for the quick maths game.",
  "odd-one-out": "Colourful shapes for the odd one out game.",
  "pattern-finder": "A row of dots for the pattern finder game.",
  "memory-match": "Two playing cards with a heart for the memory match game."
}

function GameBanner({game}) {
  return (
    <KidsImage
      src={KIDS_IMAGES.gameBanners[game] || KIDS_IMAGES.tiles.games}
      alt={ALT[game] || "A colourful mini game illustration."}
      width={400}
      height={160}
      className='w-full h-auto rounded-3xl mb-4 ks-raised'
    />
  )
}

export default GameBanner
