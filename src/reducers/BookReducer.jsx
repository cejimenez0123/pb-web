import { createSlice} from "@reduxjs/toolkit"
        import { createCollection, fetchCollection, fetchCollectionProtected, getMyCollections, getPublicBooks,
                saveRoleToCollection
        ,addCollectionListToCollection,
        addStoryListToCollection,
        deleteCollectionFromCollection,
        deleteStoryFromCollection,
        clearCollections,
        getRecommendedCollectionsProfile,
       setCollections,
       getPublicCollections,
       fetchCollectionFeed,
      
            } from "../actions/CollectionActions"
import { deleteCollectionRole, postCollectionRole } from "../actions/RoleActions"
import { findWorkshopGroup, fetchWorkshopGroups, } from "../actions/WorkshopActions"
import { patchCollectionRoles ,getProtectedProfileCollections,getPublicProfileCollections} from "../actions/CollectionActions"

import { getPublicLibraries } from "../actions/LibraryActions.jsx"
import { removeContentByProfileId } from "../actions/ModerationAcitons.jsx"
const initialState = {
    groups:[],
    myCollections:[],



myCollectionsLoading: false,
    collections:[],

    books:[],
    libraries:[],
    collectionToCollectionsList:[],
    collectionInView: null,

    recommendedCols:[],
    loading:false,
    error:"",
    roles:[],
      activeCollectionRequestId: null,
collectionFeedLoading: false,
collectionFeedError: null,
    role:null
}
const getFetchError = (action) => {
  const payload = action.payload;

  if (typeof payload === "string") return payload;

  return (
    payload?.error ||
    payload?.message ||
    action.error?.message ||
    "Unable to load collection."
  );
};
const bookSlice = createSlice({
name: 'books',
initialState,
extraReducers(builder) {
builder.addCase(patchCollectionRoles.fulfilled,(state,{payload})=>{
    if(payload.collection){
        state.collectionInView = payload.collection
    }
  
}).addCase(getProtectedProfileCollections.fulfilled,(state,{payload})=>{
  if(payload.collections && payload.collections.length){
     state.collections= payload.collections
  }
   
}).addCase(getPublicProfileCollections.fulfilled,(state,{payload})=>{
  payload.collections && (state.collections = payload.collections)
}).addCase(findWorkshopGroup.fulfilled,(state,{payload})=>{
    state.collectionInView = payload.collection
    state.loading = false
}).addCase(findWorkshopGroup.pending,(state)=>{
state.loading = true
}).addCase(findWorkshopGroup.rejected,(state,{payload})=>{
    state.loading =false
}).addCase(fetchWorkshopGroups.fulfilled,(state,{payload})=>{
    state.groups = payload.groups
}).addCase(clearCollections.type,(state)=>{
    state.collections=[]
})
.addCase(deleteCollectionFromCollection.fulfilled, (state, action) => {
  const updatedCollection = action.payload?.collection;

  if (
    !action.payload?.error &&
    updatedCollection?.id &&
    String(updatedCollection.id) ===
      String(state.collectionInView?.id)
  ) {
    state.collectionInView = updatedCollection;
  }
})
.addCase(deleteCollectionFromCollection.rejected,(state,{payload})=>{
    state.error=payload.error
}).addCase(getRecommendedCollectionsProfile.fulfilled,(state,{payload})=>{
    state.recommendedCols = payload.collections
}).addCase(deleteCollectionRole.fulfilled,(state,{payload})=>{
    if(payload.collection){
    state.collectionInView = payload.collection
}}).addCase(deleteStoryFromCollection.fulfilled,(state,{payload})=>{
    
    let list = state.collections
    if(payload.collection&&payload.collection.id){

    
    const index = list.findIndex(col=>col.id==payload.collection.id)
   if (index >= 0 && payload.collection) {
            list[index]=payload.collection
            state.collections = list
    }}})
  
.addCase(getPublicCollections.fulfilled, (state, { payload }) => {
  const collections = payload.collections ?? [];

  state.collections = collections;
  state.books = collections.filter(
    (collection) =>
      collection && collection.childCollections?.length === 0
  );
  state.libraries = collections.filter(
    (collection) =>
      collection && collection.childCollections?.length > 0
  );
})
.addCase(addCollectionListToCollection.pending,(state,{payload})=>{
    state.loading = true
})
.addCase(addStoryListToCollection.pending,(state,{payload})=>{
   
    state.loading =true
})
.addCase(addCollectionListToCollection.fulfilled, (state, { payload }) => {
  const updatedCollection = payload?.collection;

  if (
    updatedCollection?.id &&
    String(updatedCollection.id) ===
      String(state.collectionInView?.id)
  ) {
    state.collectionInView = updatedCollection;
  }

  state.loading = false;
}).addCase(addCollectionListToCollection.rejected,(state,{payload})=>{  
    state.error = payload.error
    state.loading = false
}).addCase(addStoryListToCollection.rejected,(state,{payload})=>{
    if(payload.error){
        state.error = payload.error
    }
   
    state.loading = false
})
// .addCase(addStoryListToCollection.fulfilled,(state,{payload})=>{
//   if(payload.collection){
//     let list = state.collections.filter(col=>col)
//     const index = list.findIndex(col=>col.id==payload.collection.id)
//     if (index >= 0) {
//       list[index]=payload.collection
//       state.collections = list
//     }
//   }
// })
.addCase(addStoryListToCollection.fulfilled, (state, { payload }) => {
  const updatedCollection = payload?.collection;

  if (!updatedCollection?.id) return;

  // Keep the currently viewed collection synchronized.
  if (
    String(updatedCollection.id) ===
    String(state.collectionInView?.id)
  ) {
    state.collectionInView = updatedCollection;
  }

  // Also update the collection if it exists in the collections list.
  const index = state.collections.findIndex(
    (collection) =>
      String(collection?.id) === String(updatedCollection.id)
  );

  if (index !== -1) {
    state.collections[index] = updatedCollection;
  }

  state.loading = false;
})
.addCase(postCollectionRole.fulfilled,(state,{payload})=>{
    // if(payload.collection){
state.collectionInView = payload.collection
    // }
    
}).addCase(createCollection.pending,(state)=>{
    state.loading = true
}).addCase(createCollection.fulfilled,(state,{payload})=>{
    state.collectionInView = payload.collection
}).addCase(getPublicLibraries.pending,(state)=>{
    state.pending = true
}).addCase(getPublicLibraries.fulfilled,(state,{payload})=>{
    state.libraries = payload.libraries
    state.loading = false
}).addCase(getPublicLibraries.rejected,(state,{payload})=>{
    state.loading = false
    state.error = payload
})
.addCase(getPublicBooks.pending, (state,{payload})=>{
    state.loading = true
})
.addCase(getPublicBooks.rejected,(state,{payload})=>{
    state.loading = false
    state.error = payload.error

})
.addCase(getPublicBooks.fulfilled,(state,{payload})=>{
    state.loading = false
    state.books= payload.books

}).addCase(setCollections.type,(state,{payload})=>{

    state.collections = payload
 
    })
.addCase(saveRoleToCollection.rejected,(state,{payload})=>{
    state.loading = false
    state.error = "Error Saving Role"
})
.addCase(getMyCollections.pending, (state) => {
  state.myCollectionsLoading = true;
})
.addCase(getMyCollections.fulfilled, (state, { payload }) => {
  state.myCollectionsLoading = false;
  state.myCollections = payload.collections || [];
})
.addCase(getMyCollections.rejected, (state) => {
  state.myCollectionsLoading = false;
})

.addCase(saveRoleToCollection.fulfilled,(state,{payload})=>{
    state.role = payload.role
})
.addCase(fetchCollection.pending, (state, action) => {
  state.activeCollectionRequestId = action.meta.requestId;
  state.loading = true;
  state.error = "";
})
.addCase(fetchCollectionProtected.pending, (state, action) => {
  state.activeCollectionRequestId = action.meta.requestId;
  state.loading = true;
  state.error = "";
})

.addCase(fetchCollection.fulfilled, (state, action) => {
  if (state.activeCollectionRequestId !== action.meta.requestId) {
    return;
  }

  const collection = action.payload?.collection;
  const childCollections = collection?.childCollections ?? [];

  state.collectionInView = collection ?? null;
  state.collections = childCollections
    .map((item) => item?.childCollection)
    .filter(Boolean);
  state.collectionToCollectionsList = childCollections;

  state.loading = false;
  state.error = "";
  state.activeCollectionRequestId = null;
})

.addCase(fetchCollectionProtected.fulfilled, (state, action) => {
  if (state.activeCollectionRequestId !== action.meta.requestId) {
    return;
  }

  const collection = action.payload?.collection;
  const childCollections = collection?.childCollections ?? [];

  state.collectionInView = collection ?? null;
  state.collections = childCollections
    .map((item) => item?.childCollection)
    .filter(Boolean);
  state.collectionToCollectionsList = childCollections;

  state.loading = false;
  state.error = "";
  state.activeCollectionRequestId = null;
})

.addCase(fetchCollection.rejected, (state, action) => {
  if (state.activeCollectionRequestId !== action.meta.requestId) {
    return;
  }

  state.loading = false;
  state.error = getFetchError(action);
  state.activeCollectionRequestId = null;
})

.addCase(fetchCollectionProtected.rejected, (state, action) => {
  if (state.activeCollectionRequestId !== action.meta.requestId) {
    return;
  }

  state.loading = false;
  state.error = getFetchError(action);
  state.activeCollectionRequestId = null;
})
// .addCase(fetchCollection.pending, (state, action) => {
//   state.activeCollectionRequestId = action.meta.requestId;
//   state.loading = true;
//   state.error = "";
// })
// .addCase(fetchCollectionProtected.pending, (state, action) => {
//   state.activeCollectionRequestId = action.meta.requestId;
//   state.loading = true;
//   state.error = "";
// })

// .addCase(fetchCollection.fulfilled, (state, action) => {
//   if (
//     state.activeCollectionRequestId !== action.meta.requestId
//   ) {
//     return;
//   }

//   const collection = action.payload?.collection;
//   const childCollections = collection?.childCollections ?? [];

//   state.collectionInView = collection ?? null;
//   state.collections = childCollections
//     .map((item) => item?.childCollection)
//     .filter(Boolean);
//   state.collectionToCollectionsList = childCollections;

//   state.loading = false;
//   state.error = "";
//   state.activeCollectionRequestId = null;
// })

// .addCase(fetchCollectionProtected.fulfilled, (state, action) => {
//   if (
//     state.activeCollectionRequestId !== action.meta.requestId
//   ) {
//     return;
//   }

//   const collection = action.payload?.collection;
//   const childCollections = collection?.childCollections ?? [];

//   state.collectionInView = collection ?? null;
//   state.collections = childCollections
//     .map((item) => item?.childCollection)
//     .filter(Boolean);
//   state.collectionToCollectionsList = childCollections;

//   state.loading = false;
//   state.error = "";
//   state.activeCollectionRequestId = null;
// })

// .addCase(fetchCollection.rejected, (state, action) => {
//   if (
//     state.activeCollectionRequestId !== action.meta.requestId
//   ) {
//     return;
//   }

//   state.loading = false;
//   state.error =
//     action.payload?.error ??
//     action.error?.message ??
//     "";
//   state.activeCollectionRequestId = null;
// })

// .addCase(fetchCollectionProtected.rejected, (state, action) => {
//   if (
//     state.activeCollectionRequestId !== action.meta.requestId
//   ) {
//     return;
//   }

//   state.loading = false;
//   state.error =
//     action.payload?.error ??
//     action.error?.message ??
//     "";
//   state.activeCollectionRequestId = null;
// })



.addCase(removeContentByProfileId, (state, { payload }) => {
  const { profileId } = payload;
  if (!profileId) return;

  state.comments = state.comments.filter(
    (c) => c && c.profileId !== profileId
  );
})
.addCase(fetchCollectionFeed.pending, (state) => {
  state.collectionFeedLoading = true;
  state.collectionFeedError = null;
})
.addCase(fetchCollectionFeed.fulfilled, (state) => {
  state.collectionFeedLoading = false;
  state.collectionFeedError = null;
})
.addCase(fetchCollectionFeed.rejected, (state, { payload, error }) => {
  state.collectionFeedLoading = false;
  state.collectionFeedError =
    payload?.error ||
    payload?.message ||
    payload ||
    error?.message ||
    "Unable to load collection feed.";
})

}

})
export default bookSlice
