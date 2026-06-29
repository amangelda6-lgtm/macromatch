import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  onSnapshot,
  query,
  orderBy,
  addDoc,
  writeBatch
} from "firebase/firestore";

// Key for storing custom firebase config in localStorage
const FB_CONFIG_KEY = "macromatch_firebase_config";
const USE_FIREBASE_KEY = "macromatch_use_firebase";
const GEMINI_KEY_KEY = "macromatch_gemini_key";

// Initial seed data
const SEED_USERS = {
  "user_alex": {
    id: "user_alex",
    name: "Alex",
    goal: "bulk",
    location: "Table 4",
    currentMacros: { p: 110, c: 220, f: 60 },
    targetMacros: { p: 160, c: 250, f: 70 }
  },
  "user_chloe": {
    id: "user_chloe",
    name: "Chloe",
    goal: "cut",
    location: "Table 8",
    currentMacros: { p: 65, c: 110, f: 45 },
    targetMacros: { p: 90, c: 100, f: 30 }
  },
  "user_marcus": {
    id: "user_marcus",
    name: "Marcus",
    goal: "performance",
    location: "Table 12",
    currentMacros: { p: 90, c: 280, f: 65 },
    targetMacros: { p: 100, c: 350, f: 80 }
  }
};

const SEED_LISTINGS = [
  {
    id: "listing_chicken",
    giverId: "user_marcus",
    giverName: "Marcus",
    giverLocation: "Table 12",
    itemDescription: "Grilled Chicken Breast (approx. 100g)",
    macros: { p: 31, c: 0, f: 3 },
    status: "available",
    receiverId: null,
    receiverName: null,
    timestamp: Date.now() - 300000 // 5 mins ago
  },
  {
    id: "listing_rice",
    giverId: "user_chloe",
    giverName: "Chloe",
    giverLocation: "Table 8",
    itemDescription: "White Rice Cup",
    macros: { p: 4, c: 45, f: 1 },
    status: "available",
    receiverId: null,
    receiverName: null,
    timestamp: Date.now() - 600000 // 10 mins ago
  },
  {
    id: "listing_apple",
    giverId: "user_alex",
    giverName: "Alex",
    giverLocation: "Table 4",
    itemDescription: "Large Red Apple",
    macros: { p: 0, c: 25, f: 0 },
    status: "available",
    receiverId: null,
    receiverName: null,
    timestamp: Date.now() - 120000 // 2 mins ago
  }
];

class DatabaseService {
  constructor() {
    this.listeners = {
      users: [],
      listings: []
    };
    
    // Load config from localStorage
    this.firebaseConfig = JSON.parse(localStorage.getItem(FB_CONFIG_KEY) || "null");
    this.useFirebase = localStorage.getItem(USE_FIREBASE_KEY) === "true";
    this.geminiApiKey = localStorage.getItem(GEMINI_KEY_KEY) || "";
    
    this.firebaseApp = null;
    this.firestore = null;
    this.firebaseAuth = null;
    this.dbInitialized = false;

    // Set fallback credentials from env if available
    if (!this.geminiApiKey && import.meta.env?.VITE_GEMINI_API_KEY) {
      this.geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
    }

    if (this.useFirebase && this.firebaseConfig) {
      try {
        this.initializeRealFirebase();
      } catch (err) {
        console.error("Firebase init failed, falling back to mock:", err);
        this.useFirebase = false;
      }
    }

    // Initialize mock database if not using real Firebase
    if (!this.useFirebase) {
      this.initializeMockDatabase();
    }
  }

  initializeRealFirebase() {
    this.firebaseApp = getApps().length === 0 ? initializeApp(this.firebaseConfig) : getApp();
    this.firestore = getFirestore(this.firebaseApp);
    this.firebaseAuth = getAuth(this.firebaseApp);
    this.dbInitialized = true;
  }

  initializeMockDatabase() {
    if (!localStorage.getItem("macromatch_users")) {
      localStorage.setItem("macromatch_users", JSON.stringify(SEED_USERS));
    }
    if (!localStorage.getItem("macromatch_listings")) {
      localStorage.setItem("macromatch_listings", JSON.stringify(SEED_LISTINGS));
    }
    this.dbInitialized = true;

    // Listen to storage events to simulate real-time sync across multiple tabs
    window.addEventListener("storage", (e) => {
      if (e.key === "macromatch_listings" && this.listeners.listings.length > 0) {
        const data = JSON.parse(e.newValue || "[]");
        this.listeners.listings.forEach(cb => cb(data));
      }
      if (e.key === "macromatch_users" && this.listeners.users.length > 0) {
        const data = JSON.parse(e.newValue || "{}");
        this.listeners.users.forEach(cb => cb(Object.values(data)));
      }
    });
  }

  saveConfig(config, useFB, geminiKey) {
    if (config) {
      localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(config));
      this.firebaseConfig = config;
    } else {
      localStorage.removeItem(FB_CONFIG_KEY);
      this.firebaseConfig = null;
    }

    localStorage.setItem(USE_FIREBASE_KEY, useFB ? "true" : "false");
    this.useFirebase = useFB;

    if (geminiKey) {
      localStorage.setItem(GEMINI_KEY_KEY, geminiKey);
      this.geminiApiKey = geminiKey;
    } else {
      localStorage.removeItem(GEMINI_KEY_KEY);
      this.geminiApiKey = "";
    }

    // Reload page to apply changes
    window.location.reload();
  }

  // --- Auth API ---
  async signIn() {
    if (this.useFirebase && this.firebaseAuth) {
      const cred = await signInAnonymously(this.firebaseAuth);
      const uid = cred.user.uid;
      
      // Check if user document already exists
      const userRef = doc(this.firestore, "users", uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const defaultProfile = {
          id: uid,
          name: `Student-${uid.substring(0, 4)}`,
          goal: "bulk",
          location: "Table 1",
          currentMacros: { p: 0, c: 0, f: 0 },
          targetMacros: { p: 160, c: 280, f: 70 }
        };
        await setDoc(userRef, defaultProfile);
        return defaultProfile;
      }
      return snap.data();
    } else {
      // Mock Authentication
      let currentUser = JSON.parse(localStorage.getItem("macromatch_current_user") || "null");
      
      const defaultTargets = {
        bulk: { p: 160, c: 280, f: 70 },
        cut: { p: 140, c: 130, f: 45 },
        performance: { p: 120, c: 320, f: 65 }
      };

      if (currentUser) {
        // Ensure user is registered in mock users registry
        const users = JSON.parse(localStorage.getItem("macromatch_users") || "{}");
        if (!users[currentUser.id]) {
          users[currentUser.id] = currentUser;
          localStorage.setItem("macromatch_users", JSON.stringify(users));
        }

        // Force update local storage if the user targetMacros doesn't match the goal targets
        const expected = defaultTargets[currentUser.goal];
        if (expected && (currentUser.targetMacros.p !== expected.p || currentUser.targetMacros.c !== expected.c || currentUser.targetMacros.f !== expected.f)) {
          currentUser.targetMacros = expected;
          localStorage.setItem("macromatch_current_user", JSON.stringify(currentUser));
          
          users[currentUser.id].targetMacros = expected;
          localStorage.setItem("macromatch_users", JSON.stringify(users));
        }
      } else {
        const uid = "mock_user_" + Math.random().toString(36).substring(2, 7);
        currentUser = {
          id: uid,
          name: "Guest Student",
          goal: "bulk",
          location: "Table 5",
          currentMacros: { p: 40, c: 120, f: 30 },
          targetMacros: { p: 160, c: 280, f: 70 }
        };
        localStorage.setItem("macromatch_current_user", JSON.stringify(currentUser));
        
        // Add to users list
        const users = JSON.parse(localStorage.getItem("macromatch_users") || "{}");
        users[uid] = currentUser;
        localStorage.setItem("macromatch_users", JSON.stringify(users));
        this.notifyUsersListeners();
      }
      return currentUser;
    }
  }

  async logout() {
    if (this.useFirebase && this.firebaseAuth) {
      await this.firebaseAuth.signOut();
    } else {
      localStorage.removeItem("macromatch_current_user");
    }
    window.location.reload();
  }

  // --- Users API ---
  subscribeUsers(callback) {
    if (this.useFirebase && this.firestore) {
      return onSnapshot(collection(this.firestore, "users"), (snap) => {
        const list = [];
        snap.forEach(doc => list.push(doc.data()));
        callback(list);
      });
    } else {
      this.listeners.users.push(callback);
      const data = JSON.parse(localStorage.getItem("macromatch_users") || "{}");
      callback(Object.values(data));
      return () => {
        this.listeners.users = this.listeners.users.filter(cb => cb !== callback);
      };
    }
  }

  async updateUser(userId, data) {
    if (this.useFirebase && this.firestore) {
      const userRef = doc(this.firestore, "users", userId);
      await updateDoc(userRef, data);
    } else {
      const users = JSON.parse(localStorage.getItem("macromatch_users") || "{}");
      
      // Auto-recreate user if missing in mock registry
      if (!users[userId]) {
        const currentUser = JSON.parse(localStorage.getItem("macromatch_current_user") || "null");
        users[userId] = currentUser || {
          id: userId,
          name: "Guest Student",
          goal: "bulk",
          location: "Table 5",
          currentMacros: { p: 40, c: 120, f: 30 },
          targetMacros: { p: 160, c: 280, f: 70 }
        };
      }

      users[userId] = { ...users[userId], ...data };
      localStorage.setItem("macromatch_users", JSON.stringify(users));
      
      // Also update if it is the current user
      const currentUser = JSON.parse(localStorage.getItem("macromatch_current_user") || "null");
      if (currentUser && currentUser.id === userId) {
        localStorage.setItem("macromatch_current_user", JSON.stringify({ ...currentUser, ...data }));
      }
      
      this.notifyUsersListeners();
    }
  }

  notifyUsersListeners() {
    const data = JSON.parse(localStorage.getItem("macromatch_users") || "{}");
    this.listeners.users.forEach(cb => cb(Object.values(data)));
  }

  // --- Listings API ---
  subscribeListings(callback) {
    if (this.useFirebase && this.firestore) {
      const q = query(collection(this.firestore, "listings"), orderBy("timestamp", "desc"));
      return onSnapshot(q, (snap) => {
        const list = [];
        snap.forEach(doc => list.push(doc.data()));
        callback(list);
      });
    } else {
      this.listeners.listings.push(callback);
      const data = JSON.parse(localStorage.getItem("macromatch_listings") || "[]");
      callback(data);
      return () => {
        this.listeners.listings = this.listeners.listings.filter(cb => cb !== callback);
      };
    }
  }

  async addListing(listingData) {
    const id = "listing_" + Math.random().toString(36).substring(2, 9);
    const newListing = {
      id,
      giverId: listingData.giverId,
      giverName: listingData.giverName,
      giverLocation: listingData.giverLocation,
      itemDescription: listingData.itemDescription,
      macros: {
        p: Number(listingData.macros.p || 0),
        c: Number(listingData.macros.c || 0),
        f: Number(listingData.macros.f || 0)
      },
      status: "available",
      receiverId: null,
      receiverName: null,
      timestamp: Date.now()
    };

    if (this.useFirebase && this.firestore) {
      await setDoc(doc(this.firestore, "listings", id), newListing);
    } else {
      const listings = JSON.parse(localStorage.getItem("macromatch_listings") || "[]");
      listings.unshift(newListing);
      localStorage.setItem("macromatch_listings", JSON.stringify(listings));
      this.notifyListingsListeners();
    }
    return newListing;
  }

  async updateListing(listingId, data) {
    if (this.useFirebase && this.firestore) {
      const ref = doc(this.firestore, "listings", listingId);
      await updateDoc(ref, data);
    } else {
      const listings = JSON.parse(localStorage.getItem("macromatch_listings") || "[]");
      const idx = listings.findIndex(l => l.id === listingId);
      if (idx !== -1) {
        listings[idx] = { ...listings[idx], ...data };
        localStorage.setItem("macromatch_listings", JSON.stringify(listings));
        this.notifyListingsListeners();
      }
    }
  }

  notifyListingsListeners() {
    const data = JSON.parse(localStorage.getItem("macromatch_listings") || "[]");
    this.listeners.listings.forEach(cb => cb(data));
  }

  // --- Seed helper for Firebase ---
  async seedFirebase() {
    if (!this.useFirebase || !this.firestore) return;
    
    // Seed users
    for (const [uid, user] of Object.entries(SEED_USERS)) {
      await setDoc(doc(this.firestore, "users", uid), user);
    }
    
    // Seed listings
    for (const listing of SEED_LISTINGS) {
      await setDoc(doc(this.firestore, "listings", listing.id), listing);
    }
    console.log("Firebase seeded successfully!");
  }
}

export const dbService = new DatabaseService();
