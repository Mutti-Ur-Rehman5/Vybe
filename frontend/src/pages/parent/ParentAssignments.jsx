import React, { useEffect, useMemo, useState } from "react"
import { IoAdd, IoCheckmarkCircle, IoClose, IoCreate, IoTrashBin } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import parentApi from "../../parentApi"

const inputCls = "ks-input w-full px-3 min-h-[44px] rounded-full text-sm"
const selectCls = "ks-input px-3 min-h-[44px] rounded-full text-sm"
const textareaCls = "ks-input w-full px-3 py-2 rounded-2xl text-sm resize-none"
const primaryBtn = "ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 inline-flex items-center gap-1"
const ghostBtn = "ks-btn ks-focusable min-h-[44px] px-4 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold inline-flex items-center gap-1"
const dangerBtn = "ks-focusable min-h-[44px] px-3 inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
const editBtn = "ks-focusable min-h-[44px] px-3 inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"

const TYPE_META = {
  quiz: { icon: "🧠", label: "Quiz" },
  story: { icon: "📖", label: "Story" },
  game: { icon: "🎮", label: "Game" },
  free: { icon: "⭐", label: "Task" }
}

const GAME_TYPES = [
  { key: "word-scramble", label: "Word Scramble" },
  { key: "odd-one-out", label: "Odd One Out" },
  { key: "pattern-finder", label: "Pattern Finder" },
  { key: "memory-match", label: "Memory Match" },
  { key: "animal", label: "Guess the Animal" },
  { key: "truefalse", label: "True or False" }
]

const STATUS_LABEL = {
  PENDING: "To do",
  OVERDUE: "Overdue",
  AWAITING_PARENT: "Waiting for you",
  DONE: "Done"
}

const STATUS_TONE = {
  PENDING: "bg-blue-100 text-blue-700",
  OVERDUE: "bg-rose-100 text-rose-700",
  AWAITING_PARENT: "bg-amber-100 text-amber-700",
  DONE: "bg-green-100 text-green-700"
}

const formatDue = (dueDate) => {
  if (!dueDate) return "No due date"
  try {
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(dueDate))
  } catch {
    return "No due date"
  }
}

// "YYYY-MM-DD" -> ISO; "" clears the due date. Kept as a plain date input so the
// form stays compact on mobile.
const toIsoDate = (value) => {
  if (!value) return ""
  const date = new Date(`${value}T23:59:00`)
  return Number.isNaN(date.getTime()) ? "" : date.toISOString()
}

const toDateInput = (dueDate) => {
  if (!dueDate) return ""
  const date = new Date(dueDate)
  if (Number.isNaN(date.getTime())) return ""
  return date.toISOString().slice(0, 10)
}

const completionFor = (assignment, childId) => {
  return (assignment.completions || []).find((item) => String(item.childId) === String(childId)) || null
}

const completionStatus = (assignment, completion) => {
  if (completion?.status === "DONE") return "DONE"
  if (completion?.status === "AWAITING_PARENT") return "AWAITING_PARENT"
  if (assignment.dueDate && new Date(assignment.dueDate).getTime() < Date.now()) return "OVERDUE"
  return "PENDING"
}

const blankForm = (type = "free") => ({
  _id: null,
  type,
  title: "",
  instructions: "",
  childIds: [],
  dueDate: "",
  starReward: 5,
  quizBundleId: "",
  storyId: "",
  gameType: "word-scramble",
  targetScore: 3,
  isActive: true,
  imageFile: null,
  image: ""
})

const fromAssignment = (assignment) => ({
  _id: assignment._id,
  type: assignment.type,
  title: assignment.title || "",
  instructions: assignment.instructions || "",
  childIds: (assignment.children || []).map((child) => String(child._id)),
  dueDate: toDateInput(assignment.dueDate),
  starReward: assignment.starReward || 5,
  quizBundleId: assignment.quizBundle?._id ? String(assignment.quizBundle._id) : "",
  storyId: assignment.story?._id ? String(assignment.story._id) : "",
  gameType: assignment.gameType || "word-scramble",
  targetScore: assignment.targetScore || 3,
  isActive: assignment.status !== "ARCHIVED",
  imageFile: null,
  image: assignment.image || ""
})

function Field({ label, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className='block text-xs font-semibold text-gray-600 mb-1'>{label}</span>
      {children}
    </label>
  )
}

function ChildPicker({ children, value, onChange }) {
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

function AssignmentForm({ form, setForm, children, bundles, stories, saving, onSave, onClose }) {
  const set = (patch) => setForm({ ...form, ...patch })
  const editing = Boolean(form._id)
  const selected = new Set(form.childIds)

  // Only show quiz bundles / stories that are shared with every selected child.
  // The server enforces the same rule, this just avoids a failed save.
  const isShared = (item) => {
    if (selected.size === 0) return true
    const audience = new Set((item.audienceChildIds || []).map(String))
    return form.childIds.every((id) => audience.has(id))
  }
  const quizOptions = bundles.filter((bundle) => bundle.contentType === "quiz" && bundle.status === "ACTIVE" && isShared(bundle))
  const storyOptions = stories.filter((story) => story.status === "ACTIVE" && isShared(story))

  return (
    <KidsPanel solid className='p-4 sm:p-5'>
      <div className='flex items-start justify-between gap-3 mb-3'>
        <div>
          <h2 className='font-bold text-gray-800'>{editing ? "Edit assignment" : "New assignment"}</h2>
          <p className='text-xs text-gray-500'>Choose the children, then what they need to do.</p>
        </div>
        <button type='button' onClick={onClose} aria-label='Close form' className='w-11 h-11 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 ks-focusable'><IoClose className='w-5 h-5'/></button>
      </div>

      <div className='space-y-4'>
        <div>
          <span className='block text-xs font-semibold text-gray-600 mb-1'>Assign to</span>
          <ChildPicker children={children} value={form.childIds} onChange={(ids) => set({ childIds: ids })}/>
        </div>

        <Field label='Title'>
          <input className={inputCls} maxLength={160} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder='e.g. Practise addition'/>
        </Field>

        <Field label='Instructions (optional)'>
          <textarea rows={3} className={textareaCls} maxLength={2000} value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} placeholder='Tell your child what to do'/>
        </Field>

        <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
          <Field label='Due date (optional)'>
            <input type='date' className={inputCls} value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })}/>
          </Field>
          <Field label='Star reward'>
            <input type='number' min='1' max='50' className={inputCls} value={form.starReward} onChange={(e) => set({ starReward: e.target.value })}/>
          </Field>
          <Field label='Type'>
            <select className={selectCls} value={form.type} disabled={editing} onChange={(e) => set({ type: e.target.value })}>
              {Object.entries(TYPE_META).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
          </Field>
        </div>

        {form.type === "quiz" && (
          <Field label='Quiz bundle'>
            {quizOptions.length === 0 ? (
              <p className='text-sm text-amber-700 bg-amber-50 rounded-2xl px-3 py-2'>Create a quiz bundle first in Content → Bundles, shared with these children.</p>
            ) : (
              <select className={selectCls + " w-full"} value={form.quizBundleId} onChange={(e) => set({ quizBundleId: e.target.value })}>
                <option value=''>Choose a quiz…</option>
                {quizOptions.map((bundle) => <option key={bundle._id} value={bundle._id}>{bundle.name} ({bundle.itemIds?.length || 0} questions)</option>)}
              </select>
            )}
          </Field>
        )}

        {form.type === "story" && (
          <Field label='Story'>
            {storyOptions.length === 0 ? (
              <p className='text-sm text-amber-700 bg-amber-50 rounded-2xl px-3 py-2'>Create a story first in Content → Stories, shared with these children.</p>
            ) : (
              <select className={selectCls + " w-full"} value={form.storyId} onChange={(e) => set({ storyId: e.target.value })}>
                <option value=''>Choose a story…</option>
                {storyOptions.map((story) => <option key={story._id} value={story._id}>{story.translations?.en?.title || story.title}</option>)}
              </select>
            )}
          </Field>
        )}

        {form.type === "game" && (
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <Field label='Game'>
              <select className={selectCls + " w-full"} value={form.gameType} onChange={(e) => set({ gameType: e.target.value })}>
                {GAME_TYPES.map((game) => <option key={game.key} value={game.key}>{game.label}</option>)}
              </select>
            </Field>
            <Field label='Target score (correct answers)'>
              <input type='number' min='1' max='20' className={inputCls} value={form.targetScore} onChange={(e) => set({ targetScore: e.target.value })}/>
            </Field>
          </div>
        )}

        {form.type === "free" && (
          <p className='text-sm text-gray-600 bg-blue-50 rounded-2xl px-3 py-2'>Your child marks this done, then you confirm it here so the stars are awarded once.</p>
        )}

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <Field label='Image (optional, 5MB max)'>
            <input type='file' accept='image/*' className={inputCls} onChange={(e) => set({ imageFile: e.target.files?.[0] || null })}/>
          </Field>
          <Field label='Image URL (optional)'>
            <input className={inputCls} value={form.image} onChange={(e) => set({ image: e.target.value })} placeholder={editing ? "Leave blank to keep current" : "https://…"}/>
          </Field>
        </div>

        <label className='inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-gray-700'>
          <input type='checkbox' className='w-5 h-5' checked={form.isActive} onChange={(e) => set({ isActive: e.target.checked })}/>
          Show this assignment to my children
        </label>

        <div className='flex flex-wrap items-center gap-2 pt-1'>
          <button type='button' onClick={onSave} disabled={saving} className={primaryBtn}>{saving ? "Saving…" : "Save assignment"}</button>
          <button type='button' onClick={onClose} className={ghostBtn}>Cancel</button>
        </div>
      </div>
    </KidsPanel>
  )
}

function ParentAssignments() {
  const [children, setChildren] = useState([])
  const [bundles, setBundles] = useState([])
  const [stories, setStories] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const childMap = useMemo(() => Object.fromEntries(children.map((child) => [String(child._id), child.name])), [children])

  const loadAssignments = async () => {
    setLoading(true)
    try {
      const result = await parentApi.get("/assignments")
      setAssignments(result.data.assignments || [])
      setError("")
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your assignments")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.allSettled([
      parentApi.get("/children"),
      parentApi.get("/content/bundles"),
      parentApi.get("/content/story"),
      parentApi.get("/assignments")
    ]).then(([childRes, bundleRes, storyRes, assignmentRes]) => {
      if (!active) return
      if (childRes.status === "fulfilled") setChildren(childRes.value.data.children || [])
      if (bundleRes.status === "fulfilled") setBundles(bundleRes.value.data.bundles || [])
      if (storyRes.status === "fulfilled") setStories(storyRes.value.data.items || [])
      if (assignmentRes.status === "fulfilled") setAssignments(assignmentRes.value.data.assignments || [])
      if (assignmentRes.status === "rejected") setError(assignmentRes.reason?.response?.data?.message || "Could not load your assignments")
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const openNew = () => {
    setNotice("")
    setForm(blankForm("free"))
  }

  const openEdit = (assignment) => {
    setNotice("")
    setForm(fromAssignment(assignment))
  }

  const save = async () => {
    if (!form) return
    if (!form.title.trim()) {
      setError("Please give the assignment a title")
      return
    }
    if (form.childIds.length === 0) {
      setError("Please choose at least one child")
      return
    }
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const fd = new FormData()
      fd.append("title", form.title)
      fd.append("instructions", form.instructions)
      fd.append("childIds", JSON.stringify(form.childIds))
      fd.append("dueDate", toIsoDate(form.dueDate))
      fd.append("starReward", String(form.starReward))
      fd.append("isActive", String(form.isActive))
      if (form.imageFile) fd.append("image", form.imageFile)
      else fd.append("image", form.image || "")

      if (!form._id) {
        fd.append("type", form.type)
        if (form.type === "quiz") fd.append("quizBundleId", form.quizBundleId)
        if (form.type === "story") fd.append("storyId", form.storyId)
        if (form.type === "game") {
          fd.append("gameType", form.gameType)
          fd.append("targetScore", String(form.targetScore))
        }
      } else if (form.type === "game") {
        fd.append("targetScore", String(form.targetScore))
      }

      if (form._id) await parentApi.put(`/assignments/${form._id}`, fd)
      else await parentApi.post("/assignments", fd)
      setNotice(form._id ? "Assignment updated." : "Assignment created. Your child will see it now.")
      setForm(null)
      await loadAssignments()
    } catch (err) {
      setError(err.response?.data?.message || "Could not save this assignment")
    } finally {
      setSaving(false)
    }
  }

  const remove = async (assignment) => {
    if (!window.confirm("Delete this assignment? It will disappear for your children.")) return
    setBusyId(assignment._id)
    setError("")
    try {
      await parentApi.delete(`/assignments/${assignment._id}`)
      await loadAssignments()
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the assignment")
    } finally {
      setBusyId(null)
    }
  }

  const confirmTask = async (assignment, childId) => {
    setBusyId(`${assignment._id}:${childId}`)
    setError("")
    setNotice("")
    try {
      await parentApi.post(`/assignments/${assignment._id}/confirm`, { childId })
      setNotice("Task confirmed and stars awarded.")
      await loadAssignments()
    } catch (err) {
      setError(err.response?.data?.message || "Could not confirm the task")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <ParentLayout
      title='Assignments'
      subtitle='Give your children learning tasks and see when they finish'
      actions={<button type='button' onClick={openNew} className={primaryBtn}><IoAdd className='w-4 h-4'/> New</button>}
    >
      <div className='space-y-4'>
        <KidsPanel floating className='p-4'>
          <p className='text-sm text-gray-700'>Assign a quiz, story, game, or a free task. Quizzes and stories must already be created and shared with the children you pick. Assignment stars are awarded once, on the server.</p>
        </KidsPanel>

        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}
        {notice && <p className='rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700' role='status'>{notice}</p>}

        {form && (
          <AssignmentForm
            form={form}
            setForm={setForm}
            children={children}
            bundles={bundles}
            stories={stories}
            saving={saving}
            onSave={save}
            onClose={() => setForm(null)}
          />
        )}

        <KidsPanel className='p-4'>
          {loading ? (
            <p className='text-center text-gray-500 py-6'>Loading…</p>
          ) : assignments.length === 0 ? (
            <p className='text-center text-gray-500 py-6'>No assignments yet. Tap New to give your child a task.</p>
          ) : (
            <div className='space-y-3'>
              {assignments.map((assignment) => {
                const meta = TYPE_META[assignment.type] || { icon: "📋", label: "Task" }
                const archived = assignment.status === "ARCHIVED"
                return (
                  <div key={assignment._id} className='bg-white/85 rounded-2xl border border-white/80 p-3 min-w-0'>
                    <div className='flex items-start justify-between gap-2'>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-2 flex-wrap'>
                          <span aria-hidden='true'>{meta.icon}</span>
                          <p className='font-bold text-gray-800 truncate'>{assignment.title}</p>
                          <span className='text-[11px] font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700'>{meta.label}</span>
                          {archived && <span className='text-[11px] font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-600'>Hidden</span>}
                          <span className='text-[11px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700'>⭐ {assignment.starReward}</span>
                        </div>
                        <p className='text-xs text-gray-500 mt-0.5'>
                          Due {formatDue(assignment.dueDate)}
                          {assignment.type === "game" ? ` · Target ${assignment.targetScore} correct` : ""}
                          {assignment.type === "quiz" && assignment.quizBundle ? ` · ${assignment.quizBundle.name}` : ""}
                          {assignment.type === "story" && assignment.story ? ` · ${assignment.story.title}` : ""}
                        </p>
                      </div>
                      <div className='flex items-center gap-1 shrink-0'>
                        <button type='button' onClick={() => openEdit(assignment)} className={editBtn} aria-label={`Edit ${assignment.title}`}><IoCreate className='w-4 h-4'/></button>
                        <button type='button' onClick={() => remove(assignment)} disabled={busyId === assignment._id} className={dangerBtn} aria-label={`Delete ${assignment.title}`}><IoTrashBin className='w-4 h-4'/></button>
                      </div>
                    </div>

                    <div className='mt-2 space-y-1.5'>
                      {(assignment.children || []).map((child) => {
                        const completion = completionFor(assignment, child._id)
                        const status = archived ? "HIDDEN" : completionStatus(assignment, completion)
                        const label = status === "HIDDEN" ? "Hidden" : (STATUS_LABEL[status] || status)
                        const tone = status === "HIDDEN" ? "bg-gray-100 text-gray-600" : (STATUS_TONE[status] || STATUS_TONE.PENDING)
                        const confirming = busyId === `${assignment._id}:${child._id}`
                        return (
                          <div key={child._id} className='flex items-center justify-between gap-2 bg-white rounded-xl px-2.5 py-2'>
                            <div className='min-w-0'>
                              <p className='text-sm font-semibold text-gray-700 truncate'>{childMap[String(child._id)] || child.name || "Child"}</p>
                              <p className='text-xs text-gray-500'>
                                {completion && completion.total > 0 ? `Score ${completion.score}/${completion.total} (${completion.percent}%)` : "Not started"}
                                {completion?.timeSpentSeconds > 0 ? ` · ${Math.round(completion.timeSpentSeconds / 60)} min` : ""}
                              </p>
                            </div>
                            <div className='flex items-center gap-2 shrink-0'>
                              <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${tone}`}>{label}</span>
                              {!archived && completion?.status === "AWAITING_PARENT" && (
                                <button
                                  type='button'
                                  onClick={() => confirmTask(assignment, child._id)}
                                  disabled={confirming}
                                  className={primaryBtn + " text-xs"}
                                >
                                  {confirming ? "Confirming…" : "Confirm"}
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </KidsPanel>
      </div>
    </ParentLayout>
  )
}

export default ParentAssignments
