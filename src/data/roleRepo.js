
import axios from "axios";
import Enviroment from "../core/Enviroment";
import { Preferences } from "@capacitor/preferences";

class RoleRepo {
  url = Enviroment.url + "/role";

  headers = {
    "Access-Control-Allow-Origin": "*",
  };

  async getAuthHeaders() {
    const { value } = await Preferences.get({ key: "token" });

    return {
      ...this.headers,
      Authorization: `Bearer ${value}`,
    };
  }

  async patchRoles({ roles, profileId, storyId }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.put(
      this.url + "/story",
      { roles, profileId, storyId },
      { headers }
    );

    return res.data;
  }

  async storyRoles({ storyId }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.get(
      this.url + "/story/" + storyId,
      { headers }
    );

    return res.data;
  }

  async postStoryRole({ type, profileId, storyId }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.post(
      this.url + "/story",
      { type, profileId, storyId },
      { headers }
    );

    return res.data;
  }

  async patchCollectionRoles({ roles, profile, collection }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.put(
      this.url + "/collection",
      {
        roles,
        profileId: profile.id,
        collectionId: collection.id,
      },
      { headers }
    );

    return res.data;
  }

  async collectionRoles({ collection }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.get(
      this.url + "/collection/" + collection.id,
      { headers }
    );

    return res.data;
  }

  async postCollectionRole({ type, profileId, collectionId }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.post(
      this.url + "/collection",
      { type, profileId, collectionId },
      { headers }
    );

    return res.data;
  }

  async deleteCollectionRole({ role }) {
    const headers = await this.getAuthHeaders();

    const res = await axios.delete(
      this.url + "/collection/" + role.id,
      { headers }
    );

    return res.data;
  }
  async collectionAccess({ collectionId }) {
  const headers = await this.getAuthHeaders();

  const res = await axios.get(
    this.url + "/collection/" + collectionId + "/access",
    { headers }
  );

  return res.data;
}

async deleteStoryRole({ id }) {
  if (!id) {
    throw new Error("Story role ID is required.");
  }

  const headers = await this.getAuthHeaders()

  const res = await axios.delete(
    this.url + "/story/" + id,
    { headers }
  );

  return res.data;
}

async deleteCollectionRoleRequest({ id }) {
  if (!id) {
    throw new Error("Collection role ID is required.");
  }

  const headers = await this.getAuthHeaders();

  const res = await axios.delete(
    this.url + "/collection/" + id,
    { headers }
  );

  return res.data;
}

}

export default new RoleRepo();
