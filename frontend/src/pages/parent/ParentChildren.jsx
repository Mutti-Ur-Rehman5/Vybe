import React, { useEffect, useState } from "react"
import { IoPeople } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"
import ParentChildCard from "../../components/parent/ParentChildCard"
import parentApi from "../../parentApi"

function ParentChildren() {
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    parentApi.get("/children")
      .then((result) => { if (active) setChildren(result.data.children || []) })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load your children") })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <ParentLayout title='My Children' subtitle='Only children linked to your parent email are shown'>
      <div className='space-y-4'>
        {error && <p className='rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600' role='alert'>{error}</p>}

        {loading ? (
          <KidsPanel className='p-6 text-center text-gray-500'><span role='status'>Loading your children...</span></KidsPanel>
        ) : children.length === 0 ? (
          <KidsPanel className='p-6 text-center'>
            <span className='mx-auto w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center'>
              <IoPeople className='w-6 h-6'/>
            </span>
            <p className='mt-3 text-gray-700 font-semibold'>No children are linked to this email yet.</p>
            <p className='text-sm text-gray-500 mt-1'>A child account must use this email as its parent/guardian email.</p>
          </KidsPanel>
        ) : (
          <div className='grid gap-3 sm:grid-cols-2'>
            {children.map((child) => <ParentChildCard key={child._id} child={child}/>) }
          </div>
        )}
      </div>
    </ParentLayout>
  )
}

export default ParentChildren
