import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, storage } from "./firebase.js";

// Size and type limits are in storage.rules.
export async function sendAvatar(file) {
  const target = ref(storage, `avatars/${auth.currentUser.uid}/photo`);
  await uploadBytes(target, file, { contentType: file.type });
  return getDownloadURL(target);
}

// Copy of the student's ID card, to issue the certificate.
export async function sendDocument(file) {
  await uploadBytes(ref(storage, `documents/${auth.currentUser.uid}/id-card.pdf`), file, { contentType: file.type });
}
