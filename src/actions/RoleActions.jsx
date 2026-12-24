
import { createAsyncThunk } from "@reduxjs/toolkit";
import roleRepo from "../data/roleRepo";
import collectionRepo from "../data/collectionRepo";

const getErrorMessage = (err) =>
  err?.response?.data?.error ||
  err?.message ||
  "Something went wrong";

// STORY

const deleteStoryRole = createAsyncThunk(
  "roles/deleteStoryRole",
  async ({ id }, thunkApi) => {
    try {
      return await roleRepo.deleteStoryRole({ id });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

const deleteCollectionRoleRequest = createAsyncThunk(
  "roles/deleteCollectionRoleRequest",
  async ({ id }, thunkApi) => {
    try {
      return await roleRepo.deleteCollectionRoleRequest({ id });
    } catch (err) {
      return thunkApi.rejectWithValue(getErrorMessage(err));
    }
  }
);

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

const fetchCollectionAccess = createAsyncThunk(
  "roles/fetchCollectionAccess",
  async ({ collectionId }, thunkApi) => {
    try {
      return await roleRepo.collectionAccess({ collectionId });
    } catch (error) {
      return thunkApi.rejectWithValue(
        error.response?.data?.error ||
          error.message ||
          "Unable to retrieve collection access"
      );
    }
  }
);

export {
  fetchCollectionAccess,
  patchRoles,
  fetchStoryRoles,
  postStoryRole,
  patchCollectionRoles,
  fetchCollectionRoles,
  postCollectionRole,
  deleteCollectionRole,
  deleteStoryRole,
  deleteCollectionRoleRequest
};
