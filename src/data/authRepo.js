import axios from "axios"
import Enviroment from "../core/Enviroment"

import { Capacitor } from "@capacitor/core";
import getAuthHeaders from "../core/getAuthHeaders";

class AuthRepo{


async acceptTerms({ version }) {
    const headers = getAuthHeaders();
    const res = await axios.post(
        Enviroment.url + "/auth/accept-terms",
        { version },
        { headers }
    );
    return res.data;
}
    // async apply(form){
    //    let res = await axios.post(Enviroment.url+"/auth/apply",form,{headers:this.headers})
    //    return res.data
    // }
    async apply(form) {
  try {
    const res = await axios.post(
      Enviroment.url + "/auth/apply",
      form,
      { headers: this.headers }
    );

    return res.data;
  } catch (err) {
    const error = new Error(
      err?.response?.data?.message ||
        "Unable to submit your application."
    );

    error.status = err?.response?.status;
    error.code = err?.response?.data?.code;

    throw error;
  }
}
    async applyFromNewsletter(form){
        let res = await axios.post(Enviroment.url+"/auth/newsletter/apply",form,{headers:this.headers})
        return res.data
     }
   
    async newsletter(form){
        let res = await axios.post(Enviroment.url+"/auth/newsletter",form)
        return res.data
     }
    async user({token}){
        let res = await axios.get(Enviroment.url+"/auth/user",{
            headers:{
                Authorization:"Bearer "+token
            }
        })
      
        return res.data
    }
    async feedback({ preferredName,
        email,
        subject,
        purpose,
        message}){
           
         

        const res = await axios.post(Enviroment.url+"/auth/feedback",{ preferredName,
                email,
                subject,
                purpose,
                message})


        return res.data
        }
  //   async generateReferral(){
  // const headers = await this.getAuthHeaders()
      
  //       let res = await axios.post(Enviroment.url+"/auth/generate-referral",{},{
  //           headers:headers
  //       })
  //       return res.data
  //   }
    async resetPassword({username,password,token}){
         let res =   await axios.post(Enviroment.url+"/auth/reset-password",{username,password,token})
    
         return res.data
    }
    async forgotPassword({username,email}){
      let res =  await axios.post(Enviroment.url+"/auth/forgot-password",{username,email})
     
      return res.data
    }
async startSession({
  email,
  password,
  idToken,
  identityToken,
  deviceToken = null,
  platform = null,
}) {
  const res = await axios.post(
    Enviroment.url + "/auth/session",
    {
      email,
      password,
      idToken,
      identityToken,
      deviceToken,
      platform,
    }
  );

  return res.data;
}

// async startSession({ uId, email, password, identityToken, idToken }) {
//   const res = await axios.post(
//     `${Enviroment.url}/auth/session`,
//     { uId, email, password, identityToken, idToken },
//   );
//   return res.data;
// }
    async updateSubscription({token,frequency}){
        
        const res = await axios.put(Enviroment.url+"/auth/subscription",{
            token,frequency
        })
        return res.data
    }

    async deleteUser(){
          const headers = await this.getAuthHeaders()
        let res = await axios.delete(Enviroment.url+"/auth/",{headers:headers})
         return res.data    
     }
     async checkUsername(query){
        let parms = new URLSearchParams({username:query})
        let res = await axios.get(Enviroment.url+"/auth/check-username?"+parms.toString())
     
        return res.data
    }
    async googleSignIn({email,googleId}){
       let res =await axios.post(Enviroment.url+"/auth/google",{email,googleId})
       return res.data
    }
    async appleSignIn({identityToken}){
        let res =await axios.post(Enviroment.url+"/auth/ios",{idToken:identityToken})
        return res.data
    }
    async reportContent({ contentType, contentId, reportedProfileId, reason }) {
  const headers = getAuthHeaders();
  const res = await axios.post(
    Enviroment.url + "/auth/reports",
    { contentType, contentId, reportedProfileId, reason },
    { headers }
  );
  return res.data;
}

async blockProfile({ blockedProfileId, reason }) {
  const headers = getAuthHeaders();
  const res = await axios.post(
    Enviroment.url + "/auth/blocks",
    { blockedProfileId, reason },
    { headers }
  );
  return res.data;
}
async resendProfileSetup({ email }) {
  try {
    const res = await axios.post(
      Enviroment.url + "/auth/resend-profile-setup",
      { email: email.trim().toLowerCase() }
    );

    return res.data;
  } catch (err) {
    const error = new Error(
      err?.response?.data?.message ||
        "Unable to send the profile setup email."
    );

    error.status = err?.response?.status;
    error.code = err?.response?.data?.code;

    throw error;
  }
}
async referral({ email, name }) {
  const headers = getAuthHeaders();

  const res = await axios.post(
    Enviroment.url + "/auth/invite",
    { email, name },
    { headers }
  );

  return res.data;
}

async generateReferral() {
  const headers = getAuthHeaders();

  const res = await axios.post(
    Enviroment.url + "/auth/generate-referral",
    {},
    { headers }
  );

  return res.data;
}

async useReferral(params) {
  const res = await axios.post(
    Enviroment.url + "/auth/use-referral",
    params
  );

  return res.data;
}
// async associateDeviceToken({ token, previousToken = null }) {
//   const headers = await getAuthHeaders();

//   const res = await axios.post(
//     Enviroment.url + "/profile/device-token/associate",
//     {
//       token,
//       previousToken,
//       platform: Capacitor.getPlatform(),
//     },
//     { headers }
//   );

//   return res.data;
// }



async associateDeviceToken({ token, previousToken = null }) {
  const headers = await getAuthHeaders();

  const res = await axios.post(
    Enviroment.url + "/device-token/associate",
    {
      token,
      previousToken,
      platform: Capacitor.getPlatform(),
    },
    { headers }
  );

  return res.data;
}

    }

export default new AuthRepo()