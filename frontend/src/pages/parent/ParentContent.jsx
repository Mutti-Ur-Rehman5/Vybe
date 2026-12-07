import React, { useEffect, useMemo, useState } from "react"
import { IoAdd, IoCheckmarkCircle, IoClose, IoCreate, IoTrashBin } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import parentApi from "../../parentApi"

const TYPES = [
  { key: "quiz", label: "Quiz", icon: "🧠" },
  { key: "story", label: "Stories", icon: "📖" },
  { key: "word-scramble", label: "Word Scramble", icon: "🔤" },
  { key: "odd-one-out", label: "Odd One Out", icon: "🔍" },
  { key: "pattern-finder", label: "Pattern Finder", icon: "🧩" },
  { key: "memory-match", label: "Memory Match", icon: "🃏" },
  { key: "animal", label: "Guess the Animal", icon: "🐾" },
  { key: "truefalse", label: "True or False", icon: "❓" },
  { key: "bundles", label: "Bundles", icon: "📦" }
]

const QUIZ_CATEGORIES = ["generalKnowledge", "science", "math", "moral", "nature", "history"]
const STORY_CATEGORIES = ["moral", "adventure", "friendship", "family", "nature", "science"]
const DIFFICULTIES = ["easy", "medium", "hard"]
const GAME_TYPES = [
  { key: "word-scramble", label: "Word Scramble" },
  { key: "odd-one-out", label: "Odd One Out" },
  { key: "pattern-finder", label: "Pattern Finder" },
  { key: "memory-match", label: "Memory Match" },
  { key: "animal", label: "Guess the Animal" },
  { key: "truefalse", label: "True or False" }
]

const inputCls = "ks-input w-full px-3 min-h-[44px] rounded-full text-sm"
const selectCls = "ks-input px-3 min-h-[44px] rounded-full text-sm"
const textareaCls = "ks-input w-full px-3 py-2 rounded-2xl text-sm resize-none"
const primaryBtn = "ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 inline-flex items-center gap-1"
const ghostBtn = "ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold inline-flex items-center gap-1"
const dangerBtn = "ks-focusable min-h-[44px] px-3 inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
const editBtn = "ks-focusable min-h-[44px] px-3 inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"

const splitList = (value) => String(value || "").split(",").map((item) => item.trim()).filter(Boolean)
const statusTone = {
  ACTIVE: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-700",
  INACTIVE: "bg-gray-100 text-gray-600",
  REJECTED: "bg-red-100 text-red-700"
}

const blankForm = (type) => {
  const common = {
    kind: type,
    _id: null,
    audienceChildIds: [],
    subject: "",
    classLevel: "",
    chapter: "",
    isActive: true
  }
  if (type === "quiz") return { ...common, question: "", options: ["", "", "", ""], correctAnswer: 0, category: "generalKnowledge", difficulty: "easy", image: "" }
  if (type === "story") return { ...common, title: "", content: "", urTitle: "", urContent: "", category: "moral", readingLevel: "easy", starsAwarded: 5, coverImage: "", coverFile: null, illustrations: [] }
  if (type === "word-scramble") return { ...common, word: "", hint: "", category: "general", difficulty: "easy" }
  if (type === "odd-one-out") return { ...common, itemsText: "", oddIndex: 0, explanation: "", category: "general", difficulty: "easy" }
  if (type === "pattern-finder") return { ...common, sequenceText: "", optionsText: "", answer: "", category: "general", difficulty: "easy" }
  if (type === "memory-match") return { ...common, name: "", cardsText: "", category: "general", difficulty: "easy" }
  if (type === "animal") return { ...common, name: "", emoji: "", fact: "" }
  if (type === "truefalse") return { ...common, statement: "", isTrue: true }
  return { ...common, name: "", contentType: "quiz", gameType: "word-scramble", itemIds: [] }
}

const fromItem = (type, item) => {
  const base = {
    ...blankForm(type),
    _id: item._id,
    audienceChildIds: (item.audienceChildIds || []).map(String),
    subject: item.curriculum?.subject || "",
    classLevel: item.curriculum?.class || "",
    chapter: item.curriculum?.chapter || "",
    isActive: item.status ? item.status === "ACTIVE" : item.isActive !== false
  }
  if (type === "quiz") return { ...base, question: item.question || "", options: item.options?.length ? [...item.options] : ["", "", ""], correctAnswer: item.correctAnswer || 0, category: item.category || "generalKnowledge", difficulty: item.difficulty || "easy", image: item.image || "" }
  if (type === "story") return {
    ...base,
    title: item.translations?.en?.title || item.title || "",
    content: item.translations?.en?.content || item.content || "",
    urTitle: item.translations?.ur?.title || "",
    urContent: item.translations?.ur?.content || "",
    category: item.category || "moral",
    readingLevel: item.readingLevel || "easy",
    starsAwarded: item.starsAwarded || 5,
    coverImage: item.coverImage || "",
    illustrations: (item.illustrations || []).map((a) => ({ url: a.url || "", alt: a.alt || "", afterParagraph: a.afterParagraph || 0 }))
  }
  if (type === "word-scramble") return { ...base, word: item.word || "", hint: item.hint || "", category: item.category || "general", difficulty: item.difficulty || "easy" }
  if (type === "odd-one-out") return { ...base, itemsText: (item.items || []).join(", "), oddIndex: item.oddIndex || 0, explanation: item.explanation || "", category: item.category || "general", difficulty: item.difficulty || "easy" }
  if (type === "pattern-finder") return { ...base, sequenceText: (item.sequence || []).join(", "), optionsText: (item.options || []).join(", "), answer: item.answer || "", category: item.category || "general", difficulty: item.difficulty || "easy" }
  if (type === "memory-match") return { ...base, name: item.name || "", cardsText: (item.cards || []).join(" "), category: item.category || "general", difficulty: item.difficulty || "easy" }
  if (type === "animal") return { ...base, name: item.name || "", emoji: item.emoji || "", fact: item.fact || "" }
  if (type === "truefalse") return { ...base, statement: item.statement || "", isTrue: item.isTrue !== false }
  return { ...base, name: item.name || "", contentType: item.contentType || "quiz", gameType: item.gameType || "word-scramble", itemIds: (item.itemIds || []).map(String) }
}

const itemTitle = (type, item) => {
  if (type === "quiz") return item.question
  if (type === "story") return item.translations?.en?.title || item.title
  if (type === "word-scramble") return item.word
  if (type === "odd-one-out") return (item.items || []).join(" · ")
  if (type === "pattern-finder") return `${(item.sequence || []).join(" · ")} → ${item.answer}`
  if (type === "memory-match") return item.name
  if (type === "animal") return `${item.emoji || ""} ${item.name || ""}`.trim()
  if (type === "truefalse") return item.statement
  return item.name
}

const audienceLabel = (item, childMap) => {
  const ids = (item.audienceChildIds || []).map(String)
  if (ids.length === 0) return "No children selected"
  return ids.map((id) => childMap[id] || "Unknown child").join(", ")
}

function StatusChip({ status }) {
  const key = status || "ACTIVE"
  return <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${statusTone[key] || statusTone.INACTIVE}`}>{key}</span>
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className='block text-xs font-semibold text-gray-600 mb-1'>{label}</span>
      {children}
    </label>
  )
}

function AudiencePicker({ children, value, onChange }) {
  if (!children.length) {
    return <p className='text-sm text-amber-700 bg-amber-50 rounded-2xl px-3 py-2'>No children are linked to your parent email yet.</p>
  }
  return (
    <div className='flex flex-wrap gap-2'>
      {children.map((child) => {
        const id = String(child._id)
        const checked = value.includes(id)
        return (
          <button
            key={id}
            type='button'
            aria-pressed={checked}
            onClick={() => onChange(checked ? value.filter((v) => v !== id) : [...value, id])}
            className={`ks-focusable min-h-[44px] px-3 rounded-full text-sm font-semibold inline-flex items-center gap-2 ${checked ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-purple-50"}`}
          >
            {checked && <IoCheckmarkCircle className='w-4 h-4'/>}
            {child.name}
          </button>
        )
      })}
    </div>
  )
}

function CurriculumFields({ form, setForm }) {
  return (
    <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
      <Field label='Subject (optional)'><input className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder='e.g. Math'/></Field>
      <Field label='Class (optional)'><input className={inputCls} value={form.classLevel} onChange={(e) => setForm({ ...form, classLevel: e.target.value })} placeholder='e.g. 3'/></Field>
      <Field label='Chapter (optional)'><input className={inputCls} value={form.chapter} onChange={(e) => setForm({ ...form, chapter: e.target.value })} placeholder='e.g. Addition'/></Field>
    </div>
  )
}

function TypeFields({ type, form, setForm }) {
  if (type === "quiz") {
    const setOption = (index, value) => setForm({ ...form, options: form.options.map((o, i) => i === index ? value : o) })
    return (
      <div className='space-y-3'>
        <Field label='Question'><textarea rows={2} className={textareaCls} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })}/></Field>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          {form.options.map((option, index) => (
            <Field key={index} label={`Option ${index + 1}`}><input className={inputCls} value={option} onChange={(e) => setOption(index, e.target.value)}/></Field>
          ))}
        </div>
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
          <Field label='Correct answer'>
            <select className={selectCls} value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: Number(e.target.value) })}>
              {form.options.map((_, index) => <option key={index} value={index}>Option {index + 1}</option>)}
            </select>
          </Field>
          <Field label='Category'>
            <select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {QUIZ_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label='Difficulty'>
            <select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label='Image URL (optional)'><input className={inputCls} value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}/></Field>
        </div>
      </div>
    )
  }

  if (type === "story") {
    const updateIllustration = (index, patch) => setForm({ ...form, illustrations: form.illustrations.map((item, i) => i === index ? { ...item, ...patch } : item) })
    return (
      <div className='space-y-3'>
        <Field label='English title'><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/></Field>
        <Field label='English story'><textarea rows={4} className={textareaCls} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}/></Field>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <Field label='Urdu title (optional)'><input className={inputCls} value={form.urTitle} onChange={(e) => setForm({ ...form, urTitle: e.target.value })}/></Field>
          <Field label='Urdu story (optional)'><textarea rows={2} className={textareaCls} value={form.urContent} onChange={(e) => setForm({ ...form, urContent: e.target.value })}/></Field>
        </div>
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
          <Field label='Category'>
            <select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {STORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label='Reading level'>
            <select className={selectCls} value={form.readingLevel} onChange={(e) => setForm({ ...form, readingLevel: e.target.value })}>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label='Stars'><input type='number' min='1' max='20' className={inputCls} value={form.starsAwarded} onChange={(e) => setForm({ ...form, starsAwarded: e.target.value })}/></Field>
          <Field label='Cover image'><input type='file' accept='image/*' className={inputCls} onChange={(e) => setForm({ ...form, coverFile: e.target.files?.[0] || null })}/></Field>
        </div>
        <Field label='Cover image URL (optional)'><input className={inputCls} value={form.coverImage} onChange={(e) => setForm({ ...form, coverImage: e.target.value })}/></Field>
        <div>
          <div className='flex items-center justify-between'>
            <span className='text-xs font-semibold text-gray-600'>Illustrations (optional, up to 4)</span>
            <button type='button' className={editBtn} onClick={() => form.illustrations.length < 4 && setForm({ ...form, illustrations: [...form.illustrations, { url: "", alt: "", afterParagraph: 0 }] })}><IoAdd/> Add</button>
          </div>
          {form.illustrations.map((item, index) => (
            <div key={index} className='grid grid-cols-1 sm:grid-cols-[1fr,1fr,80px,44px] gap-2 mt-2 items-center'>
              <input className={inputCls} placeholder='Image URL' value={item.url} onChange={(e) => updateIllustration(index, { url: e.target.value })}/>
              <input className={inputCls} placeholder='Alt text' value={item.alt} onChange={(e) => updateIllustration(index, { alt: e.target.value })}/>
              <input type='number' min='0' className={inputCls} value={item.afterParagraph} onChange={(e) => updateIllustration(index, { afterParagraph: Number(e.target.value) })}/>
              <button type='button' aria-label='Remove illustration' className={dangerBtn} onClick={() => setForm({ ...form, illustrations: form.illustrations.filter((_, i) => i !== index) })}><IoTrashBin/></button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (type === "word-scramble") {
    return (
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
        <Field label='Word'><input className={inputCls} value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })}/></Field>
        <Field label='Hint (optional)'><input className={inputCls} value={form.hint} onChange={(e) => setForm({ ...form, hint: e.target.value })}/></Field>
        <Field label='Category'><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}/></Field>
        <Field label='Difficulty'><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
      </div>
    )
  }

  if (type === "odd-one-out") {
    const items = splitList(form.itemsText)
    return (
      <div className='space-y-3'>
        <Field label='Items (comma separated, at least 3)'><input className={inputCls} value={form.itemsText} onChange={(e) => setForm({ ...form, itemsText: e.target.value })}/></Field>
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
          <Field label='Odd item'>
            <select className={selectCls} value={form.oddIndex} onChange={(e) => setForm({ ...form, oddIndex: Number(e.target.value) })}>
              {items.length === 0 ? <option value={0}>—</option> : items.map((item, index) => <option key={index} value={index}>{item}</option>)}
            </select>
          </Field>
          <Field label='Category'><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}/></Field>
          <Field label='Difficulty'><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
          <Field label='Explanation (optional)'><input className={inputCls} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })}/></Field>
        </div>
      </div>
    )
  }

  if (type === "pattern-finder") {
    const options = splitList(form.optionsText)
    return (
      <div className='space-y-3'>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <Field label='Sequence (comma separated, at least 3)'><input className={inputCls} value={form.sequenceText} onChange={(e) => setForm({ ...form, sequenceText: e.target.value })}/></Field>
          <Field label='Options (comma separated, at least 2)'><input className={inputCls} value={form.optionsText} onChange={(e) => setForm({ ...form, optionsText: e.target.value })}/></Field>
        </div>
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
          <Field label='Answer'>
            <select className={selectCls} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })}>
              <option value=''>Choose…</option>
              {options.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </Field>
          <Field label='Category'><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}/></Field>
          <Field label='Difficulty'><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
        </div>
      </div>
    )
  }

  if (type === "memory-match") {
    return (
      <div className='space-y-3'>
        <Field label='Card set name'><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></Field>
        <Field label='Cards (3–8 emoji, comma or space separated)'><input className={inputCls} value={form.cardsText} onChange={(e) => setForm({ ...form, cardsText: e.target.value })}/></Field>
        <div className='grid grid-cols-2 gap-3'>
          <Field label='Category'><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}/></Field>
          <Field label='Difficulty'><select className={selectCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>{DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
        </div>
      </div>
    )
  }

  if (type === "animal") {
    return (
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
        <Field label='Animal name'><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></Field>
        <Field label='Emoji'><input className={inputCls} value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })}/></Field>
        <Field label='Fun fact'><input className={inputCls} value={form.fact} onChange={(e) => setForm({ ...form, fact: e.target.value })}/></Field>
      </div>
    )
  }

  if (type === "truefalse") {
    return (
      <div className='grid grid-cols-1 sm:grid-cols-[1fr,160px] gap-3'>
        <Field label='Statement'><input className={inputCls} value={form.statement} onChange={(e) => setForm({ ...form, statement: e.target.value })}/></Field>
        <Field label='Is it true?'>
          <select className={selectCls} value={form.isTrue ? "true" : "false"} onChange={(e) => setForm({ ...form, isTrue: e.target.value === "true" })}>
            <option value='true'>True</option>
            <option value='false'>False</option>
          </select>
        </Field>
      </div>
    )
  }

  return null
}

function ParentContent() {
  const [children, setChildren] = useState([])
  const [activeType, setActiveType] = useState("quiz")
  const [items, setItems] = useState([])
  const [bundles, setBundles] = useState([])
  const [bundleOptions, setBundleOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  const childMap = useMemo(() => Object.fromEntries(children.map((child) => [String(child._id), child.name])), [children])
  const current = TYPES.find((type) => type.key === activeType)

  useEffect(() => {
    parentApi.get("/children")
      .then((result) => setChildren(result.data.children || []))
      .catch((err) => setError(err.response?.data?.message || "Could not load your children"))
  }, [])

  const loadItems = async (type = activeType) => {
    setLoading(true)
    setError("")
    try {
      if (type === "bundles") {
        const result = await parentApi.get("/content/bundles")
        setBundles(result.data.bundles || [])
      } else {
        const result = await parentApi.get(`/content/${type}`)
        setItems(result.data.items || [])
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your content")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadItems(activeType); setForm(null); setNotice("") }, [activeType]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadBundleOptions = async (contentType, gameType) => {
    try {
      const endpoint = contentType === "quiz" ? "quiz" : gameType
      const result = await parentApi.get(`/content/${endpoint}`)
      setBundleOptions(result.data.items || [])
    } catch {
      setBundleOptions([])
    }
  }

  const openNew = () => {
    setForm(blankForm(activeType))
    setNotice("")
    if (activeType === "bundles") loadBundleOptions("quiz", "word-scramble")
  }

  const openEdit = (item) => {
    const next = fromItem(activeType, item)
    setForm(next)
    setNotice("")
    if (activeType === "bundles") loadBundleOptions(next.contentType, next.gameType)
  }

  const closeForm = () => setForm(null)

  const save = async () => {
    if (!form) return
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const common = {
        audienceChildIds: form.audienceChildIds,
        curriculum: { subject: form.subject, class: form.classLevel, chapter: form.chapter },
        isActive: form.isActive
      }
      if (form.kind === "bundles") {
        const body = {
          ...common,
          name: form.name,
          contentType: form.contentType,
          gameType: form.contentType === "game" ? form.gameType : null,
          itemIds: form.itemIds
        }
        if (form._id) await parentApi.put(`/content/bundles/${form._id}`, body)
        else await parentApi.post("/content/bundles", body)
        setNotice("Bundle saved.")
      } else if (form.kind === "story") {
        const fd = new FormData()
        fd.append("audienceChildIds", JSON.stringify(form.audienceChildIds))
        fd.append("curriculum", JSON.stringify(common.curriculum))
        fd.append("isActive", String(form.isActive))
        fd.append("title", form.title)
        fd.append("content", form.content)
        fd.append("category", form.category)
        fd.append("readingLevel", form.readingLevel)
        fd.append("starsAwarded", String(form.starsAwarded))
        fd.append("translations", JSON.stringify({
          en: { title: form.title, content: form.content, moralSummary: "" },
          ur: { title: form.urTitle, content: form.urContent, moralSummary: "" }
        }))
        fd.append("illustrations", JSON.stringify(form.illustrations.filter((item) => item.url.trim())))
        if (form.coverFile) fd.append("coverImage", form.coverFile)
        else if (form.coverImage) fd.append("coverImage", form.coverImage)
        if (form._id) await parentApi.put(`/content/story/${form._id}`, fd)
        else await parentApi.post("/content/story", fd)
        setNotice("Story saved. Flagged stories wait for admin review.")
      } else {
        let body
        if (form.kind === "quiz") body = { ...common, question: form.question, options: form.options.map((o) => o.trim()).filter(Boolean), correctAnswer: Number(form.correctAnswer), category: form.category, difficulty: form.difficulty, image: form.image }
        if (form.kind === "word-scramble") body = { ...common, word: form.word, hint: form.hint, category: form.category, difficulty: form.difficulty }
        if (form.kind === "odd-one-out") body = { ...common, items: splitList(form.itemsText), oddIndex: Number(form.oddIndex), explanation: form.explanation, category: form.category, difficulty: form.difficulty }
        if (form.kind === "pattern-finder") body = { ...common, sequence: splitList(form.sequenceText), options: splitList(form.optionsText), answer: form.answer, category: form.category, difficulty: form.difficulty }
        if (form.kind === "memory-match") body = { ...common, name: form.name, cards: splitList(form.cardsText.replace(/\s+/g, ",")), category: form.category, difficulty: form.difficulty }
        if (form.kind === "animal") body = { ...common, name: form.name, emoji: form.emoji, fact: form.fact }
        if (form.kind === "truefalse") body = { ...common, statement: form.statement, isTrue: form.isTrue }
        if (form._id) await parentApi.put(`/content/${form.kind}/${form._id}`, body)
        else await parentApi.post(`/content/${form.kind}`, body)
        setNotice("Content saved. It is only visible to the children you selected.")
      }
      setForm(null)
      await loadItems(activeType)
    } catch (err) {
      setError(err.response?.data?.message || "Could not save this content")
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (item) => {
    try {
      await parentApi.post(`/content/${activeType}/${item._id}/toggle`)
      await loadItems(activeType)
    } catch (err) {
      setError(err.response?.data?.message || "Could not change this content")
    }
  }

  const remove = async (item) => {
    if (!window.confirm("Delete this content? Children will no longer see it.")) return
    try {
      await parentApi.delete(`/content/${activeType}/${item._id}`)
      await loadItems(activeType)
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this content")
    }
  }

  const removeBundle = async (bundle) => {
    if (!window.confirm("Delete this bundle? The content inside it stays.")) return
    try {
      await parentApi.delete(`/content/bundles/${bundle._id}`)
      await loadItems("bundles")
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this bundle")
    }
  }

  const setBundleType = (contentType) => {
    setForm({ ...form, contentType, itemIds: [] })
    loadBundleOptions(contentType, form.gameType)
  }

  return (
    <ParentLayout
      title='Content for my children'
      subtitle='Create quizzes, games and stories that only your children can see'
      actions={<button type='button' onClick={openNew} className={primaryBtn}><IoAdd className='w-4 h-4'/> New</button>}
    >
      <div className='space-y-4'>
        <KidsPanel floating className='p-4'>
          <p className='text-sm text-gray-700'>You can add learning content for your own children. Every item is checked by the same safety filter used in FlockChat, and anything flagged stays pending until an admin reviews it. Content is never shown to other families.</p>
        </KidsPanel>

        <div className='flex gap-2 overflow-x-auto pb-1' role='tablist' aria-label='Content types'>
          {TYPES.map((type) => (
            <button
              key={type.key}
              type='button'
              role='tab'
              aria-selected={activeType === type.key}
              onClick={() => setActiveType(type.key)}
              className={`ks-focusable min-h-[44px] px-4 rounded-full text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 ${activeType === type.key ? "bg-purple-600 text-white shadow" : "ks-glass ks-glass-strong text-gray-600 hover:text-purple-700"}`}
            >
              <span aria-hidden='true'>{type.icon}</span> {type.label}
            </button>
          ))}
        </div>

        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}
        {notice && <p className='rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700' role='status'>{notice}</p>}

        {form && (
          <KidsPanel solid className='p-4 sm:p-5'>
            <div className='flex items-start justify-between gap-3 mb-3'>
              <div>
                <h2 className='font-bold text-gray-800'>{form._id ? "Edit" : "New"} {current?.label || "content"}</h2>
                <p className='text-xs text-gray-500'>Choose who can see it, then fill in the learning details.</p>
              </div>
              <button type='button' onClick={closeForm} aria-label='Close form' className='w-11 h-11 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 ks-focusable'><IoClose className='w-5 h-5'/></button>
            </div>

            <div className='space-y-4'>
              <div>
                <span className='block text-xs font-semibold text-gray-600 mb-1'>Visible to</span>
                <AudiencePicker children={children} value={form.audienceChildIds} onChange={(ids) => setForm({ ...form, audienceChildIds: ids })}/>
              </div>

              {form.kind === "bundles" ? (
                <div className='space-y-3'>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                    <Field label='Bundle name'><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></Field>
                    <Field label='Content kind'>
                      <select className={selectCls} value={form.contentType} onChange={(e) => setBundleType(e.target.value)}>
                        <option value='quiz'>Quiz questions</option>
                        <option value='game'>Game rounds</option>
                      </select>
                    </Field>
                  </div>
                  {form.contentType === "game" && (
                    <Field label='Game'>
                      <select className={selectCls} value={form.gameType} onChange={(e) => { setForm({ ...form, gameType: e.target.value, itemIds: [] }); loadBundleOptions("game", e.target.value) }}>
                        {GAME_TYPES.map((game) => <option key={game.key} value={game.key}>{game.label}</option>)}
                      </select>
                    </Field>
                  )}
                  <div>
                    <span className='block text-xs font-semibold text-gray-600 mb-1'>Items in this bundle</span>
                    {bundleOptions.length === 0 ? (
                      <p className='text-sm text-gray-500'>Create some {form.contentType === "quiz" ? "quiz questions" : "game rounds"} first.</p>
                    ) : (
                      <div className='flex flex-wrap gap-2'>
                        {bundleOptions.map((item) => {
                          const id = String(item._id)
                          const checked = form.itemIds.includes(id)
                          return (
                            <button
                              key={id}
                              type='button'
                              aria-pressed={checked}
                              onClick={() => setForm({ ...form, itemIds: checked ? form.itemIds.filter((v) => v !== id) : [...form.itemIds, id] })}
                              className={`ks-focusable min-h-[44px] max-w-full px-3 rounded-2xl text-left text-sm font-semibold inline-flex items-center gap-2 ${checked ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-purple-50"}`}
                            >
                              {checked && <IoCheckmarkCircle className='w-4 h-4 shrink-0'/>}
                              <span className='truncate'>{itemTitle(form.contentType === "quiz" ? "quiz" : form.gameType, item)}</span>
                              <StatusChip status={item.status}/>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <TypeFields type={form.kind} form={form} setForm={setForm}/>
                  <CurriculumFields form={form} setForm={setForm}/>
                </>
              )}

              <div className='flex items-center gap-3 flex-wrap'>
                <label className='inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-gray-700'>
                  <input type='checkbox' checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}/> Active
                </label>
                <button type='button' onClick={save} disabled={saving} className={primaryBtn}>{saving ? "Saving…" : "Save content"}</button>
                <button type='button' onClick={closeForm} className={ghostBtn}>Cancel</button>
              </div>
              <p className='text-xs text-gray-500'>Images must be 5MB or smaller. Text is filtered before it becomes visible.</p>
            </div>
          </KidsPanel>
        )}

        <KidsPanel className='p-4'>
          {loading ? (
            <p className='text-center text-gray-500 py-6'>Loading…</p>
          ) : activeType === "bundles" ? (
            bundles.length === 0 ? (
              <p className='text-center text-gray-500 py-6'>No bundles yet. Group your quiz questions or game rounds to assign them later.</p>
            ) : (
              <div className='space-y-2'>
                {bundles.map((bundle) => (
                  <div key={bundle._id} className='bg-white/85 rounded-2xl border border-white/80 p-3 flex items-center justify-between gap-2 min-w-0'>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-2 flex-wrap'>
                        <p className='font-bold text-gray-800 truncate'>{bundle.name}</p>
                        <StatusChip status={bundle.status}/>
                        <span className='text-[11px] font-semibold text-gray-500'>{bundle.contentType === "quiz" ? "Quiz" : bundle.gameType}</span>
                      </div>
                      <p className='text-xs text-gray-500 mt-0.5'>{bundle.itemIds?.length || 0} item(s) · {audienceLabel(bundle, childMap)}</p>
                    </div>
                    <div className='flex items-center gap-1 shrink-0'>
                      <button type='button' onClick={() => openEdit(bundle)} className={editBtn} aria-label={`Edit ${bundle.name}`}><IoCreate className='w-4 h-4'/></button>
                      <button type='button' onClick={() => removeBundle(bundle)} className={dangerBtn} aria-label={`Delete ${bundle.name}`}><IoTrashBin className='w-4 h-4'/></button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : items.length === 0 ? (
            <p className='text-center text-gray-500 py-6'>No {current?.label.toLowerCase()} yet. Tap New to add one.</p>
          ) : (
            <div className='space-y-2'>
              {items.map((item) => (
                <div key={item._id} className='bg-white/85 rounded-2xl border border-white/80 p-3 flex items-center justify-between gap-2 min-w-0'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <p className='font-bold text-gray-800 truncate'>{itemTitle(activeType, item)}</p>
                      <StatusChip status={item.status}/>
                      {item.moderation?.flagged && <span className='text-[11px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700'>Waiting for review</span>}
                    </div>
                    <p className='text-xs text-gray-500 mt-0.5'>{audienceLabel(item, childMap)}{item.curriculum?.subject ? ` · ${item.curriculum.subject}` : ""}</p>
                  </div>
                  <div className='flex items-center gap-1 shrink-0'>
                    {item.status === "ACTIVE" || item.status === "INACTIVE" ? (
                      <button type='button' onClick={() => toggle(item)} className={editBtn} aria-label={item.status === "ACTIVE" ? "Deactivate" : "Activate"}>{item.status === "ACTIVE" ? "Hide" : "Show"}</button>
                    ) : null}
                    <button type='button' onClick={() => openEdit(item)} className={editBtn} aria-label='Edit content'><IoCreate className='w-4 h-4'/></button>
                    <button type='button' onClick={() => remove(item)} className={dangerBtn} aria-label='Delete content'><IoTrashBin className='w-4 h-4'/></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </KidsPanel>
      </div>
    </ParentLayout>
  )
}

export default ParentContent
