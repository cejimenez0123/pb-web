
import { createAsyncThunk } from "@reduxjs/toolkit";
import followRepo from "../data/followRepo";

const getErrorMessage = (error, fallback) =>
  error.response?.data?.error?.message ||
  error.response?.data?.error ||
  error.message ||
  fallback;

const createFollow = createAsyncThunk(
  "follow/createFollow",
  async ({ follower, following }, { rejectWithValue }) => {
    try {
      const data = await followRepo.create({ follower, following });

      if (data?.error || !data?.follow) {
        return rejectWithValue(
          data?.error?.message || data?.error || "Unable to create follow."
        );
      }

      return { follow: data.follow };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to create follow.")
      );
    }
  }
);

const approveFollow = createAsyncThunk(
  "follow/approveFollow",
  async ({ follow }, { rejectWithValue }) => {
    try {
      const data = await followRepo.approve({ id: follow.id });

      if (data?.error || !data?.follow) {
        return rejectWithValue(
          data?.error?.message || data?.error || "Unable to approve follow."
        );
      }

      return { follow: data.follow };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to approve follow.")
      );
    }
  }
);

const deleteFollow = createAsyncThunk(
  "follow/deleteFollow",
  async ({ follow }, { rejectWithValue }) => {
    try {
      const data = await followRepo.delete({ id: follow.id });

      if (data?.error) {
        return rejectWithValue(
          data.error?.message || data.error || "Unable to delete follow."
        );
      }

      return {
        profile: data.profile,
        followed: data.followed,
        follow: data.follow,
      };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to delete follow.")
      );
    }
  }
);

export { createFollow, approveFollow, deleteFollow };
