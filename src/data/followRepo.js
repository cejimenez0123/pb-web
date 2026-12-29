

import axios from "axios";
import Enviroment from "../core/Enviroment";

import getAuthHeaders from "../utils/getAuthHeaders";

class FollowRepo {


  async create({ follower, following }) {
    if (!follower?.id || !following?.id) {
      throw new Error("Follower and following IDs are required.");
    }

    const headers = await getAuthHeaders();

    const response = await axios.post(
      `${Enviroment.url}/follow`,
      {
        // The backend uses the authenticated profile as the follower.
        following: { id: following.id },
      },
      { headers }
    );

    return response.data;
  }

  async approve({ id }) {
    if (!id) {
      throw new Error("Follow request ID is required.");
    }

    const headers = await getAuthHeaders();

    const response = await axios.patch(
      `${Enviroment.url}/follow/${id}/approve`,
      {},
      { headers }
    );

    return response.data;
  }

  async delete({ id }) {
    if (!id) {
      throw new Error("Follow ID is required.");
    }

    const headers = await getAuthHeaders();

    const response = await axios.delete(
      `${Enviroment.url}/follow/${id}`,
      { headers }
    );

    return response.data;
  }
}

export default new FollowRepo();
