import { signInAnonymously } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

import { auth, db } from "./firebase";

async function recordGuestLoginStats() {
  try {
    const statsRef = doc(db, "stats", "guest_logins");
    const statsSnap = await getDoc(statsRef);
    const today = new Date().toISOString().slice(0, 10);

    if (!statsSnap.exists()) {
      await setDoc(statsRef, {
        total: 1,
        today: 1,
        todayDate: today,
        updatedAt: new Date(),
      });
      return;
    }

    const data = statsSnap.data();
    const todayCount = data.todayDate === today ? Number(data.today || 0) + 1 : 1;

    await updateDoc(statsRef, {
      total: increment(1),
      today: todayCount,
      todayDate: today,
      updatedAt: new Date(),
    });
  } catch (error) {
    console.warn("recordGuestLoginStats:", error);
  }
}

export async function loginAsGuest() {
  const credential = await signInAnonymously(auth);

  const snapshot = await getDocs(
    query(collection(db, "users"), where("uid", "==", credential.user.uid))
  );

  if (snapshot.empty) {
    await addDoc(collection(db, "users"), {
      uid: credential.user.uid,
      imie: "Gość",
      nazwisko: "",
      rola: "gosc",
      createdAt: new Date(),
      loginCount: 1,
      lastLoginAt: new Date(),
    });
  } else {
    await updateDoc(snapshot.docs[0].ref, {
      loginCount: increment(1),
      lastLoginAt: new Date(),
    });
  }

  await recordGuestLoginStats();

  return credential.user;
}
