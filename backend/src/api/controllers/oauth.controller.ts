import axios from 'axios';
import { Request, Response } from "express";
import { OAuth2Client } from 'google-auth-library';
import {
  findUserByEmail,
  saveUser
} from "../services/user.service";

import { generateTokens } from "../middleware/auth"

//GITHUB
const CLIENT_ID = process.env.GITHUB_CLIENT_ID!;
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET!;
const REDIRECT_URI = process.env.GITHUB_REDIRECT_URI!;
//GOOGLE
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
// Use GOOGLE_REDIRECT_URI if set, otherwise construct from FRONTEND_URL
// Also ensure we replace the old URL with the new one if it's detected
let GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 
  (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/api/auth/google-callback` : 'https://dev-testcopilot.testbuddy.io/api/auth/google-callback');

// Replace old URLs with new URL if detected
if (GOOGLE_REDIRECT_URI.includes('main.d2d7hh97agaoom.amplifyapp.com') || GOOGLE_REDIRECT_URI.includes('develop.dd7lwsgf66ani.amplifyapp.com')) {
  console.log('⚠️  Detected old URL in GOOGLE_REDIRECT_URI, replacing with new URL');
  GOOGLE_REDIRECT_URI = GOOGLE_REDIRECT_URI.replace('main.d2d7hh97agaoom.amplifyapp.com', 'dev-testcopilot.testbuddy.io');
  GOOGLE_REDIRECT_URI = GOOGLE_REDIRECT_URI.replace('develop.dd7lwsgf66ani.amplifyapp.com', 'dev-testcopilot.testbuddy.io');
}
console.log('🔗 Google OAuth Redirect URI:', GOOGLE_REDIRECT_URI);
//MS
const MS_CLIENT_ID = process.env.MS_CLIENT_ID!;
const MS_CLIENT_SECRET = process.env.MS_CLIENT_SECRET!;
// Use MS_REDIRECT_URI if set, otherwise construct from FRONTEND_URL
// Also ensure we replace the old URL with the new one if it's detected
let MS_REDIRECT_URI = process.env.MS_REDIRECT_URI || 
  (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL}/api/auth/microsoft-callback` : 'https://dev-testcopilot.testbuddy.io/api/auth/microsoft-callback');

// Replace old URLs with new URL if detected
if (MS_REDIRECT_URI.includes('main.d2d7hh97agaoom.amplifyapp.com') || MS_REDIRECT_URI.includes('develop.dd7lwsgf66ani.amplifyapp.com')) {
  console.log('⚠️  Detected old URL in MS_REDIRECT_URI, replacing with new URL');
  MS_REDIRECT_URI = MS_REDIRECT_URI.replace('main.d2d7hh97agaoom.amplifyapp.com', 'dev-testcopilot.testbuddy.io');
  MS_REDIRECT_URI = MS_REDIRECT_URI.replace('develop.dd7lwsgf66ani.amplifyapp.com', 'dev-testcopilot.testbuddy.io');
}
console.log('🔗 Microsoft OAuth Redirect URI:', MS_REDIRECT_URI);
const AUTH_URL = "https://login.microsoftonline.com/common/oauth2/v2.0/authorize";
const TOKEN_URL = "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const USER_INFO_URL = "https://graph.microsoft.com/v1.0/me";


if (!process.env.ACCESS_TOKEN_SECRET) {
  throw new Error("ACCESS_TOKEN_SECRET is not defined in .env");
}

const client = new OAuth2Client(GOOGLE_CLIENT_ID);


const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET as string;


//GITHUB OAUTH
export const githubCall = async (req: Request, res: Response) => {
  try {
    console.log('Github call succesfull')
    const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=user:email`;
    // res.redirect(githubAuthUrl);
    res.json({ url: githubAuthUrl });
  } catch (error: any) {
    console.error('Error fetching github:', error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const githubCallBack = async (req: Request, res: Response) => {
  console.log('GitHub Callback Hit!'); // ✅ Check if this logs 
  const { code } = req.body;

  if (!code) {
    console.error('No auth code received!');
    res.status(400).json({ error: 'Authorization code is required' }); return
  }

  try {
    const tokenResponse = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT_URI,
      },
      {
        headers: { Accept: 'application/json' },
      }
    );

    // console.log('Token Response:', tokenResponse.data); // ✅ Log the response from GitHub

    const accessToken = tokenResponse.data.access_token;

    if (!accessToken) {
      console.error('Failed to retrieve access token:', tokenResponse.data);
      res.status(400).json({ error: 'Failed to retrieve access token' }); return
    }
    // console.log('Access Token:', accessToken); // ✅ Log the access token

    const userResponse = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    // Fetch emails separately
    const emailResponse = await axios.get('https://api.github.com/user/emails', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const emails = emailResponse.data as { email: string; primary: boolean; verified: boolean; visibility?: string | null }[];
    const primaryEmail = emails.find(email => email.primary && email.verified)?.email

    if (!primaryEmail) {
      res.status(400).json({ emailError: 'Email not verified or not found,' }); return
    }
    const githubUserId = userResponse.data.id;

    // Check if user exists in our database
    // let user = await findByGithubId(githubUserId);
    let user = await findUserByEmail(primaryEmail);
    if (user) {
      const { accessToken, refreshToken } = generateTokens(user._id.toString());
      res.json({
        message: "Login successful",
        user,
        accessToken,
        refreshToken
      });
      return
    }
    if (!user) {
      const userData = {
        email: primaryEmail,
        githubId: githubUserId,
        name: userResponse.data.name || userResponse.data.login,
        avatar: userResponse.data.avatar_url,
        isVerified: true,
      }
      let savedUser = await saveUser(userData);
      const { accessToken, refreshToken } = generateTokens(savedUser._id.toString());
      res.json({
        message: "Login successful",
        user: savedUser,
        accessToken,
        refreshToken
      });
    }
  } catch (error: any) {
    console.error('GitHub OAuth Error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

//GOOGLE OAUTH
export const googleLogin = async (req: Request, res: Response) => {
  try {
    console.log('Google call succesfull')
    const redirectUrl = `https://accounts.google.com/o/oauth2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${GOOGLE_REDIRECT_URI}&response_type=code&scope=email profile openid`;
    // console.log(redirectUrl);
    // res.redirect(redirectUrl);
    res.json({ url: redirectUrl });
  } catch (error: any) {
    console.error('Error fetching google:', error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const googleCallback = async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    // const { code } = req.query;
    if (!code) {
      res.status(400).json({ error: 'Authorization code is missing' }); return
    }
    // Exchange code for Google token
    const { data } = await axios.post('https://oauth2.googleapis.com/token', {
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
      code,
    });

    const {
      id_token,
      // access_token
    } = data;

    // Verify Google ID token
    const ticket = await client.verifyIdToken({
      idToken: id_token,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      res.status(400).json({ error: 'Invalid token' }); return
    }
    if (payload.email) {
      let user = await findUserByEmail(payload.email);

      if (user) {
        const { accessToken, refreshToken } = generateTokens(user._id.toString());
        res.json({
          message: "Login successful",
          user,
          accessToken,
          refreshToken
        });
        return;
      }
      if (!user) {
        const userData = {
          email: payload.email,
          name: payload.name || payload.given_name,
          avatar: payload.picture,
          isVerified: true,
        }
        let savedUser = await saveUser(userData);
        const { accessToken, refreshToken } = generateTokens(savedUser._id.toString());
        res.json({
          message: "Login successful",
          user: savedUser,
          accessToken,
          refreshToken
        });
      }
    }
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.status(500).json({ error: 'Authentication failed for google Oauth' });
  }
};


//MICROSOFT OAUTH
export const microsoftLogin = async (req: Request, res: Response) => {
  try {
    console.log('MS call succesfull')
    const authParams = new URLSearchParams({
      client_id: MS_CLIENT_ID,
      response_type: "code",
      redirect_uri: MS_REDIRECT_URI,
      response_mode: "query",
      scope: "openid profile email User.Read",
    });
    res.json({ url: `${AUTH_URL}?${authParams.toString()}` });
  } catch (error: any) {
    console.error('Error fetching google:', error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
export const microsoftCallback = async (req: Request, res: Response) => {

  try {
    const { code } = req.body;
    console.log("Microsoft Callback hit");
    if (!code) {
      res.status(400).json({ error: 'Authorization code is missing for microsoft login' }); return
    }

    if (typeof code !== 'string') {
      res.status(400).json({ error: 'Invalid authorization code' }); return
    }

    // Step 3: Exchange code for access token
    const tokenResponse = await axios.post(
      TOKEN_URL,
      new URLSearchParams({
        client_id: MS_CLIENT_ID,
        client_secret: MS_CLIENT_SECRET,
        code,
        redirect_uri: MS_REDIRECT_URI,
        grant_type: "authorization_code",
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const accessToken = tokenResponse.data.access_token;

    // Step 4: Fetch user profile
    const userResponse = await axios.get(USER_INFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    // const response = await axios.get("https://graph.microsoft.com/v1.0/me/photo/$value", {
    //   headers: {
    //     Authorization: `Bearer ${accessToken}`,
    //     "Content-Type": "image/jpeg"
    //   },
    //   responseType: "arraybuffer", // Receive binary image data
    // });

    // const profilePicture = `data:image/jpeg;base64,${Buffer.from(response.data).toString("base64")}`;

    if (userResponse.data.mail) {
      let user = await findUserByEmail(userResponse.data.mail);

      if (user) {
        const { accessToken, refreshToken } = generateTokens(user._id.toString());
        res.json({
          message: "Login successful",
          user,
          accessToken,
          refreshToken
        });
        return;
      }
      if (!user) {
        const userData = {
          email: userResponse.data.mail,
          name: userResponse.data.displayName || userResponse.data.givenName,
          // avatar: profilePicture,
          isVerified: true,
        }
        let savedUser = await saveUser(userData);
        const { accessToken, refreshToken } = generateTokens(savedUser._id.toString());
        res.json({
          message: "Login successful",
          user: savedUser,
          accessToken,
          refreshToken
        });
      }
    }
  } catch (error: any) {
    console.error('MS OAuth error:', error);
    res.status(500).json({ error: error.response?.data || error.message });
  }
};





// "Stories": [
//   {
//       "expand": "operations,versionedRepresentations,editmeta,changelog,renderedFields",
//       "id": "10528",
//       "self": "https://nishi-pandey.atlassian.net/rest/api/2/issue/10528",
//       "key": "TBCO-196",
//       "fields": {
//           "statuscategorychangedate": "2025-04-21T09:42:12.638+0530",
//           "issuetype": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/issuetype/10003",
//               "id": "10003",
//               "description": "Stories track functionality or features expressed as user goals.",
//               "iconUrl": "https://nishi-pandey.atlassian.net/rest/api/2/universal_avatar/view/type/issuetype/avatar/10315?size=medium",
//               "name": "Story",
//               "subtask": false,
//               "avatarId": 10315,
//               "entityId": "a9163f60-dee8-40fa-932f-a4d2728caeca",
//               "hierarchyLevel": 0
//           },
//           "components": [],
//           "timespent": null,
//           "timeoriginalestimate": null,
//           "project": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/project/10000",
//               "id": "10000",
//               "key": "TBCO",
//               "name": "TestBuddy Co-Pilot",
//               "projectTypeKey": "software",
//               "simplified": true,
//               "avatarUrls": {
//                   "48x48": "https://nishi-pandey.atlassian.net/rest/api/2/universal_avatar/view/type/project/avatar/10422",
//                   "24x24": "https://nishi-pandey.atlassian.net/rest/api/2/universal_avatar/view/type/project/avatar/10422?size=small",
//                   "16x16": "https://nishi-pandey.atlassian.net/rest/api/2/universal_avatar/view/type/project/avatar/10422?size=xsmall",
//                   "32x32": "https://nishi-pandey.atlassian.net/rest/api/2/universal_avatar/view/type/project/avatar/10422?size=medium"
//               }
//           },
//           "description": null,
//           "fixVersions": [],
//           "customfield_10033": null,
//           "statusCategory": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/statuscategory/2",
//               "id": 2,
//               "key": "new",
//               "colorName": "blue-gray",
//               "name": "To Do"
//           },
//           "aggregatetimespent": null,
//           "resolution": null,
//           "security": null,
//           "aggregatetimeestimate": null,
//           "resolutiondate": null,
//           "workratio": -1,
//           "summary": "Bug Reporting For the Over all Flow",
//           "watches": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/issue/TBCO-196/watchers",
//               "watchCount": 0,
//               "isWatching": false
//           },
//           "lastViewed": null,
//           "creator": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/user?accountId=712020%3Aec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "accountId": "712020:ec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "avatarUrls": {
//                   "48x48": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "24x24": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "16x16": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "32x32": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png"
//               },
//               "displayName": "Hemanth Kumar N",
//               "active": true,
//               "timeZone": "Asia/Calcutta",
//               "accountType": "atlassian"
//           },
//           "subtasks": [],
//           "created": "2025-04-21T09:42:11.833+0530",
//           "customfield_10020": [
//               {
//                   "id": 232,
//                   "name": "Sprint 6",
//                   "state": "active",
//                   "boardId": 1,
//                   "goal": "",
//                   "startDate": "2025-04-21T04:11:03.727Z",
//                   "endDate": "2025-04-25T11:00:00.000Z"
//               }
//           ],
//           "customfield_10021": null,
//           "reporter": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/user?accountId=712020%3Aec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "accountId": "712020:ec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "avatarUrls": {
//                   "48x48": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "24x24": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "16x16": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "32x32": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png"
//               },
//               "displayName": "Hemanth Kumar N",
//               "active": true,
//               "timeZone": "Asia/Calcutta",
//               "accountType": "atlassian"
//           },
//           "aggregateprogress": {
//               "progress": 0,
//               "total": 0
//           },
//           "priority": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/priority/3",
//               "iconUrl": "https://nishi-pandey.atlassian.net/images/icons/priorities/medium_new.svg",
//               "name": "Medium",
//               "id": "3"
//           },
//           "customfield_10001": null,
//           "labels": [
//               "Testing"
//           ],
//           "customfield_10016": 5,
//           "environment": null,
//           "customfield_10019": "0|i000wg:",
//           "timeestimate": null,
//           "aggregatetimeoriginalestimate": null,
//           "versions": [],
//           "duedate": null,
//           "progress": {
//               "progress": 0,
//               "total": 0
//           },
//           "votes": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/issue/TBCO-196/votes",
//               "votes": 0,
//               "hasVoted": false
//           },
//           "issuelinks": [],
//           "assignee": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/user?accountId=712020%3Aec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "accountId": "712020:ec0d7824-e25a-410f-90e6-9d9bcdc055e0",
//               "avatarUrls": {
//                   "48x48": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "24x24": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "16x16": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png",
//                   "32x32": "https://secure.gravatar.com/avatar/570f991571d1f9f89ab9ea7b8d91515b?d=https%3A%2F%2Favatar-management--avatars.us-west-2.prod.public.atl-paas.net%2Finitials%2FHN-5.png"
//               },
//               "displayName": "Hemanth Kumar N",
//               "active": true,
//               "timeZone": "Asia/Calcutta",
//               "accountType": "atlassian"
//           },
//           "updated": "2025-04-21T09:42:30.371+0530",
//           "status": {
//               "self": "https://nishi-pandey.atlassian.net/rest/api/2/status/10000",
//               "description": "",
//               "iconUrl": "https://nishi-pandey.atlassian.net/",
//               "name": "To Do",
//               "id": "10000",
//               "statusCategory": {
//                   "self": "https://nishi-pandey.atlassian.net/rest/api/2/statuscategory/2",
//                   "id": 2,
//                   "key": "new",
//                   "colorName": "blue-gray",
//                   "name": "To Do"
//               }
//           }
//       }
//   },