import React from "react"
import { useSelector } from "react-redux"
import { IoCheckmarkCircle, IoMail, IoShieldCheckmark, IoSparkles } from "react-icons/io5"
import ParentLayout from "../../components/parent/ParentLayout"
import KidsPanel from "../../components/kids/KidsPanel"

function ParentDashboard() {
  const { parentData } = useSelector((state) => state.parent)

  return (
    <ParentLayout
      title='Parent Dashboard'
      subtitle={parentData?.email ? `Signed in as ${parentData.email}` : "Welcome to the Parent Portal"}
    >
      <div className='space-y-4'>
        <KidsPanel floating className='p-5 sm:p-6'>
          <div className='flex items-start gap-3'>
            <span className='w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0'>
              <IoSparkles className='w-6 h-6'/>
            </span>
            <div className='min-w-0'>
              <h2 className='text-xl font-bold text-gray-800'>
                Welcome{parentData?.name ? `, ${parentData.name}` : ""}
              </h2>
              <p className='text-sm text-gray-600 mt-1'>
                Your parent account is verified. You can now manage the learning of the children linked to this email.
              </p>
            </div>
          </div>
        </KidsPanel>

        <div className='grid gap-4 sm:grid-cols-2'>
          <KidsPanel className='p-5'>
            <div className='flex items-center gap-2 text-purple-700 font-bold'>
              <IoMail className='w-5 h-5'/> Parent email
            </div>
            <p className='mt-2 text-sm text-gray-700 break-all'>{parentData?.email || "-"}</p>
            <p className='mt-1 text-xs text-gray-500'>This email is never shown to other families.</p>
          </KidsPanel>

          <KidsPanel className='p-5'>
            <div className='flex items-center gap-2 text-emerald-700 font-bold'>
              <IoShieldCheckmark className='w-5 h-5'/> Account status
            </div>
            <p className='mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700'>
              <IoCheckmarkCircle className='w-4 h-4'/>
              {parentData?.status === "suspended" ? "Suspended" : "Active"}
            </p>
            <p className='mt-1 text-xs text-gray-500'>Email verified and ready to use.</p>
          </KidsPanel>
        </div>

        <KidsPanel className='p-5'>
          <h3 className='text-lg font-bold text-gray-800'>What&apos;s next</h3>
          <p className='mt-1 text-sm text-gray-600'>
            Your children&apos;s progress, content tools, assignments and safety controls will appear here as they are enabled for your account.
          </p>
        </KidsPanel>
      </div>
    </ParentLayout>
  )
}

export default ParentDashboard
