// import { createSlice } from "@reduxjs/toolkit"
// import { fetchStoryRoles, patchRoles } from "../actions/RoleActions"

// const initialState = {
//     roles:[],
//     collectionRoles:[],
//     storyRoles:[],
//     loading:false

// }
// const rolesSlice = createSlice({
//     name: 'roles',
//     initialState,
//     extraReducers(builder) {
//         builder.addCase(fetchStoryRoles.fulfilled,(state,{payload})=>{
            
//             state.storyRoles = payload.roles
//             state.loading=false
//         }).addCase(fetchStoryRoles.pending,(state,{payload})=>{
            
//             state.loading = true

//         }).addCase(patchRoles.fulfilled,(state,{payload})=>{
//             state.storyRoles = payload.roles
//             state.loading =false
//         }).addCase(patchRoles.pending,(state,{payload})=>{
//             state.loading =true
//         })}})


// export default rolesSlice

import { createSlice } from "@reduxjs/toolkit";

import {
  fetchStoryRoles,
  patchRoles,
  postStoryRole,
  fetchCollectionRoles,
  patchCollectionRoles,
  postCollectionRole,
  deleteCollectionRole,
} from "../actions/RoleActions";

const initialState = {
  roles: [],
  collectionRoles: [],
  storyRoles: [],
  loading: false,
  error: null,
};

const rolesSlice = createSlice({
  name: "roles",
  initialState,

  reducers: {
    clearRolesError(state) {
      state.error = null;
    },

    resetRoles(state) {
      state.roles = [];
      state.collectionRoles = [];
      state.storyRoles = [];
      state.loading = false;
      state.error = null;
    },
  },

  extraReducers(builder) {
    const actions = [
      fetchStoryRoles,
      patchRoles,
      postStoryRole,
      fetchCollectionRoles,
      patchCollectionRoles,
      postCollectionRole,
      deleteCollectionRole,
    ];

    actions.forEach((action) => {
      builder
        .addCase(action.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(action.rejected, (state, { payload, error }) => {
          state.loading = false;
          state.error = payload || error?.message || "Something went wrong";
        });
    });

    builder
      // STORY ROLES
      .addCase(fetchStoryRoles.fulfilled, (state, { payload }) => {
        state.storyRoles = payload.roles || [];
        state.roles = payload.roles || [];
        state.loading = false;
      })

      .addCase(patchRoles.fulfilled, (state, { payload }) => {
        state.storyRoles = payload.roles || [];
        state.roles = payload.roles || [];
        state.loading = false;
      })

      .addCase(postStoryRole.fulfilled, (state, { payload }) => {
        state.storyRoles = payload.roles || state.storyRoles;
        state.loading = false;
      })

      // COLLECTION ROLES
      .addCase(fetchCollectionRoles.fulfilled, (state, { payload }) => {
        state.collectionRoles = payload.roles || [];
        state.loading = false;
      })

      .addCase(patchCollectionRoles.fulfilled, (state, { payload }) => {
        state.collectionRoles = payload.roles || [];
        state.loading = false;
      })

      .addCase(postCollectionRole.fulfilled, (state, { payload }) => {
        state.collectionRoles = payload.roles
          ? payload.roles
          : state.collectionRoles;
        state.loading = false;
      })

      .addCase(deleteCollectionRole.fulfilled, (state, { payload }) => {
        if (payload.collection?.roles) {
          state.collectionRoles = payload.collection.roles;
        }

        state.loading = false;
      });
  },
});

export const { clearRolesError, resetRoles } = rolesSlice.actions;

export default rolesSlice;
