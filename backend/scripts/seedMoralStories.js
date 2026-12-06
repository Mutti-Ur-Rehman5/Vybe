import mongoose from "mongoose"
import dotenv from "dotenv"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import KidStory from "../models/kidStory.model.js"
import uploadOnCloudinary from "../config/cloudinary.js"

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const COVERS_DIR = path.join(__dirname, "covers")

// Each story: [ category, readingLevel, starsAwarded, en{t,c,m}, ur{t,c,m} ]
const STORIES = [
  {
    category: "moral",
    readingLevel: "easy",
    starsAwarded: 5,
    en: {
      title: "The Honest Little Shopkeeper",
      content: "Ali helped his uncle in a small shop. One day, a customer paid and forgot to take his change. Ali saw the extra money and ran after the man to return it. His uncle smiled and said, 'Honesty is the best treasure a person can keep.' Ali felt proud because he did the right thing.",
      moralSummary: "Always be honest, even when no one is watching."
    },
    ur: {
      title: "ایماندار چھوٹا دکاندار",
      content: "علی اپنے چچا کی چھوٹی سی دکان پر مدد کرتا تھا۔ ایک دن ایک گاہک نے پیسے دیے لیکن اپنی تبدیلی لینا بھول گیا۔ علی نے اضافی پیسے دیکھے اور آدمی کے پیچھے بھاگ کر وہ پیسے واپس کیے۔ اس کے چچا نے مسکرا کر کہا، 'ایمانداری سب سے بڑا خزانہ ہے جو انسان اپنے پاس رکھ سکتا ہے۔' علی کو فخر محسوس ہوا کیونکہ اس نے صحیح کام کیا۔",
      moralSummary: "ہمیشہ ایماندار رہو، چاہے کوئی دیکھ رہا ہو یا نہ۔"
    }
  },
  {
    category: "moral",
    readingLevel: "easy",
    starsAwarded: 5,
    en: {
      title: "The Kind Sparrow",
      content: "A little sparrow found a hungry ant by the river. Instead of ignoring it, the sparrow shared her crumbs. Days later, the ant saw a hunter about to trap the sparrow. The ant bit the hunter's foot, warning the sparrow to fly away. Kindness returned to help the sparrow when she needed it most.",
      moralSummary: "Kindness you show to others often comes back to help you."
    },
    ur: {
      title: "مہربان چڑیا",
      content: "ایک چھوٹی چڑیا نے دریا کے کنارے ایک بھوکی چیونٹی کو دیکھا۔ اسے نظر انداز کرنے کے بجائے چڑیا نے اپنے ٹکڑے چیونٹی کے ساتھ بانٹ دیے۔ چند دن بعد چیونٹی نے ایک شکاری کو چڑیا کو پکڑنے کے لیے تیار دیکھا۔ چیونٹی نے شکاری کے پاؤں میں کاٹا اور چڑیا کو بھاگنے کا اشارہ کیا۔ جب چڑیا کو سب سے زیادہ ضرورت تھی تو مہربانی واپس آ کر اس کی مدد کر گئی۔",
      moralSummary: "دوسروں پر کی گئی مہربانی اکثر آپ کی مدد کرنے واپس آتی ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "easy",
    starsAwarded: 5,
    en: {
      title: "Sharing the Watermelon",
      content: "Sara had a big sweet watermelon. Her friend Ravi came to play, and Sara could have eaten it all alone. But she cut it into pieces and shared with Ravi and her family. Everyone laughed and enjoyed together. Sharing made the watermelon taste even sweeter.",
      moralSummary: "Sharing with others brings more joy than keeping things for yourself."
    },
    ur: {
      title: "تربوز بانٹنا",
      content: "سارہ کے پاس ایک بڑا میٹھا تربوز تھا۔ اس کا دوست روی کھیلنے آیا، اور سارہ اسے اکیلے کھا سکتی تھی۔ لیکن اس نے تربوز کے ٹکڑے کر کے روی اور اپنے گھر والوں میں بانٹ دیے۔ سب نے مل کر ہنسی اور لطف اٹھایا۔ بانٹنے سے تربوز اور بھی میٹھا لگا۔",
      moralSummary: "دوسروں کے ساتھ بانٹنا اپنے پاس رکھنے سے زیادہ خوشی دیتا ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "medium",
    starsAwarded: 5,
    en: {
      title: "The Little Artist Who Never Gave Up",
      content: "Amina loved to draw, but her pictures did not look perfect at first. Her friends laughed at her wobbly lines. Amina felt sad, but she kept practicing every single day. After many months, her drawings became beautiful, and she won the school art contest. She learned that perseverance turns mistakes into masterpieces.",
      moralSummary: "Never give up. Practice and patience help you succeed."
    },
    ur: {
      title: "وہ چھوٹا مصور جس نے ہمت نہ ہاری",
      content: "امینہ کو ڈرائنگ بہت پسند تھی، لیکن پہلے اس کی تصویریں کامل نہیں لگتی تھیں۔ اس کے دوستوں نے اس کی لکیروں پر ہنسے۔ امینہ کو افسوس ہوا، لیکن اس نے ہر روز مشق جاری رکھی۔ کئی مہینوں کے بعد اس کی ڈرائینگ خوبصورت بن گئیں اور اس نے سکول کے آرٹ مقابلے میں انعام جیتا۔ اس نے سیکھا کہ ثابت قدمی غلطیوں کو شاہکاروں میں بدل دیتی ہے۔",
      moralSummary: "کبھی ہمت نہ ہارو۔ مشق اور صبر کامیابی دلاتے ہیں۔"
    }
  },
  {
    category: "moral",
    readingLevel: "medium",
    starsAwarded: 5,
    en: {
      title: "The Truth About the Broken Vase",
      content: "While playing ball, Hamza accidentally broke his mother's favorite vase. He felt scared and wanted to hide it. But he remembered that lying only makes things worse. Hamza told his mother the truth and said sorry. She hugged him and said, 'I am proud of you for telling the truth.'",
      moralSummary: "Telling the truth is always the bravest and best choice."
    },
    ur: {
      title: "ٹوٹے ہوئے گلدان کے بارے میں سچ",
      content: "گیند کھیلتے ہوئے حمزہ نے غلطی سے اپنی ماں کا پسندیدہ گلدان توڑ دیا۔ وہ ڈر گیا اور اسے چھپانا چاہا۔ لیکن اسے یاد آیا کہ جھوٹ بولنے سے معاملہ اور خراب ہوتا ہے۔ حمزہ نے اپنی ماں کو سچ بتایا اور معافی مانگی۔ ماں نے اسے گلے لگایا اور کہا، 'مجھے تم پر فخر ہے کہ تم نے سچ بولا۔'",
      moralSummary: "سچ بولنا ہمیشہ سب سے بہادر اور بہترین انتخاب ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "easy",
    starsAwarded: 5,
    en: {
      title: "Grateful for What We Have",
      content: "Bilal always wanted new toys and complained when he could not get them. One day he visited his cousin who had very few things but was always smiling. Bilal realized that being thankful for what you have brings happiness. From that day, he started saying thank you and feeling grateful every day.",
      moralSummary: "Be grateful for what you have instead of wanting more all the time."
    },
    ur: {
      title: "جو ہمارے پاس ہے اس کا شکر",
      content: "بلال ہمیشہ نئے کھلونے چاہتا تھا اور جب اسے نہ ملتے تو شکایت کرتا۔ ایک دن اس نے اپنے کزن سے ملاقات کی جس کے پاس بہت کم چیزیں تھیں لیکن وہ ہمیشہ مسکراتا رہتا تھا۔ بلال نے سمجھا کہ جو کچھ ہمارے پاس ہے اس کا شکر ادا کرنا خوشی دیتا ہے۔ اس دن سے اس نے ہر روز شکر ادا کرنا شروع کر دیا۔",
      moralSummary: "ہمیشہ زیادہ مانگنے کے بجائے جو کچھ ہے اس کا شکر ادا کرو۔"
    }
  },
  {
    category: "moral",
    readingLevel: "medium",
    starsAwarded: 5,
    en: {
      title: "Working Together as a Team",
      content: "The class had to clean the garden, but nobody wanted to start. Zain gathered his friends and said, 'If we all help, it will be quick and fun.' Everyone picked a job. Together they finished in no time and the garden looked beautiful. Zain learned that teamwork makes hard work feel easy.",
      moralSummary: "Working together as a team makes hard tasks easier and more fun."
    },
    ur: {
      title: "مل جل کر کام کرنا",
      content: "کلاس کو باغ صاف کرنا تھا، لیکن کوئی شروع نہیں کرنا چاہتا تھا۔ زین نے اپنے دوستوں کو اکٹھا کیا اور کہا، 'اگر ہم سب مدد کریں تو جلدی اور مزے سے کام ہو جائے گا۔' ہر ایک نے ایک کام منتخب کیا۔ سب نے مل کر جلدی ہی کام ختم کر دیا اور باغ خوبصورت لگ رہا تھا۔ زین نے سیکھا کہ ٹیم ورک سے مشکل کام آسان ہو جاتا ہے۔",
      moralSummary: "مل جل کر کام کرنے سے مشکل کام آسان اور مزے دار بن جاتا ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "medium",
    starsAwarded: 5,
    en: {
      title: "Patience Pays Off",
      content: "Fatima planted a small seed and watered it every day. She checked the soil, but nothing grew for weeks. She almost gave up, but she stayed patient. One morning, a tiny green sprout appeared. In time, it became a tall sunflower. Fatima learned that good things come to those who wait patiently.",
      moralSummary: "Be patient. Great things take time to grow."
    },
    ur: {
      title: "صبر کا پھل",
      content: "فاطمہ نے ایک چھوٹا بیج لگایا اور ہر روز اسے پانی دیا۔ اس نے مٹی کو چیک کیا، لیکن ہفتوں تک کچھ نہیں اُگا۔ اس نے تقریباً ہمت ہار دی، لیکن وہ صبر سے کام لیتی رہی۔ ایک صبح ایک چھوٹا سا سبز انکور نمودار ہوا۔ وقت کے ساتھ وہ ایک لمبا سورج مکھی بن گیا۔ فاطمہ نے سیکھا کہ صبر کرنے والوں کو اچھی چیزیں ضرور ملتی ہیں۔",
      moralSummary: "صبر کرو۔ بڑی چیزیں بننے میں وقت لگتا ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "hard",
    starsAwarded: 6,
    en: {
      title: "The Reward of Returning Lost Things",
      content: "Usman found a wallet full of money in the park. He thought about keeping it, but his parents had taught him right from wrong. He took the wallet to the police, who found the owner. The owner was so thankful that he offered a reward. Usman politely refused and said, 'Doing the right thing is its own reward.'",
      moralSummary: "Returning what is not yours is honest and brings true respect."
    },
    ur: {
      title: "گم شدہ چیزیں واپس کرنے کا اجر",
      content: "عثمان کو پارک میں پیسوں سے بھرا ایک بٹوا ملا۔ اس نے اسے رکھنے کے بارے میں سوچا، لیکن اس کے والدین نے اسے نیکی اور بدی کا فرق سکھایا تھا۔ وہ بٹوا پولیس کے پاس لے گیا، جہاں سے مالک مل گیا۔ مالک اتنا شکر گزار تھا کہ اس نے انعام دینا چاہا۔ عثمان نے شائستگی سے انکار کیا اور کہا، 'نیک کام کرنا خود ہی انعام ہے۔'",
      moralSummary: "جو چیز آپ کی نہیں اسے واپس کرنا ایمانداری ہے اور حقیقی عزت دلاتا ہے۔"
    }
  },
  {
    category: "moral",
    readingLevel: "easy",
    starsAwarded: 5,
    en: {
      title: "Helping a Friend in Need",
      content: "Zara dropped her books in the hallway and everyone walked past. Her friend Tina stopped and helped her pick them all up. Zara said, 'Thank you for helping me.' Tina smiled and said, 'That is what friends are for.' They walked to class together, and Zara felt very lucky to have such a kind friend.",
      moralSummary: "A true friend helps you when you need it most."
    },
    ur: {
      title: "ضرورت مند دوست کی مدد",
      content: "زرا نے راہداری میں اپنی کتابیں گرا دیں اور سب لوگ آگے نکل گئے۔ اس کی دوست ٹینا رکی اور اسے ساری کتابیں اٹھانے میں مدد کی۔ زرا نے کہا، 'مدد کرنے کا شکریہ۔' ٹینا مسکرائی اور بولی، 'یہی تو دوست ہوتے ہیں۔' وہ مل کر کلاس گئیں اور زرا نے محسوس کیا کہ اس کے پاس کتنا مہربان دوست ہے۔",
      moralSummary: "سچا دوست آپ کی مدد اس وقت کرتا ہے جب آپ کو سب سے زیادہ ضرورت ہو۔"
    }
  }
]

// Original local SVG artwork shipped with the frontend (no external/hotlinked assets).
const STORY_ASSETS = {
  "The Honest Little Shopkeeper": {
    slug: "honest-shopkeeper",
    alts: [
      "Ali returns the extra change to the customer outside the little shop.",
      "Ali and his uncle smile together in their tidy shop."
    ]
  },
  "The Kind Sparrow": {
    slug: "kind-sparrow",
    alts: [
      "A small sparrow shares crumbs with a hungry ant beside the river.",
      "The ant helps the sparrow by warning her about the hunter."
    ]
  },
  "Sharing the Watermelon": {
    slug: "sharing-watermelon",
    alts: [
      "Sara cuts her big watermelon into pieces to share.",
      "Sara, Ravi, and her family enjoy watermelon together."
    ]
  },
  "The Little Artist Who Never Gave Up": {
    slug: "little-artist",
    alts: [
      "The young artist keeps painting at her easel, even after a mistake.",
      "A colourful finished painting shines on the easel."
    ]
  },
  "The Truth About the Broken Vase": {
    slug: "broken-vase",
    alts: [
      "A cracked vase with fresh flowers sits on a table.",
      "The mended vase holds pretty flowers after the truth is told."
    ]
  },
  "Grateful for What We Have": {
    slug: "grateful-heart",
    alts: [
      "A warm home with a heart above it and the sun shining.",
      "A child looks happily at the simple, cosy house."
    ]
  },
  "Working Together as a Team": {
    slug: "teamwork",
    alts: [
      "Three friends stand together and hold hands as a team.",
      "The team works side by side to finish their task."
    ]
  },
  "Patience Pays Off": {
    slug: "patience",
    alts: [
      "A tiny green sprout grows in a pot beside a clock.",
      "The sprout grows taller as the child waits patiently."
    ]
  },
  "The Reward of Returning Lost Things": {
    slug: "lost-and-found",
    alts: [
      "A lost box tied with ribbon sits beside a golden key.",
      "The lost things are returned safely to their owner."
    ]
  },
  "Helping a Friend in Need": {
    slug: "helping-friend",
    alts: [
      "Two friends hold hands with a heart floating above them.",
      "One friend helps the other carry her books."
    ]
  }
}

const storyArt = (title) => {
  const art = STORY_ASSETS[title]
  if (!art) return {}
  return {
    coverImage: `/kids/stories/${art.slug}-cover.svg`,
    illustrations: art.alts.map((alt, index) => ({
      url: `/kids/stories/${art.slug}-${index + 1}.svg`,
      alt,
      afterParagraph: 0
    }))
  }
}

async function migrateExistingStories() {
  const stories = await KidStory.find({})
  let migrated = 0
  for (const story of stories) {
    if (!story.title) continue
    const t = story.translations || {}
    if (!t.en || !t.en.title) {
      if (!story.translations) story.translations = {}
      story.translations.en = { title: story.title, content: story.content || "", moralSummary: (t.en && t.en.moralSummary) || "" }
      await story.save()
      migrated++
    }
  }
  return migrated
}

async function uploadCoverIfPresent(storyKey) {
  const candidates = [`${storyKey}.png`, `${storyKey}.jpg`, `${storyKey}.jpeg`]
  for (const name of candidates) {
    const filePath = path.join(COVERS_DIR, name)
    if (fs.existsSync(filePath)) {
      const url = await uploadOnCloudinary(filePath)
      return url
    }
  }
  return undefined
}

async function seed() {
  const migrated = await migrateExistingStories()
  if (migrated > 0) {
    console.log(`🔄 Migrated ${migrated} existing story/ies into translations.en`)
  }

  let inserted = 0
  let skipped = 0
  let artworkUpdated = 0

  for (const story of STORIES) {
    const art = storyArt(story.en.title)
    const exists = await KidStory.findOne({ "translations.en.title": story.en.title })
    if (exists) {
      // Fill in missing artwork on already-seeded stories without overwriting
      // covers or illustrations an admin may have uploaded later.
      let changed = false
      if (!exists.coverImage && art.coverImage) {
        exists.coverImage = art.coverImage
        changed = true
      }
      if ((!exists.illustrations || exists.illustrations.length === 0) && art.illustrations) {
        exists.illustrations = art.illustrations
        changed = true
      }
      if (changed) {
        await exists.save()
        artworkUpdated++
      }
      skipped++
      continue
    }
    const coverImage = art.coverImage || await uploadCoverIfPresent(story.en.title.toLowerCase().replace(/[^a-z0-9]+/g, "_"))
    await KidStory.create({
      title: story.en.title,
      content: story.en.content,
      coverImage,
      illustrations: art.illustrations,
      category: story.category,
      readingLevel: story.readingLevel,
      starsAwarded: story.starsAwarded,
      isActive: true,
      translations: story
    })
    inserted++
  }

  const total = await KidStory.countDocuments()
  console.log(`✅ Moral stories seed complete. Inserted ${inserted}, skipped ${skipped}, artwork updated ${artworkUpdated}. Total stories in DB: ${total}`)
  process.exit(0)
}

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URL)
    console.log("Connected to MongoDB")
    await seed()
  } catch (error) {
    console.error("❌ Moral stories seed failed:", error)
    process.exit(1)
  }
}

main()
