// Esporta la collezione Firestore "dokkan_units" in data/units.json.
// Uso: npm run export:units  (poi committa data/units.json)
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, terminate } from "firebase/firestore";
import { writeFile } from "node:fs/promises";

const app = initializeApp({
    apiKey: "AIzaSyBwlg1wczscb6AjCo1s6-R68U6SvoC9_zE",
    authDomain: "dokkan-ha-build.firebaseapp.com",
    projectId: "dokkan-ha-build",
});
const db = getFirestore(app);

const snapshot = await getDocs(collection(db, "dokkan_units"));
const units = snapshot.docs
    .map(doc => doc.data())
    .sort((a, b) => (a.id || 0) - (b.id || 0));

await writeFile(new URL("../data/units.json", import.meta.url), JSON.stringify(units) + "\n");
console.log(`Esportate ${units.length} unità in data/units.json`);
await terminate(db);
process.exit(0);
