import mongoose from "mongoose"
import dotenv from "dotenv"
import QuizQuestion from "../models/quizQuestion.model.js"

dotenv.config()

const CATEGORY_ORDER = ["generalKnowledge", "science", "math", "moral", "nature", "history"]

// Original local SVG artwork shipped with the frontend (no external/hotlinked assets).
const QUIZ_IMAGES = {
  generalKnowledge: "/kids/quiz/generalKnowledge.svg",
  science: "/kids/quiz/science.svg",
  math: "/kids/quiz/math.svg",
  moral: "/kids/quiz/moral.svg",
  nature: "/kids/quiz/nature.svg",
  history: "/kids/quiz/history.svg"
}

// Each question: [question, [optionA, optionB, optionC, optionD], correctIndex, difficulty]
const QUESTIONS = {
  generalKnowledge: [
    ["What is the capital of France?", ["Paris", "London", "Berlin", "Rome"], 0, "easy"],
    ["How many continents are there on Earth?", ["5", "6", "7", "8"], 2, "easy"],
    ["Which planet is called the Red Planet?", ["Venus", "Mars", "Jupiter", "Saturn"], 1, "easy"],
    ["How many colors are there in a rainbow?", ["5", "6", "7", "8"], 2, "easy"],
    ["Which is the largest ocean on Earth?", ["Atlantic", "Indian", "Pacific", "Arctic"], 2, "easy"],
    ["What do bees make?", ["Milk", "Honey", "Butter", "Jam"], 1, "easy"],
    ["How many days are there in a week?", ["5", "6", "7", "10"], 2, "easy"],
    ["Which animal is known as the king of the jungle?", ["Elephant", "Tiger", "Lion", "Bear"], 2, "easy"],
    ["What is the opposite of 'hot'?", ["cold", "warm", "spicy", "dry"], 0, "easy"],
    ["Which of these is a fruit?", ["Carrot", "Tomato", "Potato", "Onion"], 1, "medium"],
    ["What is the largest desert in the world?", ["Sahara", "Gobi", "Thar", "Kalahari"], 0, "medium"],
    ["Which country is famous for the Pyramids?", ["Mexico", "Egypt", "Peru", "India"], 1, "medium"],
    ["How many minutes are in an hour?", ["30", "60", "90", "100"], 1, "easy"],
    ["Which gas do plants absorb from the air?", ["Oxygen", "Hydrogen", "Carbon dioxide", "Nitrogen"], 2, "medium"],
    ["What is the longest river in the world?", ["Amazon", "Nile", "Yangtze", "Mississippi"], 1, "hard"],
    ["Which country is shaped like a boot?", ["Spain", "Greece", "Italy", "Portugal"], 2, "medium"],
    ["How many teeth does a human adult have?", ["20", "28", "32", "36"], 2, "medium"],
    ["What language is spoken in Brazil?", ["Spanish", "Portuguese", "French", "Italian"], 1, "medium"],
    ["Which fruit is yellow and curved?", ["Apple", "Banana", "Orange", "Grape"], 1, "easy"],
    ["Which is the highest mountain on Earth?", ["K2", "Everest", "Elbrus", "Denali"], 1, "medium"],
    ["What is the name of the tiny house that snails carry?", ["Shell", "Door", "Roof", "Cave"], 0, "medium"],
    ["Which hand do people usually write with?", ["right", "left", "either", "both"], 2, "easy"],
    ["What do we call a baby dog?", ["Kitten", "Puppy", "Calf", "Cub"], 1, "easy"],
    ["How many hours are in a day?", ["12", "18", "24", "36"], 2, "easy"]
  ],
  science: [
    ["What is H2O more commonly known as?", ["Water", "Salt", "Sugar", "Air"], 0, "easy"],
    ["Which part of the plant makes food?", ["Root", "Stem", "Leaf", "Flower"], 2, "easy"],
    ["What is the force that pulls objects toward Earth?", ["Magnetism", "Gravity", "Friction", "Thrust"], 1, "easy"],
    ["Which of these is a liquid at room temperature?", ["Iron", "Water", "Wood", "Paper"], 1, "easy"],
    ["What do you call an animal that only eats plants?", ["Carnivore", "Herbivore", "Omnivore", "Insectivore"], 1, "easy"],
    ["What is the boiling point of water in Celsius?", ["50", "80", "100", "120"], 2, "easy"],
    ["Which organ pumps blood around the body?", ["Brain", "Heart", "Liver", "Lungs"], 1, "easy"],
    ["What is the center of an atom called?", ["Nucleus", "Shell", "Orbit", "Core"], 0, "medium"],
    ["Which sense do you use to smell things?", ["Eyes", "Ears", "Nose", "Tongue"], 2, "easy"],
    ["What is the process by which plants make food called?", ["Respiration", "Photosynthesis", "Digestion", "Evaporation"], 1, "medium"],
    ["Which is the largest organ of the human body?", ["Brain", "Liver", "Skin", "Heart"], 2, "medium"],
    ["What gas do humans need to breathe to live?", ["Carbon dioxide", "Oxygen", "Nitrogen", "Helium"], 1, "easy"],
    ["What is the freezing point of water in Celsius?", ["0", "10", "32", "100"], 0, "medium"],
    ["Which scientist developed the theory of gravity?", ["Einstein", "Newton", "Darwin", "Galileo"], 1, "medium"],
    ["How many bones are in the human body?", ["106", "176", "206", "306"], 2, "hard"],
    ["What is the fastest land animal?", ["Lion", "Cheetah", "Horse", "Hare"], 1, "medium"],
    ["Which is the smallest planet in our solar system?", ["Mercury", "Mars", "Venus", "Pluto"], 0, "hard"],
    ["What do caterpillars turn into?", ["Bees", "Butterflies", "Spiders", "Ants"], 1, "easy"],
    ["Which part of the body helps you see?", ["Ears", "Eyes", "Nose", "Hands"], 1, "easy"],
    ["What is the main source of energy for Earth?", ["Moon", "Sun", "Stars", "Wind"], 1, "easy"],
    ["Which liquid do plants 'drink' from the soil?", ["Milk", "Water", "Oil", "Juice"], 1, "easy"],
    ["What is a baby frog called?", ["Tadpole", "Cub", "Calf", "Chick"], 0, "medium"],
    ["Which planet is closest to the Sun?", ["Venus", "Earth", "Mercury", "Mars"], 2, "medium"],
    ["What metal is attracted by a magnet?", ["Wood", "Glass", "Iron", "Plastic"], 2, "easy"]
  ],
  math: [
    ["What is 5 + 3?", ["7", "8", "9", "10"], 1, "easy"],
    ["What is 10 - 4?", ["5", "6", "7", "8"], 1, "easy"],
    ["What is 3 x 3?", ["6", "8", "9", "12"], 2, "easy"],
    ["What is 12 ÷ 4?", ["2", "3", "4", "6"], 1, "easy"],
    ["What is 7 x 7?", ["42", "47", "49", "56"], 2, "medium"],
    ["What is 100 ÷ 5?", ["15", "20", "25", "50"], 1, "easy"],
    ["How many sides does a triangle have?", ["2", "3", "4", "5"], 1, "easy"],
    ["What is 9 + 6?", ["13", "14", "15", "16"], 2, "easy"],
    ["What is 20 - 9?", ["9", "10", "11", "12"], 2, "easy"],
    ["What is 6 x 8?", ["40", "44", "48", "56"], 2, "medium"],
    ["What is 15 + 15?", ["25", "30", "35", "40"], 1, "easy"],
    ["What is 2 x 2 x 2?", ["6", "8", "10", "12"], 1, "medium"],
    ["How many sides does a square have?", ["3", "4", "5", "6"], 1, "easy"],
    ["What is 50 + 25?", ["65", "70", "75", "85"], 2, "easy"],
    ["What is 81 ÷ 9?", ["7", "8", "9", "10"], 2, "medium"],
    ["What is half of 100?", ["25", "40", "50", "75"], 2, "easy"],
    ["What is 4 x 5?", ["15", "18", "20", "25"], 2, "easy"],
    ["What is 13 + 18?", ["29", "30", "31", "32"], 2, "medium"],
    ["What is 100 - 37?", ["63", "64", "65", "73"], 0, "hard"],
    ["What is 11 x 11?", ["111", "121", "131", "122"], 1, "medium"],
    ["What number comes after 99?", ["100", "101", "90", "1000"], 0, "easy"],
    ["What is 7 + 8 - 5?", ["10", "11", "12", "15"], 0, "medium"],
    ["What is 25 x 4?", ["90", "100", "110", "125"], 1, "medium"],
    ["What is 64 ÷ 8?", ["6", "7", "8", "9"], 2, "medium"]
  ],
  moral: [
    ["What should you do if you break something by accident?", ["Hide it", "Tell the truth", "Blame someone else", "Ignore it"], 1, "easy"],
    ["Sharing your toys with a friend shows what?", ["Selfishness", "Kindness", "Anger", "Greed"], 1, "easy"],
    ["If a friend is sad, you should...", ["Laugh at them", "Help and comfort them", "Walk away", "Ignore them"], 1, "easy"],
    ["Telling the truth even when it is hard is called...", ["Lying", "Honesty", "Cheating", "Bragging"], 1, "easy"],
    ["Which of these is a good habit?", ["Waking up and brushing your teeth", "Watching TV all day", "Eating only candy", "Never bathing"], 0, "easy"],
    ["What should you do when you see someone being bullied?", ["Join the bully", "Help the person being bullied", "Walk away", "Film it"], 1, "medium"],
    ["Saying 'thank you' shows...", ["Rudeness", "Gratitude", "Anger", "Fear"], 1, "easy"],
    ["If you make a mistake, what is the right thing to do?", ["Blame others", "Own up to it and try again", "Give up", "Cry"], 1, "easy"],
    ["Helping your parents with chores is...", ["A bad thing", "A kind and helpful thing", "A boring thing", "Forbidden"], 1, "easy"],
    ["When you borrow something, you should...", ["Keep it forever", "Return it", "Throw it away", "Lose it"], 1, "medium"],
    ["What does 'being patient' mean?", ["Waiting calmly", "Shouting loudly", "Running away", "Giving up"], 0, "medium"],
    ["A true friend is someone who...", ["Only plays with you when you have toys", "Cares for you and is kind", "Talks behind your back", "Takes your things"], 1, "medium"],
    ["If you find money on the ground, you should...", ["Keep it secretly", "Try to find the owner or tell a grown-up", "Throw it away", "Spend it"], 1, "medium"],
    ["Apologizing when you hurt someone shows...", ["Weakness", "Courage and respect", "Shyness", "Anger"], 1, "medium"],
    ["Working hard to finish your homework is...", ["Pointless", "A sign of responsibility", "A waste of time", "Bad"], 1, "easy"],
    ["What is better than winning a game unfairly?", ["Losing fairly", "Cheating to win", "Quitting", "Crying"], 0, "medium"],
    ["Respecting your elders is...", ["Important", "Not needed", "Silly", "Optional"], 0, "easy"],
    ["When someone is talking, you should...", ["Interrupt loudly", "Listen carefully", "Cover your ears", "Look away"], 1, "easy"],
    ["Which is the kindest action?", ["Pushing someone", "Helping someone up", "Tripping someone", "Yelling at someone"], 1, "easy"],
    ["Being grateful for what you have is called...", ["Jealousy", "Contentment", "Greed", "Pride"], 1, "medium"],
    ["If you promise something, you should...", ["Forget it", "Keep your promise", "Break it", "Change it"], 1, "medium"],
    ["Helping a classmate understand a lesson is...", ["Cheating", "Being helpful", "Wasting time", "Showing off"], 1, "medium"],
    ["What should you do with your anger?", ["Hit someone", "Take deep breaths and talk calmly", "Throw things", "Yell at everyone"], 1, "medium"],
    ["Sharing praise with your team shows...", ["Ego", "Teamwork", "Pride", "Greed"], 1, "hard"]
  ],
  nature: [
    ["Which animal lives in water and has fins?", ["Cat", "Fish", "Bird", "Rabbit"], 1, "easy"],
    ["What do trees give us that we breathe?", ["Carbon dioxide", "Oxygen", "Hydrogen", "Helium"], 1, "easy"],
    ["Which of these is a type of tree?", ["Oak", "Mouse", "Rock", "River"], 0, "easy"],
    ["What is the process of a seed becoming a plant called?", ["Melting", "Falling", "Sprouting", "Floating"], 2, "easy"],
    ["Which animal is the largest in the ocean?", ["Shark", "Whale", "Dolphin", "Octopus"], 1, "easy"],
    ["What do bees make from flowers?", ["Water", "Honey", "Butter", "Wax"], 1, "easy"],
    ["Rain falls from which part of the sky?", ["Sun", "Clouds", "Moon", "Stars"], 1, "easy"],
    ["Which season is the coldest?", ["Summer", "Spring", "Winter", "Autumn"], 2, "easy"],
    ["Which plant has sharp needles and lives in dry deserts?", ["Cactus", "Rose", "Lily", "Grass"], 0, "easy"],
    ["What is the study of plants and animals called?", ["Math", "Biology", "History", "Music"], 1, "medium"],
    ["Which of these animals hibernates in winter?", ["Bear", "Cat", "Dog", "Cow"], 0, "medium"],
    ["What do we call the hard covering of a snail?", ["House", "Shell", "Armor", "Coat"], 1, "easy"],
    ["Which creature changes color to hide?", ["Elephant", "Chameleon", "Lion", "Shark"], 1, "medium"],
    ["How many legs does an insect have?", ["4", "6", "8", "10"], 1, "medium"],
    ["Which is the tallest animal?", ["Elephant", "Giraffe", "Horse", "Kangaroo"], 1, "easy"],
    ["What do we call it when water falls from clouds as ice?", ["Rain", "Hail", "Dew", "Fog"], 1, "hard"],
    ["Which part of a flower is usually colorful?", ["Root", "Petal", "Stem", "Leaf"], 1, "easy"],
    ["Which of these is a berry?", ["Walnut", "Strawberry", "Peanut", "Almond"], 1, "easy"],
    ["Where do penguins live?", ["Desert", "Cold icy places", "Jungle", "Farm"], 1, "easy"],
    ["What do trees give us in autumn?", ["Snow", "Falling leaves", "Ice", "Sand"], 1, "easy"],
    ["Which animal is famous for its long neck?", ["Zebra", "Giraffe", "Elephant", "Lion"], 1, "easy"],
    ["What is the color of grass in summer?", ["Blue", "Green", "Red", "Yellow"], 1, "easy"],
    ["Which of these insects helps plants make seeds by carrying pollen?", ["Cockroach", "Bee", "Mosquito", "Ant"], 1, "hard"],
    ["What do we call a baby cat?", ["Puppy", "Kitten", "Calf", "Chick"], 1, "easy"]
  ],
  history: [
    ["Who was the first President of the United States?", ["Lincoln", "Washington", "Jefferson", "Roosevelt"], 1, "medium"],
    ["Who is known as the 'Father of the Nation' in Pakistan?", ["Allama Iqbal", "Quaid-e-Azam Muhammad Ali Jinnah", "Liaquat Ali Khan", "Akbar"], 1, "easy"],
    ["In which year did the First World War end?", ["1914", "1918", "1920", "1945"], 1, "hard"],
    ["Who discovered America in 1492?", ["Magellan", "Christopher Columbus", "Vasco da Gama", "Marco Polo"], 1, "medium"],
    ["In what year was Pakistan created?", ["1945", "1947", "1950", "1956"], 1, "easy"],
    ["Who wrote the national anthem of Pakistan?", ["Allama Iqbal", "Hafeez Jalandhari", "Faiz Ahmed Faiz", "Mir Taqi Mir"], 1, "hard"],
    ["Which ancient civilization built the Pyramids?", ["Romans", "Egyptians", "Greeks", "Chinese"], 1, "easy"],
    ["Which ship sank on its first voyage in 1912?", ["Titanic", "Mayflower", "Endeavour", "Santa Maria"], 0, "medium"],
    ["Who gave the famous 'I Have a Dream' speech?", ["Malcolm X", "Martin Luther King Jr.", "Nelson Mandela", "John F. Kennedy"], 1, "medium"],
    ["In which city is the Great Wall located?", ["Japan", "China", "India", "Korea"], 1, "easy"],
    ["Who was the first person to walk on the Moon?", ["Yuri Gagarin", "Neil Armstrong", "Buzz Aldrin", "John Glenn"], 1, "medium"],
    ["What was the name of the ancient Egyptian writing system?", ["Latin", "Hieroglyphics", "Cuneiform", "Sanskrit"], 1, "medium"],
    ["Which empire was ruled by Queen Victoria?", ["Mughal", "British", "Ottoman", "Roman"], 1, "medium"],
    ["Who was the leader of the Mughal Empire who built the Taj Mahal?", ["Akbar", "Shah Jahan", "Aurangzeb", "Babur"], 1, "medium"],
    ["In which year did the Second World War end?", ["1939", "1945", "1950", "2000"], 1, "medium"],
    ["Who is known as the founder of the Mughal Empire in India?", ["Akbar", "Babur", "Shah Jahan", "Aurangzeb"], 1, "hard"],
    ["Which country's flag is called the 'Union Jack'?", ["USA", "United Kingdom", "France", "Russia"], 1, "medium"],
    ["Who was the famous poet known as the 'Poet of the East'?", ["Mirza Ghalib", "Allama Iqbal", "Saadi", "Rumi"], 1, "medium"],
    ["What was the ancient Chinese defensive wall built to protect against?", ["Invaders", "Weather", "Animals", "Food"], 0, "medium"],
    ["Which civilization invented paper?", ["Romans", "Chinese", "Egyptians", "Greeks"], 1, "hard"],
    ["Who was Cleopatra - queen of which country?", ["Greece", "Egypt", "Rome", "Persia"], 1, "medium"],
    ["In which year did humans first land on the Moon?", ["1969", "1959", "1979", "1985"], 0, "medium"],
    ["Who wrote the national anthem of the United States?", ["Washington", "Francis Scott Key", "Lincoln", "Jefferson"], 1, "hard"],
    ["What is the name of the ancient Indian mathematical system for zero?", ["Roman numerals", "Arabic numerals", "Decimal system", "Binary"], 2, "hard"]
  ]
}

const TOTAL_TARGET_PER_CATEGORY = 24

async function seed() {
  let inserted = 0

  for (const category of CATEGORY_ORDER) {
    const catQuestions = QUESTIONS[category] || []
    if (catQuestions.length < TOTAL_TARGET_PER_CATEGORY) {
      console.log(`⚠️  Category '${category}' has only ${catQuestions.length} questions (target ${TOTAL_TARGET_PER_CATEGORY})`)
    }

    const operations = catQuestions.map(([question, options, correctAnswer, difficulty]) => ({
      updateOne: {
        filter: { question, category },
        update: {
          $setOnInsert: {
            question,
            options,
            correctAnswer,
            category,
            difficulty,
            starsAwarded: difficulty === "easy" ? 1 : difficulty === "medium" ? 2 : 3,
            image: QUIZ_IMAGES[category]
          }
        },
        upsert: true
      }
    }))

    if (operations.length > 0) {
      const result = await QuizQuestion.bulkWrite(operations)
      inserted += result.upsertedCount
    }

    // Backfill artwork on questions seeded before images existed.
    await QuizQuestion.updateMany(
      { category, $or: [{ image: { $exists: false } }, { image: "" }, { image: null }] },
      { $set: { image: QUIZ_IMAGES[category] } }
    )
  }

  const total = await QuizQuestion.countDocuments()
  console.log(`✅ Quiz seed complete. Inserted ${inserted} (existing questions skipped). Total questions in DB: ${total}`)
  process.exit(0)
}

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URL)
    console.log("Connected to MongoDB")
    await seed()
  } catch (error) {
    console.error("❌ Quiz seed failed:", error)
    process.exit(1)
  }
}

main()
