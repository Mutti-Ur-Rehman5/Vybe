import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../../App'
import { ClipLoader } from 'react-spinners'
import AdminLayout from '../../components/admin/AdminLayout'

const TABS=["Stories","Quiz Questions","Animals","True/False","Word Scramble","Odd One Out","Pattern Finder","Memory Match","Badges"]
const STORY_CATEGORIES=["moral","adventure","friendship","family","nature","science"]
const QUIZ_CATEGORIES=["generalKnowledge","science","math","moral","nature","history"]
const GAME_CATEGORIES=["general","animals","food","nature","science","math","colors","school","stories"]

const parseList=(value)=>String(value||"").split(",").map(v=>v.trim()).filter(Boolean)

// Presentational class strings only — no behaviour lives here.
const inputCls="ks-input w-full px-3 min-h-[44px] rounded-full text-sm"
const selectCls="ks-input px-3 min-h-[44px] rounded-full text-sm"
const textareaCls="ks-input w-full px-3 py-2 rounded-2xl text-sm resize-none"
const primaryBtn="ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 whitespace-nowrap"
const saveBtn="ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
const cancelBtn="ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold"
const dangerBtn="ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
const panelCls="ks-glass ks-glass-strong rounded-3xl p-4 mb-4"
const listCls="ks-glass ks-glass-strong rounded-3xl p-2 sm:p-3"
const rowCls="bg-white/85 rounded-2xl border border-white/80 p-3 flex items-center justify-between gap-2 min-w-0"
const editBtn="ks-focusable min-h-[44px] px-3 inline-flex items-center rounded-full bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
const delBtn="ks-focusable min-h-[44px] px-3 inline-flex items-center rounded-full bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"

function AdminKidsContent() {
  const [activeTab,setActiveTab]=useState("Stories")
  const [loading,setLoading]=useState(false)
  const [seeding,setSeeding]=useState(false)

  return (
    <AdminLayout title="Kids Content Management" subtitle="Stories, quizzes, game content and badges">
      {/* Tabs */}
      <div className='flex gap-2 mb-6 overflow-x-auto pb-2'>
        {TABS.map(tab=>(
          <button
            key={tab}
            onClick={()=>setActiveTab(tab)}
            aria-pressed={activeTab===tab}
            className={`ks-focusable min-h-[44px] px-4 rounded-full font-semibold text-sm whitespace-nowrap transition-colors ${activeTab===tab?"bg-purple-600 text-white shadow":"ks-glass ks-glass-strong text-gray-600 hover:text-purple-700"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab==="Stories"&&<StoriesTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Quiz Questions"&&<QuizTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Animals"&&<AnimalsTab loading={loading} setLoading={setLoading} seeding={seeding} setSeeding={setSeeding}/>}
      {activeTab==="True/False"&&<TrueFalseTab loading={loading} setLoading={setLoading} seeding={seeding} setSeeding={setSeeding}/>}
      {activeTab==="Word Scramble"&&<WordScrambleTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Odd One Out"&&<OddOneOutTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Pattern Finder"&&<PatternFinderTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Memory Match"&&<MemoryMatchTab loading={loading} setLoading={setLoading}/>}
      {activeTab==="Badges"&&<BadgesTab/>}
    </AdminLayout>
  )
}

function StoriesTab({loading,setLoading}){
  const [stories,setStories]=useState([])
  const [page,setPage]=useState(1)
  const [totalPages,setTotalPages]=useState(1)
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchStories=async (p=1)=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/admin/stories?page=${p}`,{withCredentials:true})
      setStories(result.data.stories)
      setPage(result.data.page)
      setTotalPages(result.data.totalPages)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  useEffect(()=>{fetchStories(page)},[page])

  const blankForm=()=>({
    title:"",content:"",moralSummary:"",
    urTitle:"",urContent:"",urMoralSummary:"",
    category:"moral",readingLevel:"easy",starsAwarded:5,isActive:true,
    coverImage:"",illustrations:[],coverFile:null
  })

  const handleEdit=async (s)=>{
    const t=s.translations||{}
    setForm({
      _id:s._id,
      title:t.en?.title||s.title||"",
      content:t.en?.content||s.content||"",
      moralSummary:t.en?.moralSummary||"",
      urTitle:t.ur?.title||"",
      urContent:t.ur?.content||"",
      urMoralSummary:t.ur?.moralSummary||"",
      category:s.category||"moral",
      readingLevel:s.readingLevel||"easy",
      starsAwarded:s.starsAwarded||5,
      isActive:s.isActive!==false,
      coverImage:s.coverImage||"",
      illustrations:Array.isArray(s.illustrations)?s.illustrations.map(i=>({url:i.url||"",alt:i.alt||"",afterParagraph:i.afterParagraph||0})):[],
      coverFile:null
    })
  }

  const updateIllustration=(index,patch)=>{
    const next=(form.illustrations||[]).map((item,i)=>i===index?{...item,...patch}:item)
    setForm({...form,illustrations:next})
  }

  const addIllustration=()=>{
    if((form.illustrations||[]).length>=4) return
    setForm({...form,illustrations:[...(form.illustrations||[]),{url:"",alt:"",afterParagraph:0}]})
  }

  const removeIllustration=(index)=>{
    setForm({...form,illustrations:(form.illustrations||[]).filter((_,i)=>i!==index)})
  }

  const handleSave=async ()=>{
    setSaving(true)
    try {
      const fd=new FormData()
      const translations={
        en:{title:form.title||"",content:form.content||"",moralSummary:form.moralSummary||""},
        ur:{title:form.urTitle||"",content:form.urContent||"",moralSummary:form.urMoralSummary||""}
      }
      fd.append("title",form.title)
      fd.append("content",form.content)
      fd.append("translations",JSON.stringify(translations))
      fd.append("category",form.category)
      fd.append("readingLevel",form.readingLevel)
      fd.append("starsAwarded",form.starsAwarded)
      fd.append("isActive",form.isActive!==false)
      if(form.coverImage) fd.append("coverImage",form.coverImage)
      const illustrations=(form.illustrations||[])
        .filter(i=>String(i.url||"").trim())
        .map(i=>({url:String(i.url).trim(),alt:String(i.alt||"").trim(),afterParagraph:Math.max(0,parseInt(i.afterParagraph,10)||0)}))
      fd.append("illustrations",JSON.stringify(illustrations))
      if(form.coverFile) fd.append("coverImage",form.coverFile)
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/stories/${form._id}`,fd,{withCredentials:true,headers:{"Content-Type":"multipart/form-data"}})
      }else{
        await axios.post(`${serverUrl}/api/admin/stories`,fd,{withCredentials:true,headers:{"Content-Type":"multipart/form-data"}})
      }
      setForm(null)
      fetchStories(page)
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this story?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/stories/${id}`,{withCredentials:true})
      fetchStories(page)
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Manage moral stories for kids</p>
        <button onClick={()=>setForm(blankForm())} className={primaryBtn}>+ New Story</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <div className='grid md:grid-cols-2 gap-3'>
            <input placeholder="English title" value={form.title||""} onChange={e=>setForm({...form,title:e.target.value})} className={inputCls}/>
            <input placeholder="اردو عنوان (Urdu title)" value={form.urTitle||""} onChange={e=>setForm({...form,urTitle:e.target.value})} dir="rtl" className={`${inputCls} urdu-font`}/>
            <select value={form.category||"moral"} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {STORY_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.readingLevel||"easy"} onChange={e=>setForm({...form,readingLevel:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <input type="number" placeholder="Stars" value={form.starsAwarded||5} onChange={e=>setForm({...form,starsAwarded:parseInt(e.target.value)})} className={inputCls}/>
            <input placeholder="English moral summary" value={form.moralSummary||""} onChange={e=>setForm({...form,moralSummary:e.target.value})} className={inputCls}/>
          </div>
          <textarea placeholder="English story content..." value={form.content||""} onChange={e=>setForm({...form,content:e.target.value})} className={`${textareaCls} mt-3 h-32`}/>
          <input placeholder="اردو اخلاقی سبق (Urdu moral summary)" value={form.urMoralSummary||""} onChange={e=>setForm({...form,urMoralSummary:e.target.value})} dir="rtl" className={`${inputCls} urdu-font mt-3`}/>
          <textarea placeholder="اردو کہانی کا متن (Urdu story content)..." value={form.urContent||""} onChange={e=>setForm({...form,urContent:e.target.value})} dir="rtl" className={`${textareaCls} urdu-font mt-3 h-32`}/>
          <div className='flex items-center gap-3 mt-3'>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>

          <div className='mt-4 border-t border-purple-100 pt-3'>
            <h4 className='font-bold text-gray-800 text-sm mb-2'>Story artwork</h4>
            <div className='grid md:grid-cols-2 gap-3'>
              <label className='text-sm'>
                Cover image URL
                <input placeholder="/kids/stories/cover.svg" value={form.coverImage||""} onChange={e=>setForm({...form,coverImage:e.target.value})} className={`${inputCls} mt-1`}/>
              </label>
              <label className='text-sm'>
                Or upload cover
                <input type="file" accept="image/*" onChange={e=>setForm({...form,coverFile:e.target.files?.[0]||null})} className={`${inputCls} mt-1 py-2`}/>
              </label>
            </div>
            {(form.coverFile||form.coverImage)&&(
              <img src={form.coverFile?URL.createObjectURL(form.coverFile):form.coverImage} alt="Cover preview" className='mt-2 h-20 w-32 object-cover rounded-xl border border-white/80'/>
            )}

            <div className='flex items-center justify-between gap-2 mt-3'>
              <p className='text-xs text-gray-500'>Illustrations (max 4). “After paragraph” is the paragraph number the image follows.</p>
              <button type="button" onClick={addIllustration} disabled={(form.illustrations||[]).length>=4} className={primaryBtn}>+ Add image</button>
            </div>
            <div className='space-y-2 mt-2'>
              {(form.illustrations||[]).map((ill,i)=>(
                <div key={i} className='grid md:grid-cols-[1fr_1fr_90px_auto] gap-2 items-center bg-white/70 rounded-2xl p-2'>
                  <input placeholder="Image URL" value={ill.url||""} onChange={e=>updateIllustration(i,{url:e.target.value})} className={inputCls}/>
                  <input placeholder="Alt text" value={ill.alt||""} onChange={e=>updateIllustration(i,{alt:e.target.value})} className={inputCls}/>
                  <input type="number" min="0" placeholder="After ¶" value={ill.afterParagraph||0} onChange={e=>updateIllustration(i,{afterParagraph:e.target.value})} className={inputCls}/>
                  <button type="button" onClick={()=>removeIllustration(i)} className={delBtn}>Remove</button>
                </div>
              ))}
              {(form.illustrations||[]).length===0&&<p className='text-xs text-gray-500'>No illustrations yet.</p>}
            </div>
          </div>

          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='space-y-2'>
            {stories.map(s=>(
              <div key={s._id} className={rowCls}>
                <div className='flex-1 min-w-0'>
                  <p className='font-bold text-gray-800 truncate'>{s.title}</p>
                  <div className='flex gap-2 mt-1 flex-wrap'>
                    <span className='text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full'>{s.category}</span>
                    <span className='text-xs text-gray-500'>⭐ {s.starsAwarded}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.isActive?"bg-green-100 text-green-700":"bg-gray-100 text-gray-600"}`}>{s.isActive?"Active":"Inactive"}</span>
                  </div>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>handleEdit(s)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(s._id)} className={delBtn}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totalPages>1&&(
        <div className='flex justify-center items-center gap-2 mt-6 flex-wrap'>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Prev</button>
          <span className='px-2 text-sm text-gray-600'>Page {page}/{totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Next</button>
        </div>
      )}
    </div>
  )
}

function QuizTab({loading,setLoading}){
  const [questions,setQuestions]=useState([])
  const [page,setPage]=useState(1)
  const [totalPages,setTotalPages]=useState(1)
  const [filter,setFilter]=useState("")
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchQ=async (p=1)=>{
    setLoading(true)
    try {
      const url=filter?`${serverUrl}/api/admin/quiz?page=${p}&category=${filter}`:`${serverUrl}/api/admin/quiz?page=${p}`
      const result=await axios.get(url,{withCredentials:true})
      setQuestions(result.data.questions)
      setPage(result.data.page)
      setTotalPages(result.data.totalPages)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  useEffect(()=>{fetchQ(page)},[page,filter])

  const handleSave=async ()=>{
    setSaving(true)
    try {
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/quiz/${form._id}`,form,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/quiz`,form,{withCredentials:true})
      }
      setForm(null)
      fetchQ(page)
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this question?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/quiz/${id}`,{withCredentials:true})
      fetchQ(page)
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <div className='flex gap-2'>
          <select value={filter} onChange={e=>setFilter(e.target.value)} className={selectCls}>
            <option value="">All Categories</option>
            {QUIZ_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={()=>setForm({question:"",options:["","","",""],correctAnswer:0,category:"generalKnowledge",difficulty:"easy",starsAwarded:1,isActive:true,image:""})} className={primaryBtn}>+ New Question</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <input placeholder="Question" value={form.question||""} onChange={e=>setForm({...form,question:e.target.value})} className={`${inputCls} mb-3`}/>
          <div className='grid md:grid-cols-2 gap-3 mb-3'>
            <label className='text-sm'>
              Image URL (optional)
              <input placeholder="/kids/quiz/space.svg" value={form.image||""} onChange={e=>setForm({...form,image:e.target.value})} className={`${inputCls} mt-1`}/>
            </label>
            {form.image&&<img src={form.image} alt="Question image preview" className='h-16 w-24 object-cover rounded-xl border border-white/80 self-end'/>}
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3'>
            {form.options?.map((opt,i)=>(
              <div key={i} className='flex items-center gap-2'>
                <input type="radio" name="correct" checked={form.correctAnswer===i} onChange={()=>setForm({...form,correctAnswer:i})} aria-label={`Option ${i+1} is the correct answer`} className='w-6 h-6 accent-green-600 shrink-0'/>
                <input placeholder={`Option ${i+1}`} value={opt} onChange={e=>{const opts=[...form.options];opts[i]=e.target.value;setForm({...form,options:opts})}} className={inputCls}/>
              </div>
            ))}
          </div>
          <div className='flex flex-wrap gap-2 items-center'>
            <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {QUIZ_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.difficulty} onChange={e=>setForm({...form,difficulty:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <input type="number" placeholder="Stars" value={form.starsAwarded||1} onChange={e=>setForm({...form,starsAwarded:parseInt(e.target.value)})} className={`${inputCls} w-24`}/>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <p className='text-xs text-gray-500 mt-2'>● = correct answer</p>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='space-y-2'>
            {questions.map(q=>(
              <div key={q._id} className={rowCls}>
                <div className='flex-1 min-w-0'>
                  <p className='font-bold text-gray-800 truncate'>{q.question}</p>
                  <div className='flex gap-2 mt-1 flex-wrap'>
                    <span className='text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full'>{q.category}</span>
                    <span className='text-xs text-gray-500'>⭐ {q.starsAwarded}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${q.isActive!==false?"bg-green-100 text-green-700":"bg-gray-100 text-gray-600"}`}>{q.isActive!==false?"Active":"Inactive"}</span>
                  </div>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>setForm(q)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(q._id)} className={delBtn}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {totalPages>1&&(
        <div className='flex justify-center items-center gap-2 mt-6 flex-wrap'>
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Prev</button>
          <span className='px-2 text-sm text-gray-600'>Page {page}/{totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className='ks-glass ks-glass-strong ks-btn ks-focusable min-h-[44px] px-4 rounded-full text-sm disabled:opacity-40'>Next</button>
        </div>
      )}
    </div>
  )
}

function AnimalsTab({loading,setLoading,seeding,setSeeding}){
  const [animals,setAnimals]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchAnimals=async ()=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/admin/games/animals`,{withCredentials:true})
      setAnimals(result.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  useEffect(()=>{fetchAnimals()},[])

  const handleSeed=async ()=>{
    setSeeding(true)
    try {
      await axios.post(`${serverUrl}/api/admin/seed/games`,{},{withCredentials:true})
      fetchAnimals()
    } catch (error) {console.log(error)}
    setSeeding(false)
  }

  const handleSave=async ()=>{
    setSaving(true)
    try {
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/animals/${form._id}`,form,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/animals`,form,{withCredentials:true})
      }
      setForm(null)
      fetchAnimals()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this animal?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/animals/${id}`,{withCredentials:true})
      fetchAnimals()
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <div className='flex items-center gap-2 flex-wrap'>
          <p className='text-sm text-gray-600'>DB: {animals.length} animals</p>
          {animals.length===0&&<button onClick={handleSeed} disabled={seeding} className='ks-focusable min-h-[44px] px-4 inline-flex items-center bg-amber-500 text-white rounded-full text-xs font-semibold hover:bg-amber-600 disabled:opacity-50'>{seeding?<ClipLoader size={12} color="white"/>:"Seed from hardcoded data"}</button>}
        </div>
        <button onClick={()=>setForm({name:"",emoji:"",fact:"",isActive:true})} className={primaryBtn}>+ New Animal</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <input placeholder="Name" value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})} className={inputCls}/>
            <input placeholder="Emoji" value={form.emoji||""} onChange={e=>setForm({...form,emoji:e.target.value})} className={inputCls}/>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <input placeholder="Fun fact" value={form.fact||""} onChange={e=>setForm({...form,fact:e.target.value})} className={`${inputCls} mt-2`}/>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='grid md:grid-cols-2 gap-2'>
            {animals.map(a=>(
              <div key={a._id} className={rowCls}>
                <div className='flex items-center gap-3 min-w-0'>
                  <span className='text-2xl shrink-0'>{a.emoji}</span>
                  <div className='min-w-0'>
                    <p className='font-bold text-gray-800 text-sm'>{a.name}</p>
                    <p className='text-xs text-gray-500 truncate max-w-full'>{a.fact}</p>
                  </div>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>setForm(a)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(a._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TrueFalseTab({loading,setLoading,seeding,setSeeding}){
  const [items,setItems]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchItems=async ()=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/admin/games/truefalse`,{withCredentials:true})
      setItems(result.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }

  useEffect(()=>{fetchItems()},[])

  const handleSeed=async ()=>{
    setSeeding(true)
    try {
      await axios.post(`${serverUrl}/api/admin/seed/games`,{},{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
    setSeeding(false)
  }

  const handleSave=async ()=>{
    setSaving(true)
    try {
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/truefalse/${form._id}`,form,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/truefalse`,form,{withCredentials:true})
      }
      setForm(null)
      fetchItems()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this statement?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/truefalse/${id}`,{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <div className='flex items-center gap-2 flex-wrap'>
          <p className='text-sm text-gray-600'>DB: {items.length} statements</p>
          {items.length===0&&<button onClick={handleSeed} disabled={seeding} className='ks-focusable min-h-[44px] px-4 inline-flex items-center bg-amber-500 text-white rounded-full text-xs font-semibold hover:bg-amber-600 disabled:opacity-50'>{seeding?<ClipLoader size={12} color="white"/>:"Seed from hardcoded data"}</button>}
        </div>
        <button onClick={()=>setForm({statement:"",isTrue:true,isActive:true})} className={primaryBtn}>+ New Statement</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <input placeholder="Statement" value={form.statement||""} onChange={e=>setForm({...form,statement:e.target.value})} className={`${inputCls} mb-3`}/>
          <div className='flex flex-wrap gap-4 items-center'>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'>
              <input type="radio" name="tf" checked={form.isTrue===true} onChange={()=>setForm({...form,isTrue:true})} className='w-5 h-5 accent-green-600'/>
              True
            </label>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'>
              <input type="radio" name="tf" checked={form.isTrue===false} onChange={()=>setForm({...form,isTrue:false})} className='w-5 h-5 accent-red-600'/>
              False
            </label>
            <label className='flex items-center gap-2 text-sm min-h-[44px] ml-0 sm:ml-4'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='space-y-2'>
            {items.map(t=>(
              <div key={t._id} className={rowCls}>
                <div className='flex items-center gap-3 flex-1 min-w-0'>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${t.isTrue?"bg-green-100 text-green-700":"bg-red-100 text-red-700"}`}>{t.isTrue?"T":"F"}</span>
                  <p className='text-sm text-gray-800 truncate'>{t.statement}</p>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>setForm(t)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(t._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function BadgesTab(){
  const [data,setData]=useState(null)
  const [loading,setLoading]=useState(true)
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)
  const [confirm,setConfirm]=useState(null)
  const [msg,setMsg]=useState("")

  const fetchBadges=async ()=>{
    setLoading(true)
    try {
      const result=await axios.get(`${serverUrl}/api/admin/mgmt/badge-definitions`,{withCredentials:true})
      setData(result.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }
  useEffect(()=>{ fetchBadges() },[])

  const saveBadge=async ()=>{
    setSaving(true)
    setMsg("")
    try {
      if(form._id){
        const {_id,...body}=form
        await axios.put(`${serverUrl}/api/admin/mgmt/badge-definitions/${_id}`,body,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/mgmt/badge-definitions`,form,{withCredentials:true})
      }
      setForm(null)
      await fetchBadges()
    } catch (error) {setMsg(error.response?.data?.message||"Save failed")}
    setSaving(false)
  }

  const deleteBadge=async ()=>{
    if(!confirm) return
    try {
      await axios.delete(`${serverUrl}/api/admin/mgmt/badge-definitions/${confirm._id}`,{withCredentials:true})
      setConfirm(null)
      await fetchBadges()
    } catch (error) {setMsg(error.response?.data?.message||"Delete failed")}
  }

  const blankForm={badgeId:"",name:"",starsRequired:0,icon:"🏆",description:"",isActive:true}

  if(loading) return <div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>

  return (
    <div>
      <div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Create, edit, and delete badge definitions used to reward kids.</p>
        <button onClick={()=>{setMsg("");setForm(blankForm)}} className={primaryBtn}>+ New Badge</button>
      </div>

      {msg&&<p className='ks-glass ks-glass-strong rounded-full px-4 py-2 text-red-600 text-sm font-semibold mb-3'>{msg}</p>}

      {form&&(
        <div className={panelCls}>
          <h3 className='font-bold text-gray-800 mb-3'>{form._id?"Edit Badge":"New Badge"}</h3>
          <div className='grid md:grid-cols-2 gap-3 mb-3'>
            {!form._id&&<label className='text-sm'>Badge ID<input value={form.badgeId||""} onChange={e=>setForm({...form,badgeId:e.target.value})} placeholder="e.g. rocket_rider" disabled={saving} className={`${inputCls} mt-1`}/></label>}
            <label className='text-sm'>Name<input value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})} disabled={saving} className={`${inputCls} mt-1`}/></label>
            <label className='text-sm'>Stars Required<input type="number" value={form.starsRequired||0} onChange={e=>setForm({...form,starsRequired:Number(e.target.value)})} disabled={saving} className={`${inputCls} mt-1`}/></label>
            <label className='text-sm'>Icon<select value={form.icon} onChange={e=>setForm({...form,icon:e.target.value})} disabled={saving} className={`${selectCls} mt-1 w-full`}>
              {["🏆","⭐","🌟","📚","🧠","🎨","🚀","🦁","🌈","🐾"].map(i=><option key={i} value={i}>{i}</option>)}
            </select></label>
          </div>
          <label className='text-sm block mb-3'>Description<textarea value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})} disabled={saving} className={`${textareaCls} mt-1`} rows={2}/></label>
          <label className='flex items-center gap-2 text-sm mb-4 min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})} disabled={saving}/> Active</label>
          <div className='flex flex-wrap gap-2'>
            <button onClick={saveBadge} disabled={saving} className={primaryBtn}>{saving?<ClipLoader size={16} color="white"/>:(form._id?"Save Changes":"Create Badge")}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      <div className='grid md:grid-cols-3 gap-3'>
        {data?.badges?.map(b=>(
          <div key={b._id||b.badgeId} className='bg-white/85 rounded-2xl border border-white/80 p-4 text-center relative'>
            {!b.isActive&&<span className='absolute top-2 right-2 text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full'>Inactive</span>}
            <span className='text-3xl block mb-2'>{b.icon}</span>
            <p className='font-bold text-gray-800'>{b.name}</p>
            <p className='text-xs text-gray-500'>⭐ {b.starsRequired}+ stars · <span className='text-purple-700 font-semibold'>Earned by {data?.stats?.[b.badgeId]||0} kids</span></p>
            {b.description&&<p className='text-xs text-gray-500 mt-1'>{b.description}</p>}
            <div className='flex gap-2 mt-3 justify-center flex-wrap'>
              <button onClick={()=>{setMsg("");setForm({...b})}} className={editBtn}>Edit</button>
              <button onClick={()=>setConfirm(b)} className={delBtn}>Delete</button>
            </div>
          </div>
        ))}
        {data?.badges?.length===0&&<p className='text-gray-600 col-span-3 text-center py-6'>No badges yet. Create one.</p>}
      </div>

      {confirm&&(
        <div className='fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4' onClick={()=>setConfirm(null)}>
          <div className='ks-glass ks-glass-strong ks-floating rounded-3xl p-6 max-w-sm w-full' onClick={e=>e.stopPropagation()}>
            <h3 className='font-bold text-gray-800 text-lg mb-2'>Delete Badge</h3>
            <p className='text-gray-600 text-sm mb-4'>Are you sure you want to delete the badge "{confirm.name}"? This cannot be undone.</p>
            <div className='flex gap-2 justify-end'>
              <button onClick={()=>setConfirm(null)} className={cancelBtn}>Cancel</button>
              <button onClick={deleteBadge} className={dangerBtn}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function WordScrambleTab({loading,setLoading}){
  const [items,setItems]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchItems=async ()=>{
    setLoading(true)
    try {
      const r=await axios.get(`${serverUrl}/api/admin/games/wordscramble`,{withCredentials:true})
      setItems(r.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }
  useEffect(()=>{fetchItems()},[])

  const blank=()=>({word:"",hint:"",category:"general",difficulty:"easy",isActive:true})

  const handleSave=async ()=>{
    setSaving(true)
    try {
      const { _id, ...rest } = form
      const body={...rest,word:String(form.word||"").toUpperCase()}
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/wordscramble/${form._id}`,body,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/wordscramble`,body,{withCredentials:true})
      }
      setForm(null)
      fetchItems()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this word?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/wordscramble/${id}`,{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Words used for the Word Scramble game ({items.length} total)</p>
        <button onClick={()=>setForm(blank())} className={primaryBtn}>+ New Word</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <div className='grid md:grid-cols-2 gap-3'>
            <input placeholder="Word (uppercase)" value={form.word||""} onChange={e=>setForm({...form,word:e.target.value})} className={inputCls}/>
            <input placeholder="Hint emoji (optional)" value={form.hint||""} onChange={e=>setForm({...form,hint:e.target.value})} className={inputCls}/>
            <select value={form.category||"general"} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {GAME_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.difficulty||"easy"} onChange={e=>setForm({...form,difficulty:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='grid md:grid-cols-3 gap-2'>
            {items.map(w=>(
              <div key={w._id} className={rowCls}>
                <div className='flex items-center gap-2 min-w-0'>
                  <span className='text-xl shrink-0'>{w.hint||"🔤"}</span>
                  <div className='min-w-0'>
                    <p className='font-bold text-gray-800 text-sm truncate'>{w.word}</p>
                    <p className='text-xs text-gray-500'>{w.category} · {w.difficulty}</p>
                  </div>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>setForm({...w})} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(w._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
            {items.length===0&&<p className='text-gray-600 col-span-3 text-center py-6'>No words yet. Add one or run <code>npm run seed:games</code>.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

function OddOneOutTab({loading,setLoading}){
  const [items,setItems]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchItems=async ()=>{
    setLoading(true)
    try {
      const r=await axios.get(`${serverUrl}/api/admin/games/oddoneout`,{withCredentials:true})
      setItems(r.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }
  useEffect(()=>{fetchItems()},[])

  const blank=()=>({itemsStr:"",oddIndex:0,explanation:"",category:"general",difficulty:"easy",isActive:true})
  const handleEdit=(o)=>setForm({itemsStr:(o.items||[]).join(", "),oddIndex:o.oddIndex,explanation:o.explanation||"",category:o.category||"general",difficulty:o.difficulty||"easy",isActive:o.isActive!==false})

  const handleSave=async ()=>{
    setSaving(true)
    try {
      const list=parseList(form.itemsStr)
      if(list.length<3){alert("List needs at least 3 items (comma separated)");setSaving(false);return}
      if(Number(form.oddIndex)>=list.length){alert("Select which item is the odd one");setSaving(false);return}
      const body={items:list,oddIndex:Number(form.oddIndex),explanation:form.explanation,category:form.category,difficulty:form.difficulty,isActive:form.isActive}
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/oddoneout/${form._id}`,body,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/oddoneout`,body,{withCredentials:true})
      }
      setForm(null)
      fetchItems()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this set?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/oddoneout/${id}`,{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
  }

  const list=parseList(form?.itemsStr)

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Sets for Odd One Out ({items.length} total). Enter items comma separated.</p>
        <button onClick={()=>setForm(blank())} className={primaryBtn}>+ New Set</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <input placeholder="Items, comma separated (e.g. 🍎, 🍌, 🍇, 🚗)" value={form.itemsStr} onChange={e=>setForm({...form,itemsStr:e.target.value})} className={`${inputCls} mb-3`}/>
          <p className='text-xs text-gray-500 mb-1'>Which one is the odd one?</p>
          <div className='flex flex-wrap gap-2 mb-3'>
            {list.map((it,i)=>(
              <button key={i} onClick={()=>setForm({...form,oddIndex:i})} className={`ks-option ks-focusable min-h-[44px] px-4 rounded-full text-sm ${Number(form.oddIndex)===i?"ks-option-selected font-bold":""}`}>{i}: {it}</button>
            ))}
          </div>
          <input placeholder="Explanation (optional)" value={form.explanation||""} onChange={e=>setForm({...form,explanation:e.target.value})} className={`${inputCls} mb-3`}/>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <select value={form.category||"general"} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {GAME_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.difficulty||"easy"} onChange={e=>setForm({...form,difficulty:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='space-y-2'>
            {items.map(o=>(
              <div key={o._id} className={rowCls}>
                <div className='flex-1 min-w-0'>
                  <p className='text-sm text-gray-800 truncate'>{(o.items||[]).map((it,i)=>`${it}${i===o.oddIndex?" ❓":""}`).join(" ")}</p>
                  <p className='text-xs text-gray-500'>{o.category} · {o.difficulty} {o.explanation?`· ${o.explanation}`:""}</p>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>handleEdit(o)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(o._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
            {items.length===0&&<p className='text-gray-600 text-center py-6'>No sets yet. Add one or run <code>npm run seed:games</code>.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

function PatternFinderTab({loading,setLoading}){
  const [items,setItems]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchItems=async ()=>{
    setLoading(true)
    try {
      const r=await axios.get(`${serverUrl}/api/admin/games/patternfinder`,{withCredentials:true})
      setItems(r.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }
  useEffect(()=>{fetchItems()},[])

  const blank=()=>({sequenceStr:"",answer:"",optionsStr:"",category:"general",difficulty:"easy",isActive:true})
  const handleEdit=(p)=>setForm({sequenceStr:(p.sequence||[]).join(", "),answer:p.answer||"",optionsStr:(p.options||[]).join(", "),category:p.category||"general",difficulty:p.difficulty||"easy",isActive:p.isActive!==false})

  const handleSave=async ()=>{
    setSaving(true)
    try {
      const sequence=parseList(form.sequenceStr)
      const options=parseList(form.optionsStr)
      if(sequence.length<3){alert("Sequence needs at least 3 items");setSaving(false);return}
      if(options.length<2){alert("Need at least 2 options");setSaving(false);return}
      if(!options.includes(String(form.answer).trim())){alert("The answer must be one of the options");setSaving(false);return}
      const body={sequence,answer:String(form.answer).trim(),options,category:form.category,difficulty:form.difficulty,isActive:form.isActive}
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/patternfinder/${form._id}`,body,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/patternfinder`,body,{withCredentials:true})
      }
      setForm(null)
      fetchItems()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this pattern?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/patternfinder/${id}`,{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Patterns for Pattern Finder ({items.length} total). Entries are comma separated.</p>
        <button onClick={()=>setForm(blank())} className={primaryBtn}>+ New Pattern</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <input placeholder="Sequence (e.g. 🔴, 🔵, 🔴, 🔵)" value={form.sequenceStr} onChange={e=>setForm({...form,sequenceStr:e.target.value})} className={`${inputCls} mb-3`}/>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3'>
            <input placeholder="Correct answer" value={form.answer} onChange={e=>setForm({...form,answer:e.target.value})} className={inputCls}/>
            <input placeholder="Options (e.g. 🔴, 🔵, 🟢)" value={form.optionsStr} onChange={e=>setForm({...form,optionsStr:e.target.value})} className={inputCls}/>
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
            <select value={form.category||"general"} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {GAME_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.difficulty||"easy"} onChange={e=>setForm({...form,difficulty:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='space-y-2'>
            {items.map(p=>(
              <div key={p._id} className={rowCls}>
                <div className='flex-1 min-w-0'>
                  <p className='text-sm text-gray-800 truncate'>{(p.sequence||[]).join(" ")} <span className='text-purple-700 font-bold'>→ {p.answer}</span></p>
                  <p className='text-xs text-gray-500'>{p.category} · {p.difficulty} · options: {(p.options||[]).join(" / ")}</p>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>handleEdit(p)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(p._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
            {items.length===0&&<p className='text-gray-600 text-center py-6'>No patterns yet. Add one or run <code>npm run seed:games</code>.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

function MemoryMatchTab({loading,setLoading}){
  const [items,setItems]=useState([])
  const [form,setForm]=useState(null)
  const [saving,setSaving]=useState(false)

  const fetchItems=async ()=>{
    setLoading(true)
    try {
      const r=await axios.get(`${serverUrl}/api/admin/games/memorymatch`,{withCredentials:true})
      setItems(r.data)
    } catch (error) {console.log(error)}
    setLoading(false)
  }
  useEffect(()=>{fetchItems()},[])

  const blank=()=>({name:"",cardsStr:"",category:"general",difficulty:"easy",isActive:true})
  const handleEdit=(m)=>setForm({name:m.name||"",cardsStr:(m.cards||[]).join(", "),category:m.category||"general",difficulty:m.difficulty||"easy",isActive:m.isActive!==false})

  const handleSave=async ()=>{
    setSaving(true)
    try {
      const cards=parseList(form.cardsStr)
      if(cards.length<3||cards.length>8){alert("A card set needs 3 to 8 emoji (each becomes a pair)");setSaving(false);return}
      const body={name:form.name,cards,category:form.category,difficulty:form.difficulty,isActive:form.isActive}
      if(form._id){
        await axios.put(`${serverUrl}/api/admin/games/memorymatch/${form._id}`,body,{withCredentials:true})
      }else{
        await axios.post(`${serverUrl}/api/admin/games/memorymatch`,body,{withCredentials:true})
      }
      setForm(null)
      fetchItems()
    } catch (error) {console.log(error)}
    setSaving(false)
  }

  const handleDelete=async (id)=>{
    if(!confirm("Delete this card set?")) return
    try {
      await axios.delete(`${serverUrl}/api/admin/games/memorymatch/${id}`,{withCredentials:true})
      fetchItems()
    } catch (error) {console.log(error)}
  }

  return (
    <div>
      <div className='flex flex-wrap justify-between items-center gap-3 mb-4'>
        <p className='text-sm text-gray-600'>Card sets for Memory Match ({items.length} total). 3-8 emoji, comma separated.</p>
        <button onClick={()=>setForm(blank())} className={primaryBtn}>+ New Set</button>
      </div>

      {form&&(
        <div className={panelCls}>
          <div className='grid md:grid-cols-2 gap-3'>
            <input placeholder="Set name (e.g. Fruits)" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className={inputCls}/>
            <input placeholder="Emoji cards (e.g. 🍎, 🍌, 🍇, 🍉)" value={form.cardsStr} onChange={e=>setForm({...form,cardsStr:e.target.value})} className={inputCls}/>
            <select value={form.category||"general"} onChange={e=>setForm({...form,category:e.target.value})} className={selectCls}>
              {GAME_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.difficulty||"easy"} onChange={e=>setForm({...form,difficulty:e.target.value})} className={selectCls}>
              <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
            </select>
            <label className='flex items-center gap-2 text-sm min-h-[44px]'><input type="checkbox" className='w-5 h-5 accent-purple-600' checked={form.isActive!==false} onChange={e=>setForm({...form,isActive:e.target.checked})}/> Active</label>
          </div>
          <div className='flex flex-wrap gap-2 mt-3'>
            <button onClick={handleSave} disabled={saving} className={saveBtn}>{saving?<ClipLoader size={14} color="white"/>:"Save"}</button>
            <button onClick={()=>setForm(null)} className={cancelBtn}>Cancel</button>
          </div>
        </div>
      )}

      {loading?<div className='text-center py-10'><ClipLoader size={30} color="#7c3aed"/></div>:(
        <div className={listCls}>
          <div className='grid md:grid-cols-3 gap-2'>
            {items.map(m=>(
              <div key={m._id} className={rowCls}>
                <div className='min-w-0'>
                  <p className='font-bold text-gray-800 text-sm truncate'>{m.name}</p>
                  <p className='text-xs text-gray-500 truncate'>{(m.cards||[]).join(" ")}</p>
                </div>
                <div className='flex gap-2 ml-2 shrink-0'>
                  <button onClick={()=>handleEdit(m)} className={editBtn}>Edit</button>
                  <button onClick={()=>handleDelete(m._id)} className={delBtn}>Del</button>
                </div>
              </div>
            ))}
            {items.length===0&&<p className='text-gray-600 col-span-3 text-center py-6'>No card sets yet. Add one or run <code>npm run seed:games</code>.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminKidsContent
