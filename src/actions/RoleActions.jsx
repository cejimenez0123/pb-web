// import { createAsyncThunk } from "@reduxjs/toolkit";
// import roleRepo from "../data/roleRepo";
// import collectionRepo from "../data/collectionRepo";




// const patchRoles=createAsyncThunk("roles/patchRoles",async (params,thunkApi)=>{

//        let data = await roleRepo.patchRoles(params)
//        return {
//         roles: data.roles
//        }
// })

// const fetchStoryRoles=createAsyncThunk("roles/fetchStoryRoles",async ({storyId},thunkApi)=>{

//     let data = await roleRepo.storyRoles({storyId})
    
//     return {
//      roles: data.roles
//     }
// })
// const postCollectionRole = createAsyncThunk(
//   "books/postCollectionRoles",
//   async ({ type, profileId, collectionId }, thunkApi) => {
//     try {
//       let data = await roleRepo.postCollectionRole({ type, profileId, collectionId });
//       return {
//         message: "Success",
//         collection: data.collection,
//         role: data.role,
//       };
//     } catch (err) {
//       return thunkApi.rejectWithValue(
//         err?.response?.data?.error || err.message || "Something went wrong"
//       );
//     }
//   }
// );

// const deleteCollectionRole=createAsyncThunk("books/deleteCollectionRoles",async ({id,role},thunkApi)=>{
// try{
//     let data = await roleRepo.deleteCollectionRole({id,role})
//     let colData = await collectionRepo.fetchCollection({id})
//     return {
//      message: "Delete Success",
//      collection: colData.collection
    
//     }
// }catch(error){
  
//     return {
//      error
//     }}
// })

// const fetchCollectionRoles=createAsyncThunk("roles/fetchCollectionRoles",async ({collection},thunkApi)=>{

//  let data = await roleRepo.collectionRoles({collection})
 
//  return {
//   roles: data.roles
//  }
// })
// export {
//     patchRoles,
//     fetchStoryRoles,
//     fetchCollectionRoles,
//     postCollectionRole,
//     deleteCollectionRole
// }

import { createAsyncThunk } from "@reduxjs/toolkit";
import roleRepo from "../data/roleRepo";
import collectionRepo from "../data/collectionRepo";

const getErrorMessage = (err) =>
  err?.response?.data?.error ||
  err?.message ||
  "Something went wrong";

// STORY

const patchRoles = createAsyncThunk(
  "roles/patchRoles",
  async (params, thunkApi) => {
    try {
      return await roleRepo.patchRoles(params);
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const fetchStoryRoles = createAsyncThunk(
  "roles/fetchStoryRoles",
  async ({ storyId }, thunkApi) => {
    try {
      return await roleRepo.storyRoles({ storyId });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const postStoryRole = createAsyncThunk(
  "roles/postStoryRole",
  async ({ type, profileId, storyId }, thunkApi) => {
    try {
      return await roleRepo.postStoryRole({
        type,
        profileId,
        storyId,
      });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

// COLLECTION

const patchCollectionRoles = createAsyncThunk(
  "roles/patchCollectionRoles",
  async (params, thunkApi) => {
    try {
      return await roleRepo.patchCollectionRoles(params);
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const fetchCollectionRoles = createAsyncThunk(
  "roles/fetchCollectionRoles",
  async ({ collection }, thunkApi) => {
    try {
      return await roleRepo.collectionRoles({ collection });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const postCollectionRole = createAsyncThunk(
  "roles/postCollectionRole",
  async ({ type, profileId, collectionId }, thunkApi) => {
    try {
      return await roleRepo.postCollectionRole({
        type,
        profileId,
        collectionId,
      });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const deleteCollectionRole = createAsyncThunk(
  "roles/deleteCollectionRole",
  async ({ id, role }, thunkApi) => {
    try {
      await roleRepo.deleteCollectionRole({ role });

      const colData = await collectionRepo.fetchCollection({ id });

      return {
        collection: colData.collection,
      };
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

export {
  patchRoles,
  fetchStoryRoles,
  postStoryRole,
  patchCollectionRoles,
  fetchCollectionRoles,
  postCollectionRole,
  deleteCollectionRole,
};
