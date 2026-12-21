
if (!demoMode) {
  try {
    // Firebase App Initialize
    const firebaseApp = initializeApp(firebaseConfig);

    // Firestore और Authentication Initialize
    db = getFirestore(firebaseApp);
    auth = getAuth(firebaseApp);

    console.log("Firebase Initialized Successfully");
    console.log("Firebase App:", firebaseApp);
    console.log("Firestore:", db);
    console.log("Authentication:", auth);

    // मैच और अन्य जानकारी लोड करें
    subscribeMatches();
    loadCollections();

    // Login स्थिति जाँचें
    onAuthStateChanged(auth, async user => {
      currentUser = user;

      if (!user) {
        userRole = null;
        $("controlPanel").classList.add("hidden");
        return;
      }

      try {
        console.log("LOGIN UID:", user.uid);

        const snap = await getDoc(
          doc(db, "users", user.uid)
        );

        console.log("USER DOCUMENT EXISTS:", snap.exists());

        if (!snap.exists()) {
          $("loginMsg").textContent =
            "Error: Admin का users Document नहीं मिला।";
          return;
        }

        userRole = snap.data().role;

        console.log("USER ROLE:", userRole);

        if (!["admin", "scorer"].includes(userRole)) {
          $("loginMsg").textContent =
            "Error: गलत Role मिला: " + userRole;
          return;
        }

        renderControlPanel();

        $("loginMsg").textContent =
          "Admin Panel सफलतापूर्वक खुल गया।";

      } catch (error) {
        console.error("ADMIN PANEL ERROR:", error);

        $("loginMsg").textContent =
          "Admin Panel Error: " + error.message;
      }
    });

  } catch (error) {
    console.error("FIREBASE INITIALIZATION ERROR:", error);

    $("loginMsg").textContent =
      "Firebase Error: " + error.message;
  }

} else {
  $("matchList").innerHTML =
    '<div class="empty">Demo preview: Firebase config जोड़ने पर आपके वास्तविक लाइव मैच यहाँ दिखाई देंगे।</div>';

  $("tournamentList").innerHTML =
    '<div class="tile"><h3>BM Society Cup</h3><p>Example tournament card</p></div>';

  $("teamList").innerHTML =
    '<div class="tile"><h3>Team A</h3><p>Example team</p></div><div class="tile"><h3>Team B</h3><p>Example team</p></div>';

  $("playerList").innerHTML =
    '<div class="tile"><h3>Top Player</h3><p>Example profile</p></div>';
}
