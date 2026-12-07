import { createSlice } from "@reduxjs/toolkit"

const parentSlice = createSlice({
  name: "parent",
  initialState: {
    parentData: null
  },
  reducers: {
    setParentData: (state, action) => {
      state.parentData = action.payload
    }
  }
})

export const { setParentData } = parentSlice.actions
export default parentSlice.reducer
