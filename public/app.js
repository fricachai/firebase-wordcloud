import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  projectId: "my-teaching-tools-aa826",
  appId: "1:992459301520:web:d4a414aea5bfa004e7ee15",
  storageBucket: "my-teaching-tools-aa826.firebasestorage.app",
  apiKey: "AIzaSyAjRPIQk7mYb3EhNXobXWb8CKU50ec_iQ0",
  authDomain: "my-teaching-tools-aa826.firebaseapp.com",
  messagingSenderId: "992459301520",
  measurementId: "G-LWEB54YR3F",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const wordsRef = collection(db, "wordcloud_words");

const form = document.querySelector("#word-form");
const input = document.querySelector("#word-input");
const cloud = document.querySelector("#word-cloud");
const table = document.querySelector("#word-table");
const status = document.querySelector("#status");
const emptyState = document.querySelector("#empty-state");
const refreshButton = document.querySelector("#refresh-button");

const colors = ["#0f766e", "#d97706", "#2563eb", "#be123c", "#6d28d9", "#475569"];

function setStatus(text, state = "") {
  status.textContent = text;
  status.className = `status ${state}`.trim();
}

function normalizeWord(value) {
  return value.trim().replace(/\s+/g, " ").slice(0, 30);
}

function wordId(value) {
  return encodeURIComponent(value.toLowerCase()).replaceAll(".", "%2E");
}

function render(words) {
  emptyState.classList.toggle("hidden", words.length > 0);
  cloud.innerHTML = "";
  table.innerHTML = "";

  if (words.length === 0) {
    return;
  }

  const maxCount = Math.max(...words.map((item) => item.count));

  words.slice(0, 60).forEach((item, index) => {
    const ratio = item.count / maxCount;
    const size = 18 + Math.round(ratio * 58);
    const angle = index * 2.399963;
    const radius = 8 + index * 4.8;
    const x = 50 + Math.cos(angle) * Math.min(radius, 42);
    const y = 50 + Math.sin(angle) * Math.min(radius * 0.7, 35);

    const node = document.createElement("span");
    node.className = "cloud-word";
    node.textContent = item.word;
    node.style.left = `${Math.max(12, Math.min(88, x))}%`;
    node.style.top = `${Math.max(14, Math.min(86, y))}%`;
    node.style.setProperty("--word-size", `${size}px`);
    node.style.setProperty("--word-weight", String(650 + Math.round(ratio * 250)));
    node.style.setProperty("--word-color", colors[index % colors.length]);
    cloud.appendChild(node);
  });

  words.slice(0, 24).forEach((item) => {
    const chip = document.createElement("div");
    chip.className = "word-chip";
    chip.innerHTML = "<strong></strong><span></span>";
    chip.querySelector("strong").textContent = item.word;
    chip.querySelector("span").textContent = item.count;
    table.appendChild(chip);
  });
}

async function addWord(value) {
  const word = normalizeWord(value);
  if (!word) return;

  await setDoc(
    doc(db, "wordcloud_words", wordId(word)),
    {
      word,
      count: increment(1),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

function mapWords(snapshot) {
  return snapshot.docs.map((item) => ({
    id: item.id,
    word: item.data().word || item.id,
    count: Number(item.data().count || 0),
  }));
}

function startRealtimeCloud() {
  onSnapshot(
    query(wordsRef, orderBy("count", "desc")),
    (snapshot) => {
      render(mapWords(snapshot));
      setStatus("已同步", "ready");
    },
    (error) => {
      console.error(error);
      setStatus("同步失敗", "error");
    },
  );
}

async function refreshOnce() {
  setStatus("讀取中");
  render(mapWords(await getDocs(query(wordsRef, orderBy("count", "desc")))));
  setStatus("已同步", "ready");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const word = input.value;
  input.value = "";
  input.focus();

  try {
    setStatus("寫入中");
    await addWord(word);
  } catch (error) {
    console.error(error);
    setStatus("寫入失敗", "error");
  }
});

refreshButton.addEventListener("click", () => {
  refreshOnce().catch((error) => {
    console.error(error);
    setStatus("讀取失敗", "error");
  });
});

onAuthStateChanged(auth, (user) => {
  if (user) startRealtimeCloud();
});

signInAnonymously(auth).catch((error) => {
  console.error(error);
  setStatus("登入失敗", "error");
});
