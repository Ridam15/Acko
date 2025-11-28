// Firebase configuration for web frontend (Agent)
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration
// TODO: Replace these with your actual Firebase config values
// const firebaseConfig = {
//     apiKey: "AIzaSyBO20O0yrlsZMgVqR_SoeMfl_n9UGEAnPY",
//     authDomain: "acko-poc-dev-3850e.firebaseapp.com",
//     projectId: "acko-poc-dev-3850e",
//     storageBucket: "acko-poc-dev-3850e.firebasestorage.app",
//     messagingSenderId: "397272759612",
//     appId: "1:397272759612:web:8a8912cc848fa0464af239",
//     measurementId: "G-8E7XM4KRNW"
// };

const firebaseConfig = {
  apiKey: "AIzaSyARsaCIWwn7seN7raNSQIr_UkG20HXPJIQ",
  authDomain: "se-ps1-appdev.firebaseapp.com",
  databaseURL: "https://se-ps1-appdev-default-rtdb.firebaseio.com",
  projectId: "se-ps1-appdev",
  storageBucket: "se-ps1-appdev.firebasestorage.app",
  messagingSenderId: "281319555566",
  appId: "1:281319555566:web:5b7f58de5d620790e30eff",
  measurementId: "G-8E7XM4KRNW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;



