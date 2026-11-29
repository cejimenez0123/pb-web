// import axios from "axios";
// import Enviroment from "../core/Enviroment";
// import getAuthHeaders from "../core/getAuthHeaders";

// class AlgoliaRepo {
//   headers = {
//     "Access-Control-Allow-Origin": "*",
//     "Content-Type": "application/json",
//   };


// async search(query = "", filters = []) {
//   const headers = await getAuthHeaders();

//   const params = {
//     q: query ?? "",
//   };

//   filters.forEach((filter, index) => {
//     params[index] = filter;
//   });

//   const res = await axios.get(
//     `${Enviroment.url}/api/algolia/search`,
//     {
//       headers,
//       params,
//     }
//   );

//   return res.data;
// }


//   async saveObject(indexName, object) {
//     const headers = await getAuthHeaders();
//     const res = await axios.post(
//       `${Enviroment.url}/api/algolia/save`,
//       { indexName, object },
//       { headers }
//     );
//     return res.data;
//   }
//   async searchMyWork(query = "", filters = []) {
//     const headers = await getAuthHeaders();

//     const params = {
//       q: query ?? "",
//     };

//     filters.forEach((filter, index) => {
//       params[index] = filter;
//     });

//     const res = await axios.get(
//       `${Enviroment.url}/api/algolia/search/my-work`,
//       {
//         headers,
//         params,
//       }
//     );

//     return res.data;
//   }
//   // 🗑️ Delete object from Algolia
//   async deleteObject(indexName, objectID) {
//     const headers = await getAuthHeaders();
//     const res = await axios.delete(`${Enviroment.url}/api/algolia/delete`, {
//       headers,
//       data: { indexName, objectID },
//     });
//     return res.data;
//   }

//   async partialUpdateObject(indexName, objectID, fields) {
//     const headers = await getAuthHeaders();
//     const res = await axios.patch(
//       `${Enviroment.url}/api/algolia/update`,
//       { indexName, objectID, fields },
//       { headers }
//     );
//     return res.data;
//   }
// }

// export default new AlgoliaRepo();


import axios from "axios";
import Enviroment from "../core/Enviroment";
import getAuthHeaders from "../core/getAuthHeaders";

class AlgoliaRepo {
  headers = {
    "Content-Type": "application/json",
  };

  // Public search: authentication is optional.
  async search(query = "", filters = []) {
    const params = {
      q: query ?? "",
    };

    filters.forEach((filter, index) => {
      params[index] = filter;
    });

    const res = await axios.get(
      `${Enviroment.url}/api/algolia/search`,
      {
        params,
      }
    );

    return res.data;
  }

  async saveObject(indexName, object) {
    const headers = await getAuthHeaders();

    const res = await axios.post(
      `${Enviroment.url}/api/algolia/save`,
      { indexName, object },
      { headers }
    );

    return res.data;
  }

  // Private search: authentication required.
  async searchMyWork(query = "", filters = []) {
    const headers = await getAuthHeaders();

    const params = {
      q: query ?? "",
    };

    filters.forEach((filter, index) => {
      params[index] = filter;
    });

    const res = await axios.get(
      `${Enviroment.url}/api/algolia/search/my-work`,
      {
        headers,
        params,
      }
    );

    return res.data;
  }

  async deleteObject(indexName, objectID) {
    const headers = await getAuthHeaders();

    const res = await axios.delete(
      `${Enviroment.url}/api/algolia/delete`,
      {
        headers,
        data: { indexName, objectID },
      }
    );

    return res.data;
  }

  async partialUpdateObject(indexName, objectID, fields) {
    const headers = await getAuthHeaders();

    const res = await axios.patch(
      `${Enviroment.url}/api/algolia/update`,
      { indexName, objectID, fields },
      { headers }
    );

    return res.data;
  }
}

export default new AlgoliaRepo();
