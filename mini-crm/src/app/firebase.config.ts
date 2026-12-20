import type { FirebaseOptions } from 'firebase/app';

// Vieši Firebase žiniatinklio programėlės identifikatoriai projektui „mini-crm-ku“.
// Prieigą prie duomenų valdo database.rules.json taisyklės.
export const firebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyBl76UhHIyjfXCzbZxb-yJHeivucDdNAIM',
  authDomain: 'mini-crm-ku.firebaseapp.com',
  databaseURL: 'https://mini-crm-ku-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'mini-crm-ku',
  storageBucket: 'mini-crm-ku.firebasestorage.app',
  messagingSenderId: '1010477392944',
  appId: '1:1010477392944:web:5ca2d183ef7509fb3039f5',
};
