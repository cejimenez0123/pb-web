import { createAsyncThunk } from "@reduxjs/toolkit";
import storyRepo from "../data/storyRepo";
import { Preferences } from "@capacitor/preferences";
import algoliaRepo from "../data/algoliaRepo";

const getStory = createAsyncThunk(
  "story/getStory",
  async ({ id }, thunkApi) => {
    try {
      const token = (await Preferences.get({ key: "token" })).value;

      const data = token
        ? await storyRepo.getStoryProtected({ id })
        : await storyRepo.getStoryPublic({ id });

      if (!data?.story) {
        return thunkApi.rejectWithValue({
          message: "Story not found",
          status: 404,
        });
      }

      return { story: data.story };
    }
catch (error) {
  return thunkApi.rejectWithValue({
    message: error.response?.data?.message || error.message || "Failed to fetch story",
    status: error.response?.status || error.status || 500,
  });
}


    
  }
);

// const getStory = createAsyncThunk("story/getStory",async ({id},thunkApi)=>{
//   try{

//     let token =(await Preferences.get({key:"token"})).value
//     if(token){
      
//      let data = await storyRepo.getStoryProtected({id:id})
//      return {story:data.story}

//     }else{
  
//           let data = await storyRepo.getStoryPublic({id:id})
//         return {story:data.story}

//     }
//  }catch (error) {
//   return thunkApi.rejectWithValue({
//     message: error.message,
//   })
//   }
// })
const deleteStory = createAsyncThunk(
  "pages/deleteStory",
  async ({ page }, thunkApi) => {
    try {
      if (!page?.id) {
        throw new Error("Story ID is required.");
      }

      await storyRepo.deleteStory({
        id: page.id,
      });

      return page;
    } catch (error) {
      return thunkApi.rejectWithValue({
        message:
          error?.response?.data?.message ||
          error?.message ||
          "Unable to delete story.",
      });
    }
  }
);


         
        
  
const fetchRecommendedStories = createAsyncThunk(
  'pages/fetchRecommendedStories',
  async (params,thunkApi) => {
try{
      let data = await storyRepo.recommendations()
      if(data.stories){
        return {
          stories:data.stories
        }
      }else{
        return{
          stories:[]
        }
      }
  }catch (error) {
  return thunkApi.rejectWithValue({
    message: error.message,
  });
  
  }})

const getMyStories = createAsyncThunk(
  "pages/getMyStories",
  async (params = {}, thunkApi) => {
    try {
      const data = await storyRepo.getMyStories(params);
console.log
      return {
        totalCount: data.totalCount,
        hasMore: data.hasMore,
        skip: data.skip,
        take: data.take,
        pageList: data.stories ?? [],
        append: Boolean(params.append),
      };
    } catch (e) {
      return thunkApi.rejectWithValue(
        e?.response?.data || e.message
      );
    }
  }
);
const createStory = createAsyncThunk("pages/createStory",async (params,thunkApi)=>{
  try{

      let data = await storyRepo.postStory(params)
       const {story}=data
      
      if(story && !story.isPrivate && story.id) {
       await algoliaRepo.partialUpdateObject("story",story.id,{title:story?.title})
      }

      return {
        story:data.story
      }
  }catch (error) {
  return thunkApi.rejectWithValue({
    message: error.message,
  });

  }
})
const updateStory = createAsyncThunk("pages/updateStory",async(params,thunkApi)=>{
  try{
 
  let data = await storyRepo.updateStory(params)


return {
    story: data.story
  }
  }catch (error) {
  return thunkApi.rejectWithValue({
    message: error.message,
  });

  
  }}
)
const getCollectionStoriesPublic = createAsyncThunk("pages/getCollectionStoriesPublic",async (params,thunkApi)=>{
  try{
     let data = await storyRepo.getCollectionStoriesPublic(params)
     return {
      list:data.list
     }
   }catch (error) {
  return thunkApi.rejectWithValue({
    message: error.message,
  });
  }
})
const getPrompts = createAsyncThunk(
  "pages/getPrompts",
  async ({ take = 3, slotId = "morning" } = {}, thunkApi) => {
    try {
      const data = await storyRepo.getPrompts({
        take,
        slotId,
      });

      return {
        prompts: data?.prompts || [],
      };
    } catch (error) {
      return thunkApi.rejectWithValue({
        message:
          error?.response?.data?.error ||
          error.message ||
          "Unable to load prompts",
      });
    }
  }
);
// const getPrompts = createAsyncThunk("pages/getPrompts",async ({take },thunkApi)=>{
//   try{
//      let data = await storyRepo.getPrompts({take })
 
//      return {
//       prompts:data.prompts
//      }
//  }catch (error) {
//   return thunkApi.rejectWithValue({
//     message: error.message,
//   });
//   }
// })
const getCollectionStoriesProtected = createAsyncThunk("pages/getCollectionStoriesProtected",async (params,thunkApi)=>{
  try{

    let data = await storyRepo.getCollectionStoriesProtected(params)
 
    return {
     list:data.list
    }
 }catch (error) {
  return thunkApi.rejectWithValue({
    message: error.message,
  
    })
  }
})
export {deleteStory,getStory,getMyStories,createStory,updateStory,getPrompts,
  getCollectionStoriesProtected,getCollectionStoriesPublic,fetchRecommendedStories
}