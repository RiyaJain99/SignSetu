# Turn on accounts (Firebase), about 10 minutes

SignSetu works without this: progress is then saved on the device only.
These steps switch on sign-in (email and Google) and synced progress. Firebase's free plan (Spark) is enough.

## 1. Create the Firebase project

1. Open <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Name it `SignSetu`, click **Continue**.
4. Google Analytics is not needed: switch it off, then click **Create project**. Wait, then click **Continue**.

## 2. Register the web app and copy the keys

1. On the project home page, click the **Web** icon `</>` ("Add app" > Web).
2. App nickname: `SignSetu web`. Leave "Firebase Hosting" unticked. Click **Register app**.
3. You now see a code block with `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`. Keep this tab open.
4. In the repo, open the `app` folder, duplicate `.env.example` and name the copy `.env.local`
   (in Antigravity: right-click `.env.example` > Copy, Paste, then rename).
   In Finder, files starting with a dot are hidden; press **Cmd + Shift + .** to show them.
5. Paste each value from `firebaseConfig` after the matching `=`, with no quotes or spaces:

   | firebaseConfig     | .env.local                          |
   | ------------------ | ----------------------------------- |
   | apiKey             | `VITE_FIREBASE_API_KEY`             |
   | authDomain         | `VITE_FIREBASE_AUTH_DOMAIN`         |
   | projectId          | `VITE_FIREBASE_PROJECT_ID`          |
   | storageBucket      | `VITE_FIREBASE_STORAGE_BUCKET`      |
   | messagingSenderId  | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
   | appId              | `VITE_FIREBASE_APP_ID`              |

6. Save the file, then click **Continue to console** in Firebase.

You can find these values again any time under the gear icon > **Project settings** > **Your apps**.

## 3. Switch on email and Google sign-in

1. In the left menu, open **Build** (it may be called **Security**) > **Authentication**, then click **Get started**.
2. On the **Sign-in method** tab, click **Email/Password**, switch on the first toggle (**Email/Password**), click **Save**.
3. Click **Add new provider** > **Google**, switch on **Enable**, pick your email under "Support email", click **Save**.

## 4. Create the database

1. In the left menu, open **Build** (it may be called **Databases & Storage**) > **Firestore Database**, click **Create database**.
2. If asked for an edition, choose **Standard edition**. Click **Next**.
3. Location: choose **asia-south1 (Mumbai)**. Click **Next**. (This cannot be changed later.)
4. Choose **Start in production mode**, click **Create**.
5. When it opens, click the **Rules** tab. Delete everything in the box, paste the whole contents of
   [`firestore.rules`](../firestore.rules) from the repo, and click **Publish**.
   These rules let each family read and write only its own data.

## 5. Try it

1. In Antigravity's terminal, stop the app if it is running (**Ctrl + C**), then run `npm run dev` again. The app only reads `.env.local` when it starts.
2. Open the app. You should see the sign-in page. Click **Create account**, or **Continue with Google**.
3. Practise one sign, then open the same address on another browser or your phone and sign in: the progress is there.

If something goes wrong, the sign-in page shows what to fix (for example, a sign-in method that is still switched off).

## How it is built (for the report)

- **Firebase Authentication**: email/password and Google sign-in, password reset email.
- **Cloud Firestore**: `families/{uid}` (account) and `families/{uid}/learners/{learnerId}` (one per child or parent,
  with their progress). Security rules restrict every document to its signed-in owner.
- **Offline first**: progress is written to the device first (localStorage + Firestore's offline cache) and synced when online.
  Two copies are merged (more attempts wins per sign and day; quiz and spelling runs are joined; a reset wins over older history).
- **Guest mode**: without signing in, progress stays on the device. On first sign-in it moves into the new account;
  if the account already has learners, the Family page asks whose progress it is.
- Tested against the Firebase emulators (sign-up, guest move, two devices, offline sync, reset, rules).
