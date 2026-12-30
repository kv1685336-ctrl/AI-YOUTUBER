
const SUPABASE_URL = "https://xxzcbjsbiaveclxmoqpu.supabase.co";
const SUPABASE_KEY = "sb_publishable_2GXwDmXYiO6GBapwH3la1A_yukRPEmF";
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// =====================================
// MAKORA ACTIVITY LOGGER
// =====================================

async function logMakoraActivity({
  action,
  category,
  platform = null,
  status = "pending",
  description = null,
  error_message = null,
  metadata = {}
}) {
  try {
    const {
      data: { session },
      error: sessionError
    } = await supabaseClient.auth.getSession();

    if (sessionError || !session) {
      throw new Error("Please log in to record activity.");
    }

    const { data, error } =
      await supabaseClient.functions.invoke(
        "log-activity",
        {
          body: {
            action,
            category,
            platform,
            status,
            description,
            error_message,
            metadata
          }
        }
      );

    if (error) {
      throw error;
    }

    if (!data?.success) {
      throw new Error("Activity could not be saved.");
    }

    console.log("Makora activity recorded:", action);

    return true;

  } catch (error) {
    console.error("Makora activity logging failed:", error);

    return false;
  }
}




// =====================================
// MAKORA ACTIVITY HISTORY
// =====================================

let makoraActivityRecords = [];

async function loadMakoraActivityLogs() {
  const list = document.getElementById("activityLogList");

  if (!list) return;

  list.textContent = "Loading activity...";

  try {
    const { data, error } = await supabaseClient
      .from("activity_logs")
      .select(`
        id,
        action,
        category,
        platform,
        status,
        description,
        error_message,
        created_at
      `)
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) throw error;

    makoraActivityRecords = data || [];

    updateMakoraActivityStats();
    renderMakoraActivityLogs();

  } catch (error) {
    console.error("Activity history loading failed:", error);

    list.textContent =
      "Could not load activity history. Please try again.";
  }
}

function updateMakoraActivityStats() {
  const records = makoraActivityRecords;

  const stats = document.querySelectorAll(
    "#settingsPage-activity .activity-stat strong"
  );

  if (stats.length < 4) return;

  stats[0].textContent = records.length;
  stats[1].textContent =
    records.filter(x => x.status === "success").length;
  stats[2].textContent =
    records.filter(x => x.status === "failed").length;
  stats[3].textContent =
    records.filter(x => x.status === "attention").length;
}

function renderMakoraActivityLogs() {
  const list = document.getElementById("activityLogList");

  if (!list) return;

  const typeFilter =
    document.getElementById("activityTypeFilter").value;

  const statusFilter =
    document.getElementById("activityStatusFilter").value;

  const filtered = makoraActivityRecords.filter(record => {
    const typeMatches =
      typeFilter === "all" || record.category === typeFilter;

    const statusMatches =
      statusFilter === "all" || record.status === statusFilter;

    return typeMatches && statusMatches;
  });

  list.innerHTML = "";

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "activity-empty-state";

    const heading = document.createElement("h3");
    heading.textContent = "No Activity Found";

    const message = document.createElement("p");
    message.textContent =
      "No records match your selected filters.";

    empty.append(heading, message);
    list.appendChild(empty);
    return;
  }

  filtered.forEach(record => {
    const card = document.createElement("div");
    card.className = "activity-info-item";

    const heading = document.createElement("strong");
    heading.textContent = record.action || "Activity";

    const details = document.createElement("p");
    details.textContent =
      (record.description || "No description") +
      " | " +
      (record.platform || "General") +
      " | " +
      new Date(record.created_at).toLocaleString();

    const status = document.createElement("p");
    status.textContent =
      "Status: " + record.status.toUpperCase();

    card.append(heading, details, status);

    if (record.error_message) {
      const error = document.createElement("p");
      error.textContent =
        "Details: " + record.error_message;

      card.appendChild(error);
    }

    list.appendChild(card);
  });
}
document.getElementById("activityTypeFilter")
  .addEventListener("change", renderMakoraActivityLogs);

document.getElementById("activityStatusFilter")
  .addEventListener("change", renderMakoraActivityLogs);

const MAKORA_WORKER_URL =
  "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev";

async function loadCreditWallet() {
  const balanceElement = document.getElementById("creditBalance");
  const historyElement = document.getElementById("creditTransactions");
  const statusElement = document.getElementById("creditWalletStatus");

  balanceElement.textContent = "Loading...";
  historyElement.textContent = "Loading transactions...";
  statusElement.textContent = "";

  try {
    const { data: { session }, error } =
      await supabaseClient.auth.getSession();

    if (error || !session) {
      throw new Error("Please log in again.");
    }

    const headers = {
      "Authorization": `Bearer ${session.access_token}`
    };

    const [walletResponse, transactionsResponse] =
      await Promise.all([
        fetch(`${MAKORA_WORKER_URL}/wallet`, {
          method: "GET",
          headers,
          cache: "no-store"
        }),
        fetch(`${MAKORA_WORKER_URL}/transactions`, {
          method: "GET",
          headers,
          cache: "no-store"
        })
      ]);

    const wallet = await walletResponse.json();
    const history = await transactionsResponse.json();

    if (!walletResponse.ok) {
      throw new Error(wallet.error || "Could not load wallet.");
    }

    if (!transactionsResponse.ok) {
      throw new Error(
        history.error || "Could not load transaction history."
      );
    }

        const creditAmount =
      Number(wallet.balance).toLocaleString();

    balanceElement.textContent = creditAmount + " credits";

    document.getElementById("headerCreditBalance").textContent =
      creditAmount;
    historyElement.innerHTML = "";

    if (!history.transactions?.length) {
      historyElement.textContent = "No transactions yet.";
      return;
    }
        

history.transactions.forEach(transaction => {
  const row = document.createElement("div");
  row.className = "wallet-transaction";

  const details = document.createElement("div");

  const description = document.createElement("div");
  description.className = "wallet-transaction-description";
  description.textContent =
    transaction.description || transaction.transaction_type;

  const date = document.createElement("small");
  date.className = "wallet-transaction-date";
  date.textContent =
    new Date(transaction.created_at).toLocaleString();

  details.append(description, date);

  const amount = document.createElement("strong");
  const value = Number(transaction.amount);

  amount.className =
    "wallet-transaction-amount " +
    (value > 0 ? "wallet-credit-added" : "wallet-credit-used");

  amount.textContent =
    (value > 0 ? "+" : "") +
    value.toLocaleString() + " credits";

  row.append(details, amount);
  historyElement.appendChild(row);
});


  } catch (error) {
    balanceElement.textContent = "Unavailable";

    document.getElementById("headerCreditBalance").textContent = "—";

    historyElement.textContent = "Could not load transactions.";
    statusElement.textContent = error.message;
  }
    
}
  

const MAKORA_CREDIT_PRICE = 0.60;

function showCreditPurchase() {
  document
    .getElementById("creditPurchasePanel")
    .classList.remove("hidden");

  updateCreditPurchaseTotal();
}

function hideCreditPurchase() {
  document
    .getElementById("creditPurchasePanel")
    .classList.add("hidden");
}

function updateCreditPurchaseTotal() {
  const amount = Number(
    document.getElementById("creditPurchaseAmount").value
  );

  const totalElement =
    document.getElementById("creditPurchaseTotal");

  if (
    !Number.isInteger(amount) ||
    amount < 1 ||
    amount > 100000
  ) {
    totalElement.textContent =
      "Enter between 1 and 100,000 credits.";
    return;
  }

  const total = amount * MAKORA_CREDIT_PRICE;

  totalElement.textContent =
    "Total: ₹" + total.toFixed(2);
}
    
// =====================================
// MAKORA PRIVACY DATA EXPORT
// =====================================

async function downloadMakoraPrivacyData() {
  const button = document.getElementById("privacyExportButton");
  const status = document.getElementById("privacyExportStatus");

  if (!button || !status) return;

  button.disabled = true;
  button.textContent = "Preparing...";
  status.textContent =
    "Collecting the account records available to Makora...";

  const exportData = {
    product: "Makora",
    exported_at: new Date().toISOString(),

    scope_note:
      "This export includes only records the current app can retrieve. It does not include provider-side data, backups, or records unavailable through the current backend.",

    account: null,
    chats: [],
    activity_logs: [],
    wallet: null,
    credit_transactions: [],
    browser_preferences: {},
    export_warnings: []
  };

  try {
    const {
      data: userData,
      error: userError
    } = await supabaseClient.auth.getUser();

    if (userError || !userData?.user) {
      throw new Error(
        "Please sign in again before downloading your data."
      );
    }

    const user = userData.user;

    exportData.account = {
      id: user.id,
      email: user.email || null,
      created_at: user.created_at || null,
      last_sign_in_at: user.last_sign_in_at || null,
      user_metadata: user.user_metadata || {}
    };

    // GET CHAT AND ACTIVITY RECORDS

    const [chatResult, activityResult] =
      await Promise.allSettled([

        supabaseClient
          .from("chat_history")
          .select("id,title,messages,updated_at")
          .eq("user_id", user.id)
          .order("updated_at", {
            ascending: false
          }),

        supabaseClient
          .from("activity_logs")
          .select(
            "id,action,category,platform,status,description,error_message,created_at"
          )
          .eq("user_id", user.id)
          .order("created_at", {
            ascending: false
          })
          .limit(5000)

      ]);

    if (
      chatResult.status === "fulfilled" &&
      !chatResult.value.error
    ) {
      exportData.chats =
        chatResult.value.data || [];
    } else {
      exportData.export_warnings.push(
        "Chat history could not be fully exported."
      );
    }

    if (
      activityResult.status === "fulfilled" &&
      !activityResult.value.error
    ) {
      exportData.activity_logs =
        activityResult.value.data || [];
    } else {
      exportData.export_warnings.push(
        "Activity records could not be fully exported."
      );
    }

    // GET BROWSER PREFERENCES

    const settingsKey =
      "aiYoutuberSettings_" + user.id;

    try {
      exportData.browser_preferences.account_settings =
        JSON.parse(
          localStorage.getItem(settingsKey) || "null"
        );
    } catch (error) {
      exportData.browser_preferences.account_settings =
        "Could not read saved settings.";
    }

    exportData.browser_preferences.interface_language =
      localStorage.getItem("activeInterfaceLanguage");

    // GET WALLET AND TRANSACTIONS

    try {
      const sessionResult =
        await supabaseClient.auth.getSession();

      const session =
        sessionResult?.data?.session;

      if (session) {
        const headers = {
          "Authorization":
            `Bearer ${session.access_token}`
        };

        const [
          walletResponse,
          transactionsResponse
        ] = await Promise.all([

          fetch(`${MAKORA_WORKER_URL}/wallet`, {
            headers,
            cache: "no-store"
          }),

          fetch(`${MAKORA_WORKER_URL}/transactions`, {
            headers,
            cache: "no-store"
          })

        ]);

        if (walletResponse.ok) {
          exportData.wallet =
            await walletResponse.json();
        } else {
          exportData.export_warnings.push(
            "Wallet information could not be retrieved."
          );
        }

        if (transactionsResponse.ok) {
          const transactionData =
            await transactionsResponse.json();

          exportData.credit_transactions =
            transactionData.transactions || [];
        } else {
          exportData.export_warnings.push(
            "Credit transaction history could not be retrieved."
          );
        }

      } else {
        exportData.export_warnings.push(
          "Wallet data was not included because the session expired."
        );
      }

    } catch (error) {
      exportData.export_warnings.push(
        "Wallet export failed: " + error.message
      );
    }

    // CREATE JSON DOWNLOAD

    const blob = new Blob(
      [JSON.stringify(exportData, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      "makora-my-data-" +
      new Date().toISOString().slice(0, 10) +
      ".json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    status.textContent =
      exportData.export_warnings.length
        ? "Your available data was downloaded, but some records may be missing. Check export_warnings in the file."
        : "Your available account data has been downloaded.";

  } catch (error) {

    status.textContent =
      "Could not create your data export: " +
      error.message;

  } finally {

    button.disabled = false;
    button.textContent = "Download data";

  }
}


// =====================================
// OPEN CHAT HISTORY FROM PRIVACY PAGE
// =====================================

function openPrivacyChatHistory() {

  const historyButton =
    [...document.querySelectorAll(".menu-item")].find(item =>
      item.textContent
        .trim()
        .toLowerCase()
        .includes("chat history")
    );

  if (historyButton) {

    selectTool("Chat History", historyButton);

  } else {

    alert(
      "Open Chat History from the Makora side menu."
    );

  }
}


// =====================================
// OPEN SECURITY FROM PRIVACY PAGE
// =====================================

function openPrivacySecurity() {

  const settingsButton =
    [...document.querySelectorAll(".menu-item")].find(item =>
      item.textContent
        .trim()
        .toLowerCase()
        .includes("settings")
    );

  if (settingsButton) {

    selectTool("Settings", settingsButton).then(() => {
      openSettingsSection("security");
    });

  } else {

    alert("Open Settings, then choose Security.");

  }
}
const interfaceTranslations = {
  English: {
    // Navigation
    settings: "Settings",
    login: "Log in",
    logout: "Log out",
    getStarted: "Get Started",
    newChat: "New Chat",
    home: "Home",
    back: "Back",
    editor: "Editor",
    videoGenerator: "Video Generator",
    audioGenerator: "Audio Generator",
    chatHistory: "Chat History",
    legalPrivacy: "Legal & Privacy",

    // Welcome page
    tagline: "YOUR CONTENT. YOUR AI CREATOR.",
    welcomeTitle: "Your creative studio,",
    welcomeSubtitle: "powered by AI.",
    welcomeDescription: "Research, create, edit, publish and improve. Let Makora manage your content journey across platforms while you stay in control.",

    // Welcome settings
    appLanguage: "App language",
    theme: "Theme",
    dark: "Dark",
    light: "Light",
    savePreferences: "Save preferences",
    mainSettingsNotice: "Main settings will be available after signing in.",

    // Account
    createAccountTitle: "Create your account",
    welcomeBack: "Welcome back",
    emailAddress: "Email address",
    password: "Password",
    enterEmail: "Enter your email",
    enterPassword: "Enter your password",
    passwordLength: "At least 8 characters",
    createAccount: "Create account",
    alreadyAccount: "Already have an account?",
    newHere: "New here?",

    // Chat interface
    chatGreeting: "Hi! I’m your MAKORA AI assistant. What would you like to ask?",
    chatPlaceholder: "Message MAKORA AI…",
    uploadImage: "Upload image",
    voiceInput: "Voice input",
    mute: "Mute",
    unmute: "Unmute",
    send: "Send",

    // Settings page
    managePreferences: "Manage your account and AI YOUTUBER preferences.",
    profile: "Profile",
    loadingAccount: "Loading account...",
    preferences: "Preferences",
    defaultLanguage: "Default language",
    chooseLanguage: "Choose your preferred language.",
    chooseTheme: "Choose how the app looks.",
    aiPreferences: "AI Preferences",
    videoLanguage: "Video language",
    preferredVideoLanguage: "Preferred language for video content.",
    contentStyle: "Content style",
    preferredContentStyle: "Preferred style for generated content.",
    usagePlan: "Usage & Plan",
    planNotice: "Your plan and usage information will appear here when subscriptions are connected.",
    privacyData: "Privacy & Data",
    privacyNotice: "Chat history, data export, and account deletion controls will be added when those features are connected.",
    helpSupport: "Help & Support",
    supportNotice: "Support options will be available when the app is ready for users.",
    legal: "Legal",
    prototypeNotice: "This is a prototype. Preference controls are not saved yet.",
    preferencesSaved: "Preferences saved on this device.",

    // Content styles
    informative: "Informative",
    educational: "Educational",
    entertaining: "Entertaining",
    cinematic: "Cinematic",
    aiChoice: "AI's Choice",

    // Chat history
    yourChatHistory: "Your Chat History",
    loadingChats: "Loading your chats...",
    noSavedChats: "No saved chats yet. Start a chat to save it.",
    rename: "Rename",
    delete: "Delete",
    newChatName: "Enter a new chat name:",
    emptyChatName: "Chat name cannot be empty.",
    deleteChatConfirm: "Delete this chat? This cannot be undone.",

    // Editor
    videoEditor: "Video Editor",
    editorDescription: "Upload a video, then choose the section to preview.",
    startTime: "Start time:",
    endTime: "End time:",
    previewTrim: "Preview trimmed section",
    chooseVideo: "Please choose a video file.",
    loadingVideo: "Loading video…",
    previewing: "Previewing selected section…",
    previewFinished: "Preview finished.",
    videoLength: "Video length:",

    // Audio generator
    enterScript: "Enter a script and listen to it spoken aloud.",
    narrationPlaceholder: "Type or paste your narration here...",
    voice: "Voice",
    defaultVoice: "Default voice",
    playAudio: "Play audio",
    stop: "Stop",
    enterTextFirst: "Please enter some text first.",
    speechUnsupported: "Text-to-speech is not supported in this browser.",
    playingAudio: "Playing audio...",

    // General messages
    creatingAccount: "Creating your account...",
    accountCreated: "Account created!",
    verifyEmail: "Account created. Please check your email and verify your account before logging in.",
    loggingIn: "Logging in...",
    accountUnavailable: "Not available",
    couldNotLoadAccount: "Could not load account",
    voiceComingSoon: "Voice input will be added in a later step.",
    featureComingSoon: "This feature will be connected in a later step.",
    aiRequestFailed: "The AI request failed.",
    requestFailed: "Request failed.",
    couldNotOpenChat: "Could not open this chat:",
    couldNotRenameChat: "Could not rename chat:",
    couldNotDeleteChat: "Could not delete chat:",
    saveChatFailed: "The AI replied, but the chat could not be saved:",

    // Legal page
    lastUpdated: "Last updated:",
    prototype: "Prototype.",
    prototypeDescription: "MAKORA AI is currently a prototype. Features may be incomplete, and generated content may be inaccurate. Please review all content before using or publishing it.",
    prototypeFeatures: "What the prototype does",
    prototypeFeaturesDescription: "MAKORA AI is intended to help users plan and create YouTube content. The current prototype includes account access and a chat interface. Some displayed features are not yet connected or available.",
    accountData: "Information and account data",
    accountDataDescription: "The prototype uses Supabase for account authentication. If you create an account, your email address and authentication data are processed by Supabase to provide that service. Do not enter passwords, private information, or confidential material into the chat.",
    generatedContent: "AI-generated content",
    generatedContentDescription: "AI-generated ideas, text, audio, or other content may be incorrect, incomplete, or unsuitable. You are responsible for checking content, permissions, and accuracy before publishing.",
    thirdPartyServices: "YouTube and third-party services",
    thirdPartyDescription: "YouTube features and integrations are not currently connected in this prototype. If they are added, their use will be subject to applicable third-party terms and policies.",
    privacyControls: "Privacy and data controls",
    privacyDescription: "This prototype does not yet provide a complete in-app process for exporting or deleting all account data. Avoid using it for sensitive information. Before public launch, the service needs a reviewed privacy policy and a clear way to request data access or deletion.",
    contact: "Contact",
    contactDescription: "For questions about this prototype, contact the project owner through the contact method provided when the service is publicly launched."
  },

  Tamil: {
    // Navigation
    settings: "அமைப்புகள்",
    login: "உள்நுழை",
    logout: "வெளியேறு",
    getStarted: "தொடங்குங்கள்",
    newChat: "புதிய உரையாடல்",
    home: "முகப்பு",
    back: "பின்னால்",
    editor: "திருத்தி",
    videoGenerator: "வீடியோ உருவாக்கி",
    audioGenerator: "ஒலி உருவாக்கி",
    chatHistory: "உரையாடல் வரலாறு",
    legalPrivacy: "சட்டம் மற்றும் தனியுரிமை",

    // Welcome page
    tagline: "உங்கள் சேனல். உங்கள் AI படைப்பாளர்.",
    welcomeTitle: "உங்கள் YouTube சேனல்,",
    welcomeSubtitle: "AI மூலம் இயக்கப்படுகிறது.",
    welcomeDescription: "ஆராயுங்கள், உருவாக்குங்கள், வெளியிடுங்கள், மேம்படுத்துங்கள். உங்கள் கட்டுப்பாட்டில் இருக்கும்போதே உங்கள் AI படைப்பாளர் உங்கள் உள்ளடக்கப் பயணத்தை நிர்வகிக்கட்டும்.",

    // Welcome settings
    appLanguage: "செயலி மொழி",
    theme: "தோற்றம்",
    dark: "இருண்ட பயன்முறை",
    light: "ஒளி பயன்முறை",
    savePreferences: "விருப்பங்களைச் சேமி",
    mainSettingsNotice: "உள்நுழைந்த பிறகு முக்கிய அமைப்புகள் கிடைக்கும்.",

    // Account
    createAccountTitle: "உங்கள் கணக்கை உருவாக்குங்கள்",
    welcomeBack: "மீண்டும் வரவேற்கிறோம்",
    emailAddress: "மின்னஞ்சல் முகவரி",
    password: "கடவுச்சொல்",
    enterEmail: "உங்கள் மின்னஞ்சலை உள்ளிடுங்கள்",
    enterPassword: "உங்கள் கடவுச்சொல்லை உள்ளிடுங்கள்",
    passwordLength: "குறைந்தது 8 எழுத்துகள்",
    createAccount: "கணக்கை உருவாக்கு",
    alreadyAccount: "ஏற்கனவே கணக்கு உள்ளதா?",
    newHere: "இங்கு புதியவரா?",

    // Chat interface
    chatGreeting: "வணக்கம்! நான் உங்கள் AI YOUTUBER உதவியாளர். நீங்கள் என்ன கேட்க விரும்புகிறீர்கள்?",
    chatPlaceholder: "AI YOUTUBER-க்கு செய்தி அனுப்புங்கள்…",
    uploadImage: "படத்தைப் பதிவேற்றுங்கள்",
    voiceInput: "குரல் உள்ளீடு",
    mute: "ஒலியை நிறுத்து",
    unmute: "ஒலியை இயக்கு",
    send: "அனுப்பு",

    // Settings page
    managePreferences: "உங்கள் கணக்கு மற்றும் AI YOUTUBER விருப்பங்களை நிர்வகிக்கவும்.",
    profile: "சுயவிவரம்",
    loadingAccount: "கணக்கு ஏற்றப்படுகிறது...",
    preferences: "விருப்பங்கள்",
    defaultLanguage: "இயல்புநிலை மொழி",
    chooseLanguage: "உங்களுக்கு விருப்பமான மொழியைத் தேர்ந்தெடுக்கவும்.",
    chooseTheme: "செயலியின் தோற்றத்தைத் தேர்ந்தெடுக்கவும்.",
    aiPreferences: "AI விருப்பங்கள்",
    videoLanguage: "வீடியோ மொழி",
    preferredVideoLanguage: "வீடியோ உள்ளடக்கத்திற்கான விருப்பமான மொழி.",
    contentStyle: "உள்ளடக்க பாணி",
    preferredContentStyle: "உருவாக்கப்படும் உள்ளடக்கத்திற்கான விருப்பமான பாணி.",
    usagePlan: "பயன்பாடு மற்றும் திட்டம்",
    planNotice: "சந்தா வசதி இணைக்கப்பட்டதும் உங்கள் திட்டம் மற்றும் பயன்பாட்டு விவரங்கள் இங்கே தோன்றும்.",
    privacyData: "தனியுரிமை மற்றும் தரவு",
    privacyNotice: "அரட்டை வரலாறு, தரவு ஏற்றுமதி மற்றும் கணக்கு நீக்குதல் வசதிகள் பின்னர் சேர்க்கப்படும்.",
    helpSupport: "உதவி மற்றும் ஆதரவு",
    supportNotice: "செயலி பயனர்களுக்குத் தயாரானதும் ஆதரவு வசதிகள் கிடைக்கும்.",
    legal: "சட்டம்",
    prototypeNotice: "இது ஒரு மாதிரி செயலி. விருப்பங்கள் இன்னும் சேமிக்கப்படவில்லை.",
    preferencesSaved: "விருப்பங்கள் இந்தச் சாதனத்தில் சேமிக்கப்பட்டன.",

    // Content styles
    informative: "தகவல் சார்ந்தது",
    educational: "கல்வி சார்ந்தது",
    entertaining: "பொழுதுபோக்கு",
    cinematic: "திரைப்பட பாணி",
    aiChoice: "AI-யின் தேர்வு",

    // Chat history
    yourChatHistory: "உங்கள் உரையாடல் வரலாறு",
    loadingChats: "உங்கள் உரையாடல்கள் ஏற்றப்படுகின்றன...",
    noSavedChats: "சேமிக்கப்பட்ட உரையாடல்கள் எதுவும் இல்லை. புதிய உரையாடலைத் தொடங்குங்கள்.",
    rename: "பெயரை மாற்று",
    delete: "நீக்கு",
    newChatName: "புதிய உரையாடல் பெயரை உள்ளிடுங்கள்:",
    emptyChatName: "உரையாடல் பெயர் காலியாக இருக்கக்கூடாது.",
    deleteChatConfirm: "இந்த உரையாடலை நீக்கவா? இதை மீட்டெடுக்க முடியாது.",

    // Editor
    videoEditor: "வீடியோ திருத்தி",
    editorDescription: "ஒரு வீடியோவைப் பதிவேற்றி, முன்னோட்டம் பார்க்க வேண்டிய பகுதியைத் தேர்ந்தெடுக்கவும்.",
    startTime: "தொடக்க நேரம்:",
    endTime: "முடிவு நேரம்:",
    previewTrim: "தேர்ந்தெடுத்த பகுதியைப் பார்",
    chooseVideo: "தயவுசெய்து ஒரு வீடியோ கோப்பைத் தேர்ந்தெடுக்கவும்.",
    loadingVideo: "வீடியோ ஏற்றப்படுகிறது…",
    previewing: "தேர்ந்தெடுத்த பகுதி முன்னோட்டம் காட்டப்படுகிறது…",
    previewFinished: "முன்னோட்டம் முடிந்தது.",
    videoLength: "வீடியோ நீளம்:",

    // Audio generator
    enterScript: "ஒரு உரையை உள்ளிட்டு, அது குரலில் வாசிக்கப்படுவதைக் கேளுங்கள்.",
    narrationPlaceholder: "உங்கள் குரல்வழி உரையை இங்கே தட்டச்சு செய்யவும் அல்லது ஒட்டவும்...",
    voice: "குரல்",
    defaultVoice: "இயல்புநிலை குரல்",
    playAudio: "ஒலியை இயக்கு",
    stop: "நிறுத்து",
    enterTextFirst: "முதலில் சில உரைகளை உள்ளிடுங்கள்.",
    speechUnsupported: "இந்த உலாவியில் உரையை குரலாக மாற்றும் வசதி இல்லை.",
    playingAudio: "ஒலி இயக்கப்படுகிறது...",

    // General messages
    creatingAccount: "உங்கள் கணக்கு உருவாக்கப்படுகிறது...",
    accountCreated: "கணக்கு உருவாக்கப்பட்டது!",
    verifyEmail: "கணக்கு உருவாக்கப்பட்டது. உள்நுழைவதற்கு முன் உங்கள் மின்னஞ்சலைச் சரிபார்க்கவும்.",
    loggingIn: "உள்நுழைகிறது...",
    accountUnavailable: "கிடைக்கவில்லை",
    couldNotLoadAccount: "கணக்கை ஏற்ற முடியவில்லை",
    voiceComingSoon: "குரல் உள்ளீடு பின்னர் சேர்க்கப்படும்.",
    featureComingSoon: "இந்த வசதி பின்னர் இணைக்கப்படும்.",
    aiRequestFailed: "AI கோரிக்கை தோல்வியடைந்தது.",
    requestFailed: "கோரிக்கை தோல்வியடைந்தது.",
    couldNotOpenChat: "இந்த உரையாடலைத் திறக்க முடியவில்லை:",
    couldNotRenameChat: "உரையாடலின் பெயரை மாற்ற முடியவில்லை:",
    couldNotDeleteChat: "உரையாடலை நீக்க முடியவில்லை:",
    saveChatFailed: "AI பதிலளித்தது. ஆனால் உரையாடலைச் சேமிக்க முடியவில்லை:",

    // Legal page
    lastUpdated: "கடைசியாகப் புதுப்பிக்கப்பட்டது:",
    prototype: "மாதிரி.",
    prototypeDescription: "AI YOUTUBER தற்போது ஒரு மாதிரி செயலியாக உள்ளது. சில வசதிகள் முழுமையடையாமல் இருக்கலாம்; உருவாக்கப்படும் உள்ளடக்கங்களில் தவறுகள் இருக்கலாம். பயன்படுத்துவதற்கு அல்லது வெளியிடுவதற்கு முன் அனைத்து உள்ளடக்கங்களையும் சரிபார்க்கவும்.",
    prototypeFeatures: "இந்த மாதிரி செயலியின் செயல்பாடுகள்",
    prototypeFeaturesDescription: "YouTube உள்ளடக்கத்தைத் திட்டமிடவும் உருவாக்கவும் பயனர்களுக்கு உதவுவதே AI YOUTUBER-ன் நோக்கம். தற்போதைய மாதிரியில் கணக்கு அணுகலும் உரையாடல் வசதியும் உள்ளன. காட்டப்படும் சில வசதிகள் இன்னும் இணைக்கப்படவில்லை.",
    accountData: "கணக்கு மற்றும் தகவல்கள்",
    accountDataDescription: "கணக்கு அங்கீகாரத்திற்காக இந்த மாதிரி செயலி Supabase-ஐப் பயன்படுத்துகிறது. கணக்கை உருவாக்கும்போது, உங்கள் மின்னஞ்சல் முகவரி மற்றும் அங்கீகாரத் தரவுகள் Supabase மூலம் செயலாக்கப்படும். கடவுச்சொற்கள், தனிப்பட்ட தகவல்கள் அல்லது ரகசியத் தகவல்களை உரையாடலில் உள்ளிட வேண்டாம்.",
    generatedContent: "AI உருவாக்கும் உள்ளடக்கம்",
    generatedContentDescription: "AI உருவாக்கும் யோசனைகள், உரைகள், ஒலி அல்லது பிற உள்ளடக்கங்களில் தவறுகள் இருக்கலாம். வெளியிடுவதற்கு முன் உள்ளடக்கம், அனுமதிகள் மற்றும் துல்லியத்தைச் சரிபார்ப்பது உங்கள் பொறுப்பு.",
    thirdPartyServices: "YouTube மற்றும் மூன்றாம் தரப்பு சேவைகள்",
    thirdPartyDescription: "இந்த மாதிரி செயலியில் YouTube வசதிகளும் இணைப்புகளும் தற்போது இணைக்கப்படவில்லை. அவை சேர்க்கப்பட்டால், தொடர்புடைய மூன்றாம் தரப்பு விதிமுறைகள் மற்றும் கொள்கைகள் பொருந்தும்.",
    privacyControls: "தனியுரிமை மற்றும் தரவுக் கட்டுப்பாடுகள்",
    privacyDescription: "அனைத்து கணக்குத் தரவுகளையும் ஏற்றுமதி செய்ய அல்லது நீக்குவதற்கான முழுமையான வசதி இந்த மாதிரி செயலியில் இன்னும் இல்லை. முக்கியமான தகவல்களைப் பயன்படுத்த வேண்டாம். பொதுமக்கள் பயன்பாட்டிற்கு வெளியிடுவதற்கு முன், தனியுரிமைக் கொள்கையும் தரவை அணுக அல்லது நீக்கக் கோரும் முறையும் உருவாக்கப்பட வேண்டும்.",
    contact: "தொடர்பு",
    contactDescription: "இந்த மாதிரி செயலி குறித்த கேள்விகளுக்கு, சேவை பொதுமக்களுக்கு வெளியிடப்படும்போது வழங்கப்படும் தொடர்பு வழியைப் பயன்படுத்தவும்."
  },
  Hindi: {
    settings: "सेटिंग्स",
    login: "लॉग इन",
    logout: "लॉग आउट",
    getStarted: "शुरू करें",
    newChat: "नई चैट",
    home: "होम",
    back: "वापस",
    editor: "वीडियो एडिटर",
    videoGenerator: "वीडियो जनरेटर",
    audioGenerator: "ऑडियो जनरेटर",
    chatHistory: "चैट इतिहास",
    legalPrivacy: "कानूनी और गोपनीयता",

    tagline: "आपका चैनल। आपका AI क्रिएटर।",
    welcomeTitle: "आपका AI YouTuber",
    welcomeSubtitle: "आपका चैनल, आपकी रचनात्मकता।",
    welcomeDescription: "अपने YouTube चैनल को बनाने और प्रबंधित करने में AI की मदद लें।",

    appLanguage: "ऐप की भाषा",
    theme: "थीम",
    dark: "डार्क",
    light: "लाइट",
    savePreferences: "सेटिंग्स सेव करें",
    mainSettingsNotice: "अपनी ऐप सेटिंग्स बदलें।",

    createAccountTitle: "अपना अकाउंट बनाएं",
    welcomeBack: "वापसी पर स्वागत है",
    emailAddress: "ईमेल पता",
    password: "पासवर्ड",
    enterEmail: "अपना ईमेल दर्ज करें",
    enterPassword: "अपना पासवर्ड दर्ज करें",
    passwordLength: "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।",
    createAccount: "अकाउंट बनाएं",
    alreadyAccount: "पहले से अकाउंट है?",
    newHere: "यहाँ नए हैं?",

    chatGreeting: "नमस्ते! मैं आपका AI YOUTUBER सहायक हूँ। आप क्या बनाना चाहते हैं?",
    chatPlaceholder: "अपना संदेश लिखें...",
    uploadImage: "इमेज अपलोड करें",
    voiceInput: "आवाज़ से इनपुट दें",
    mute: "आवाज़ बंद करें",
    unmute: "आवाज़ चालू करें",
    send: "भेजें",

    managePreferences: "अपनी प्राथमिकताएँ प्रबंधित करें",
    profile: "प्रोफ़ाइल",
    loadingAccount: "अकाउंट लोड हो रहा है...",
    preferences: "प्राथमिकताएँ",
    defaultLanguage: "डिफ़ॉल्ट भाषा",
    chooseLanguage: "भाषा चुनें",
    chooseTheme: "थीम चुनें",

    aiPreferences: "AI प्राथमिकताएँ",
    videoLanguage: "वीडियो की भाषा",
    preferredVideoLanguage: "अपनी पसंदीदा वीडियो भाषा चुनें",
    contentStyle: "कंटेंट स्टाइल",
    preferredContentStyle: "अपनी पसंदीदा कंटेंट स्टाइल चुनें",

    usagePlan: "उपयोग और प्लान",
    planNotice: "आपका प्लान और उपयोग यहाँ दिखाई देगा।",
    privacyData: "गोपनीयता और डेटा",
    privacyNotice: "अपने डेटा और गोपनीयता सेटिंग्स प्रबंधित करें।",
    helpSupport: "सहायता और सपोर्ट",
    supportNotice: "सहायता के लिए सपोर्ट से संपर्क करें।",
    legal: "कानूनी जानकारी",
    prototypeNotice: "यह एक प्रोटोटाइप ऐप है।",

    preferencesSaved: "आपकी सेटिंग्स सेव हो गई हैं।",

    informative: "जानकारीपूर्ण",
    educational: "शैक्षिक",
    entertaining: "मनोरंजक",
    cinematic: "सिनेमैटिक",
    aiChoice: "AI की पसंद",

    yourChatHistory: "आपकी चैट हिस्ट्री",
    loadingChats: "चैट लोड हो रही हैं...",
    noSavedChats: "अभी कोई सेव की गई चैट नहीं है।",
    rename: "नाम बदलें",
    delete: "डिलीट करें",
    newChatName: "नई चैट का नाम दर्ज करें",
    emptyChatName: "चैट का नाम खाली नहीं हो सकता।",
    deleteChatConfirm: "क्या आप वाकई इस चैट को डिलीट करना चाहते हैं?",

    videoEditor: "वीडियो एडिटर",
    editorDescription: "अपना वीडियो चुनें और एडिटिंग शुरू करें।",
    startTime: "शुरुआती समय",
    endTime: "समाप्ति समय",
    previewTrim: "एडिट किया गया वीडियो देखें",
    chooseVideo: "वीडियो चुनें",
    loadingVideo: "वीडियो लोड हो रहा है...",
    previewing: "प्रीव्यू चल रहा है...",
    previewFinished: "प्रीव्यू समाप्त हो गया।",
    videoLength: "वीडियो की अवधि",

    enterScript: "अपनी स्क्रिप्ट दर्ज करें",
    narrationPlaceholder: "यहाँ अपना टेक्स्ट लिखें...",
    voice: "आवाज़",
    defaultVoice: "डिफ़ॉल्ट आवाज़",
    playAudio: "ऑडियो चलाएँ",
    stop: "रोकें",
    enterTextFirst: "कृपया पहले टेक्स्ट दर्ज करें।",
    speechUnsupported: "आपका ब्राउज़र टेक्स्ट-टू-स्पीच सपोर्ट नहीं करता।",
    playingAudio: "ऑडियो चल रहा है...",

    creatingAccount: "अकाउंट बनाया जा रहा है...",
    accountCreated: "अकाउंट सफलतापूर्वक बनाया गया।",
    verifyEmail: "कृपया अपना ईमेल सत्यापित करें।",
    loggingIn: "लॉग इन हो रहा है...",
    accountUnavailable: "अकाउंट की जानकारी उपलब्ध नहीं है।",
    couldNotLoadAccount: "अकाउंट लोड नहीं हो सका।",
    voiceComingSoon: "वॉइस सुविधा जल्द आ रही है।",
    featureComingSoon: "यह सुविधा जल्द आ रही है।",
    aiRequestFailed: "AI अनुरोध पूरा नहीं हो सका।",
    requestFailed: "अनुरोध विफल हो गया।",
    couldNotOpenChat: "चैट नहीं खोली जा सकी।",
    couldNotRenameChat: "चैट का नाम नहीं बदला जा सका।",
    couldNotDeleteChat: "चैट डिलीट नहीं की जा सकी।",
    saveChatFailed: "चैट सेव नहीं हो सकी।",

    lastUpdated: "आखिरी बार अपडेट किया गया",
    prototype: "प्रोटोटाइप",
    prototypeDescription: "यह ऐप अभी विकास के चरण में है।",
    prototypeFeatures: "प्रोटोटाइप सुविधाएँ",
    prototypeFeaturesDescription: "कुछ सुविधाएँ अभी पूरी तरह काम नहीं करती हैं।",

    accountData: "अकाउंट डेटा",
    accountDataDescription: "आपकी अकाउंट जानकारी सुरक्षित रूप से प्रबंधित की जाती है।",
    generatedContent: "AI द्वारा बनाया गया कंटेंट",
    generatedContentDescription: "AI द्वारा बनाया गया कंटेंट हमेशा सही या सटीक हो, यह ज़रूरी नहीं है।",
    thirdPartyServices: "थर्ड-पार्टी सेवाएँ",
    thirdPartyDescription: "यह ऐप कुछ बाहरी सेवाओं का उपयोग करता है।",
    privacyControls: "गोपनीयता नियंत्रण",
    privacyDescription: "आप अपनी गोपनीयता और डेटा सेटिंग्स प्रबंधित कर सकते हैं।",
    contact: "संपर्क",
    contactDescription: "सहायता के लिए हमसे संपर्क करें।",

    openMenu: "मेन्यू खोलें",
    audioFinished: "ऑडियो पूरा हो गया।",
    couldNotPlayAudio: "ऑडियो नहीं चलाया जा सका।",
    audioStopped: "ऑडियो रोक दिया गया।",
    thinking: "AI सोच रहा है...",
    noAIReply: "AI से जवाब नहीं मिल सका।",
    pressPlayPreview: "प्रीव्यू देखने के लिए प्ले दबाएँ।",
    chatHistoryLoadFailed: "चैट हिस्ट्री लोड नहीं हो सकी।"
  },
  Telugu: {
    // Navigation
    settings: "సెట్టింగ్‌లు",
    login: "లాగిన్",
    logout: "లాగ్ అవుట్",
    getStarted: "ప్రారంభించండి",
    newChat: "కొత్త చాట్",
    home: "హోమ్",
    back: "వెనుకకు",
    editor: "ఎడిటర్",
    videoGenerator: "వీడియో జనరేటర్",
    audioGenerator: "ఆడియో జనరేటర్",
    chatHistory: "చాట్ చరిత్ర",
    legalPrivacy: "చట్టపరమైన సమాచారం & గోప్యత",

    // Welcome page
    tagline: "మీ కంటెంట్. మీ AI క్రియేటర్.",
    welcomeTitle: "మీ సృజనాత్మక స్టూడియో,",
    welcomeSubtitle: "AI ద్వారా శక్తివంతం చేయబడింది.",
    welcomeDescription: "పరిశోధించండి, సృష్టించండి, ఎడిట్ చేయండి, ప్రచురించండి మరియు మెరుగుపరచండి. మీరు నియంత్రణలో ఉంటూనే, వివిధ ప్లాట్‌ఫారమ్‌లలో మీ కంటెంట్ ప్రయాణాన్ని Makora నిర్వహించనివ్వండి.",

    // Welcome settings
    appLanguage: "యాప్ భాష",
    theme: "థీమ్",
    dark: "డార్క్",
    light: "లైట్",
    savePreferences: "ప్రాధాన్యతలను సేవ్ చేయండి",
    mainSettingsNotice: "లాగిన్ అయిన తర్వాత ప్రధాన సెట్టింగ్‌లు అందుబాటులో ఉంటాయి.",

    // Account
    createAccountTitle: "మీ ఖాతాను సృష్టించండి",
    welcomeBack: "తిరిగి స్వాగతం",
    emailAddress: "ఈమెయిల్ చిరునామా",
    password: "పాస్‌వర్డ్",
    enterEmail: "మీ ఈమెయిల్ నమోదు చేయండి",
    enterPassword: "మీ పాస్‌వర్డ్ నమోదు చేయండి",
    passwordLength: "కనీసం 8 అక్షరాలు",
    createAccount: "ఖాతాను సృష్టించండి",
    alreadyAccount: "ఇప్పటికే ఖాతా ఉందా?",
    newHere: "ఇక్కడ కొత్తగా వచ్చారా?",

    // Chat interface
    chatGreeting: "హాయ్! నేను మీ MAKORA AI అసిస్టెంట్‌ను. మీరు ఏమి అడగాలనుకుంటున్నారు?",
    chatPlaceholder: "MAKORA AIకి సందేశం పంపండి…",
    uploadImage: "చిత్రాన్ని అప్‌లోడ్ చేయండి",
    voiceInput: "వాయిస్ ఇన్‌పుట్",
    mute: "మ్యూట్ చేయండి",
    unmute: "అన్‌మ్యూట్ చేయండి",
    send: "పంపండి",

    // Settings page
    managePreferences: "మీ ఖాతా మరియు AI YOUTUBER ప్రాధాన్యతలను నిర్వహించండి.",
    profile: "ప్రొఫైల్",
    loadingAccount: "ఖాతా లోడ్ అవుతోంది...",
    preferences: "ప్రాధాన్యతలు",
    defaultLanguage: "డిఫాల్ట్ భాష",
    chooseLanguage: "మీకు ఇష్టమైన భాషను ఎంచుకోండి.",
    chooseTheme: "యాప్ రూపాన్ని ఎంచుకోండి.",
    aiPreferences: "AI ప్రాధాన్యతలు",
    videoLanguage: "వీడియో భాష",
    preferredVideoLanguage: "వీడియో కంటెంట్ కోసం మీకు ఇష్టమైన భాష.",
    contentStyle: "కంటెంట్ శైలి",
    preferredContentStyle: "సృష్టించిన కంటెంట్ కోసం మీకు ఇష్టమైన శైలి.",
    usagePlan: "వినియోగం & ప్లాన్",
    planNotice: "సబ్‌స్క్రిప్షన్‌లు కనెక్ట్ అయినప్పుడు మీ ప్లాన్ మరియు వినియోగ వివరాలు ఇక్కడ కనిపిస్తాయి.",
    privacyData: "గోప్యత & డేటా",
    privacyNotice: "చాట్ చరిత్ర, డేటా ఎగుమతి మరియు ఖాతా తొలగింపు ఎంపికలు సంబంధిత ఫీచర్లు కనెక్ట్ అయినప్పుడు అందుబాటులోకి వస్తాయి.",
    helpSupport: "సహాయం & మద్దతు",
    supportNotice: "యాప్ వినియోగదారుల కోసం సిద్ధమైనప్పుడు మద్దతు ఎంపికలు అందుబాటులో ఉంటాయి.",
    legal: "చట్టపరమైన సమాచారం",
    prototypeNotice: "ఇది ఒక ప్రోటోటైప్. ప్రాధాన్యతల నియంత్రణలు ఇంకా సేవ్ కావడం లేదు.",
    preferencesSaved: "ప్రాధాన్యతలు ఈ పరికరంలో సేవ్ చేయబడ్డాయి.",

    // Content styles
    informative: "సమాచారాత్మక",
    educational: "విద్యాపరమైన",
    entertaining: "వినోదాత్మక",
    cinematic: "సినిమాటిక్",
    aiChoice: "AI ఎంపిక",

    // Chat history
    yourChatHistory: "మీ చాట్ చరిత్ర",
    loadingChats: "మీ చాట్‌లు లోడ్ అవుతున్నాయి...",
    noSavedChats: "ఇంకా సేవ్ చేసిన చాట్‌లు లేవు. సేవ్ చేయడానికి కొత్త చాట్ ప్రారంభించండి.",
    rename: "పేరు మార్చండి",
    delete: "తొలగించండి",
    newChatName: "కొత్త చాట్ పేరును నమోదు చేయండి:",
    emptyChatName: "చాట్ పేరు ఖాళీగా ఉండకూడదు.",
    deleteChatConfirm: "ఈ చాట్‌ను తొలగించాలా? దీన్ని తిరిగి పొందలేరు.",

    // Editor
    videoEditor: "వీడియో ఎడిటర్",
    editorDescription: "వీడియోను అప్‌లోడ్ చేసి, ప్రివ్యూ చేయాలనుకుంటున్న భాగాన్ని ఎంచుకోండి.",
    startTime: "ప్రారంభ సమయం:",
    endTime: "ముగింపు సమయం:",
    previewTrim: "ఎంచుకున్న భాగాన్ని ప్రివ్యూ చేయండి",
    chooseVideo: "దయచేసి వీడియో ఫైల్‌ను ఎంచుకోండి.",
    loadingVideo: "వీడియో లోడ్ అవుతోంది…",
    previewing: "ఎంచుకున్న భాగాన్ని ప్రివ్యూ చేస్తోంది…",
    previewFinished: "ప్రివ్యూ పూర్తయింది.",
    videoLength: "వీడియో నిడివి:",

    // Audio generator
    enterScript: "స్క్రిప్ట్‌ను నమోదు చేసి, దాన్ని వాయిస్‌లో వినండి.",
    narrationPlaceholder: "మీ నేరేషన్‌ను ఇక్కడ టైప్ చేయండి లేదా పేస్ట్ చేయండి...",
    voice: "వాయిస్",
    defaultVoice: "డిఫాల్ట్ వాయిస్",
    playAudio: "ఆడియోను ప్లే చేయండి",
    stop: "ఆపండి",
    enterTextFirst: "దయచేసి ముందుగా కొంత టెక్స్ట్ నమోదు చేయండి.",
    speechUnsupported: "ఈ బ్రౌజర్‌లో టెక్స్ట్-టు-స్పీచ్‌కు మద్దతు లేదు.",
    playingAudio: "ఆడియో ప్లే అవుతోంది...",

    // General messages
    creatingAccount: "మీ ఖాతా సృష్టించబడుతోంది...",
    accountCreated: "ఖాతా సృష్టించబడింది!",
    verifyEmail: "ఖాతా సృష్టించబడింది. లాగిన్ చేయడానికి ముందు మీ ఈమెయిల్‌ను తనిఖీ చేసి ఖాతాను ధృవీకరించండి.",
    loggingIn: "లాగిన్ అవుతోంది...",
    accountUnavailable: "అందుబాటులో లేదు",
    couldNotLoadAccount: "ఖాతాను లోడ్ చేయలేకపోయాము",
    voiceComingSoon: "వాయిస్ ఇన్‌పుట్ తదుపరి దశలో జోడించబడుతుంది.",
    featureComingSoon: "ఈ ఫీచర్ తదుపరి దశలో కనెక్ట్ చేయబడుతుంది.",
    aiRequestFailed: "AI అభ్యర్థన విఫలమైంది.",
    requestFailed: "అభ్యర్థన విఫలమైంది.",
    couldNotOpenChat: "ఈ చాట్‌ను తెరవలేకపోయాము:",
    couldNotRenameChat: "చాట్ పేరు మార్చలేకపోయాము:",
    couldNotDeleteChat: "చాట్‌ను తొలగించలేకపోయాము:",
    saveChatFailed: "AI సమాధానం ఇచ్చింది, కానీ చాట్‌ను సేవ్ చేయలేకపోయాము:",

    // Legal page
    lastUpdated: "చివరిగా నవీకరించిన తేదీ:",
    prototype: "ప్రోటోటైప్.",
    prototypeDescription: "MAKORA AI ప్రస్తుతం ఒక ప్రోటోటైప్ దశలో ఉంది. కొన్ని ఫీచర్లు పూర్తిగా పనిచేయకపోవచ్చు మరియు రూపొందించిన కంటెంట్‌లో తప్పులు ఉండవచ్చు. కంటెంట్‌ను ఉపయోగించే లేదా ప్రచురించే ముందు దయచేసి తనిఖీ చేయండి.",
    prototypeFeatures: "ప్రోటోటైప్ ఏమి చేస్తుంది",
    prototypeFeaturesDescription: "MAKORA AI వినియోగదారులకు YouTube కంటెంట్‌ను ప్లాన్ చేయడంలో మరియు సృష్టించడంలో సహాయపడటానికి రూపొందించబడింది. ప్రస్తుత ప్రోటోటైప్‌లో ఖాతా యాక్సెస్ మరియు చాట్ ఇంటర్‌ఫేస్ ఉన్నాయి. కొన్ని ఫీచర్లు ఇంకా కనెక్ట్ చేయబడలేదు లేదా అందుబాటులో లేవు.",
    accountData: "సమాచారం మరియు ఖాతా డేటా",
    accountDataDescription: "ఈ ప్రోటోటైప్ ఖాతా ధృవీకరణ కోసం Supabaseను ఉపయోగిస్తుంది. మీరు ఖాతాను సృష్టిస్తే, ఆ సేవను అందించడానికి మీ ఈమెయిల్ చిరునామా మరియు ధృవీకరణ డేటా Supabase ద్వారా ప్రాసెస్ చేయబడతాయి. చాట్‌లో పాస్‌వర్డ్‌లు, వ్యక్తిగత సమాచారం లేదా గోప్యమైన విషయాలను నమోదు చేయవద్దు.",
    generatedContent: "AI రూపొందించిన కంటెంట్",
    generatedContentDescription: "AI రూపొందించిన ఆలోచనలు, టెక్స్ట్, ఆడియో లేదా ఇతర కంటెంట్ తప్పుగా, అసంపూర్ణంగా లేదా అనుచితంగా ఉండవచ్చు. ప్రచురించే ముందు కంటెంట్ యొక్క ఖచ్చితత్వం మరియు అనుమతులను తనిఖీ చేయడం మీ బాధ్యత.",
    thirdPartyServices: "YouTube మరియు ఇతర సేవలు",
    thirdPartyDescription: "ఈ ప్రోటోటైప్‌లో ప్రస్తుతం YouTube ఫీచర్లు మరియు ఇంటిగ్రేషన్‌లు కనెక్ట్ చేయబడలేదు. భవిష్యత్తులో అవి జోడించబడితే, వాటి వినియోగం సంబంధిత మూడవ పక్ష నిబంధనలు మరియు విధానాలకు లోబడి ఉంటుంది.",
    privacyControls: "గోప్యత మరియు డేటా నియంత్రణలు",
    privacyDescription: "ఈ ప్రోటోటైప్‌లో ప్రస్తుతం మొత్తం ఖాతా డేటాను ఎగుమతి చేయడానికి లేదా తొలగించడానికి పూర్తి ప్రక్రియ అందుబాటులో లేదు. సున్నితమైన సమాచారాన్ని ఉపయోగించవద్దు. పబ్లిక్ లాంచ్‌కు ముందు, సమీక్షించబడిన గోప్యతా విధానం మరియు డేటా యాక్సెస్ లేదా తొలగింపు కోసం స్పష్టమైన అభ్యర్థన విధానం అవసరం.",
    contact: "సంప్రదించండి",
    contactDescription: "ఈ ప్రోటోటైప్ గురించి ప్రశ్నల కోసం, సేవ పబ్లిక్‌గా ప్రారంభించినప్పుడు అందించబడే సంప్రదింపు మార్గం ద్వారా ప్రాజెక్ట్ యజమానిని సంప్రదించండి."
}
};
  
let currentInterfaceLanguage = "English";

function translate(key) {
  return interfaceTranslations[currentInterfaceLanguage]?.[key]
    || interfaceTranslations.English[key]
    || key;
}

function applyInterfaceLanguage(language) {
  currentInterfaceLanguage =
    interfaceTranslations[language] ? language : "English";

  const words = interfaceTranslations[currentInterfaceLanguage];

  document.querySelectorAll("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    if (words[key]) element.textContent = words[key];
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
    const key = element.dataset.i18nPlaceholder;
    if (words[key]) element.placeholder = words[key];
  });

  document.querySelectorAll("[data-i18n-aria]").forEach(element => {
    const key = element.dataset.i18nAria;
    if (words[key]) element.setAttribute("aria-label", words[key]);
  });

  document.documentElement.lang =
    currentInterfaceLanguage === "Tamil" ? "ta" : 
  
    currentInterfaceLanguage === "Hindi" ? "hi" : 

    currentInterfaceLanguage === "Telugu" ? "te" : "en";

  localStorage.setItem(
    "activeInterfaceLanguage",
    currentInterfaceLanguage
  );
}


let currentChatId = null;
let currentMessages = [];
let pageBeforeLegal = "welcome";
let activeWorkspaceUserId = null;
const pages = [
  "welcome",
  "welcomeSettings",
  "signup",
  "login",
  "passwordReset",
  "publicInfo",
  "workspace",
  "legal"
];

function showPage(page) {
  pages.forEach(id => {
    document.getElementById(id).classList.add("hidden");
  });

  const selectedPage = document.getElementById(page);
  if (!selectedPage) {
    console.error("Unknown page:", page);
    return;
  }

  selectedPage.classList.remove("hidden");

  const isWorkspace = page === "workspace";
  
  const isLegal = page === "legal";
  
document.getElementById("welcomeShowcase").classList.toggle(
  "hidden",
  page !== "welcome"
);
  document.getElementById("welcomeFooter").classList.toggle(
  "hidden",
  page !== "welcome"
);


  document.getElementById("navLogin").classList.toggle(
    "hidden",
    isWorkspace || isLegal
  );
  
// Update the top authentication button
const authHeaderButton = document.getElementById("navLogin");

if (page === "login") {
  authHeaderButton.textContent = "Sign up";
  authHeaderButton.onclick = () => showPage("signup");
} else {
  authHeaderButton.textContent = "Log in";
  authHeaderButton.onclick = () => showPage("login");
}

// Prevent the old translation key from overriding the label
authHeaderButton.removeAttribute("data-i18n");


  document.getElementById("navLogout").classList.toggle(
    "hidden",
    !isWorkspace && !isLegal
  );
  

  document.getElementById("headerCredits").classList.toggle(
    "hidden",
    !isWorkspace && !isLegal
  );
  if (isWorkspace) {
    loadCreditWallet();
}


  document.getElementById("siteFooter").classList.toggle(
    "hidden",
    isWorkspace || isLegal
  );
  document.getElementById("welcomeSettingsButton").classList.toggle("hidden", page !== "welcome");
}
  
function showMessage(id, message) {
  document.getElementById(id).textContent = message;
}

document.getElementById("signupForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;

        showMessage("signupMessage", "Creating your account...");

        document.getElementById("signupResendArea")
            .classList.add("hidden");

        localStorage.setItem("pendingSignupEmail", email);

        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: window.location.origin + window.location.pathname
            }
        });

        if (error) {
            showMessage("signupMessage", error.message);
            localStorage.removeItem("pendingSignupEmail");
            return;
        }

        if (data.session) {
            localStorage.removeItem("pendingSignupEmail");
            showMessage("signupMessage", "Account created!");
            showDashboard(data.user);
        } else {
            showMessage(
                "signupMessage",
                "Account created. Please check your email and verify your account before logging in."
            );

            document.getElementById("signupResendArea")
                .classList.remove("hidden");
        }
    }
);
document.getElementById("loginForm").addEventListener("submit",
async function(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  showMessage("loginMessage", "Logging in...");

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage("loginMessage", error.message);
    return;
  }

  showDashboard(data.user);
});

async function sendPasswordReset() {
  const email = document.getElementById("loginEmail").value.trim();
  const status = document.getElementById("passwordResetRequestStatus");

  if (!email) {
    status.textContent = "Enter your registered email address first.";
    return;
  }

  status.textContent = "Sending password reset email...";

  try {
    const { error } =
      await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo:
          window.location.origin + window.location.pathname
      });

    if (error) throw error;

    status.textContent =
      "If an account exists for this address, a password reset email will be sent. Check your inbox.";

  } catch (error) {
    status.textContent =
      "Could not send reset email: " + error.message;
  }
}


document.getElementById("passwordResetForm")
  .addEventListener("submit", async function(event) {
    event.preventDefault();

    const password =
      document.getElementById("recoveryNewPassword").value;

    const confirmation =
      document.getElementById("recoveryConfirmPassword").value;

    const status =
      document.getElementById("passwordResetCompleteStatus");

    if (password.length < 8) {
      status.textContent =
        "Password must contain at least 8 characters.";
      return;
    }

    if (password !== confirmation) {
      status.textContent = "Passwords do not match.";
      return;
    }

    const button = this.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Updating...";

    try {
      const { error } =
        await supabaseClient.auth.updateUser({
          password: password
        });

      if (error) throw error;

      status.textContent =
        "Password updated successfully. You can now log in.";

      document.getElementById("recoveryNewPassword").value = "";
      document.getElementById("recoveryConfirmPassword").value = "";

    } catch (error) {
      status.textContent =
        "Could not update password: " + error.message;

    } finally {
      button.disabled = false;
      button.textContent = "Save New Password";
    }
  });

// ========================================
// MAKORA PROFILE PHOTO
// ========================================

function showDefaultMakoraAvatar() {
  const image = document.getElementById("makoraProfilePicture");
  const fallback = document.getElementById("makoraDefaultAvatar");

  const headerImage = document.getElementById("headerProfilePicture");
  const headerFallback = document.getElementById("headerProfileFallback");

  image.src = "";
  image.style.display = "none";
  fallback.style.display = "flex";

  if (headerImage) {
    headerImage.src = "";
    headerImage.style.display = "none";
  }

  if (headerFallback) {
    headerFallback.style.display = "block";
  }
}

async function loadMakoraProfilePicture(user) {
  const image = document.getElementById("makoraProfilePicture");
  const fallback = document.getElementById("makoraDefaultAvatar");

  const headerImage = document.getElementById("headerProfilePicture");
  const headerFallback = document.getElementById("headerProfileFallback");

  if (!user) {
    showDefaultMakoraAvatar();
    return;
  }

  const avatarPath = user.user_metadata?.avatar_path;

  if (!avatarPath) {
    showDefaultMakoraAvatar();
    return;
  }

  try {
    const { data, error } = await supabaseClient.storage
      .from("profile-avatars")
      .createSignedUrl(avatarPath, 3600);

    if (error) throw error;

    image.src = data.signedUrl;
    image.style.display = "block";
    fallback.style.display = "none";

    if (headerImage) {
      headerImage.src = data.signedUrl;
      headerImage.style.display = "block";
    }

    if (headerFallback) {
      headerFallback.style.display = "none";
    }

  } catch (error) {
    console.error("Profile picture loading failed:", error);
    showDefaultMakoraAvatar();
  }
}

async function uploadMakoraProfilePicture(file) {
  const status = document.getElementById("profilePictureStatus");
  const input = document.getElementById("profilePictureInput");

  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    status.textContent = "Choose a JPG, PNG, or WEBP image.";
    input.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    status.textContent = "Image must be smaller than 2 MB.";
    input.value = "";
    return;
  }

  status.textContent = "Uploading photo...";

  try {
    const { data: userData, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
      throw new Error("Please log in again.");
    }

    const user = userData.user;
    const extension = file.type.split("/")[1];

    const filePath = `${user.id}/avatar.${extension}`;

    const { error: uploadError } = await supabaseClient.storage
      .from("profile-avatars")
      .upload(filePath, file, {
        upsert: true,
        contentType: file.type
      });

    if (uploadError) throw uploadError;

    const { error: updateError } = await supabaseClient.auth.updateUser({
      data: {
        avatar_path: filePath
      }
    });

    if (updateError) throw updateError;

    const { data: refreshedUser, error: refreshError } =
      await supabaseClient.auth.getUser();

    if (refreshError) throw refreshError;

    await loadMakoraProfilePicture(refreshedUser.user);

    status.textContent = "Profile photo updated successfully.";

  } catch (error) {
    console.error("Profile photo upload failed:", error);
    status.textContent = "Upload failed: " + error.message;

  } finally {
    input.value = "";
  }
}

async function removeMakoraProfilePicture() {
  const status = document.getElementById("profilePictureStatus");

  const confirmed = confirm(
    "Are you sure you want to remove your profile photo?"
  );

  if (!confirmed) return;

  status.textContent = "Removing photo...";

  try {
    const { data: userData, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !userData.user) {
      throw new Error("Please log in again.");
    }

    const user = userData.user;
    const avatarPath = user.user_metadata?.avatar_path;

    if (avatarPath) {
      const { error: storageError } = await supabaseClient.storage
        .from("profile-avatars")
        .remove([avatarPath]);

      if (storageError) throw storageError;
    }

    const { error: updateError } = await supabaseClient.auth.updateUser({
      data: {
        avatar_path: null
      }
    });

    if (updateError) throw updateError;

    showDefaultMakoraAvatar();

    status.textContent = "Profile photo removed.";

  } catch (error) {
    console.error("Profile photo removal failed:", error);
    status.textContent = "Could not remove photo: " + error.message;
  }
}

// Connect the file input to the upload function.
document.getElementById("profilePictureInput")
  .addEventListener("change", function() {
    const file = this.files[0];

    if (file) {
      uploadMakoraProfilePicture(file);
    }
  });

function showDashboard(user) {
  if (!user) return;

  // Prevent duplicate loading for the same account.
  if (activeWorkspaceUserId === user.id) {
    return;
  }

  // Register the new account.
  activeWorkspaceUserId = user.id;
  settingsUserId = user.id;

  // Reset previous account's chat state.
  currentChatId = null;
  currentMessages = [];

  // Clear old profile information.
  document.getElementById("settingsDisplayName").textContent = "Loading...";
  document.getElementById("settingsEmail").textContent = "Loading...";
  document.getElementById("settingsVerification").textContent = "Loading...";
  document.getElementById("settingsCreatedAt").textContent = "Loading...";

  // Reset workspace panels.
  document.getElementById("settingsPanel").classList.add("hidden");

  const chatMain = document.querySelector(".chat-main");
  chatMain.classList.remove("hidden");

  document.querySelector(".chat-input-area").style.display = "flex";
  showChatInput(true);

  // Reset chat interface.
  renderMessages();

  // Reset selected menu item.
  document.querySelectorAll(".menu-item").forEach(item => {
    item.classList.remove("active");
  });

  const chatButton = [...document.querySelectorAll(".menu-item")]
    .find(item => item.textContent.trim() === "Chat");

  if (chatButton) {
    chatButton.classList.add("active");
  }

  // Load the new account's preferences.
  loadSettings();
  loadMakoraProfilePicture(user);

  document.getElementById("navLogin").classList.add("hidden");

  document.getElementById("navLogin").classList.add("hidden");
  document.getElementById("navLogout").classList.remove("hidden");

  showPage("workspace");
}
function togglePassword(inputId, checkbox) {
  const passwordInput = document.getElementById(inputId);

  if (!passwordInput) return;

  passwordInput.type = checkbox.checked
    ? "text"
    : "password";
}

function toggleMenu() {
  document.getElementById("sideMenu").classList.toggle("hidden");
}



  

function renderMessages() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  chatMessages.innerHTML = "";

  // Safely format basic Markdown
  function formatMessage(text) {
    const escaped = String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

    const lines = escaped.split("\n");
    let html = "";
    let inList = false;

    function formatInline(line) {
      return line
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>");
    }

    lines.forEach(line => {
      const trimmed = line.trim();

      if (/^[-*]\s+/.test(trimmed)) {
        if (!inList) {
          html += "<ul>";
          inList = true;
        }

        html += `<li>${formatInline(trimmed.replace(/^[-*]\s+/, ""))}</li>`;
        return;
      }

      if (inList) {
        html += "</ul>";
        inList = false;
      }

      if (!trimmed) {
        html += "<br>";
        return;
      }

      const heading = trimmed.match(/^#{1,3}\s+(.*)$/);

      if (heading) {
        html += `<h3>${formatInline(heading[1])}</h3>`;
      } else {
        html += `<p>${formatInline(trimmed)}</p>`;
      }
    });

    if (inList) html += "</ul>";

    return html;
  }

  // Premium empty chat screen
  if (currentMessages.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "makora-chat-empty";

    emptyState.innerHTML = `
      <div class="makora-orbit-stage">
        <div class="makora-orbit-ring"></div>
        <div class="makora-chat-logo">
          <img
            src="CCE9A38F-166C-49FF-B9EA-A6189CE86977.png"
            alt="Makora logo"
          >
        </div>
      </div>

      <p class="makora-chat-eyebrow">
        YOUR CREATIVE AI PARTNER
      </p>

      <h1 class="makora-chat-title">
        Create something <span>remarkable.</span>
      </h1>

      <p class="makora-chat-subtitle">
        Your ideas deserve more.
        Start a conversation with Makora and bring your creativity to life.
      </p>
    `;

    chatMessages.appendChild(emptyState);

    const muteButton = document.createElement("button");
    muteButton.className = "icon-btn";
    muteButton.id = "muteButton";
    muteButton.textContent = "🔊 Mute";
    muteButton.onclick = toggleMute;

    emptyState.appendChild(muteButton);
    return;
  }

  const displayName =
    document.getElementById("settingsDisplayName")
      ?.textContent.trim();

  const userName =
    displayName &&
    ![
      "Not set",
      "Loading...",
      "Not logged in",
      "Could not load account"
    ].includes(displayName)
      ? displayName
      : "You";

  // Render conversation messages
  currentMessages.forEach((message, messageIndex) => {
    const isUser = message.role === "user";

    const messageRow = document.createElement("div");
    messageRow.className =
      "makora-message " + (isUser ? "user" : "assistant");

    const avatar = document.createElement("div");
    avatar.className = "makora-message-avatar";
    avatar.textContent = isUser ? "Y" : "M";

    const content = document.createElement("div");
    content.className = "makora-message-content";

    const name = document.createElement("span");
    name.className = "makora-message-name";
    name.textContent = isUser ? userName : "MAKORA AI";

    const bubble = document.createElement("div");
    bubble.className = "makora-message-bubble";

    if (!isUser && message.content === "Thinking...") {
      const thinking = document.createElement("div");
      thinking.className = "makora-thinking";
      thinking.innerHTML = `
        <span></span>
        <span></span>
        <span></span>
      `;
      bubble.appendChild(thinking);
    } else {
      bubble.innerHTML = formatMessage(message.content);
    }

    
content.appendChild(name);
content.appendChild(bubble);

// Actions appear only under completed Makora AI responses.
if (!isUser && message.content !== "Thinking...") {
  const actions = document.createElement("div");
  actions.className = "makora-message-actions";

  const actionButtons = [
    {
    label: "Edit",
    icon: "✎",
    action: button => editAssistantMessage(messageIndex, content)
    },
    {
      label: "Copy",
      icon: "⧉",
      action: button => copyAssistantMessage(messageIndex, button)
    },
    {
      label: "Speak aloud",
      icon: "◖))",
      action: button => speakAssistantMessage(messageIndex, button)
    },
    {
      label: "Export",
      icon: "↓",
      action: button => exportAssistantMessage(messageIndex, button)
    },
    {
      label: "Regenerate",
      icon: "↻",
      action: button => regenerateAssistantMessage(messageIndex)
    }
  ];

  actionButtons.forEach(item => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "makora-message-action";
    button.setAttribute("aria-label", item.label);
    button.title = item.label;

    const icon = document.createElement("span");
    icon.className = "makora-action-icon";
    icon.textContent = item.icon;

    const label = document.createElement("span");
    label.textContent = item.label;

    button.appendChild(icon);
    button.appendChild(label);

    button.addEventListener("click", () => item.action(button));

    actions.appendChild(button);
  });

  content.appendChild(actions);
}

messageRow.appendChild(avatar);
messageRow.appendChild(content);

chatMessages.appendChild(messageRow);


    
  });

  chatMessages.scrollTop = chatMessages.scrollHeight;
}
function editAssistantMessage(messageIndex, contentElement) {
  const message = currentMessages[messageIndex];

  if (!message || message.role !== "assistant") {
    return;
  }

  // Prevent opening multiple editors for the same response
  if (contentElement.querySelector(".makora-response-edit")) {
    return;
  }

  const editor = document.createElement("div");
  editor.className = "makora-response-edit";

  const textarea = document.createElement("textarea");
  textarea.value = message.content;
  textarea.setAttribute("aria-label", "Edit AI response");

  const actions = document.createElement("div");
  actions.className = "makora-response-edit-actions";

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "makora-edit-save";
  saveButton.textContent = "Save changes";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "makora-edit-cancel";
  cancelButton.textContent = "Cancel";

  const status = document.createElement("p");
  status.className = "makora-edit-status";
  status.textContent = "Your changes will be saved to chat history.";

  cancelButton.addEventListener("click", () => {
    editor.remove();
  });

  saveButton.addEventListener("click", async () => {

    const editedContent = textarea.value.trim();

    if (!editedContent) {
      status.textContent = "The response cannot be empty.";
      return;
    }

    const originalContent = currentMessages[messageIndex].content;

    saveButton.disabled = true;
    cancelButton.disabled = true;
    saveButton.textContent = "Saving...";
    status.textContent = "Saving your edited response...";

    // Update the existing message in conversation memory
    currentMessages[messageIndex].content = editedContent;

    try {

      // Persist the complete updated conversation in Supabase
      await saveCurrentChat();

      // Re-render using the saved content
      renderMessages();

    } catch (error) {

      // Restore the original response if saving fails
      currentMessages[messageIndex].content = originalContent;

      renderMessages();

      alert(
        "Your edited response could not be saved: " +
        error.message
      );
    }
  });

  actions.appendChild(saveButton);
  actions.appendChild(cancelButton);

  editor.appendChild(textarea);
  editor.appendChild(actions);
  editor.appendChild(status);

  contentElement.appendChild(editor);

  textarea.focus();
}

showChatInput(true);
function newChat() {
  document.querySelector(".chat-input-area").style.display = "block";
  showChatInput(true);
  currentChatId = null;
  currentMessages = [];
  document.getElementById("chatInput").value = "";
  renderMessages();
}

async function saveCurrentChat() {
  const { data: userData, error: userError } =
    await supabaseClient.auth.getUser();

  if (userError || !userData.user) {
    throw new Error("Please log in again to save this chat.");
  }

  // Create a title from the first user message.
  const title =
    currentMessages.find(message => message.role === "user")
      ?.content.slice(0, 60) || "New Chat";

  if (!currentChatId) {
    // New chat: save its initial title and messages.
    const { data, error } = await supabaseClient
      .from("chat_history")
      .insert({
        user_id: userData.user.id,
        title,
        messages: currentMessages
      })
      .select("id")
      .single();

    if (error) throw error;
    currentChatId = data.id;
  } else {
    // Existing chat: update messages, but preserve its title.
    const { error } = await supabaseClient
      .from("chat_history")
      .update({
        messages: currentMessages,
        updated_at: new Date().toISOString()
      })
      .eq("id", currentChatId);

    if (error) throw error;
  }
}
async function openChat(chatId) {
  const { data, error } = await supabaseClient
    .from("chat_history")
    .select("id, messages")
    .eq("id", chatId)
    .single();

  if (error) {
    alert("Could not open this chat: " + error.message);
    return;
  }

  currentChatId = data.id;
  currentMessages = Array.isArray(data.messages) ? data.messages : [];

  document.getElementById("settingsPanel").classList.add("hidden");
  document.querySelector(".chat-main").classList.remove("hidden");

  // Show the message box so you can continue this chat.
  document.querySelector(".chat-input-area").style.display = "block";
  showChatInput(true);

  renderMessages();
}

/* =========================================
   MAKORA CHAT HISTORY — STATE
========================================= */

window.makoraHistoryState = {
  chats: [],
  filter: "all",
  sort: "recent",
  search: "",
  folder: null
};


/* =========================================
   LOAD AND DISPLAY CHAT HISTORY
========================================= */

async function showChatHistory() {
    // Hide the main message composer while viewing Chat History.
  const mainComposer = document.querySelector(".chat-input-area");

  if (mainComposer) {
    mainComposer.style.display = "none";
  }
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML =
    "<p class='chat-answer'>Loading your conversations...</p>";

  const { data: userData, error: userError } =
    await supabaseClient.auth.getUser();

  if (userError || !userData.user) {
    chatMessages.textContent = "Please log in to view your chat history.";
    return;
  }

  const { data, error } = await supabaseClient
    .from("chat_history")
    .select("id, title, messages, updated_at, is_pinned, folder_name")
    .eq("user_id", userData.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    chatMessages.textContent =
      "Could not load chat history: " + error.message;
    return;
  }

  window.makoraHistoryState.chats = data || [];

  renderMakoraHistory();
}


/* =========================================
   MAIN HISTORY UI
========================================= */

function renderMakoraHistory() {
  const chatMessages = document.getElementById("chatMessages");
  const state = window.makoraHistoryState;
  const chats = state.chats;

  chatMessages.replaceChildren();

  const wrapper = document.createElement("div");
  wrapper.className = "makora-history";

  // Header
  const header = document.createElement("div");
  header.className = "makora-history-header";

  const heading = document.createElement("div");
  heading.className = "makora-history-heading";

  const title = document.createElement("h2");
  title.textContent = "Your conversations";

  const subtitle = document.createElement("p");
  subtitle.textContent =
    "Your ideas, discussions and creative work — all in one place.";

  heading.append(title, subtitle);

  const count = document.createElement("span");
  count.className = "makora-history-count";
  count.textContent = chats.length + " conversations";

  header.append(heading, count);
  wrapper.appendChild(header);


  // Search and controls
  const toolbar = document.createElement("div");
  toolbar.className = "makora-history-toolbar";

  const searchBox = document.createElement("div");
  searchBox.className = "makora-history-search";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.placeholder = "Search conversations and messages...";
  searchInput.value = state.search;
  searchInput.setAttribute("aria-label", "Search chat history");

  searchBox.appendChild(searchInput);


  const filterSelect = document.createElement("select");
  filterSelect.setAttribute("aria-label", "Filter conversations");

  [
    ["all", "All conversations"],
    ["pinned", "Pinned"],
    ["unpinned", "Unpinned"],
    ["folders", "Inside folders"],
    ["unfiled", "Unfiled"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    filterSelect.appendChild(option);
  });

  filterSelect.value = state.filter;


  const sortSelect = document.createElement("select");
  sortSelect.setAttribute("aria-label", "Sort conversations");

  [
    ["recent", "Recently updated"],
    ["oldest", "Oldest first"],
    ["alphabetical", "Alphabetical"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    sortSelect.appendChild(option);
  });

  sortSelect.value = state.sort;

  toolbar.append(searchBox, filterSelect, sortSelect);
  wrapper.appendChild(toolbar);


  // Folder navigation
  const folderSection = document.createElement("div");
  folderSection.className = "makora-history-folders";

  const folderLabel = document.createElement("div");
  folderLabel.className = "makora-history-section-label";
  folderLabel.textContent = "Folders";

  folderSection.appendChild(folderLabel);

  const allFolderButton = document.createElement("button");
  allFolderButton.className =
    "makora-history-folder" + (state.folder === null ? " active" : "");
  allFolderButton.textContent = "All folders";
  allFolderButton.type = "button";

  allFolderButton.onclick = () => {
    state.folder = null;
    renderMakoraHistory();
  };

  folderSection.appendChild(allFolderButton);

  const folderNames = [
    ...new Set(
      chats
        .map(chat => chat.folder_name)
        .filter(Boolean)
    )
  ].sort((a, b) => a.localeCompare(b));

  folderNames.forEach(folderName => {
    const folderButton = document.createElement("button");

    folderButton.className =
      "makora-history-folder" +
      (state.folder === folderName ? " active" : "");

    folderButton.type = "button";
    folderButton.textContent = "▰ " + folderName;

    folderButton.onclick = () => {
      state.folder =
        state.folder === folderName ? null : folderName;

      renderMakoraHistory();
    };

    folderSection.appendChild(folderButton);
  });

  wrapper.appendChild(folderSection);


  // Conversation list
  const list = document.createElement("div");
  list.className = "makora-history-list";

  wrapper.appendChild(list);
  chatMessages.appendChild(wrapper);


  // Search updates only the list, so the input keeps focus.
  function updateList() {
    state.search = searchInput.value;
    state.filter = filterSelect.value;
    state.sort = sortSelect.value;

    renderMakoraHistoryList(list, count);
  }

  searchInput.addEventListener("input", updateList);
  filterSelect.addEventListener("change", updateList);
  sortSelect.addEventListener("change", updateList);

  renderMakoraHistoryList(list, count);
}


/* =========================================
   FILTER AND RENDER CONVERSATIONS
========================================= */

function renderMakoraHistoryList(list, countElement) {
  const state = window.makoraHistoryState;
  const searchTerm = state.search.trim().toLowerCase();

  let chats = [...state.chats];

  // Search titles and message content.
  if (searchTerm) {
    chats = chats.filter(chat => {
      const title = (chat.title || "").toLowerCase();

      const messages = JSON.stringify(
        chat.messages || []
      ).toLowerCase();

      return title.includes(searchTerm) ||
        messages.includes(searchTerm);
    });
  }

  // Filters
  if (state.filter === "pinned") {
    chats = chats.filter(chat => chat.is_pinned === true);
  }

  if (state.filter === "unpinned") {
    chats = chats.filter(chat => !chat.is_pinned);
  }

  if (state.filter === "folders") {
    chats = chats.filter(chat => !!chat.folder_name);
  }

  if (state.filter === "unfiled") {
    chats = chats.filter(chat => !chat.folder_name);
  }

  // Selected folder
  if (state.folder) {
    chats = chats.filter(
      chat => chat.folder_name === state.folder
    );
  }

  // Sorting
  if (state.sort === "recent") {
    chats.sort(
      (a, b) =>
        new Date(b.updated_at || 0) -
        new Date(a.updated_at || 0)
    );
  }

  if (state.sort === "oldest") {
    chats.sort(
      (a, b) =>
        new Date(a.updated_at || 0) -
        new Date(b.updated_at || 0)
    );
  }

  if (state.sort === "alphabetical") {
    chats.sort(
      (a, b) =>
        (a.title || "").localeCompare(b.title || "")
    );
  }

  countElement.textContent =
    chats.length + " shown";

  list.replaceChildren();

  if (chats.length === 0) {
    const empty = document.createElement("div");
    empty.className = "makora-history-empty";

    const emptyTitle = document.createElement("h3");
    emptyTitle.textContent =
      state.search || state.folder || state.filter !== "all"
        ? "No matching conversations"
        : "No conversations yet";

    const emptyText = document.createElement("p");
    emptyText.textContent =
      state.search || state.folder || state.filter !== "all"
        ? "Try another search or change your filters."
        : "Start a conversation and it will appear here.";

    empty.append(emptyTitle, emptyText);
    list.appendChild(empty);
    return;
  }

  chats.forEach(chat => {
    const card = document.createElement("div");
    card.className = "makora-history-card";

    // Conversation information
    const main = document.createElement("div");
    main.className = "makora-history-card-main";
    main.onclick = () => openChat(chat.id);

    const chatTitle = document.createElement("div");
    chatTitle.className = "makora-history-card-title";

    chatTitle.textContent =
      (chat.is_pinned ? "📌 " : "") +
      (chat.title || "New Chat");

    const meta = document.createElement("div");
    meta.className = "makora-history-card-meta";

    const date = document.createElement("span");

    date.textContent = chat.updated_at
      ? new Date(chat.updated_at).toLocaleDateString()
      : "Date unavailable";

    const messageCount = document.createElement("span");

    const totalMessages = Array.isArray(chat.messages)
      ? chat.messages.length
      : 0;

    messageCount.textContent =
      totalMessages + " messages";

    meta.append(date, messageCount);

    if (chat.folder_name) {
      const folder = document.createElement("span");
      folder.className = "makora-history-card-folder";
      folder.textContent = "▰ " + chat.folder_name;
      meta.appendChild(folder);
    }

    main.append(chatTitle, meta);


    // Actions
    const actions = document.createElement("div");
    actions.className = "makora-history-card-actions";

    function makeAction(label, callback, extraClass = "") {
      const button = document.createElement("button");

      button.type = "button";
      button.className =
        "makora-history-action " + extraClass;

      button.textContent = label;

      button.onclick = event => {
        event.stopPropagation();
        callback();
      };

      return button;
    }

    actions.appendChild(
      makeAction("Rename", () =>
        renameChat(chat.id, chat.title || "")
      )
    );

    actions.appendChild(
      makeAction(
        chat.is_pinned ? "Unpin" : "Pin",
        () => toggleChatPin(chat.id, !chat.is_pinned)
      )
    );

    actions.appendChild(
      makeAction("Move", () =>
        moveChatToFolder(chat.id, chat.folder_name)
      )
    );

    actions.appendChild(
      makeAction("Export", () =>
        exportChat(chat)
      )
    );

    actions.appendChild(
      makeAction(
        "Delete",
        () => deleteChat(chat.id),
        "danger"
      )
    );

    card.append(main, actions);
    list.appendChild(card);
  });
}


/* =========================================
   PIN / UNPIN
========================================= */

async function toggleChatPin(chatId, shouldPin) {
  const { data: userData } =
    await supabaseClient.auth.getUser();

  if (!userData.user) {
    alert("Please log in again.");
    return;
  }

  const { error } = await supabaseClient
    .from("chat_history")
    .update({ is_pinned: shouldPin })
    .eq("id", chatId)
    .eq("user_id", userData.user.id);

  if (error) {
    alert("Could not update pin: " + error.message);
    return;
  }

  await showChatHistory();
}


/* =========================================
   MOVE CHAT TO FOLDER
========================================= */

async function moveChatToFolder(chatId, currentFolder) {
  const folderName = prompt(
    "Enter a folder name.\n\nLeave it empty to remove the chat from its folder:",
    currentFolder || ""
  );

  if (folderName === null) return;

  const cleanedFolder = folderName.trim();

  if (cleanedFolder.length > 40) {
    alert("Folder names must be 40 characters or fewer.");
    return;
  }

  const { data: userData } =
    await supabaseClient.auth.getUser();

  if (!userData.user) {
    alert("Please log in again.");
    return;
  }

  const { error } = await supabaseClient
    .from("chat_history")
    .update({
      folder_name: cleanedFolder || null
    })
    .eq("id", chatId)
    .eq("user_id", userData.user.id);

  if (error) {
    alert("Could not move conversation: " + error.message);
    return;
  }

  await showChatHistory();
}


/* =========================================
   RENAME CHAT
========================================= */

async function renameChat(chatId, oldTitle) {
  const newTitle = prompt(
    "Enter a new conversation name:",
    oldTitle
  );

  if (newTitle === null) return;

  const title = newTitle.trim();

  if (!title) {
    alert("Conversation name cannot be empty.");
    return;
  }

  if (title.length > 100) {
    alert("Conversation name must be 100 characters or fewer.");
    return;
  }

  const { data: userData } =
    await supabaseClient.auth.getUser();

  if (!userData.user) {
    alert("Please log in again.");
    return;
  }

  const { error } = await supabaseClient
    .from("chat_history")
    .update({
      title,
      updated_at: new Date().toISOString()
    })
    .eq("id", chatId)
    .eq("user_id", userData.user.id);

  if (error) {
    alert("Could not rename conversation: " + error.message);
    return;
  }

  await showChatHistory();
}


/* =========================================
   EXPORT CHAT
========================================= */

function exportChat(chat) {
  const choice = prompt(
    "Choose an export format:\n\n1 = Text (.txt)\n2 = Markdown (.md)\n3 = JSON (.json)",
    "1"
  );

  if (choice === null) return;

  const messages = Array.isArray(chat.messages)
    ? chat.messages
    : [];

  let content = "";
  let extension = "txt";
  let mimeType = "text/plain";

  if (choice === "1") {
    content = messages.map(message => {
      const role =
        message.role === "user" ? "You" : "Makora";

      const text = typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content ?? "");

      return role + ":\n" + text;
    }).join("\n\n--------------------\n\n");
  }

  else if (choice === "2") {
    extension = "md";
    mimeType = "text/markdown";

    content = "# " + (chat.title || "New Chat") + "\n\n";

    content += messages.map(message => {
      const role =
        message.role === "user" ? "You" : "Makora";

      const text = typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content ?? "");

      return "## " + role + "\n\n" + text;
    }).join("\n\n---\n\n");
  }

  else if (choice === "3") {
    extension = "json";
    mimeType = "application/json";

    content = JSON.stringify({
      title: chat.title || "New Chat",
      updated_at: chat.updated_at,
      messages: messages
    }, null, 2);
  }

  else {
    alert("Please enter 1, 2 or 3.");
    return;
  }

  const blob = new Blob(
    [content],
    { type: mimeType + ";charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  const safeName = (chat.title || "makora-chat")
    .replace(/[^\w\- ]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60) || "makora-chat";

  link.href = url;
  link.download = safeName + "." + extension;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


/* =========================================
   DELETE CHAT
========================================= */

async function deleteChat(chatId) {
  if (!confirm(
    "Delete this conversation permanently?\n\nThis cannot be undone."
  )) {
    return;
  }

  const { data: userData } =
    await supabaseClient.auth.getUser();

  if (!userData.user) {
    alert("Please log in again.");
    return;
  }

  const { error } = await supabaseClient
    .from("chat_history")
    .delete()
    .eq("id", chatId)
    .eq("user_id", userData.user.id);

  if (error) {
    alert("Could not delete conversation: " + error.message);
    return;
  }

  if (currentChatId === chatId) {
    currentChatId = null;
    currentMessages = [];
  }

  await showChatHistory();
  
}


function showChatInput(show) {
  document.querySelector(".chat-input-area").classList.toggle("hidden", !show);
}


async function saveProfileDisplayName() {
  const input = document.getElementById("newDisplayName");
  const status = document.getElementById("profileSaveStatus");
  const saveButton = document.querySelector(
    '#settingsPage-profile button.primary'
  );

  const newName = input.value.trim();

  if (!newName) {
    status.textContent = "Please enter a display name.";
    return;
  }

  if (newName.length > 40) {
    status.textContent = "Name must be 40 characters or fewer.";
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";
  status.textContent = "";

  try {
    const { data, error } =
      await supabaseClient.auth.updateUser({
        data: {
          full_name: newName
        }
      });

    if (error) {
      throw error;
    }

    const savedName =
      data.user.user_metadata.full_name || newName;

    // Update existing display name
    document.getElementById("settingsDisplayName").textContent =
      savedName;

    // Update profile header name
    document.getElementById("profileHeaderName").textContent =
      savedName;

    input.value = "";

    status.textContent = "Display name updated successfully.";

  } catch (error) {
    status.textContent = "Could not save: " + error.message;

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save Changes";
  }
}


async function requestEmailChange() {
  const input = document.getElementById("newEmailAddress");
  const status = document.getElementById("emailChangeStatus");
  const button = document.getElementById("changeEmailButton");

  const newEmail = input.value.trim().toLowerCase();

  if (!newEmail) {
    status.textContent = "Please enter your new email address.";
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    status.textContent = "Please enter a valid email address.";
    return;
  }

  const currentEmail =
    document.getElementById("settingsEmail").textContent
      .trim()
      .toLowerCase();

  if (newEmail === currentEmail) {
    status.textContent = "This is already your current email address.";
    return;
  }

  button.disabled = true;
  button.textContent = "Sending...";
  status.textContent = "";

  try {
    const { data, error } =
      await supabaseClient.auth.updateUser({
        email: newEmail
      });

    if (error) {
      throw error;
    }

    const pendingEmail = data.user?.new_email;

    status.textContent = pendingEmail
      ? "Confirmation requested for " + pendingEmail +
        ". Check your email inboxes to complete the change."
      : "Confirmation requested. Check your email inboxes to complete the change.";

    input.value = "";

  } catch (error) {
    status.textContent = "Could not request email change: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Send Confirmation";
  }
}

async function changeMakoraPassword() {
  const currentPassword =
    document.getElementById("currentPassword").value;

  const newPassword =
    document.getElementById("newPassword").value;

  const confirmPassword =
    document.getElementById("confirmNewPassword").value;

  const status =
    document.getElementById("passwordChangeStatus");

  const button =
    document.getElementById("changePasswordButton");

  if (!currentPassword || !newPassword || !confirmPassword) {
    status.textContent = "Please fill in all password fields.";
    return;
  }

  if (newPassword.length < 8) {
    status.textContent = "New password must contain at least 8 characters.";
    return;
  }

  if (newPassword !== confirmPassword) {
    status.textContent = "New passwords do not match.";
    return;
  }

  if (currentPassword === newPassword) {
    status.textContent = "Choose a different password.";
    return;
  }

  button.disabled = true;
  button.textContent = "Updating...";
  status.textContent = "";

  try {
    const { data: userData, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !userData.user?.email) {
      throw userError || new Error("Could not verify your account.");
    }

    // Verify the current password first.
    const { error: loginError } =
      await supabaseClient.auth.signInWithPassword({
        email: userData.user.email,
        password: currentPassword
      });

    if (loginError) {
      throw new Error("Your current password is incorrect.");
    }

    // Update the password on the existing account.
    const { error: updateError } =
      await supabaseClient.auth.updateUser({
        password: newPassword
      });

    if (updateError) {
      throw updateError;
    }

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmNewPassword").value = "";

    status.textContent = "Password updated successfully.";

  } catch (error) {
    status.textContent = "Could not update password: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Update Password";
  }
}


async function signOutOtherSessions() {
  const status =
    document.getElementById("sessionSecurityStatus");

  const button =
    document.getElementById("signOutOtherSessionsButton");

  const confirmed = confirm(
    "Sign out your Makora account from all other devices?"
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = "Signing out...";
  status.textContent = "";

  try {
    const { error } =
      await supabaseClient.auth.signOut({
        scope: "others"
      });

    if (error) {
      throw error;
    }

    status.textContent =
      "Other sessions have been signed out.";

  } catch (error) {
    status.textContent =
      "Could not sign out other sessions: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Sign Out Other Sessions";
  }
}

function showSettingsHome() {
  document.getElementById("settingsHome").classList.remove("hidden");

  document.querySelectorAll('[id^="settingsPage-"]').forEach(page => {
    page.classList.add("hidden");
  });
}
function openSettingsFromProfile() {
  const settingsButton = [...document.querySelectorAll(".menu-item")]
    .find(button =>
      button.textContent.trim().toLowerCase().includes("settings")
    );

  if (settingsButton) {
    selectTool("Settings", settingsButton);
  }
}
function openSettingsSection(section) {
  const allowedSections = [
    "profile",
    "general",
    "ai",
    "social",
    "credits",
    "billing",
    "activity",
    "notifications",
    "privacy",
    "security",
    "help",
    "about"
  ];

  if (!allowedSections.includes(section)) {
    console.error("Unknown Settings section:", section);
    return;
  }

  document.getElementById("settingsHome").classList.add("hidden");

  document.querySelectorAll('[id^="settingsPage-"]').forEach(page => {
    page.classList.add("hidden");
  });

  const selectedPage = document.getElementById("settingsPage-" + section);

  if (selectedPage) {
    selectedPage.classList.remove("hidden");
  }

  if (section === "credits") {
    loadCreditWallet();
  }
  if (section === "activity") {
  loadMakoraActivityLogs();
}
}
async function openCreditsFromHeader() {
  const settingsButton = [...document.querySelectorAll(".menu-item")]
    .find(button =>
      button.textContent.trim().toLowerCase().includes("settings")
    );

  if (!settingsButton) return;

  await selectTool("Settings", settingsButton);

  openSettingsSection("credits");
}
async function selectTool(tool, button) {
  document.querySelectorAll(".menu-item").forEach(item => {
    item.classList.remove("active");
  });

  button.classList.add("active");

  const settingsPanel = document.getElementById("settingsPanel");
  const chatMain = document.querySelector(".chat-main");
  const chatMessages = document.getElementById("chatMessages");

  if (tool === "Settings") {
    showChatInput(false);
    chatMain.classList.add("hidden");
    settingsPanel.classList.remove("hidden");
    showSettingsHome();

    const { data, error } = await supabaseClient.auth.getUser();

if (error || !data.user) {

  document.getElementById("settingsDisplayName").textContent =
    "Could not load account";

  document.getElementById("settingsEmail").textContent =
    "Could not load account";

  document.getElementById("settingsVerification").textContent =
    "Unavailable";

  document.getElementById("settingsCreatedAt").textContent =
    "Unavailable";

} else {

  const user = data.user;

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "Not set";

  document.getElementById("settingsDisplayName").textContent =
    displayName;
  document.getElementById("profileHeaderName").textContent =
    displayName;

  document.getElementById("settingsEmail").textContent =
    user.email || "Not available";

  document.getElementById("settingsVerification").textContent =
    user.email_confirmed_at ? "Verified" : "Not verified";

  document.getElementById("settingsCreatedAt").textContent =
    user.created_at
      ? new Date(user.created_at).toLocaleDateString()
      : "Not available";
}

await loadCreditWallet();
    return;
  }
  
  settingsPanel.classList.add("hidden");
  chatMain.classList.remove("hidden");

  // Show the shared input only in the main AI YOUTUBER 
  if (tool === "MAKORA") {
    
    showMakoraPlatformDemo();
    return;

}
  if (tool === "Chat") {
    document.querySelector(".chat-input-area").style.display = "block";
    

    showChatInput(true);
    renderMessages();

  


    return;

}
  if (tool === "Chat History") {
    await showChatHistory();
    return;
  }
  if (tool === "Script Generator") {
    showScriptGenerator();
    return;
  }
  if (tool === "Editor") {
    showEditor();
    return;
  }
  if (tool === "Audio Generator") {
    showAudioGenerator();
    return;
  }
  if (tool === "Video Generator") {
    showVideoGenerator();
    return;
}
}


function showScriptGenerator() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  showChatInput(false);

  chatMessages.innerHTML = `
    <div class="makora-script-studio">

      <div class="ms-header">
        <div class="ms-eyebrow">MAKORA CREATIVE STUDIO</div>
        <h1>Script Generator</h1>
        <p>Turn your ideas into complete production-ready scripts.</p>
      </div>

      <div class="ms-section">
        <h3>What do you have?</h3>

        <div class="ms-mode-grid">

          <button type="button"
            class="ms-mode-card active"
            id="ms-complete"
            onclick="selectScriptMode('complete')">
            <span class="ms-mode-icon">📖</span>
            <strong>I have a complete story</strong>
            <span>Transform my existing story into a professional script without changing the storyline.</span>
            <span class="ms-mode-check">✓ Selected</span>
          </button>

          <div class="ms-section" id="ms-creative-control-section">
            <h3>How should Makora transform your story?</h3>
            <p>Choose how much creative freedom Makora has.</p>

            <div class="ms-mode-grid">

              <button type="button"
                class="ms-mode-card"
                id="ms-strict"
                onclick="selectScriptCreativeControl('strict')">
                <span class="ms-mode-icon">🎯</span>
                <strong>Strict Preservation</strong>
                <span>Preserve my original plot, characters and ending. Improve only the script presentation and dialogue.</span>
                <span class="ms-mode-check">Select</span>
              </button>

              <button type="button"
                class="ms-mode-card"
                id="ms-creative"
                onclick="selectScriptCreativeControl('creative')">
                <span class="ms-mode-icon">✨</span>
                <strong>Creative Enhancement</strong>
                <span>Add emotional moments, supporting details and better dialogue while preserving my main story.</span>
                <span class="ms-mode-check">Select</span>
              </button>

            </div>
          </div>

          <button type="button"
            class="ms-mode-card"
            id="ms-ai-story"
            onclick="selectScriptMode('ai-story')">
            <span class="ms-mode-icon">✨</span>
            <strong>I have only an idea</strong>
            <span>Create an original story from my idea and transform it into a complete script.</span>
            <span class="ms-mode-check">Select</span>
          </button>

        </div>
      </div>

      <div class="ms-section">
        <label for="ms-idea">Your story or idea</label>

        <div class="ms-section">
          <h3>Video duration</h3>

          <div class="ms-duration-picker">
            <div class="ms-wheel-column">
              <label>Minutes</label>
              <select id="ms-minutes" size="5"
                onchange="updateScriptCreditEstimate()">
                ${Array.from({length: 121}, (_, i) =>
                  `<option value="${i}" ${i === 5 ? "selected" : ""}>${String(i).padStart(2,"0")}</option>`
                ).join("")}
              </select>
            </div>

            <strong>:</strong>

            <div class="ms-wheel-column">
              <label>Seconds</label>
              <select id="ms-seconds" size="5"
                onchange="updateScriptCreditEstimate()">
                ${Array.from({length: 60}, (_, i) =>
                  `<option value="${i}" ${i === 0 ? "selected" : ""}>${String(i).padStart(2,"0")}</option>`
                ).join("")}
              </select>
            </div>
          </div>
        </div>

        <textarea
          id="ms-idea"
          maxlength="10000"
          placeholder="Enter your story or video idea..."
          oninput="updateScriptIdeaCount()"
        ></textarea>

        <div class="ms-character-count" id="ms-idea-count">
          0 / 10000
        </div>
      </div>

      <div class="ms-section">
        <h3>Select the mood</h3>

        <div class="ms-mood-grid">
          <button type="button" class="ms-mood active"
            onclick="selectScriptMood('Supernatural', this)">🌌 Supernatural</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Horror', this)">👻 Horror</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Thriller', this)">🔍 Thriller</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Mystery', this)">🕵️ Mystery</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Comedy', this)">😂 Comedy</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Emotional', this)">❤️ Emotional</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Action', this)">⚡ Action</button>
          <button type="button" class="ms-mood"
            onclick="selectScriptMood('Inspirational', this)">🌟 Inspirational</button>
        </div>
      </div>

      <div class="ms-credit-box">
        <div>
          <span>Credits required</span>
          <small id="ms-credit-note">Estimate will appear when pricing is configured.</small>
        </div>
        <strong id="ms-credit-value">--</strong>
      </div>
             

      <button type="button"
        class="ms-generate-btn"
        onclick="generateMakoraScript()">
        ✨ Generate Complete Script
      </button>

      <div id="ms-status" class="ms-status"></div>

      <div id="ms-result" class="ms-result" hidden>
        <h2>Your Generated Script</h2>
        <p id="ms-provider"></p>
        <pre id="ms-script-output"></pre>
      <div class="ms-script-actions">
  <button type="button" onclick="speakMakoraScript()" title="Speak aloud">
    <i data-lucide="volume-2"></i>
  </button>

  <button type="button" onclick="copyMakoraScript()" title="Copy">
    <i data-lucide="copy"></i>
  </button>

  <button type="button" onclick="downloadMakoraScript()" title="Download">
    <i data-lucide="download"></i>
  </button>

  <button type="button" onclick="editMakoraScript()" title="Edit">
    <i data-lucide="pencil"></i>
  </button>

  <button type="button" onclick="regenerateMakoraScript()" title="Regenerate">
    <i data-lucide="refresh-cw"></i>
  </button>
</div>

        <button type="button"
          class="ms-generate-btn"
          id="ms-quality-check-btn"
          onclick="analyseMakoraScript()">
          Analyse Script
        </button>

        <p class="ms-quality-disclaimer">
          Makora can make mistakes. Please review the generated script,
          check for errors, and edit any minor details before using it.
        </p>

        <p id="ms-quality-status" class="ms-status"></p>

        <div id="ms-quality-report" hidden>
          <h2>Script Quality Report</h2>
          <p id="ms-quality-provider"></p>
          <div id="ms-quality-summary"></div>
          <div id="ms-quality-categories"></div>
          <h3>Critical Issues</h3>
          <ul id="ms-quality-critical"></ul>
          <h3>Minor Issues</h3>
          <ul id="ms-quality-minor"></ul>
          <h3>Suggestions</h3>
          <ul id="ms-quality-suggestions"></ul>
        </div>
      </div>
       <div id="ms-version-tools" hidden>
  <div class="ms-section" id="ms-revision-section">
          <h3>Improve your script with AI</h3>
          <p>Tell Makora what you want changed. Your previous versions will be preserved.</p>

          <textarea
            id="ms-revision-feedback"
            maxlength="5000"
            placeholder="Example: Improve the opening, add more emotional dialogue, make the ending stronger..."
            rows="4"
          ></textarea>

          <button
            type="button"
            class="ms-generate-btn"
            id="ms-revise-btn"
            onclick="reviseMakoraScript()"
          >
            ✨ Revise Script with AI
          </button>

          <p id="ms-revision-status" class="ms-status"></p>
        </div>

        <div class="ms-section" id="ms-version-section">
          <h3>Script Versions</h3>
          <p>View or restore any previous version.</p>

          <select id="ms-version-select">
            <option value="">Loading versions...</option>
          </select>

          <div class="ms-script-actions">
  <button
    type="button"
    onclick="loadSelectedMakoraVersion()">
    View Version
  </button>

  <button
    type="button"
    onclick="restoreMakoraScriptVersion()">
    Restore Version
  </button>

  <button
    type="button"
    onclick="renameMakoraScriptVersion()">
    Rename Version
  </button>

  <button
    type="button"
    onclick="deleteMakoraScriptVersion()"
    style="background:#35151b;color:#ff5969;border:1px solid #71303c;">
    Delete Version
  </button>
</div>

          <p id="ms-version-status" class="ms-status"></p>
          
<div class="ms-section" id="ms-compare-section">
  <h3>Compare Script Versions</h3>
  <p>Choose two saved versions to see exactly what changed.</p>

  <div class="ms-compare-selectors">
    <div>
      <label for="ms-compare-left">Older version</label>
      <select id="ms-compare-left">
        <option value="">Loading versions...</option>
      </select>
    </div>

    <div>
      <label for="ms-compare-right">Newer version</label>
      <select id="ms-compare-right">
        <option value="">Loading versions...</option>
      </select>
    </div>
  </div>

  <button
    type="button"
    class="ms-generate-btn"
    onclick="compareMakoraScriptVersions()"
  >
    Compare Versions
  </button>

  <p id="ms-compare-status" class="ms-status"></p>

  <div id="ms-comparison-result" hidden>
    <div id="ms-compare-summary"></div>
    <div id="ms-compare-grid" class="ms-compare-grid"></div>
  </div>
</div>

        </div>
        </div>

      
<div class="ms-history-entry">
  <button
    type="button"
    class="ms-history-open-btn"
    onclick="showScriptHistory()"
  >
    <span>🕘</span>
    <span>
      <strong>Script History</strong>
      <small>View your previously generated scripts</small>
    </span>
    <span>→</span>
  </button>
</div>



    </div>
  `;
  if (window.lucide) {

    window.lucide.createIcons();

  }



  window.makoraScriptMode = "complete";
  window.makoraScriptMood = "Supernatural";
  window.makoraScriptCreativeControl = null;

  updateScriptCreditEstimate();
  
}


async function showScriptHistory() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  showChatInput(false);

  chatMessages.innerHTML = `
    <div class="makora-script-studio">

      <div class="ms-header">
        <button type="button"
          class="ms-history-back-btn"
          onclick="showScriptGenerator()">
          ← Back to Script Generator
        </button>

        <div class="ms-eyebrow">MAKORA CREATIVE STUDIO</div>
        <h1>Script History</h1>
        <p>All your previously generated scripts in one place.</p>
      </div>

      <div class="ms-section">
        <input
          type="search"
          id="ms-history-search"
          placeholder="Search your saved scripts..."
          oninput="filterMakoraScriptHistory()"
        >

        <div id="ms-history-status" class="ms-status">
          Loading your scripts...
        </div>

        <div id="ms-history-list"></div>
      </div>

    </div>
  `;

  await loadMakoraScriptHistory();
}

function selectScriptCreativeControl(control) {
  if (!["strict", "creative"].includes(control)) {
    return;
  }

  window.makoraScriptCreativeControl = control;

  document.getElementById("ms-strict")
    ?.classList.toggle("active", control === "strict");

  document.getElementById("ms-creative")
    ?.classList.toggle("active", control === "creative");

  document.querySelectorAll(
    "#ms-strict, #ms-creative"
  ).forEach(card => {
    const selected = card.classList.contains("active");
    const check = card.querySelector(".ms-mode-check");

    if (check) {
      check.textContent = selected ? "✓ Selected" : "Select";
    }
  });
}
function selectScriptMode(mode) {
  window.makoraScriptMode = mode;

  document.getElementById("ms-complete")
    ?.classList.toggle("active", mode === "complete");

  document.getElementById("ms-ai-story")
    ?.classList.toggle("active", mode === "ai-story");

  document.querySelectorAll(".ms-mode-card").forEach(card => {
    const selected = card.classList.contains("active");
    const check = card.querySelector(".ms-mode-check");
    if (check) check.textContent = selected ? "✓ Selected" : "Select";
  
  });
    const creativeSection = document.getElementById(
    "ms-creative-control-section"
  );

  if (creativeSection) {
    creativeSection.hidden = mode !== "complete";
  }

  updateScriptCreditEstimate();
}

function selectScriptMood(mood, button) {
  window.makoraScriptMood = mood;

  document.querySelectorAll(".ms-mood").forEach(item => {
    item.classList.remove("active");
  });

  button.classList.add("active");
  
}


function updateScriptIdeaCount() {
  const idea = document.getElementById("ms-idea");
  const counter = document.getElementById("ms-idea-count");

  if (idea && counter) {
    counter.textContent = idea.value.length + " / 10000";
  }
}

function updateScriptCreditEstimate() {
  const minutes = Number(
    document.getElementById("ms-minutes")?.value || 0
  );

  const seconds = Number(
    document.getElementById("ms-seconds")?.value || 0
  );

  const totalSeconds = minutes * 60 + seconds;

  const mode = window.makoraScriptMode || "complete";

  const creditsPerMinute = mode === "complete" ? 1 : 2;

  const requiredCredits =
    (totalSeconds / 60) * creditsPerMinute;

  const display = document.getElementById("ms-credit-value");
  const note = document.getElementById("ms-credit-note");

  if (display) {
    display.textContent = requiredCredits.toFixed(2);
  }

  if (note) {
    note.textContent =
      `${creditsPerMinute} credit${creditsPerMinute === 1 ? "" : "s"} per minute`;
  }

  window.makoraScriptRequiredCredits = requiredCredits;
  window.makoraScriptDurationSeconds = totalSeconds;
}
// =====================================
// MAKORA SCRIPT QUALITY CHECKER
// =====================================

async function analyseMakoraScript() {
  const button = document.getElementById("ms-quality-check-btn");
  const status = document.getElementById("ms-quality-status");
  const report = document.getElementById("ms-quality-report");

  const script = document.getElementById("ms-script-output")
    ?.textContent?.trim();

  const originalIdea = document.getElementById("ms-idea")
    ?.value?.trim();

  if (!script) {
    status.textContent = "Generate a script before analysing it.";
    return;
  }

  if (!originalIdea) {
    status.textContent = "Original story or idea is missing.";
    return;
  }

  if (
    window.makoraScriptMode === "complete" &&
    !["strict", "creative"].includes(
      window.makoraScriptCreativeControl
    )
  ) {
    status.textContent =
      "Please select your story transformation setting first.";
    return;
  }

  const durationSeconds =
    Number(window.makoraScriptDurationSeconds || 0);

  if (!Number.isInteger(durationSeconds) || durationSeconds < 1) {
    status.textContent = "The selected duration is invalid.";
    return;
  }

  const originalButtonText = button.textContent;

  try {
    button.disabled = true;
    button.textContent = "Analysing Script...";
    status.textContent = "Makora is checking your script...";
    report.hidden = true;

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error || !data?.session?.access_token) {
      throw new Error("Please log in again.");
    }

    const accessToken = data.session.access_token;

    const workerUrl =
      MAKORA_WORKER_URL.replace(/\/+$/, "") +
      "/script-quality-check";

    const response = await fetch(workerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        script: script,
        mode: window.makoraScriptMode,
        originalIdea: originalIdea,
        creativeControl:
  window.makoraScriptMode === "complete"
    ? (
        window.makoraScriptCreativeControl === "creative"
          ? "enhancement"
          : window.makoraScriptCreativeControl
      )
    : null,
        durationSeconds: durationSeconds,
        mood: window.makoraScriptMood
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Script analysis failed."
      );
    }

    const analysis = result.analysis || result;

    if (
      !analysis ||
      !Array.isArray(analysis.categories)
    ) {
      throw new Error("Makora received an invalid quality report.");
    }

    // Display provider
    document.getElementById("ms-quality-provider").textContent =
      "Analysed using: " + result.provider;

    // Display overall score and verdict
    const summary = document.getElementById("ms-quality-summary");
    summary.replaceChildren();

    const score = document.createElement("h3");
    score.textContent =
      `Overall Score: ${analysis.overallScore}/100`;

    const verdict = document.createElement("p");
    verdict.textContent =
      `Verdict: ${analysis.verdict}`;

    const explanation = document.createElement("p");
    explanation.textContent = analysis.summary || "";

    summary.append(score, verdict, explanation);

    // Display category scores and findings
    const categories =
      document.getElementById("ms-quality-categories");

    categories.replaceChildren();

    analysis.categories.forEach(category => {
      const section = document.createElement("section");

      const heading = document.createElement("h4");
      heading.textContent =
        `${category.name}: ${category.score}/100`;

      section.appendChild(heading);

      const findings = document.createElement("ul");

      (Array.isArray(category.findings)
        ? category.findings
        : []
      ).forEach(finding => {
        const item = document.createElement("li");
        item.textContent = String(finding);
        findings.appendChild(item);
      });

      section.appendChild(findings);
      categories.appendChild(section);
    });

    // Safely display issue and suggestion lists
    function fillQualityList(elementId, items) {
      const list = document.getElementById(elementId);
      list.replaceChildren();

      (Array.isArray(items) ? items : []).forEach(item => {
        const listItem = document.createElement("li");
        listItem.textContent = String(item);
        list.appendChild(listItem);
      });

      if (!items || items.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.textContent = "None identified.";
        list.appendChild(emptyItem);
      }
    }

    fillQualityList(
      "ms-quality-critical",
      analysis.criticalIssues
    );

    fillQualityList(
      "ms-quality-minor",
      analysis.minorIssues
    );

    fillQualityList(
      "ms-quality-suggestions",
      analysis.suggestions
    );

    report.hidden = false;
    status.textContent = "Script analysis completed.";

    report.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("Makora Script Quality Checker:", error);

    status.textContent =
      error.message || "Could not analyse the script.";

  } finally {
    button.disabled = false;
    button.textContent =
      originalButtonText || "Analyse Script";
  }
}

async function generateMakoraScript() {
  const idea = document.getElementById("ms-idea")?.value.trim();
  const status = document.getElementById("ms-status");
  const button = document.querySelector(".ms-generate-btn");
  const resultBox = document.getElementById("ms-result");
  const scriptOutput = document.getElementById("ms-script-output");
  const providerOutput = document.getElementById("ms-provider");

  if (!idea) {
    status.textContent = "Please enter your story or idea first.";
    return;
  }

  const durationSeconds =
    Number(window.makoraScriptDurationSeconds || 0);

  if (!Number.isInteger(durationSeconds) || durationSeconds < 1) {
    status.textContent = "Please select a valid video duration.";
    return;
  }

  if (!window.makoraScriptMode || !window.makoraScriptMood) {
    status.textContent = "Please select your script settings.";
    return;
  }

  if (
    window.makoraScriptMode === "complete" &&
    !["strict", "creative"].includes(
      window.makoraScriptCreativeControl
    )
  ) {
    status.textContent =
      "Please choose how Makora should transform your story.";
    return;
  }

  const originalButtonText = button?.textContent;

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Generating your script...";
    }

    resultBox.hidden = true;
    status.textContent = "Connecting to Makora AI...";

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error || !data?.session?.access_token) {
      throw new Error("Please log in again.");
    }

    const session = data.session;
    const accessToken = session.access_token;

    status.textContent =
      "Creating your production-ready script. Please wait...";

    const workerUrl =
      MAKORA_WORKER_URL.replace(/\/+$/, "") +
      "/script-generator";

    const response = await fetch(workerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        mode: window.makoraScriptMode,
        idea: idea,
        durationSeconds: durationSeconds,
        mood: window.makoraScriptMood,
        creativeControl:
          window.makoraScriptMode === "complete"
            ? window.makoraScriptCreativeControl
            : null
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Script generation failed."
      );
    }

    if (
      typeof result.script !== "string" ||
      !result.script.trim()
    ) {
      throw new Error("Makora received an empty script.");
    }

    // Display generated script
    scriptOutput.textContent = result.script;

    providerOutput.textContent =
      "Generated using: " + result.provider;

    resultBox.hidden = false;
    document.getElementById("ms-version-tools").hidden = false;

    // Create a title from the generated script
    const titleMatch = result.script.match(
      /^#\s+(?:PRODUCTION SCRIPT:\s*)?(.+)$/m
    );

    const scriptTitle = titleMatch
      ? titleMatch[1].trim()
      : "Untitled Script";

    // Save script to Supabase history
    status.textContent = "Saving your script to history...";

    const { data: savedScript, error: saveError } =
  await supabaseClient
    .from("script_history")
    .insert({
      user_id: session.user.id,
      title: scriptTitle,
      original_idea: idea,
      generated_script: result.script,
      mode: window.makoraScriptMode,
      duration_seconds: durationSeconds,
      mood: window.makoraScriptMood,
      creative_control:
        window.makoraScriptMode === "complete"
          ? window.makoraScriptCreativeControl
          : null,
      provider: result.provider || "Unknown"
    })
    .select("id")
    .single();

  if (!saveError) {
  window.currentMakoraScriptHistoryId = savedScript.id;

  // Save the original script as Version 1
  const { error: versionError } = await supabaseClient
    .from("script_versions")
    .insert({
      script_id: savedScript.id,
      user_id: session.user.id,
      version_number: 1,
      script_text: result.script,
      change_note: "Original version"
    });

  if (versionError) {
    console.error("Version 1 Save Error:", versionError);
    status.textContent =
      "Script saved, but Version 1 could not be saved.";
  }
}
    



    if (saveError) {
      console.error("Script History Save Error:", saveError);

      status.textContent =
        "Script generated successfully, but could not be saved to history.";
    } else {
      status.textContent =
        "Script generated and saved to your history successfully!";
      await loadMakoraScriptVersions();
    }

    resultBox.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("Makora Script Generator:", error);

    status.textContent =
      error.message || "Something went wrong. Please try again.";

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent =
        originalButtonText || "✨ Generate Complete Script";
    }
  }
}

function getCurrentMakoraScript() {
  return document.getElementById("ms-script-output")?.textContent || "";
}

// 1. SPEAK ALOUD
function speakMakoraScript() {
  const script = getCurrentMakoraScript();
  const button = document.querySelector(
    '.ms-script-actions button:first-child'
  );

  if (!script.trim()) return;

  if (!("speechSynthesis" in window)) {
    alert("Speak aloud is not supported in this browser.");
    return;
  }

  // If already speaking, stop it
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();

    if (button) {
      button.innerHTML = '<i data-lucide="volume-2"></i>';
      button.title = "Speak aloud";
    }

    if (window.lucide) lucide.createIcons();
    return;
  }

  const speech = new SpeechSynthesisUtterance(script);

  speech.lang = "en-US";
  speech.rate = 1;

  speech.onend = function () {
    if (button) {
      button.innerHTML = '<i data-lucide="volume-2"></i>';
      button.title = "Speak aloud";
    }
    if (window.lucide) lucide.createIcons();
  };

  speech.onerror = function () {
    if (button) {
      button.innerHTML = '<i data-lucide="volume-2"></i>';
      button.title = "Speak aloud";
    }
    if (window.lucide) lucide.createIcons();
  };

  window.speechSynthesis.speak(speech);

  if (button) {
    button.innerHTML = '<i data-lucide="volume-x"></i>';
    button.title = "Stop speaking";
  }

  if (window.lucide) lucide.createIcons();
}
// 2. COPY
async function copyMakoraScript() {
  const script = getCurrentMakoraScript();

  if (!script.trim()) return;

  try {
    await navigator.clipboard.writeText(script);
    alert("Script copied successfully!");
  } catch (error) {
    const textarea = document.createElement("textarea");
    textarea.value = script;
    document.body.appendChild(textarea);
    textarea.select();

    const copied = document.execCommand("copy");
    textarea.remove();

    alert(copied ? "Script copied!" : "Could not copy script.");
  }
  if (window.lucide) lucide.createIcons();
}

// 3. DOWNLOAD
function downloadMakoraScript() {
  const script = getCurrentMakoraScript();

  if (!script.trim()) return;

  const blob = new Blob([script], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Makora-Script.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
  if (window.lucide) lucide.createIcons();
}
// =====================================
// MAKORA SCRIPT HIGHLIGHTING
// =====================================

const MAKORA_HIGHLIGHT_COLORS = {
  yellow: "#FDE68A",
  green: "#86EFAC",
  blue: "#93C5FD",
  pink: "#F9A8D4",
  purple: "#C4B5FD",
  red: "#FCA5A5"
};

function sanitizeMakoraHighlightHTML(html) {
  const parsed = new DOMParser().parseFromString(
    String(html || ""),
    "text/html"
  );

  const output = document.createElement("div");

  function addBreakIfNeeded(parent) {
    if (
      parent.lastChild &&
      parent.lastChild.nodeName !== "BR"
    ) {
      parent.appendChild(document.createElement("br"));
    }
  }

  function cleanNode(node, parent) {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.appendChild(
        document.createTextNode(node.textContent || "")
      );
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();

    if (tag === "br") {
      parent.appendChild(document.createElement("br"));
      return;
    }

    let colorName = null;

    if (tag === "mark") {
      colorName = node.getAttribute("data-makora-color");
    } else if (tag === "span") {
      const background = node.style.backgroundColor;

      const colorMap = {
        "rgb(253, 230, 138)": "yellow",
        "rgb(134, 239, 172)": "green",
        "rgb(147, 197, 253)": "blue",
        "rgb(249, 168, 212)": "pink",
        "rgb(196, 181, 253)": "purple",
        "rgb(252, 165, 165)": "red"
      };

      colorName = colorMap[background] || null;
    }

    const isBlock = [
      "div", "p", "section", "li"
    ].includes(tag);

    if (isBlock) addBreakIfNeeded(parent);

    if (
      colorName &&
      Object.prototype.hasOwnProperty.call(
        MAKORA_HIGHLIGHT_COLORS,
        colorName
      )
    ) {
      const mark = document.createElement("mark");
      mark.setAttribute("data-makora-color", colorName);
      mark.style.backgroundColor =
        MAKORA_HIGHLIGHT_COLORS[colorName];
      mark.style.color = "#111";

      node.childNodes.forEach(child => {
        cleanNode(child, mark);
      });

      parent.appendChild(mark);
    } else {
      node.childNodes.forEach(child => {
        cleanNode(child, parent);
      });
    }

    if (isBlock) addBreakIfNeeded(parent);
  }

  parsed.body.childNodes.forEach(node => {
    cleanNode(node, output);
  });

  // Remove an unnecessary final line break.
  if (
    output.lastChild &&
    output.lastChild.nodeName === "BR"
  ) {
    output.removeChild(output.lastChild);
  }

  return output.innerHTML;
}

function renderMakoraScriptVersion(scriptText, scriptHtml) {
  const output = document.getElementById("ms-script-output");
  if (!output) return;

  if (scriptHtml) {
    output.innerHTML = sanitizeMakoraHighlightHTML(scriptHtml);
  } else {
    output.textContent = scriptText || "";
  }
}
// 4. EDIT


async function editMakoraScript() {
  const scriptOutput =
    document.getElementById("ms-script-output");

  if (!scriptOutput) return;

  const currentScript =
    scriptOutput.textContent || "";

  if (!currentScript.trim()) return;

  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(0,0,0,0.75);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  `;

  const modal = document.createElement("div");

  modal.style.cssText = `
    width: 100%;
    max-width: 700px;
    background: var(--card-bg, #1c1c1c);
    color: var(--text-color, white);
    border-radius: 18px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 15px 50px rgba(0,0,0,0.4);
  `;

  const heading = document.createElement("h2");
  heading.textContent = "Edit your script";
  heading.style.margin = "0";

  const instruction = document.createElement("p");
  instruction.textContent =
    "Select a word or sentence, then choose a highlight colour.";
  instruction.style.margin = "0";

  // Highlight colour toolbar
  const toolbar = document.createElement("div");

  toolbar.style.cssText = `
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  `;

  const colourNames = [
    "yellow", "green", "blue",
    "pink", "purple", "red"
  ];

  colourNames.forEach(name => {
    const colourButton = document.createElement("button");

    colourButton.type = "button";
    colourButton.title = name;
    colourButton.setAttribute(
      "aria-label",
      "Highlight " + name
    );

    colourButton.style.cssText = `
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 2px solid #888;
      background: ${MAKORA_HIGHLIGHT_COLORS[name]};
      cursor: pointer;
    `;

    // Keep the text selection when tapping a colour.
    colourButton.addEventListener("mousedown", event => {
      event.preventDefault();
    });

    colourButton.addEventListener("click", () => {
      editor.focus();

      const selection = window.getSelection();

      if (
        !selection ||
        selection.isCollapsed ||
        !editor.contains(selection.anchorNode) ||
        !editor.contains(selection.focusNode)
      ) {
        alert("Select some text first.");
        return;
      }

      document.execCommand(
        "hiliteColor",
        false,
        MAKORA_HIGHLIGHT_COLORS[name]
      );
    });

    toolbar.appendChild(colourButton);
  });

  const editor = document.createElement("div");

  editor.contentEditable = "true";
  editor.spellcheck = true;
  editor.setAttribute("role", "textbox");
  editor.setAttribute("aria-multiline", "true");

  editor.style.cssText = `
    width: 100%;
    min-height: 45vh;
    max-height: 60vh;
    overflow-y: auto;
    box-sizing: border-box;
    padding: 14px;
    border-radius: 12px;
    border: 1px solid #555;
    background: var(--input-bg, #292929);
    color: var(--text-color, white);
    font-size: 16px;
    line-height: 1.6;
    font-family: inherit;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    outline: none;
  `;

  editor.innerHTML = sanitizeMakoraHighlightHTML(
    scriptOutput.innerHTML
  );

  const buttons = document.createElement("div");

  buttons.style.cssText = `
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: wrap;
  `;

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "Cancel";
  cancelButton.className = "secondary";

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.textContent = "Save Changes";
  saveButton.className = "primary";

  buttons.append(cancelButton, saveButton);

  modal.append(
    heading,
    instruction,
    toolbar,
    editor,
    buttons
  );

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const editedContent = await new Promise(resolve => {
    cancelButton.onclick = () => {
      overlay.remove();
      resolve(null);
    };

    saveButton.onclick = () => {
      const plainText = editor.innerText.trim();

      if (!plainText) {
        alert("Your script cannot be empty.");
        return;
      }

      const safeHtml =
        sanitizeMakoraHighlightHTML(editor.innerHTML);

      overlay.remove();

      resolve({
        text: plainText,
        html: safeHtml
      });
    };
  });

  if (editedContent === null) return;

  const status = document.getElementById("ms-status");
  const historyId = window.currentMakoraScriptHistoryId;

  try {
    if (historyId) {
      await saveMakoraScriptVersion(
        editedContent.text,
        "Manual edit",
        editedContent.html
      );
    }

    renderMakoraScriptVersion(
      editedContent.text,
      editedContent.html
    );

    if (status) {
      status.textContent = historyId
        ? "Manual edit and highlights saved as a new version!"
        : "Edited on screen. Generate and save the script to keep version history.";
    }

    if (historyId) {
      await loadMakoraScriptVersions();
    }

  } catch (error) {
    console.error("Manual Script Edit Error:", error);
    alert(error.message || "Could not save your edit.");
  }

  if (window.lucide) lucide.createIcons();
}
// =====================================
// MAKORA SCRIPT VERSION MANAGEMENT
// =====================================

async function saveMakoraScriptVersion(
  scriptText,
  changeNote,
  scriptHtml = null
) {
  const historyId = window.currentMakoraScriptHistoryId;

  if (!historyId) {
    throw new Error("Save the script to history first.");
  }

  const { data: sessionData, error: sessionError } =
    await supabaseClient.auth.getSession();

  if (sessionError || !sessionData?.session?.user) {
    throw new Error("Please log in again.");
  }

  const userId = sessionData.session.user.id;

  // Find the latest version number
  const { data: latestVersion, error: readError } =
    await supabaseClient
      .from("script_versions")
      .select("version_number")
      .eq("script_id", historyId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();

  if (readError) throw readError;

  const nextVersion =
    (latestVersion?.version_number || 0) + 1;

  // Save the new version
  const { error: insertError } =
    await supabaseClient
      .from("script_versions")
      .insert({
        script_id: historyId,
        user_id: userId,
        version_number: nextVersion,
        script_text: scriptText,
        script_html: scriptHtml,
        change_note: String(changeNote || "Script edit").slice(0, 200)
      });

  if (insertError) throw insertError;

  // Update the latest script in history
  const { error: updateError } =
    await supabaseClient
      .from("script_history")
      .update({
        generated_script: scriptText
      })
      .eq("id", historyId);

  if (updateError) throw updateError;

  return nextVersion;
}


// Load all versions for the current script
async function loadMakoraScriptVersions() {
  const select = document.getElementById("ms-version-select");
  const status = document.getElementById("ms-version-status");

  if (!select || !window.currentMakoraScriptHistoryId) return;

  select.replaceChildren(
    new Option("Loading versions...", "")
  );

  try {
    const versions = await refreshMakoraScriptVersions();

    select.replaceChildren();

    if (versions.length === 0) {
      select.add(new Option("No versions found", ""));

      populateMakoraCompareSelectors(versions);

      if (status) {
        status.textContent = "No saved versions yet.";
      }

      return;
    }

    versions.forEach(version => {
      const date = version.created_at
        ? new Date(version.created_at).toLocaleString()
        : "";

      const label =
        `Version ${version.version_number} — ${version.change_note || "Edit"} — ${date}`;

      select.add(new Option(label, version.id));
    });

    populateMakoraCompareSelectors(versions);

    if (status) {
      status.textContent =
        `${versions.length} version(s) available.`;
    }

  } catch (error) {
    console.error("Load Script Versions Error:", error);

    select.replaceChildren(
      new Option("Could not load versions", "")
    );

    if (status) {
      status.textContent =
        error.message || "Could not load versions.";
    }
  }
}
// =====================================
// RENAME MAKORA SCRIPT VERSION
// =====================================

async function renameMakoraScriptVersion() {
  const select = document.getElementById("ms-version-select");
  const status = document.getElementById("ms-version-status");

  const historyId = window.currentMakoraScriptHistoryId;
  const selectedId = select?.value;

  if (!historyId || !selectedId) {
    if (status) status.textContent = "Please select a version.";
    return;
  }

  const version = (window.makoraScriptVersions || [])
    .find(v => v.id === selectedId);

  if (!version) {
    if (status) status.textContent = "Version not found.";
    return;
  }

  const newName = prompt(
    "Enter a new name for this version:",
    version.change_note || ""
  );

  if (newName === null) return;

  const cleanName = newName.trim();

  if (!cleanName) {
    alert("Version name cannot be empty.");
    return;
  }

  if (cleanName.length > 200) {
    alert("Version name must be 200 characters or fewer.");
    return;
  }

  try {
    if (status) status.textContent = "Renaming version...";

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const userId = sessionData?.session?.user?.id;

    if (!userId) {
      throw new Error("Please log in again.");
    }

    const { error } = await supabaseClient
      .from("script_versions")
      .update({
        change_note: cleanName
      })
      .eq("id", selectedId)
      .eq("script_id", historyId)
      .eq("user_id", userId);

    if (error) throw error;

    await loadMakoraScriptVersions();

    select.value = selectedId;

    if (status) {
      status.textContent = "Version renamed successfully.";
    }

  } catch (error) {
    console.error("Rename Version Error:", error);

    if (status) {
      status.textContent =
        error.message || "Could not rename version.";
    }
  }
}
// =====================================
// DELETE MAKORA SCRIPT VERSION
// =====================================

async function deleteMakoraScriptVersion() {
  const select = document.getElementById("ms-version-select");
  const status = document.getElementById("ms-version-status");

  const historyId = window.currentMakoraScriptHistoryId;
  const selectedId = select?.value;

  if (!historyId || !selectedId) {
    if (status) status.textContent = "Please select a version.";
    return;
  }

  const versions = window.makoraScriptVersions || [];

  const version = versions.find(v => v.id === selectedId);

  if (!version) {
    if (status) status.textContent = "Version not found.";
    return;
  }

  if (versions.length <= 1) {
    alert("You cannot delete the last remaining version.");
    return;
  }

  const confirmed = confirm(
    `Are you sure you want to permanently delete Version ${version.version_number} (${version.change_note || "Edit"})? This cannot be undone.`
  );

  if (!confirmed) return;

  try {
    if (status) status.textContent = "Deleting version...";

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const userId = sessionData?.session?.user?.id;

    if (!userId) {
      throw new Error("Please log in again.");
    }

    const { data, error } = await supabaseClient
      .from("script_versions")
      .delete()
      .eq("id", selectedId)
      .eq("script_id", historyId)
      .eq("user_id", userId)
      .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error(
        "Version was not deleted. Check your database permissions."
      );
    }

    if (window.makoraSelectedScriptVersionId === selectedId) {
      window.makoraSelectedScriptVersionId = null;
    }

    await loadMakoraScriptVersions();

    if (status) {
      status.textContent = "Version deleted successfully.";
    }

  } catch (error) {
    console.error("Delete Version Error:", error);

    if (status) {
      status.textContent =
        error.message || "Could not delete version.";
    }
  }
}
// =====================================
// MAKORA SCRIPT VERSION COMPARISON
// =====================================

function populateMakoraCompareSelectors(
  versions = window.makoraScriptVersions || [],
  selectedLeftId = "",
  selectedRightId = ""
) {
  const left = document.getElementById("ms-compare-left");
  const right = document.getElementById("ms-compare-right");

  if (!left || !right) return;

  left.replaceChildren();
  right.replaceChildren();

  if (!versions.length) {
    left.add(new Option("No versions available", ""));
    right.add(new Option("No versions available", ""));
    return;
  }

  versions.forEach(version => {
    const label =
      `Version ${version.version_number} — ${version.change_note || "Edit"}`;

    left.add(new Option(label, version.id));
    right.add(new Option(label, version.id));
  });

  const leftExists = versions.some(v => v.id === selectedLeftId);
  const rightExists = versions.some(v => v.id === selectedRightId);

  left.value = leftExists
    ? selectedLeftId
    : versions[versions.length - 1].id;

  right.value = rightExists
    ? selectedRightId
    : versions[0].id;
}

// Build a safe comparison cell
function createMakoraDiffCell(text, lineNumber, className) {
  const cell = document.createElement("div");
  cell.className = "ms-diff-cell " + className;

  const number = document.createElement("span");
  number.className = "ms-diff-line-number";
  number.textContent = lineNumber || "";

  const content = document.createElement("span");
  content.className = "ms-diff-text";
  content.textContent = text === "" ? " " : text;

  cell.append(number, content);

  return cell;
}


// Compare two saved versions
async function compareMakoraScriptVersions() {
  const leftSelect = document.getElementById("ms-compare-left");
  const rightSelect = document.getElementById("ms-compare-right");

  const status = document.getElementById("ms-compare-status");
  const result = document.getElementById("ms-comparison-result");
  const summary = document.getElementById("ms-compare-summary");
  const grid = document.getElementById("ms-compare-grid");

    const previousLeftId = leftSelect?.value || "";
  const previousRightId = rightSelect?.value || "";

  let versions;

  try {
    versions = await refreshMakoraScriptVersions();

    populateMakoraCompareSelectors(
      versions,
      previousLeftId,
      previousRightId
    );

  } catch (error) {
    status.textContent =
      error.message || "Could not refresh versions.";

    result.hidden = true;
    return;
  }

  const older = versions.find(
    version => version.id === leftSelect?.value
  );

  const newer = versions.find(
    version => version.id === rightSelect?.value
  );
  if (!older || !newer) {
    status.textContent = "Please select both versions.";
    result.hidden = true;
    return;
  }

  if (older.id === newer.id) {
    status.textContent = "Please choose two different versions.";
    result.hidden = true;
    return;
  }

  const oldLines = String(older.script_text || "").split(/\r?\n/);
  const newLines = String(newer.script_text || "").split(/\r?\n/);

  // Prevent extremely large comparisons from slowing the browser
  const cells = (oldLines.length + 1) * (newLines.length + 1);

  if (cells > 1000000) {
    status.textContent =
      "These scripts are too large for this comparison. Try comparing shorter versions.";
    result.hidden = true;
    return;
  }

  status.textContent = "Comparing versions...";

  const n = oldLines.length;
  const m = newLines.length;
  const width = m + 1;

  // Longest Common Subsequence table
  const dp = new Uint32Array((n + 1) * (m + 1));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const index = i * width + j;

      if (oldLines[i] === newLines[j]) {
        dp[index] =
          dp[(i + 1) * width + j + 1] + 1;
      } else {
        dp[index] = Math.max(
          dp[(i + 1) * width + j],
          dp[i * width + j + 1]
        );
      }
    }
  }

  // Build the difference operations
  const operations = [];

  let i = 0;
  let j = 0;

  while (i < n && j < m) {
    if (oldLines[i] === newLines[j]) {
      operations.push({
        type: "equal",
        oldText: oldLines[i],
        newText: newLines[j],
        oldNo: i + 1,
        newNo: j + 1
      }); 

      i++;
      j++;

    } else if (
      dp[(i + 1) * width + j] >=
      dp[i * width + j + 1]
    ) {
      operations.push({
        type: "delete",
        oldText: oldLines[i],
        oldNo: i + 1
      });

      i++;

    } else {
      operations.push({
        type: "insert",
        newText: newLines[j],
        newNo: j + 1
      });

      j++;
    }
  }

  while (i < n) {
    operations.push({
      type: "delete",
      oldText: oldLines[i],
      oldNo: i + 1
    });
    i++;
  }

  while (j < m) {
    operations.push({
      type: "insert",
      newText: newLines[j],
      newNo: j + 1
    });
    j++;
  }

  // Prepare side-by-side comparison
  grid.replaceChildren();

  const heading = document.createElement("div");
  heading.className = "ms-diff-header";

  const oldHeading = document.createElement("div");
  oldHeading.textContent =
    `Version ${older.version_number}`;

  const newHeading = document.createElement("div");
  newHeading.textContent =
    `Version ${newer.version_number}`;

  heading.append(oldHeading, newHeading);
  grid.appendChild(heading);

  let additions = 0;
  let removals = 0;

  function addRow(oldText, oldNo, newText, newNo, type) {
    const row = document.createElement("div");
    row.className = "ms-diff-row";

    const oldClass =
      type === "equal" ? "ms-diff-equal" : "ms-diff-removed";

    const newClass =
      type === "equal" ? "ms-diff-equal" : "ms-diff-added";

    row.append(
      createMakoraDiffCell(oldText, oldNo, oldClass),
      createMakoraDiffCell(newText, newNo, newClass)
    );

    grid.appendChild(row);
  }

  // Group adjacent additions/removals into matching rows
  let position = 0;

  while (position < operations.length) {
    const operation = operations[position];

    if (operation.type === "equal") {
      addRow(
        operation.oldText,
        operation.oldNo,
        operation.newText,
        operation.newNo,
        "equal"
      );

      position++;
      continue;
    }

    const deleted = [];
    const inserted = [];

    while (
      position < operations.length &&
      operations[position].type !== "equal"
    ) {
      const current = operations[position];

      if (current.type === "delete") {
        deleted.push(current);
      } else {
        inserted.push(current);
      }

      position++;
    }

    const count = Math.max(deleted.length, inserted.length);

    for (let k = 0; k < count; k++) {
      const oldItem = deleted[k];
      const newItem = inserted[k];

      if (oldItem) removals++;
      if (newItem) additions++;

      addRow(
        oldItem ? oldItem.oldText : "",
        oldItem ? oldItem.oldNo : "",
        newItem ? newItem.newText : "",
        newItem ? newItem.newNo : "",
        "changed"
      );
    }
  }

  summary.textContent =
    `+${additions} lines added  |  -${removals} lines removed`;

  status.textContent =
    additions === 0 && removals === 0
      ? "These two versions are identical."
      : "Comparison completed.";

  result.hidden = false;
}
async function refreshMakoraScriptVersions() {
  const historyId = window.currentMakoraScriptHistoryId;

  if (!historyId) {
    throw new Error("No script is currently open.");
  }

  const { data, error } = await supabaseClient
    .from("script_versions")
    .select("id, version_number, change_note, created_at, script_text, script_html")
    .eq("script_id", historyId)
    .order("version_number", { ascending: false });

  if (error) throw error;

  const versions = Array.isArray(data) ? data : [];

  window.makoraScriptVersions = versions;

  return versions;
}
// Display a selected old version without changing saved history


async function loadSelectedMakoraVersion() {
  const select = document.getElementById("ms-version-select");
  const scriptOutput = document.getElementById("ms-script-output");
  const status = document.getElementById("ms-version-status");

  const historyId = window.currentMakoraScriptHistoryId;
  const selectedId = select?.value;

  if (!select || !scriptOutput || !historyId || !selectedId) {
    if (status) status.textContent = "Please select a version.";
    return;
  }

  try {
    if (status) {
      status.textContent = "Loading selected version...";
    }

    // Fetch the exact version selected by the user.
    const { data, error } = await supabaseClient
      .from("script_versions")
      .select("id, version_number, change_note, created_at, script_text, script_html")
      .eq("id", selectedId)
      .eq("script_id", historyId)
      .single();

    if (error) throw error;

    if (!data || typeof data.script_text !== "string") {
      throw new Error("The selected version could not be found.");
    }

    // Refresh the saved-version cache before updating the screen.
    await refreshMakoraScriptVersions();

    // Make sure the user has not switched scripts or versions
    // while the database request was running.
    if (
      window.currentMakoraScriptHistoryId !== historyId ||
      select.value !== selectedId
    ) {
      if (status) {
        status.textContent = "Selection changed. Please tap View Version again.";
      }
      return;
    }

    // Display the exact selected version LAST.
    renderMakoraScriptVersion(
  data.script_text,
  data.script_html
);
    window.makoraSelectedScriptVersionId = data.id;

    if (status) {
      status.textContent =
        `Now viewing Version ${data.version_number}.`;
    }

    document.getElementById("ms-result")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error("View Script Version Error:", error);

    if (status) {
      status.textContent =
        error.message || "Could not load the selected version.";
    }
  }
}

// Restore a previous version by creating a NEW version

async function restoreMakoraScriptVersion() {
  const select = document.getElementById("ms-version-select");
  const status = document.getElementById("ms-version-status");

  const historyId = window.currentMakoraScriptHistoryId;
  const selectedId = select?.value;

  if (!historyId || !selectedId) {
    if (status) status.textContent = "Please select a version.";
    return;
  }

  try {
    if (status) status.textContent = "Loading selected version...";

    const { data: selected, error } = await supabaseClient
      .from("script_versions")
      .select("id, version_number, script_text, script_html")
      .eq("id", selectedId)
      .eq("script_id", historyId)
      .single();

    if (error) throw error;

    if (!selected || typeof selected.script_text !== "string") {
      throw new Error("Selected version could not be found.");
    }

    const confirmed = confirm(
      `Restore Version ${selected.version_number}? This will create a new version and preserve all existing versions.`
    );

    if (!confirmed) return;

    if (status) status.textContent = "Restoring version...";

    const newVersion = await saveMakoraScriptVersion(
  selected.script_text,
  `Restored from Version ${selected.version_number}`,
  selected.script_html
);

    const scriptOutput = document.getElementById("ms-script-output");

    if (scriptOutput) {
  renderMakoraScriptVersion(
    selected.script_text,
    selected.script_html
  );
}

    await loadMakoraScriptVersions();

    if (status) {
      status.textContent =
        `Restored successfully as Version ${newVersion}.`;
    }

  } catch (error) {
    console.error("Restore Script Version Error:", error);

    if (status) {
      status.textContent =
        error.message || "Could not restore version.";
    }
  }
}

// =====================================
// MAKORA AI SCRIPT REVISION
// =====================================

async function reviseMakoraScript() {
  const feedbackInput =
    document.getElementById("ms-revision-feedback");

  const button =
    document.getElementById("ms-revise-btn");

  const status =
    document.getElementById("ms-revision-status");

  const scriptOutput =
    document.getElementById("ms-script-output");

  const originalIdea =
    document.getElementById("ms-idea")?.value.trim();

  const currentScript =
    scriptOutput?.textContent?.trim();

  const feedback = feedbackInput?.value.trim();

  const historyId = window.currentMakoraScriptHistoryId;

  if (!historyId) {
    status.textContent =
      "Generate or open a saved script before revising it.";
    return;
  }

  if (!currentScript) {
    status.textContent = "There is no script to revise.";
    return;
  }

  if (!feedback) {
    status.textContent = "Please describe what you want Makora to change.";
    return;
  }

  if (!originalIdea) {
    status.textContent = "The original idea is missing.";
    return;
  }

  const originalButtonText = button.textContent;

  try {
    button.disabled = true;
    button.textContent = "Revising Script...";
    status.textContent = "Makora is applying your feedback...";

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error || !data?.session?.access_token) {
      throw new Error("Please log in again.");
    }

    const workerUrl =
      MAKORA_WORKER_URL.replace(/\/+$/, "") +
      "/script-revise";

    const response = await fetch(workerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${data.session.access_token}`
      },
      body: JSON.stringify({
        originalIdea: originalIdea,
        currentScript: currentScript,
        feedback: feedback,
        mode: window.makoraScriptMode,
        mood: window.makoraScriptMood,
        creativeControl: window.makoraScriptCreativeControl
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "AI script revision failed."
      );
    }

    if (
      typeof result.script !== "string" ||
      !result.script.trim()
    ) {
      throw new Error("Makora received an empty revised script.");
    }

    // Save revision as a new version
    const versionNumber = await saveMakoraScriptVersion(
      result.script,
      "AI revision: " + feedback
    );

    // Update screen only after successful save
    scriptOutput.textContent = result.script;

    document.getElementById("ms-provider").textContent =
      "Revised using: " + (result.provider || "Makora AI");

    feedbackInput.value = "";

    status.textContent =
      `Your revised script was saved as Version ${versionNumber}!`;

    await loadMakoraScriptVersions();

  } catch (error) {
    console.error("Makora AI Revision Error:", error);

    status.textContent =
      error.message || "Could not revise the script.";

  } finally {
    button.disabled = false;
    button.textContent = originalButtonText || "✨ Revise Script with AI";
  }
}
// 5. REGENERATE
async function regenerateMakoraScript() {
  const idea = document.getElementById("ms-idea")?.value.trim();

  if (!idea) {
    alert("Please enter your original idea first.");
    return;
  }

  if (!confirm("Generate a new version of this script?")) {
    return;
  }

  await generateMakoraScript();
  if (window.lucide) lucide.createIcons();
}

async function loadMakoraScriptHistory() {
  const list = document.getElementById("ms-history-list");
  const status = document.getElementById("ms-history-status");

  if (!list || !status) return;

  status.textContent = "Loading your scripts...";
  list.replaceChildren();

  try {
    const { data, error } =
      await supabaseClient
        .from("script_history")
        .select("id, title, original_idea, generated_script, mode, duration_seconds, mood, provider, created_at")
        .order("created_at", { ascending: false });

    if (error) throw error;

    window.makoraScriptHistoryItems = data || [];

    status.textContent = data.length
      ? `${data.length} saved script(s)`
      : "No scripts saved yet. Generate your first script!";

    renderMakoraScriptHistory(
      window.makoraScriptHistoryItems
    );

  } catch (error) {
    console.error("Script History:", error);
    status.textContent = "Could not load script history. Please try again.";
  }
}


function renderMakoraScriptHistory(scripts) {
  const list = document.getElementById("ms-history-list");
  if (!list) return;

  list.replaceChildren();

  if (!scripts.length) {
    const empty = document.createElement("p");
    empty.textContent = "No matching scripts found.";
    list.appendChild(empty);
    return;
  }

  scripts.forEach(script => {
    const card = document.createElement("div");
    card.className = "ms-history-card";

    const title = document.createElement("h3");
    title.textContent = script.title || "Untitled Script";

    const details = document.createElement("p");

    const duration = Number(script.duration_seconds || 0);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    const date = script.created_at
      ? new Date(script.created_at).toLocaleDateString()
      : "Date unavailable";

    details.textContent =
      `${date} · ${script.mode || "Script"} · ${script.mood || "No mood"} · ${minutes}:${String(seconds).padStart(2, "0")}`;

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.textContent = "Open Script";
    openButton.onclick = () => openMakoraHistoryScript(script.id);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.onclick = () => deleteMakoraHistoryScript(script.id);

    card.append(title, details, openButton, deleteButton);
    list.appendChild(card);
  });
}


function filterMakoraScriptHistory() {
  const search = document.getElementById("ms-history-search");
  const query = search?.value.trim().toLowerCase() || "";

  const scripts = window.makoraScriptHistoryItems || [];

  const filtered = scripts.filter(script =>
    (script.title || "").toLowerCase().includes(query) ||
    (script.original_idea || "").toLowerCase().includes(query)
  );

  renderMakoraScriptHistory(filtered);
}


async function openMakoraHistoryScript(id) {
  const scripts = window.makoraScriptHistoryItems || [];
  const script = scripts.find(item => item.id === id);

  if (!script) return;

  showScriptGenerator();

  setTimeout(async () => {
    const resultBox = document.getElementById("ms-result");
    const scriptOutput = document.getElementById("ms-script-output");
    const providerOutput = document.getElementById("ms-provider");
    const versionTools = document.getElementById("ms-version-tools");

    if (!resultBox || !scriptOutput || !providerOutput) return;

    try {
      window.currentMakoraScriptHistoryId = script.id;

      document.getElementById("ms-idea").value =
        script.original_idea || "";

      window.makoraScriptMode = script.mode || "complete";
      window.makoraScriptMood = script.mood || "Supernatural";
      window.makoraScriptCreativeControl =
        script.creative_control || null;

      selectScriptMode(window.makoraScriptMode);

      if (["strict", "creative"].includes(script.creative_control)) {
        selectScriptCreativeControl(script.creative_control);
      }

      const duration = Number(script.duration_seconds || 0);

      document.getElementById("ms-minutes").value =
        Math.floor(duration / 60);

      document.getElementById("ms-seconds").value =
        duration % 60;

      document.querySelectorAll(".ms-mood").forEach(button => {
        button.classList.toggle(
          "active",
          button.textContent.includes(script.mood || "Supernatural")
        );
      });

      updateScriptCreditEstimate();

      providerOutput.textContent =
        "Previously generated using: " + (script.provider || "Unknown");

      // Load versions before showing the script controls.
      await loadMakoraScriptVersions();

      const versions = window.makoraScriptVersions || [];

      if (versions.length > 0) {
  renderMakoraScriptVersion(
    versions[0].script_text,
    versions[0].script_html
  );

  window.makoraSelectedScriptVersionId = versions[0].id;
} else {
  renderMakoraScriptVersion(
    script.generated_script || "",
    null
  );
}

      resultBox.hidden = false;

      if (versionTools) {
        versionTools.hidden = false;
      }

      resultBox.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    } catch (error) {
      console.error("Open Script Error:", error);
      alert(error.message || "Could not open this script.");
    }

  }, 100);
}

async function deleteMakoraHistoryScript(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this script from your history?"
  );

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient
      .from("script_history")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadMakoraScriptHistory();

  } catch (error) {
    console.error("Script History Delete:", error);
    alert("Could not delete this script. Please try again.");
  }
}


function showVideoGenerator() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  chatMessages.innerHTML = `
    <style>
      .makora-video-studio {
        --mv-bg: #101014;
        --mv-card: #19191f;
        --mv-card2: #22222a;
        --mv-border: #34343e;
        --mv-text: #f5f5f7;
        --mv-muted: #a1a1ad;
        --mv-red: #e43d45;
        width: min(100%, 1050px);
        margin: 22px auto 40px;
        padding: clamp(14px, 2.5vw, 26px);
        color: var(--mv-text);
        background: var(--mv-bg);
        border: 1px solid var(--mv-border);
        border-radius: 20px;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        box-sizing: border-box;
      }

      .makora-video-studio * { box-sizing: border-box; }

      .mv-header {
        display:flex;
        justify-content:space-between;
        align-items:flex-start;
        gap:16px;
        flex-wrap:wrap;
        margin-bottom:22px;
      }

      .mv-eyebrow {
        color:#f16b70;
        font-size:11px;
        font-weight:800;
        letter-spacing:.16em;
        text-transform:uppercase;
        margin-bottom:8px;
      }

      .mv-title {
        margin:0;
        color:var(--mv-text);
        font-size:clamp(23px,4vw,32px);
        font-weight:800;
        letter-spacing:-.04em;
      }

      .mv-subtitle {
        margin:8px 0 0;
        color:var(--mv-muted);
        font-size:13px;
        line-height:1.6;
      }

      .mv-status-pill {
        display:inline-flex;
        align-items:center;
        gap:7px;
        padding:8px 11px;
        border:1px solid var(--mv-border);
        border-radius:999px;
        color:var(--mv-muted);
        background:var(--mv-card);
        font-size:11px;
        font-weight:700;
      }

      .mv-status-dot {
        width:7px;
        height:7px;
        border-radius:50%;
        background:#e4a33d;
      }

      .mv-layout {
        display:grid;
        grid-template-columns:minmax(0,1.15fr) minmax(250px,.85fr);
        gap:16px;
        align-items:start;
      }

      .mv-card {
        min-width:0;
        padding:17px;
        background:var(--mv-card);
        border:1px solid var(--mv-border);
        border-radius:15px;
      }

      .mv-card-title {
        margin:0 0 14px;
        color:var(--mv-text);
        font-size:14px;
        font-weight:750;
      }

      .mv-label {
        display:block;
        margin:15px 0 7px;
        color:var(--mv-text);
        font-size:12px;
        font-weight:700;
      }

      .mv-hint {
        color:var(--mv-muted);
        font-size:11px;
        line-height:1.5;
      }

      .mv-prompt {
        width:100%;
        min-height:155px;
        resize:vertical;
        padding:13px;
        color:var(--mv-text);
        background:var(--mv-card2);
        border:1px solid var(--mv-border);
        border-radius:11px;
        outline:none;
        font:inherit;
        font-size:13px;
        line-height:1.6;
      }

      .mv-prompt:focus,
      .mv-select:focus {
        border-color:var(--mv-red);
        box-shadow:0 0 0 3px #e43d451c;
      }

      .mv-select {
        width:100%;
        min-height:43px;
        padding:10px 12px;
        color:var(--mv-text);
        background:var(--mv-card2);
        border:1px solid var(--mv-border);
        border-radius:10px;
        font:inherit;
        font-size:12px;
      }

      .mv-two-col {
        display:grid;
        grid-template-columns:1fr 1fr;
        gap:11px;
      }

      .mv-style-grid {
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:10px;
}

.mv-style-option {
  position:relative;
  display:flex;
  flex-direction:column;
  gap:7px;
  min-width:0;
  padding:7px;
  color:var(--mv-text);
  background:var(--mv-card2);
  border:2px solid var(--mv-border);
  border-radius:11px;
  font-size:12px;
  font-weight:750;
  cursor:pointer;
  overflow:hidden;
}

.mv-style-option:has(input:checked) {
  border-color:var(--mv-red);
  background:#e43d4512;
}

.mv-style-option input {
  position:absolute;
  opacity:0;
  pointer-events:none;
}

.mv-style-image {
  width:100%;
  aspect-ratio:16/9;
  object-fit:cover;
  display:block;
  border-radius:7px;
}

.mv-style-name {
  padding:2px 3px 3px;
}

.mv-reference-box {
  margin-top:17px;
  padding:13px;
  background:var(--mv-card2);
  border:1px solid var(--mv-border);
  border-radius:11px;
}

.mv-upload-button {
  width:100%;
  min-height:42px;
  margin-top:10px;
  color:var(--mv-text);
  background:var(--mv-card);
  border:1px dashed var(--mv-red);
  border-radius:9px;
  font-size:12px;
  font-weight:750;
  cursor:pointer;
}

.mv-reference-preview {
  display:none;
  margin-top:12px;
}

.mv-reference-preview img {
  display:block;
  width:100%;
  max-height:220px;
  object-fit:contain;
  background:var(--mv-bg);
  border-radius:9px;
}

.mv-remove-image {
  margin-top:8px;
  padding:7px 12px;
  color:#ef646a;
  background:transparent;
  border:1px solid var(--mv-border);
  border-radius:8px;
  cursor:pointer;
  font-size:11px;
}

@media(max-width:350px) {
  .mv-style-grid {
    grid-template-columns:1fr;
  }
}
      .mv-enhance-row {
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:10px;
  margin-top:12px;
}

.mv-enhance-button {
  min-height:36px;
  padding:8px 13px;
  color:#fff;
  background:#29202a;
  border:1px solid #a34c69;
  border-radius:9px;
  font-size:11px;
  font-weight:750;
  cursor:pointer;
}

.mv-enhance-button:hover {
  border-color:var(--mv-red);
  background:#38232b;
}

.mv-enhance-button:disabled {
  opacity:.6;
  cursor:not-allowed;
}

body.light-theme .mv-enhance-button {
  color:#9d2636;
  background:#fff0f1;
  border-color:#e7b5bb;
}
      .mv-preview {
        min-height:215px;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        padding:20px;
        text-align:center;
        background:radial-gradient(ellipse at 50% 40%, #2a171b 0%, #111115 62%);
        border:1px dashed #55505b;
        border-radius:12px;
      }

      .mv-preview-icon {
        width:48px;
        height:48px;
        display:grid;
        place-items:center;
        margin-bottom:12px;
        color:#ff777d;
        background:#e43d4520;
        border:1px solid #e43d4540;
        border-radius:15px;
        font-size:22px;
      }

      .mv-preview strong {
        color:var(--mv-text);
        font-size:13px;
      }

      .mv-preview span {
        max-width:230px;
        margin-top:7px;
        color:var(--mv-muted);
        font-size:11px;
        line-height:1.5;
      }

      .mv-generate {
        width:100%;
        min-height:47px;
        margin-top:15px;
        padding:12px 16px;
        color:white;
        background:linear-gradient(135deg,#ef4b52,#b9222b);
        border:1px solid #f05a60;
        border-radius:11px;
        font-size:13px;
        font-weight:800;
        cursor:pointer;
      }

      .mv-notice {
        display:none;
        margin-top:12px;
        padding:11px 12px;
        color:#f2d8a5;
        background:#6b4b191f;
        border:1px solid #8e682d66;
        border-radius:10px;
        font-size:11px;
        line-height:1.55;
      }

      .mv-footer {
        margin-top:15px;
        color:var(--mv-muted);
        font-size:10px;
        line-height:1.5;
        text-align:center;
      }

      body.light-theme .makora-video-studio {
        --mv-bg:#f6f6f8;
        --mv-card:#fff;
        --mv-card2:#f1f1f4;
        --mv-border:#dedee5;
        --mv-text:#202027;
        --mv-muted:#666674;
      }

      body.light-theme .mv-title,
      body.light-theme .mv-card-title,
      body.light-theme .mv-label,
      body.light-theme .mv-preview strong {
        color:#202027;
      }

      body.light-theme .mv-preview {
        background:radial-gradient(ellipse at 50% 40%,#f5dfe1 0%,#f6f6f8 68%);
      }

      @media(max-width:720px) {
        .mv-layout { grid-template-columns:1fr; }
        .mv-preview { min-height:175px; }
      }

      @media(max-width:420px) {
        .mv-two-col { grid-template-columns:1fr; }
        .mv-card { padding:13px; }
      }
      .mv-credit-display {
  display:flex;
  align-items:center;
  justify-content:space-between;
  margin-top:14px;
  padding:13px;
  background:var(--mv-card2);
  border:1px solid var(--mv-border);
  border-radius:10px;
  color:var(--mv-text);
  font-size:13px;
}

.mv-credit-display strong {
  color:#ef4b52;
  font-size:19px;
  font-weight:800;
}


/* =========================================
   MAKORA VIDEO GENERATOR
   RESPONSIVE LAYOUT UPGRADE
   Mobile remains unchanged.
========================================= */

/* TABLETS */
@media (min-width: 768px) and (max-width: 1023px) {

  .makora-video-studio {
    width: min(100%, 850px);
    margin: 18px auto 30px;
    padding: 22px;
    border-radius: 18px;
  }

  .mv-header {
    align-items: center;
    margin-bottom: 22px;
  }

  .mv-title {
    font-size: 27px;
  }

  .mv-subtitle {
    max-width: 520px;
    font-size: 14px;
  }

  .mv-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }

  .mv-card {
    padding: 22px;
    border-radius: 16px;
  }

  .mv-card-title {
    font-size: 16px;
    margin-bottom: 18px;
  }

  .mv-prompt {
    min-height: 170px;
    font-size: 14px;
    padding: 15px;
  }

  .mv-label {
    font-size: 13px;
  }

  .mv-select {
    min-height: 48px;
    font-size: 14px;
  }

  .mv-two-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .mv-style-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .mv-style-option {
    padding: 9px;
    font-size: 13px;
  }

  .mv-reference-box {
    padding: 17px;
  }

  .mv-preview {
    min-height: 260px;
  }

  .mv-generate {
    min-height: 54px;
    font-size: 14px;
  }

  #vidhis {
    max-width: 100%;
    margin-top: 18px;
    min-height: 48px;
  }
}


/* LAPTOPS */
@media (min-width: 1024px) and (max-width: 1439px) {

  .makora-video-studio {
    width: min(100%, 1250px);
    margin: 24px auto 38px;
    padding: 28px;
    border-radius: 20px;
  }

  .mv-header {
    align-items: center;
    margin-bottom: 26px;
  }

  .mv-title {
    font-size: 30px;
  }

  .mv-subtitle {
    max-width: 600px;
    font-size: 14px;
  }

  .mv-layout {
    grid-template-columns:
      minmax(0, 1.25fr)
      minmax(280px, .75fr);
    gap: 22px;
    align-items: start;
  }

  .mv-card {
    padding: 23px;
    border-radius: 17px;
  }

  .mv-card-title {
    font-size: 16px;
    margin-bottom: 18px;
  }

  .mv-prompt {
    min-height: 180px;
    padding: 16px;
    font-size: 14px;
  }

  .mv-label {
    font-size: 13px;
    margin-top: 18px;
  }

  .mv-select {
    min-height: 49px;
    font-size: 13px;
  }

  .mv-two-col {
    gap: 16px;
  }

  .mv-style-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .mv-style-option {
    padding: 9px;
    font-size: 13px;
  }

  .mv-reference-box {
    padding: 18px;
  }

  .mv-preview {
    min-height: 300px;
    position: sticky;
    top: 20px;
  }

  .mv-preview-icon {
    width: 56px;
    height: 56px;
    font-size: 25px;
  }

  .mv-preview strong {
    font-size: 15px;
  }

  .mv-preview span {
    font-size: 12px;
  }

  .mv-generate {
    min-height: 55px;
    font-size: 14px;
  }

  #vidhis {
    max-width: 100%;
    margin-top: 20px;
    min-height: 48px;
  }
}


/* LARGE DESKTOPS AND MONITORS */
@media (min-width: 1440px) {

  .makora-video-studio {
    width: min(100%, 1600px);
    margin: 30px auto 45px;
    padding: 36px;
    border-radius: 22px;
  }

  .mv-header {
    align-items: center;
    margin-bottom: 32px;
  }

  .mv-title {
    font-size: 35px;
  }

  .mv-subtitle {
    max-width: 700px;
    font-size: 15px;
  }

  .mv-layout {
    grid-template-columns:
      minmax(0, 1.3fr)
      minmax(340px, .7fr);
    gap: 28px;
    align-items: start;
  }

  .mv-card {
    padding: 30px;
    border-radius: 19px;
  }

  .mv-card-title {
    font-size: 18px;
    margin-bottom: 22px;
  }

  .mv-prompt {
    min-height: 205px;
    padding: 19px;
    font-size: 15px;
    line-height: 1.75;
  }

  .mv-label {
    font-size: 14px;
    margin-top: 21px;
  }

  .mv-hint {
    font-size: 12px;
  }

  .mv-select {
    min-height: 54px;
    font-size: 14px;
  }

  .mv-two-col {
    gap: 20px;
  }

  .mv-style-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 15px;
  }

  .mv-style-option {
    padding: 11px;
    gap: 9px;
    font-size: 14px;
    border-radius: 13px;
  }

  .mv-style-image {
    border-radius: 9px;
  }

  .mv-reference-box {
    padding: 22px;
    margin-top: 22px;
  }

  .mv-upload-button {
    min-height: 50px;
    font-size: 13px;
  }

  .mv-preview {
    min-height: 360px;
    position: sticky;
    top: 25px;
    border-radius: 15px;
  }

  .mv-preview-icon {
    width: 64px;
    height: 64px;
    font-size: 28px;
    border-radius: 18px;
  }

  .mv-preview strong {
    font-size: 16px;
  }

  .mv-preview span {
    font-size: 13px;
    max-width: 280px;
  }

  .mv-generate {
    min-height: 60px;
    font-size: 15px;
    border-radius: 13px;
  }

  .mv-credit-display {
    padding: 17px;
    font-size: 14px;
  }

  .mv-credit-display strong {
    font-size: 22px;
  }

  #vidhis {
    max-width: 100%;
    margin-top: 24px;
    min-height: 54px;
    font-size: 14px;
  }
}


    </style>

    <section class="makora-video-studio">

      <header class="mv-header">
        <div>
          <div class="mv-eyebrow">MAKORA CREATIVE STUDIO</div>
          <h1 class="mv-title">AI Video Generator</h1>
          <p class="mv-subtitle">
            Turn your ideas into videos with a prompt, a style, and a format.
          </p>
        </div>

        <div class="mv-status-pill">
          <span class="mv-status-dot"></span>
          Provider connection needed
        </div>
      </header>

      <div class="mv-layout">

        <div class="mv-card">

          <h2 class="mv-card-title">Describe your video</h2>

          <label class="mv-label" for="videoPrompt">
            Your prompt
          </label>

          <textarea
            id="videoPrompt"
            class="mv-prompt"
            maxlength="2000"
            placeholder="Example: A cinematic aerial view of a peaceful coastal town at sunrise, gentle ocean waves, warm golden light, realistic details..."
          ></textarea>

          <div class="mv-hint"
  style="display:flex;justify-content:space-between;gap:10px;margin-top:6px;">
  <span>Be clear about the subject, movement, setting, and mood.</span>
  <span id="mvPromptCount">0 / 2000</span>
</div>

<div class="mv-enhance-row">
  <button
    type="button"
    class="mv-enhance-button"
    onclick="enhanceMakoraVideoPrompt()">
    ✨ Enhance prompt
  </button>
  <span class="mv-hint">Turn simple ideas into detailed prompts.</span>
</div>

<div id="mvEnhancedStatus" class="mv-hint" style="margin-top:8px;"></div>
          <div class="mv-reference-box">

 
 


          <div class="mv-two-col">
          

            <div>
              <label class="mv-label" for="mvAspect">
                Video format
              </label>
              
<div class="mv-format-grid">

  <button type="button"
    class="mv-format-option active"
    data-format="16:9"
    onclick="selectMakoraVideoFormat('16:9')">

    <div class="mv-format-preview landscape">
      <span>▶</span>
    </div>
    <strong>Landscape</strong>
    <small>16:9 · YouTube</small>
  </button>

  <button type="button"
    class="mv-format-option"
    data-format="9:16"
    onclick="selectMakoraVideoFormat('9:16')">

    <div class="mv-format-preview portrait">
      <span>▶</span>
    </div>
    <strong>Portrait</strong>
    <small>9:16 · Shorts / Reels</small>
  </button>

  <button type="button"
    class="mv-format-option"
    data-format="1:1"
    onclick="selectMakoraVideoFormat('1:1')">

    <div class="mv-format-preview square">
      <span>▶</span>
    </div>
    <strong>Square</strong>
    <small>1:1 · Social posts</small>
  </button>

</div>

<input type="hidden" id="mvAspect" value="16:9">


            </div>

            <div>
              <label class="mv-label" for="mvDuration">
                Duration
              </label>
              <div class="mv-duration-picker">

  <div class="mv-wheel-column">
    <label>Minutes</label>
    <select id="mv-minutes" size="5"
      onchange="updateMakoraVideoCredits()">
      ${Array.from({length: 121}, (_, i) =>
        `<option value="${i}" ${i === 0 ? "selected" : ""}>${String(i).padStart(2,"0")}</option>`
      ).join("")}
    </select>
  </div>

  <strong>:</strong>

  <div class="mv-wheel-column">
    <label>Seconds</label>
    <select id="mv-seconds" size="5"
      onchange="updateMakoraVideoCredits()">
      ${Array.from({length: 60}, (_, i) =>
        `<option value="${i}" ${i === 10 ? "selected" : ""}>${String(i).padStart(2,"0")}</option>`
      ).join("")}
    </select>
  </div>

</div>

             
            </div>

            </div>
            <div class="mv-credit-display">
            <span>Credits required</span>
            <strong id="mvRequiredCredits">15</strong>
            </div>

          <label class="mv-label">Visual style</label>

          <div class="mv-style-grid">

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="cinematic" checked>
    <img class="mv-style-image" src="cinematic.jpg" alt="Cinematic style example">
    <span class="mv-style-name">Cinematic</span>
  </label>

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="realistic">
    <img class="mv-style-image" src="realistic.jpg" alt="Realistic style example">
    <span class="mv-style-name">Realistic</span>
  </label>

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="animation">
    <img class="mv-style-image" src="animation.jpg" alt="Animation style example">
    <span class="mv-style-name">Animation</span>
  </label>

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="3d">
    <img class="mv-style-image" src="3d-style.jpg" alt="3D style example">
    <span class="mv-style-name">3D style</span>
  </label>

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="documentary">
    <img class="mv-style-image" src="documentary.jpg" alt="Documentary style example">
    <span class="mv-style-name">Documentary</span>
  </label>

  <label class="mv-style-option">
    <input type="radio" name="mvStyle" value="artistic">
    <img class="mv-style-image" src="artistic.jpg" alt="Artistic style example">
    <span class="mv-style-name">Artistic</span>
  </label>

</div>
       
    <label class="mv-label" style="margin-top:0;">
    Reference image
    <span class="mv-hint">(Optional)</span>
  </label>

  <div class="mv-hint">
    Upload an image to guide the appearance of your video.
  </div>
   <input
    type="file"
    id="mvReferenceImage"
    accept="image/*"
    hidden
  >

  <button
    type="button"
    class="mv-upload-button"
    onclick="document.getElementById('mvReferenceImage').click()">
    + Upload reference image
  </button>
        <div id="mvReferencePreview" class="mv-reference-preview">

    <img id="mvReferenceImagePreview" alt="Uploaded reference image">

    <button
      type="button"
      class="mv-remove-image"
      onclick="removeMakoraReferenceImage()">
      Remove image
    </button>

  </div>

  <label class="mv-label" for="mvImageInstruction">
    Instructions for the image (Optional)
  </label>

  <textarea
    id="mvImageInstruction"
    class="mv-prompt"
    style="min-height:85px;"
    maxlength="500"
    placeholder="Example: Use the same character and colors, but create a cinematic walking scene..."
  ></textarea>

</div>
          <button
            class="mv-generate"
            type="button"
            onclick="prepareMakoraVideoGeneration()">
            Prepare video generation
          </button>

          <div id="mvGenerationNotice" class="mv-notice" role="status"></div>

        </div>

        <aside class="mv-card">

          <h2 class="mv-card-title">Preview</h2>

          <div class="mv-preview">
            <div class="mv-preview-icon">▶</div>
            <strong>Your video will appear here</strong>
            <span>
              After an AI video provider is connected, generated videos can be previewed here.
            </span>
          </div>

          <div style="margin-top:15px;padding:12px;background:var(--mv-card2);border:1px solid var(--mv-border);border-radius:11px;">
            <div style="font-size:11px;font-weight:750;margin-bottom:6px;">
              Generation settings
            </div>

            <div class="mv-hint">
              Format, duration, and visual style will be sent with your prompt when generation is connected.
            </div>
          </div>

          <div class="mv-footer">
            No video will be generated or charged during this interface setup.
          </div>

        </aside>

      </div>
      <button id="vidhis"
  type="button"
  onclick="showMakoraVideoHistory()"
  style="
    display:block;
    width:100%;
    box-sizing:border-box;
    padding:12px 15px;
    background:#24242c;
    color:white;
    border:1px solid #454550;
    border-radius:10px;
    font-size:12px;
    font-weight:700;
    cursor:pointer;
  ">
  ◷ Generation History
</button>
    
    </section>
  `;

  const prompt = document.getElementById("videoPrompt");
  const count = document.getElementById("mvPromptCount");

  if (prompt && count) {
    prompt.addEventListener("input", () => {
      count.textContent = `${prompt.value.length} / 2000`;
    });
  }
  const durationSelect = document.getElementById("mvDuration");

if (durationSelect) {
  durationSelect.addEventListener(
    "change",
    updateMakoraVideoCredits
  );
}

updateMakoraVideoCredits();

const referenceInput =
  document.getElementById("mvReferenceImage");

if (referenceInput) {
  referenceInput.addEventListener("change", function() {

    const file = this.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      this.value = "";
      alert("Please select an image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.value = "";
      alert("Please select an image smaller than 10 MB.");
      return;
    }

    // Clear the selected visual style.
    document.querySelectorAll('input[name="mvStyle"]').forEach(input => {
      input.checked = false;
    });

    const preview =
      document.getElementById("mvReferenceImagePreview");

    const previewBox =
      document.getElementById("mvReferencePreview");

    if (preview.dataset.objectUrl) {
      URL.revokeObjectURL(preview.dataset.objectUrl);
    }

    const imageUrl = URL.createObjectURL(file);

    preview.src = imageUrl;
    preview.dataset.objectUrl = imageUrl;

    previewBox.style.display = "block";
  });
}

// Selecting a style removes the reference image.
document.querySelectorAll('input[name="mvStyle"]').forEach(input => {
  input.addEventListener("change", function() {
    if (this.checked) {
      clearMakoraReferenceImage();
    }
  });
});

showChatInput(false);
}


function applyMakoraVideoHistoryTheme() {
  const root = document.getElementById("mv-history");
  if (!root) return;

  const light = document.body.classList.contains("light-theme");

  const text = light ? "#202027" : "#ffffff";
  const muted = light ? "#666666" : "#aaaaaa";
  const cardBg = light ? "#ffffff" : "#19191f";
  const cardBorder = light ? "#dddddd" : "#363640";

  root.style.setProperty("color", text, "important");

  // Main heading
  const heading = root.querySelector("#vidhished");
  if (heading) {
    heading.style.setProperty("color", text, "important");
  }

  // Back button
  const back = root.querySelector("#mv-history-back");

  if (back) {
    back.style.setProperty("background", light ? "#ffffff" : "#29232a", "important");
    back.style.setProperty("color", text, "important");
    back.style.setProperty("border-color", light ? "#dddddd" : "#555555", "important");
  }

  // Sort dropdown
  const sortSelect = root.querySelector("#mv-history-sort");

  if (sortSelect) {
    sortSelect.style.setProperty("background", light ? "#ffffff" : "#24242c", "important");
    sortSelect.style.setProperty("color", text, "important");
    sortSelect.style.setProperty("border-color", light ? "#dddddd" : "#444444", "important");
  }

  // Filter buttons
  root.querySelectorAll("#mv-history-filters button").forEach(button => {
    const active = button.dataset.active === "true";

    button.style.setProperty(
      "background",
      active ? "#c52d38" : light ? "#f2f2f5" : "#24242c",
      "important"
    );

    button.style.setProperty(
      "color",
      active ? "#ffffff" : text,
      "important"
    );

    button.style.setProperty(
      "border-color",
      active ? "#c52d38" : light ? "#dddddd" : "#444444",
      "important"
    );
  });

  // Select button
  const selectButton = root.querySelector("#mv-history-select");

  if (selectButton) {
    selectButton.style.setProperty("background", light ? "#ffffff" : "#29232a", "important");
    selectButton.style.setProperty("color", text, "important");
    selectButton.style.setProperty("border-color", light ? "#dddddd" : "#555555", "important");
  }

  // Delete selected button
  const deleteSelected = root.querySelector("#mv-history-delete-selected");

  if (deleteSelected) {
    deleteSelected.style.setProperty("background", "#c52d38", "important");
    deleteSelected.style.setProperty("color", "#ffffff", "important");
    deleteSelected.style.setProperty("border-color", "#c52d38", "important");
  }

  // Delete All button
  const deleteAll = root.querySelector("#mv-history-delete-all");

  if (deleteAll) {
    deleteAll.style.setProperty("background", "transparent", "important");
    deleteAll.style.setProperty("color", light ? "#c62828" : "#ff7777", "important");
    deleteAll.style.setProperty("border-color", light ? "#e5bfc2" : "#664044", "important");
  }

  // History cards
  const list = root.querySelector("#mv-history-list");
  if (!list) return;

  list.querySelectorAll(":scope > div").forEach(card => {
    card.style.setProperty("background", cardBg, "important");
    card.style.setProperty("border-color", cardBorder, "important");
    card.style.setProperty("color", text, "important");

    // Video titles and other headings
    card.querySelectorAll("h3, h4, strong").forEach(element => {
      element.style.setProperty("color", text, "important");
    });

    // Metadata
    card.querySelectorAll("p, small").forEach(element => {
      element.style.setProperty("color", muted, "important");
    });

    // Individual Delete buttons
    card.querySelectorAll("button").forEach(button => {
      button.style.setProperty("background", "transparent", "important");
      button.style.setProperty("color", light ? "#c62828" : "#ff7777", "important");
      button.style.setProperty("border-color", light ? "#e5bfc2" : "#664044", "important");
    });
  });
}

async function showMakoraVideoHistory() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  showChatInput(false);

  chatMessages.innerHTML = `
    <div id="mv-history" style="
      width:100%;
      max-width:none;
      margin:0;
      padding:20px;
      box-sizing:border-box;
      color:${document.body.classList.contains("light-theme") ? "#202027" : "#ffffff"};
      font-family:Arial,sans-serif;
    ">
      <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        flex-wrap:wrap;
        gap:12px;
        margin-bottom:22px;
      ">
        <div>
          <h2 id="vidhished" style="
            margin:0 0 7px;
            color:${document.body.classList.contains("light-theme") ? "#202027" : "#ffffff"};
          ">Generation History</h2>

          <p style="
            margin:0;
            color:var(--secondary-text-color,#999);
            font-size:13px;
          ">
            Your previously generated videos.
          </p>
        </div>

        <button id="mv-history-back" style="
          padding:10px 14px;
          background:var(--card-bg,#29232a);
          color:var(--text-color);
          border:1px solid var(--border-color,#555);
          border-radius:9px;
          cursor:pointer;
        ">
          ← Back to Generator
        </button>
      </div>
      <div style="margin-bottom:15px;">
  <select
    id="mv-history-sort"
    style="
      width:100%;
      box-sizing:border-box;
      padding:12px 14px;
      border:1px solid #444;
      border-radius:10px;
      background:#24242c;
      color:white;
      font-size:13px;
      outline:none;
    "
  >
    <option value="newest">Newest first</option>
    <option value="oldest">Oldest first</option>
    <option value="longest">Longest duration</option>
    <option value="shortest">Shortest duration</option>
  </select>
</div>
  <input
    id="mv-history-search"
    type="search"
    placeholder="Search videos by prompt..."
    autocomplete="off"
    style="
      width:100%;
      box-sizing:border-box;
      padding:12px 14px;
      border:1px solid var(--border-color,#444);
      border-radius:10px;
      background:var(--card-bg,#24242c);
      color:var(--text-color,white);
      font-size:13px;
      outline:none;
    "
  >
</div>

      <div id="mv-history-toolbar" style="
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  flex-wrap:wrap;
  margin-bottom:20px;
">
  <div id="mv-history-filters" style="
    display:flex;
    gap:8px;
    flex-wrap:wrap;
    flex:1;
  ">
    ${["all","pending","processing","completed","failed"].map(status => `
      <button
        type="button"
        data-status="${status}"
        data-active="${status === "all" ? "true" : "false"}"
        style="
          padding:9px 13px;
          border:1px solid var(--border-color,#444);
          border-radius:20px;
          background:${status === "all" ? "#c52d38" : "var(--card-bg,#24242c)"};
          color:${status === "all" ? "white" : "var(--text-color,white)"};
          cursor:pointer;
          text-transform:capitalize;
        ">
        ${status === "all" ? "All videos" : status}
      </button>
    `).join("")}
  </div>

  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <button id="mv-history-select" type="button" style="
      padding:9px 13px;
      background:#29232a;
      color:white;
      border:1px solid #555;
      border-radius:9px;
      cursor:pointer;
    ">Select</button>

    <button id="mv-history-delete-selected" type="button" hidden style="
      padding:9px 13px;
      background:#c52d38;
      color:white;
      border:0;
      border-radius:9px;
      cursor:pointer;
    ">Delete</button>

    <button id="mv-history-delete-all" type="button" style="
      padding:9px 13px;
      background:transparent;
      color:#e04450;
      border:1px solid #c75b64;
      border-radius:9px;
      cursor:pointer;
    ">Delete All</button>
  </div>
</div>
      <div id="mv-history-list">
        <p>Loading your history...</p>
      </div>
    </div>
  `;

  chatMessages.style.width = "100%";
  chatMessages.style.maxWidth = "none";
  chatMessages.style.boxSizing = "border-box";
  chatMessages.style.padding = "0";

  document.getElementById("mv-history-back").onclick =
    showVideoGenerator;

  let historyRecords = [];
  let activeFilter = "all";
  let activeSort = "newest";
  let selectionMode = false;
  let selectedVideoIds = new Set();
  let currentHistoryUserId = null;

  const list = document.getElementById("mv-history-list");
  const searchInput =
  document.getElementById("mv-history-search");

if (searchInput) {
  searchInput.addEventListener("input", () => {
    renderMakoraVideoHistory();
  });
}
const sortSelect =
  document.getElementById("mv-history-sort");

if (sortSelect) {
  sortSelect.addEventListener("change", () => {
    activeSort = sortSelect.value;
    renderMakoraVideoHistory();
  });
}
const selectButton =
  document.getElementById("mv-history-select");

const deleteSelectedButton =
  document.getElementById("mv-history-delete-selected");

const deleteAllButton =
  document.getElementById("mv-history-delete-all");

// Enter or exit selection mode
selectButton.onclick = () => {
  selectionMode = !selectionMode;
  selectedVideoIds.clear();

  selectButton.textContent = selectionMode ? "Cancel" : "Select";

  deleteSelectedButton.hidden = true;

  renderMakoraVideoHistory();
};

// Delete selected records
deleteSelectedButton.onclick = async () => {
  const ids = [...selectedVideoIds];

  if (!ids.length) return;

  if (!confirm(`Delete ${ids.length} selected videos?`)) return;

  deleteSelectedButton.disabled = true;
  deleteSelectedButton.textContent = "Deleting...";

  const { error } = await supabaseClient
    .from("video_generation_history")
    .delete()
    .eq("user_id", currentHistoryUserId)
    .in("id", ids);

  if (error) {
    alert("Could not delete selected videos: " + error.message);
    deleteSelectedButton.disabled = false;
    deleteSelectedButton.textContent = "Delete";
    return;
  }

  historyRecords = historyRecords.filter(
    video => !selectedVideoIds.has(video.id)
  );

  selectedVideoIds.clear();
  selectionMode = false;
  selectButton.textContent = "Select";

  renderMakoraVideoHistory();
};

// Delete every history record
deleteAllButton.onclick = async () => {
  if (!historyRecords.length) {
    alert("There are no videos to delete.");
    return;
  }

  if (!confirm("Delete ALL your video history? This cannot be undone.")) {
    return;
  }

  deleteAllButton.disabled = true;
  deleteAllButton.textContent = "Deleting...";

  const { error } = await supabaseClient
    .from("video_generation_history")
    .delete()
    .eq("user_id", currentHistoryUserId);

  if (error) {
    alert("Could not delete history: " + error.message);
    deleteAllButton.disabled = false;
    deleteAllButton.textContent = "Delete All";
    return;
  }

  historyRecords = [];
  selectedVideoIds.clear();
  selectionMode = false;

  selectButton.textContent = "Select";
  deleteSelectedButton.hidden = true;
  deleteAllButton.disabled = false;
  deleteAllButton.textContent = "Delete All";

  renderMakoraVideoHistory();
};
  const isLightTheme =
    document.body.classList.contains("light-theme");

  const cardBackground = isLightTheme ? "#ffffff" : "#19191f";
  const cardBorder = isLightTheme ? "#dddddd" : "#363640";
  const mutedColor = isLightTheme ? "#666666" : "#aaaaaa";
  const emptyBackground = isLightTheme ? "#f7f7f7" : "#19191f";
  const thumbnailBackground = isLightTheme ? "#eeeeee" : "#29232b";

  try {
    const {
      data: { session },
      error: sessionError
    } = await supabaseClient.auth.getSession();

    if (sessionError || !session) {
      list.textContent =
        "Please log in to view your video history.";
      return;
    }
    currentHistoryUserId = session.user.id;

    const { data, error } = await supabaseClient
      .from("video_generation_history")
      .select(`
        id,
        prompt,
        input_type,
        style,
        aspect_ratio,
        duration_seconds,
        status,
        video_url,
        thumbnail_url,
        error_message,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    historyRecords = data || [];

    renderMakoraVideoHistory();

  } catch (error) {
    console.error("History loading error:", error);
    list.textContent =
      "Could not load video history. Please try again.";
  }

  function renderMakoraVideoHistory() {
    list.innerHTML = "";

    const searchText =
  document.getElementById("mv-history-search")?.value
    .trim()
    .toLowerCase() || "";


let filtered = historyRecords.filter(video => {
  const matchesStatus =
    activeFilter === "all" ||
    video.status === activeFilter;

  const matchesSearch =
    (video.prompt || "Reference-image video")
      .toLowerCase()
      .includes(searchText);

  return matchesStatus && matchesSearch;
});

filtered.sort((a, b) => {
  if (activeSort === "newest") {
    return new Date(b.created_at) - new Date(a.created_at);
  }

  if (activeSort === "oldest") {
    return new Date(a.created_at) - new Date(b.created_at);
  }

  if (activeSort === "longest") {
    return b.duration_seconds - a.duration_seconds;
  }

  if (activeSort === "shortest") {
    return a.duration_seconds - b.duration_seconds;
  }

  return 0;
});
    if (filtered.length === 0) {
      const empty = document.createElement("div");

      empty.style.cssText = `
        padding:45px 15px;
        text-align:center;
        background:${emptyBackground};
        border:1px dashed ${cardBorder};
        border-radius:14px;
      `;

      const title = document.createElement("h3");
      title.textContent = "No videos found";
      title.style.color = isLightTheme ? "#202027" : "#ffffff";
        

      

      const message = document.createElement("p");
      message.textContent =
        activeFilter === "all"
          ? "Your generated videos will appear here."
          : "There are no videos with this status.";

      message.style.color = mutedColor;

      empty.append(title, message);
      list.appendChild(empty);
      applyMakoraVideoHistoryTheme();
      return;
    }

    filtered.forEach(video => {
      const card = document.createElement("div");
      if (selectionMode) {
  const checkbox = document.createElement("input");

  checkbox.type = "checkbox";
  checkbox.checked = selectedVideoIds.has(video.id);

  checkbox.style.cssText = `
    width:20px;
    height:20px;
    margin:5px;
    accent-color:#c52d38;
    cursor:pointer;
    flex-shrink:0;
  `;

  checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
      selectedVideoIds.add(video.id);
    } else {
      selectedVideoIds.delete(video.id);
    }

    const count = selectedVideoIds.size;

    deleteSelectedButton.hidden = count === 0;
    deleteSelectedButton.textContent =
      count > 0 ? `Delete (${count})` : "Delete";
  });

  card.appendChild(checkbox);
}

      card.style.cssText = `
        display:flex;
        gap:15px;
        align-items:flex-start;
        flex-wrap:wrap;
        margin-bottom:13px;
        padding:15px;
        background:${cardBackground};
        border:1px solid ${cardBorder};
        border-radius:13px;
        color:${isLightTheme ? "#202027" : "#ffffff"};
      `;

      const thumbnail = document.createElement("div");

      thumbnail.style.cssText = `
        width:130px;
        min-height:85px;
        background:${thumbnailBackground};
        border-radius:9px;
        overflow:hidden;
        display:grid;
        place-items:center;
        color:${mutedColor};
        font-size:25px;
      `;

      if (video.thumbnail_url) {
        const image = document.createElement("img");
        image.src = video.thumbnail_url;
        image.alt = "Video thumbnail";
        image.style.cssText =
          "width:100%;height:100%;object-fit:cover;";
        thumbnail.appendChild(image);
      } else {
        thumbnail.textContent =
          video.input_type === "image" ? "▧" : "▶";
      }

      const details = document.createElement("div");

      details.style.cssText =
        "flex:1;min-width:180px;";

      const title = document.createElement("h3");

      title.textContent =
        video.prompt ||
        (video.input_type === "image"
          ? "Reference-image video"
          : "Untitled video");

      title.style.cssText = `
        margin:0 0 9px;
        font-size:14px;
        color:var(--text-color);
        overflow-wrap:anywhere;
      `;

      const status = document.createElement("span");

      status.textContent = video.status || "unknown";

      const statusColors = {
        pending: ["#fff0d5", "#9a6500"],
        processing: ["#e4efff", "#2563a8"],
        completed: ["#dcfce7", "#16733b"],
        failed: ["#fee2e2", "#b42318"]
      };

      const statusColor =
        statusColors[video.status] || ["#eeeeee", "#555555"];

      status.style.cssText = `
        display:inline-block;
        padding:5px 9px;
        margin-bottom:9px;
        background:${statusColor[0]};
        color:${statusColor[1]};
        border-radius:20px;
        font-size:10px;
        text-transform:capitalize;
      `;

      const metadata = document.createElement("p");

      metadata.style.cssText = `
        margin:0;
        color:${mutedColor};
        font-size:11px;
        line-height:1.9;
        overflow-wrap:anywhere;
      `;

      const date = new Date(video.created_at);

      const mode =
        video.input_type === "image"
          ? "Reference image"
          : "Text prompt";

      const style =
        video.style || "Reference image";

      metadata.textContent =
        `${mode} · ${style} · ${video.aspect_ratio} · ` +
        `${video.duration_seconds}s · ` +
        date.toLocaleString();

      details.append(title, status, metadata);

      if (video.error_message) {
        const errorText = document.createElement("p");

        errorText.textContent = video.error_message;

        errorText.style.cssText = `
          color:#d93636;
          font-size:11px;
          overflow-wrap:anywhere;
        `;

        details.appendChild(errorText);
      }

      if (video.status === "completed" && video.video_url) {
  let safeVideoUrl;

  try {
    safeVideoUrl = new URL(video.video_url);

    if (!["https:", "http:"].includes(safeVideoUrl.protocol)) {
      throw new Error("Invalid video URL");
    }
  } catch (error) {
    console.error("Invalid Makora video URL:", error);
  }

  if (safeVideoUrl) {
    // Video preview player
    const player = document.createElement("video");

    player.src = safeVideoUrl.href;
    player.controls = true;
    player.playsInline = true;
    player.preload = "metadata";

    player.style.cssText = `
      display:block;
      width:100%;
      max-width:420px;
      max-height:240px;
      margin-top:12px;
      background:#000000;
      border-radius:10px;
    `;

    // Download button
    const downloadLink = document.createElement("a");

    downloadLink.href = safeVideoUrl.href;
    downloadLink.download = "makora-video.mp4";
    downloadLink.textContent = "↓ Download video";

    downloadLink.style.cssText = `
      display:inline-block;
      margin-top:12px;
      margin-right:15px;
      color:#e04450;
      font-size:12px;
      font-weight:600;
      text-decoration:none;
    `;

    // Open video separately
    const openLink = document.createElement("a");

    openLink.href = safeVideoUrl.href;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.textContent = "Open video";

    openLink.style.cssText = `
      display:inline-block;
      margin-top:12px;
      color:#e04450;
      font-size:12px;
      text-decoration:none;
    `;

    details.append(player, downloadLink, openLink);
  }
}

      

      const deleteButton = document.createElement("button");

      deleteButton.textContent = "Delete";

      deleteButton.style.cssText = `
        padding:8px 12px;
        background:transparent;
        color:#e04450;
        border:1px solid #cc7777;
        border-radius:8px;
        cursor:pointer;
      `;

      deleteButton.onclick = async () => {
        if (!confirm("Delete this history record?")) return;

        deleteButton.disabled = true;
        deleteButton.textContent = "Deleting...";

        const { error } = await supabaseClient
          .from("video_generation_history")
          .delete()
          .eq("id", video.id);

        if (error) {
          alert("Could not delete: " + error.message);
          deleteButton.disabled = false;
          deleteButton.textContent = "Delete";
          return;
        }

        historyRecords = historyRecords.filter(
          item => item.id !== video.id
        );

        renderMakoraVideoHistory();
      };

      card.append(thumbnail, details, deleteButton);
      list.appendChild(card);
      applyMakoraVideoHistoryTheme();
      
    });
  }

  document
    .getElementById("mv-history-filters")
    .addEventListener("click", event => {
      const button = event.target.closest("[data-status]");
      if (!button) return;

      activeFilter = button.dataset.status;

      document
        .querySelectorAll("#mv-history-filters button")
        .forEach(item => {
  item.dataset.active = item === button ? "true" : "false";
});
      renderMakoraVideoHistory();
    });
}

if (!window.makoraHistoryThemeObserver) {
  window.makoraHistoryThemeObserver = new MutationObserver(() => {
    applyMakoraVideoHistoryTheme();
  });

  window.makoraHistoryThemeObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"]
  });
}
function updateMakoraVideoCredits() {
  const minutes = Number(
    document.getElementById("mv-minutes")?.value || 0
  );

  const seconds = Number(
    document.getElementById("mv-seconds")?.value || 0
  );

  const totalSeconds = minutes * 60 + seconds;

  const credits = Math.ceil(totalSeconds * 169 / 60);

  const display = document.getElementById("mvRequiredCredits");

  if (display) {
    display.textContent = credits;
  }

  window.makoraVideoDurationSeconds = totalSeconds;
  window.makoraVideoRequiredCredits = credits;
}

async function prepareMakoraVideoGeneration() {
  const prompt = document.getElementById("videoPrompt");
  const notice = document.getElementById("mvGenerationNotice");
  const referenceInput = document.getElementById("mvReferenceImage");

  if (!prompt || !notice) return;

  const referenceImage = referenceInput?.files?.[0];
  const selectedStyle = document.querySelector(
    'input[name="mvStyle"]:checked'
  );

  const aspect =
    document.getElementById("mvAspect")?.value || "16:9";

  const minutes = Number(
  document.getElementById("mv-minutes")?.value || 0
);

const seconds = Number(
  document.getElementById("mv-seconds")?.value || 0
);

const duration = minutes * 60 + seconds;

  const isImageMode = Boolean(referenceImage);
  const videoPrompt = prompt.value.trim();

  // Preserve image-mode validation
  if (!isImageMode && !selectedStyle) {
    notice.textContent =
      "Please select a visual style or upload a reference image.";
    notice.style.display = "block";
    return;
  }

  // Preserve text-mode validation
  if (!isImageMode && !videoPrompt) {
    notice.textContent =
      "Please describe the video you want to create.";
    notice.style.display = "block";
    return;
  }

  notice.textContent = "Saving generation history...";
  notice.style.display = "block";

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData?.session?.user;

    if (!user) {
      notice.textContent =
        "Please log in before saving generation history.";
      return;
    }

    const historyRecord = {
      user_id: user.id,
      prompt: isImageMode ? "" : videoPrompt,
      input_type: isImageMode ? "image" : "text",
      style: isImageMode ? null : selectedStyle.value,
      aspect_ratio: aspect,
      duration_seconds: duration,
      status: "pending"
    };

    const { error: insertError } = await supabaseClient
      .from("video_generation_history")
      .insert(historyRecord);

    if (insertError) throw insertError;

    notice.textContent =
      "Settings saved to Generation History. Video generation is not connected yet, so no video has been created.";
      
  } catch (error) {
    console.error("Makora history save error:", error);

    notice.textContent =
      "Could not save generation history. Please try again.";
  }
}

async function enhanceMakoraVideoPrompt() {
  const prompt = document.getElementById("videoPrompt");
  const status = document.getElementById("mvEnhancedStatus");
  const button = document.querySelector(".mv-enhance-button");

  if (!prompt || !status || !button) return;

  const originalPrompt = prompt.value.trim();

  if (!originalPrompt) {
    status.textContent = "Enter your video idea first.";
    return;
  }

  status.textContent =
    "AI prompt enhancement will be available after connecting the secure AI endpoint.";

  status.style.color = "var(--mv-muted)";
}
function clearMakoraReferenceImage() {

  const input =
    document.getElementById("mvReferenceImage");

  const preview =
    document.getElementById("mvReferenceImagePreview");

  const previewBox =
    document.getElementById("mvReferencePreview");

  if (preview?.dataset.objectUrl) {
    URL.revokeObjectURL(preview.dataset.objectUrl);
    delete preview.dataset.objectUrl;
  }

  if (preview) {
    preview.src = "";
  }

  if (input) {
    input.value = "";
  }

  if (previewBox) {
    previewBox.style.display = "none";
  }
}

function removeMakoraReferenceImage() {

  clearMakoraReferenceImage();

  // Return to the default style mode.
  const defaultStyle = document.querySelector(
    'input[name="mvStyle"][value="cinematic"]'
  );

  if (defaultStyle) {
    defaultStyle.checked = true;
  }
}

function selectMakoraVideoFormat(format) {
  const aspectInput = document.getElementById("mvAspect");

  if (!aspectInput) return;

  aspectInput.value = format;

  document.querySelectorAll(".mv-format-option").forEach(card => {
    card.classList.toggle(
      "active",
      card.dataset.format === format
    );
  });
}
function showMakoraPlatformDemo() {
  const root = document.getElementById("chatMessages");
  if (!root) return;

  const inputArea = document.querySelector(".chat-input-area");
  if (inputArea) inputArea.style.display = "none";
  if (typeof showChatInput === "function") showChatInput(false);

  window.mkUIState = {
    page: "dashboard",
    selectedAccount: null,
    chartTab: "Video 1",
    paused: false,
    period: "7 days",
    accounts: [
      {
        id: "youtube",
        name: "YouTube",
        handle: "@yourchannel",
        logo: "▶",
        color: "#ff3434",
        views: "24.7K",
        followers: "28",
        published: "8",
        credits: "400",
        videos: [
          { name: "Video 1", views: "12.4K", followers: "28", progress: 100 },
          { name: "Video 2", views: "8.2K", followers: "16", progress: 100 },
          { name: "Video 3", views: "4.1K", followers: "9", progress: 100 }
        ]
      },
      {
        id: "instagram",
        name: "Instagram",
        handle: "@yourbrand",
        logo: "◎",
        color: "#d64a9b",
        views: "18.2K",
        followers: "16",
        published: "5",
        credits: "220",
        videos: [
          { name: "Reel 1", views: "9.2K", followers: "12", progress: 100 },
          { name: "Reel 2", views: "6.1K", followers: "8", progress: 100 },
          { name: "Reel 3", views: "2.9K", followers: "4", progress: 100 }
        ]
      },
      {
        id: "facebook",
        name: "Facebook",
        handle: "Your Brand Page",
        logo: "f",
        color: "#3478e5",
        views: "8.6K",
        followers: "8",
        published: "3",
        credits: "120",
        videos: [
          { name: "Post 1", views: "4.5K", followers: "5", progress: 100 },
          { name: "Post 2", views: "2.8K", followers: "2", progress: 100 },
          { name: "Post 3", views: "1.3K", followers: "1", progress: 100 }
        ]
      },
      {
        id: "x",
        name: "X",
        handle: "@yourbrand",
        logo: "𝕏",
        color: "#aeb4c0",
        views: "3.2K",
        followers: "4",
        published: "2",
        credits: "60",
        videos: [
          { name: "Post 1", views: "1.8K", followers: "3", progress: 100 },
          { name: "Post 2", views: "1.4K", followers: "1", progress: 100 }
        ]
      }
    ]
  };

  if (!document.getElementById("mkui-styles")) {
    const style = document.createElement("style");
    style.id = "mkui-styles";
    style.textContent = `
      .mkui {
        --bg:#0b0c10;
        --panel:#12151b;
        --panel2:#181c24;
        --line:#292e38;
        --text:#f4f5f7;
        --muted:#9299a7;
        --red:#e43c48;
        --green:#43c98b;
        background:var(--bg);
        color:var(--text);
        border:1px solid var(--line);
        border-radius:16px;
        padding:18px;
        margin:10px auto;
        max-width:1500px;
        min-height:780px;
        font-family:inherit;
        box-sizing:border-box;
      }

      .mkui * {box-sizing:border-box}
      .mkui button,.mkui select {font:inherit}
      .mkui button {cursor:pointer}

      .mkui-layout {
        display:grid;
        grid-template-columns:175px minmax(0,1fr) 245px;
        gap:20px;
      }

      .mkui-sidebar {
        border-right:1px solid var(--line);
        padding-right:15px;
        min-height:720px;
      }

      .mkui-brand {
        display:flex;
        align-items:center;
        gap:10px;
        margin-bottom:30px;
      }

      .mkui-logo {
        width:37px;
        height:37px;
        border-radius:11px;
        background:linear-gradient(145deg,#f14c57,#9e1522);
        display:grid;
        place-items:center;
        font-weight:900;
        font-size:18px;
      }

      .mkui-brand-name {
        font-weight:900;
        font-size:17px;
        letter-spacing:1px;
      }

      .mkui-nav-label {
        font-size:9px;
        color:#727987;
        letter-spacing:1.5px;
        font-weight:800;
        margin:18px 8px 8px;
      }

      .mkui-nav button {
        display:flex;
        align-items:center;
        gap:10px;
        width:100%;
        background:transparent;
        color:#aeb4c0;
        border:0;
        padding:11px 10px;
        border-radius:9px;
        text-align:left;
        font-size:12px;
        margin:3px 0;
      }

      .mkui-nav button:hover,
      .mkui-nav button.active {
        background:#e43c4819;
        color:white;
      }

      .mkui-nav button.active {
        box-shadow:inset 3px 0 var(--red);
      }

      .mkui-nav-icon {
        width:19px;
        text-align:center;
        font-size:15px;
      }

      .mkui-main {min-width:0}

      .mkui-header {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        flex-wrap:wrap;
        margin-bottom:23px;
      }

      .mkui-heading {
        font-size:22px;
        font-weight:850;
        letter-spacing:-.6px;
        margin:0 0 5px;
      }

      .mkui-subtitle {
        font-size:11px;
        color:var(--muted);
        line-height:1.5;
      }

      .mkui-profile {
        display:flex;
        align-items:center;
        gap:9px;
        background:var(--panel);
        border:1px solid var(--line);
        border-radius:11px;
        padding:8px 11px;
      }

      .mkui-avatar {
        width:30px;
        height:30px;
        border-radius:50%;
        display:grid;
        place-items:center;
        background:#382027;
        color:#ff7b84;
        font-weight:800;
      }

      .mkui-profile-name {font-size:11px;font-weight:800}
      .mkui-profile-type {font-size:9px;color:var(--muted);margin-top:3px}

      .mkui-stats {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:10px;
        margin-bottom:20px;
      }

      .mkui-card {
        background:var(--panel);
        border:1px solid var(--line);
        border-radius:13px;
        padding:14px;
        min-width:0;
      }

      .mkui-stat-label {
        color:var(--muted);
        font-size:9px;
        font-weight:800;
        letter-spacing:.7px;
      }

      .mkui-stat-number {
        font-size:25px;
        font-weight:850;
        margin:9px 0 4px;
        letter-spacing:-.8px;
      }

      .mkui-stat-note {
        color:var(--muted);
        font-size:9px;
      }

      .mkui-section-title {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        margin:22px 0 11px;
      }

      .mkui-section-title h3 {
        font-size:13px;
        font-weight:800;
        margin:0;
      }

      .mkui-section-title span {
        font-size:9px;
        color:var(--muted);
      }

      .mkui-account-list {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:10px;
      }

      .mkui-account {
        background:linear-gradient(145deg,#171b23,#11141a);
        border:1px solid var(--line);
        border-radius:12px;
        padding:13px;
        cursor:pointer;
        transition:.18s;
      }

      .mkui-account:hover {
        border-color:#a93842;
        transform:translateY(-2px);
      }

      .mkui-account-top {
        display:flex;
        align-items:center;
        gap:9px;
      }

      .mkui-platform-logo {
        width:35px;
        height:35px;
        border-radius:10px;
        display:grid;
        place-items:center;
        font-size:17px;
        font-weight:900;
        flex-shrink:0;
      }

      .mkui-account-name {
        font-size:11px;
        font-weight:800;
      }

      .mkui-account-handle {
        color:var(--muted);
        font-size:9px;
        margin-top:3px;
      }

      .mkui-account-view {
        margin-left:auto;
        background:#202630;
        border:1px solid #343b48;
        color:#e9ebef;
        padding:6px 9px;
        border-radius:7px;
        font-size:9px;
      }

      .mkui-account-bottom {
        display:flex;
        justify-content:space-between;
        gap:7px;
        border-top:1px solid var(--line);
        padding-top:11px;
        margin-top:12px;
      }

      .mkui-mini-stat b {
        display:block;
        font-size:13px;
      }

      .mkui-mini-stat small {
        display:block;
        font-size:8px;
        color:var(--muted);
        margin-top:3px;
      }

      .mkui-work-card {
        background:linear-gradient(145deg,#191a22,#13151b);
        border:1px solid #493039;
        border-radius:13px;
        padding:14px;
      }

      .mkui-work-top {
        display:flex;
        justify-content:space-between;
        gap:10px;
        align-items:center;
      }

      .mkui-status {
        color:#65dba4;
        background:#15382a;
        border-radius:20px;
        padding:5px 8px;
        font-size:8px;
        font-weight:800;
      }

      .mkui-progress {
        height:6px;
        background:#30343e;
        border-radius:10px;
        overflow:hidden;
        margin:13px 0 7px;
      }

      .mkui-progress i {
        display:block;
        height:100%;
        background:linear-gradient(90deg,#a91d2b,#f04b56);
        border-radius:10px;
      }

      .mkui-btn {
        border:1px solid var(--line);
        background:var(--panel2);
        color:white;
        border-radius:8px;
        padding:8px 11px;
        font-size:10px;
        font-weight:750;
      }

      .mkui-btn.red {
        background:var(--red);
        border-color:var(--red);
      }

      .mkui-btn.outline {
        background:transparent;
      }

      .mkui-schedule {
        display:flex;
        align-items:center;
        gap:10px;
        padding:11px 0;
        border-bottom:1px solid var(--line);
      }

      .mkui-schedule:last-child {border-bottom:0}

      .mkui-schedule-logo {
        width:30px;
        height:30px;
        display:grid;
        place-items:center;
        border-radius:8px;
        background:#272c36;
        font-size:13px;
        flex-shrink:0;
      }

      .mkui-schedule-title {
        font-size:10px;
        font-weight:800;
      }

      .mkui-schedule-meta {
        font-size:9px;
        color:var(--muted);
        margin-top:4px;
      }

      .mkui-schedule-time {
        margin-left:auto;
        color:var(--muted);
        font-size:9px;
        white-space:nowrap;
      }

      .mkui-right {
        border-left:1px solid var(--line);
        padding-left:15px;
      }

      .mkui-right h3 {
        font-size:13px;
        margin:3px 0 5px;
      }

      .mkui-setting {
        display:flex;
        align-items:flex-start;
        justify-content:space-between;
        gap:10px;
        padding:13px 0;
        border-bottom:1px solid var(--line);
      }

      .mkui-setting-name {
        font-size:10px;
        font-weight:800;
      }

      .mkui-setting-desc {
        font-size:9px;
        color:var(--muted);
        margin-top:4px;
        line-height:1.4;
      }

      .mkui-switch {
        appearance:none;
        width:32px;
        height:18px;
        border-radius:20px;
        background:#414753;
        position:relative;
        flex-shrink:0;
        cursor:pointer;
      }

      .mkui-switch:checked {background:var(--red)}

      .mkui-switch:before {
        content:'';
        position:absolute;
        width:12px;
        height:12px;
        top:3px;
        left:3px;
        border-radius:50%;
        background:white;
        transition:.2s;
      }

      .mkui-switch:checked:before {left:17px}

      .mkui-pause-all {
        width:100%;
        margin-top:18px;
        padding:11px;
        background:#3a1920;
        color:#ff858d;
        border:1px solid #71303a;
        border-radius:9px;
        font-size:10px;
        font-weight:850;
      }

      .mkui-back {
        background:transparent;
        color:#ff7b84;
        border:0;
        font-size:10px;
        font-weight:800;
        padding:0;
        margin-bottom:15px;
      }

      .mkui-channel-hero {
        display:flex;
        align-items:center;
        gap:14px;
        padding:16px;
        background:linear-gradient(120deg,#24171c,#151820);
        border:1px solid #493039;
        border-radius:13px;
        margin-bottom:15px;
      }

      .mkui-channel-logo {
        width:65px;
        height:65px;
        border-radius:50%;
        display:grid;
        place-items:center;
        font-size:28px;
        font-weight:900;
        flex-shrink:0;
      }

      .mkui-channel-name {
        font-size:17px;
        font-weight:850;
        margin-bottom:4px;
      }

      .mkui-channel-handle {
        color:var(--muted);
        font-size:10px;
      }

      .mkui-channel-actions {
        margin-left:auto;
        display:flex;
        flex-direction:column;
        gap:7px;
      }

      .mkui-video-list {
        display:flex;
        flex-wrap:wrap;
        gap:7px;
        margin-bottom:13px;
      }

      .mkui-video-tab {
        background:#171b22;
        border:1px solid var(--line);
        color:var(--muted);
        border-radius:8px;
        padding:8px 13px;
        font-size:10px;
      }

      .mkui-video-tab.active {
        color:white;
        border-color:var(--red);
        background:#3b1c23;
      }

      .mkui-chart {
        height:165px;
        display:flex;
        align-items:flex-end;
        gap:8px;
        padding:15px 5px 0;
        border-bottom:1px solid var(--line);
      }

      .mkui-chart span {
        flex:1;
        min-width:5px;
        border-radius:5px 5px 0 0;
        background:linear-gradient(180deg,#f35b65,#8f202d);
      }

      .mkui-chart-labels {
        display:flex;
        justify-content:space-between;
        color:var(--muted);
        font-size:8px;
        padding-top:7px;
      }

      .mkui-account-metrics {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:10px;
        margin:15px 0;
      }

      .mkui-detail-tabs {
        display:flex;
        gap:6px;
        flex-wrap:wrap;
        border-bottom:1px solid var(--line);
        margin:17px 0;
      }

      .mkui-detail-tabs button {
        background:transparent;
        color:var(--muted);
        border:0;
        padding:10px 12px;
        font-size:10px;
        border-bottom:2px solid transparent;
      }

      .mkui-detail-tabs button.active {
        color:white;
        border-color:var(--red);
      }

      .mkui-activity {
        display:flex;
        align-items:flex-start;
        gap:10px;
        padding:12px 0;
        border-bottom:1px solid var(--line);
      }

      .mkui-activity:last-child {border-bottom:0}

      .mkui-activity-icon {
        width:27px;
        height:27px;
        display:grid;
        place-items:center;
        background:#242a34;
        border-radius:8px;
        color:#70d9a5;
      }

      .mkui-empty {
        border:1px dashed #424956;
        border-radius:10px;
        padding:25px;
        text-align:center;
        color:var(--muted);
        font-size:11px;
      }

      .mkui-toast {
        position:fixed;
        bottom:20px;
        right:20px;
        max-width:320px;
        z-index:99999;
        padding:13px 16px;
        background:#242a34;
        color:white;
        border:1px solid #454d5b;
        border-radius:10px;
        font-size:11px;
        box-shadow:0 8px 30px #0008;
      }

      @media(max-width:1050px) {
        .mkui-layout {
          grid-template-columns:155px minmax(0,1fr);
        }
        .mkui-right {
          grid-column:2;
          border-left:0;
          border-top:1px solid var(--line);
          padding:16px 0 0;
        }
      }

      @media(max-width:650px) {
        .mkui {padding:12px}
        .mkui-layout {grid-template-columns:1fr;gap:15px}
        .mkui-sidebar {
          min-height:0;
          border-right:0;
          border-bottom:1px solid var(--line);
          padding:0 0 10px;
        }
        .mkui-brand {margin-bottom:12px}
        .mkui-nav {
          display:flex;
          overflow-x:auto;
          gap:4px;
        }
        .mkui-nav-label {display:none}
        .mkui-nav button {
          width:auto;
          white-space:nowrap;
          padding:9px 11px;
        }
        .mkui-nav-icon {display:none}
        .mkui-right {
          grid-column:auto;
          border-top:1px solid var(--line);
        }
        .mkui-stats {grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
        .mkui-stat-number {font-size:19px}
        .mkui-stat-label {font-size:8px}
        .mkui-account-list {grid-template-columns:1fr}
        .mkui-account-metrics {gap:6px}
        .mkui-channel-hero {flex-wrap:wrap}
        .mkui-channel-actions {
          flex-direction:row;
          width:100%;
          margin:0;
        }
      }
      
/* ==========================================
   MAKORA — COMPLETE RESPONSIVE WORKSPACE
========================================== */

.mkui,
.mkui * {
  box-sizing: border-box;
}

.mkui {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  padding: 14px;
  overflow: hidden;
}

.mkui-layout {
  display: grid;
  grid-template-columns:
    minmax(0, 190px)
    minmax(0, 1fr)
    minmax(0, 270px);
  gap: 20px;
  width: 100%;
  align-items: start;
}

.mkui-sidebar,
.mkui-main,
.mkui-right {
  min-width: 0;
  width: 100%;
}

.mkui-main > *,
.mkui-right > * {
  max-width: 100%;
  min-width: 0;
}

.mkui-main {
  overflow-wrap: anywhere;
}

.mkui-card,
.mkui-account,
.mkui-work-card {
  min-width: 0;
  max-width: 100%;
}

.mkui-account-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.mkui-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.mkui-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.mkui-chart {
  width: 100%;
  min-width: 0;
}

.mkui-right {
  overflow-wrap: anywhere;
}

.mkui-nav button {
  max-width: 100%;
}

.mkui button,
.mkui input,
.mkui select,
.mkui textarea {
  max-width: 100%;
}

.mkui img,
.mkui video {
  max-width: 100%;
}


/* MOBILE PHONES */
@media (max-width: 650px) {

  .mkui {
    padding: 10px;
  }

  .mkui-layout {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }

  .mkui-sidebar {
    position: relative;
    width: 100%;
    min-height: auto;
    padding: 0 0 12px;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }

  .mkui-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  .mkui-nav {
    display: flex;
    width: 100%;
    overflow-x: auto;
    flex-wrap: nowrap;
    gap: 6px;
    padding-bottom: 5px;
    scrollbar-width: thin;
    -webkit-overflow-scrolling: touch;
  }

  .mkui-nav button {
    flex: 0 0 auto;
    white-space: nowrap;
    width: auto;
    min-height: 40px;
    padding: 9px 12px;
  }

  .mkui-nav-label,
  .mkui-nav-icon {
    display: inline;
  }

  .mkui-sidebar > div:last-child {
    margin-top: 8px !important;
  }

  .mkui-main {
    width: 100%;
  }

  .mkui-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .mkui-stats {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .mkui-account-list {
    grid-template-columns: 1fr;
  }

  .mkui-account-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .mkui-right {
    width: 100%;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }

  .mkui-chart {
    height: 130px;
  }

  .mkui-toast {
    left: 12px;
    right: 12px;
    bottom: 12px;
    max-width: none;
  }
}


/* TABLETS */
@media (min-width: 651px) and (max-width: 1050px) {

  .mkui {
    padding: 18px;
  }

  .mkui-layout {
    grid-template-columns:
      minmax(135px, 180px)
      minmax(0, 1fr);
    gap: 20px;
  }

  .mkui-sidebar {
    grid-column: 1;
    grid-row: 1 / span 2;
    position: sticky;
    top: 12px;
  }

  .mkui-main {
    grid-column: 2;
    grid-row: 1;
  }

  .mkui-right {
    grid-column: 2;
    grid-row: 2;
    padding-top: 18px;
    border-top: 1px solid var(--line);
  }

  .mkui-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mkui-account-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mkui-nav button {
    width: 100%;
  }
}


/* LAPTOPS */
@media (min-width: 1051px) and (max-width: 1439px) {

  .mkui {
    max-width: 1500px;
    padding: 22px;
  }

  .mkui-layout {
    grid-template-columns:
      175px
      minmax(0, 1fr)
      260px;
    gap: 18px;
  }

  .mkui-sidebar {
    position: sticky;
    top: 15px;
  }

  .mkui-account-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mkui-stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .mkui-nav button {
    width: 100%;
  }
}


/* LARGE DESKTOPS AND MONITORS */
@media (min-width: 1440px) {

  .mkui {
    max-width: 1900px;
    padding: 30px;
  }

  .mkui-layout {
    grid-template-columns:
      230px
      minmax(0, 1fr)
      340px;
    gap: 26px;
  }

  .mkui-sidebar {
    position: sticky;
    top: 20px;
  }

  .mkui-brand-name {
    font-size: 17px;
  }

  .mkui-nav button {
    width: 100%;
    min-height: 46px;
    font-size: 13px;
  }

  .mkui-heading {
    font-size: 25px;
  }

  .mkui-account-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }

  .mkui-stats {
    gap: 18px;
  }

  .mkui-card {
    padding: 20px;
  }

  .mkui-chart {
    height: 210px;
  }
}


/* EXTRA-WIDE MONITORS */
@media (min-width: 1900px) {

  .mkui {
    max-width: 2100px;
  }

  .mkui-layout {
    grid-template-columns:
      250px
      minmax(0, 1fr)
      380px;
    gap: 32px;
  }
}


/* ACCESSIBILITY AND OVERFLOW */
.mkui button {
  overflow-wrap: anywhere;
}

.mkui input,
.mkui select,
.mkui textarea {
  min-width: 0;
}

.mkui-account,
.mkui-card,
.mkui-work-card {
  overflow-wrap: anywhere;
}

    `;
    document.head.appendChild(style);
  }

  mkUIRender();
}

function mkUIToast(message) {
  const old = document.querySelector(".mkui-toast");
  if (old) old.remove();

  const toast = document.createElement("div");
  toast.className = "mkui-toast";
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 3000);
}

function mkUIRender() {
  const root = document.getElementById("chatMessages");
  const s = window.mkUIState;
  if (!root || !s) return;

  root.innerHTML = `
    <div class="mkui">
      <div class="mkui-layout">

        <aside class="mkui-sidebar">
          <div class="mkui-brand">
            <div class="mkui-logo">M</div>
            <div class="mkui-brand-name">MAKORA</div>
          </div>

          <div class="mkui-nav">
            ${[
              ["dashboard","▦","Overview"],
              ["script","✎","Script"],
              ["editor","▧","Editor"],
              ["video","▶","Video"],
              ["audio","♫","Audio"],
              ["chat","◉","Chat"],
              ["history","◷","Chat history"],
              ["settings","⚙","Settings"]
            ].map(item => `
              <button class="${s.page === item[0] ? "active" : ""}"
                onclick="mkUINavigate('${item[0]}')">
                <span class="mkui-nav-icon">${item[1]}</span>
                ${item[2]}
              </button>
            `).join("")}
          </div>

          <div style="margin-top:35px">
            <button class="mkui-nav button"
              style="background:transparent;color:#9299a7;border:0;font-size:11px"
              onclick="mkUIToast('Log out action is not connected to this preview.')">
              ↪ Log out
            </button>
          </div>
        </aside>

        <main class="mkui-main">
          ${s.page === "account" ? mkUIAccountPage() : mkUIDashboard()}
        </main>

        <aside class="mkui-right">
          ${mkUIAutomationPanel()}
        </aside>

      </div>
    </div>
  `;
}

function mkUINavigate(page) {
  const s = window.mkUIState;

  if (["script","editor","video","audio","chat","history","settings"].includes(page)) {
    if (page === "editor" && typeof showEditor === "function") {
      showEditor();
      return;
    }

    if (page === "audio" && typeof showAudioGenerator === "function") {
      showAudioGenerator();
      return;
    }

    if (page === "chat") {
      if (typeof showChatInput === "function") showChatInput(true);
      if (typeof newChat === "function") newChat();
      return;
    }

    if (page === "history" && typeof showChatHistory === "function") {
      showChatHistory();
      return;
    }

    mkUIToast("This tool can be opened from your existing Makora navigation.");
    return;
  }

  s.page = page;
  s.selectedAccount = null;
  mkUIRender();
}

function mkUIDashboard() {
  const s = window.mkUIState;
  const accounts = s.accounts;

  return `
    <div class="mkui-header">
      <div>
        <h2 class="mkui-heading">Social Media Overview</h2>
        <div class="mkui-subtitle">
          Manage your social media presence from one place.
        </div>
      </div>

      <div class="mkui-profile">
        <div class="mkui-avatar">M</div>
        <div>
          <div class="mkui-profile-name">My Workspace</div>
          <div class="mkui-profile-type">Creator account</div>
        </div>
      </div>
    </div>

    <div class="mkui-stats">
      <div class="mkui-card">
        <div class="mkui-stat-label">TOTAL VIEWS</div>
        <div class="mkui-stat-number">24.7K</div>
        <div class="mkui-stat-note">Combined account views</div>
      </div>

      <div class="mkui-card">
        <div class="mkui-stat-label">CONTENT PUBLISHED</div>
        <div class="mkui-stat-number">18</div>
        <div class="mkui-stat-note">Across connected accounts</div>
      </div>

      <div class="mkui-card">
        <div class="mkui-stat-label">NEW FOLLOWERS</div>
        <div class="mkui-stat-number">28</div>
        <div class="mkui-stat-note">Combined new followers</div>
      </div>
    </div>

    <div class="mkui-section-title">
      <h3>Connected accounts</h3>
      <span>${accounts.length} ACCOUNTS</span>
    </div>

    <div class="mkui-account-list">
      ${accounts.map(a => `
        <div class="mkui-account" onclick="mkUIOpenAccount('${a.id}')">
          <div class="mkui-account-top">
            <div class="mkui-platform-logo"
              style="background:${a.color}20;color:${a.color}">
              ${a.logo}
            </div>

            <div style="min-width:0">
              <div class="mkui-account-name">${a.name}</div>
              <div class="mkui-account-handle">${a.handle}</div>
            </div>

            <button class="mkui-account-view"
              onclick="event.stopPropagation();mkUIOpenAccount('${a.id}')">
              View →
            </button>
          </div>

          <div class="mkui-account-bottom">
            <div class="mkui-mini-stat">
              <b>${a.views}</b>
              <small>Views</small>
            </div>
            <div class="mkui-mini-stat">
              <b>${a.published}</b>
              <small>Published</small>
            </div>
            <div class="mkui-mini-stat">
              <b>${a.followers}</b>
              <small>New followers</small>
            </div>
          </div>
        </div>
      `).join("")}
    </div>

    <div class="mkui-section-title">
      <h3>Current work</h3>
      <span>AI OPERATIONS</span>
    </div>

    <div class="mkui-work-card">
      <div class="mkui-work-top">
        <div>
          <div style="font-size:11px;font-weight:850">
            Generating script for YouTube
          </div>
          <div class="mkui-subtitle" style="margin-top:5px">
            AI is preparing your next video.
          </div>
        </div>
        <span class="mkui-status">IN PROGRESS</span>
      </div>

      <div class="mkui-progress">
        <i style="width:65%"></i>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="mkui-subtitle">65% completed · Writing script</span>
        <button class="mkui-btn"
          onclick="mkUIToast('Task details will be available when the AI job system is connected.')">
          Details
        </button>
      </div>
    </div>

    <div class="mkui-section-title">
      <h3>Planned schedule</h3>
      <span>UPCOMING CONTENT</span>
    </div>

    <div class="mkui-card">
      ${[
        ["◎","Instagram","Reel · Product introduction","Today · 6:00 PM"],
        ["▶","YouTube","Video · 5 useful AI tools","Tomorrow · 10:00 AM"],
        ["f","Facebook","Post · New announcement","Tomorrow · 5:30 PM"]
      ].map(item => `
        <div class="mkui-schedule">
          <div class="mkui-schedule-logo">${item[0]}</div>
          <div>
            <div class="mkui-schedule-title">${item[1]} · ${item[2]}</div>
            <div class="mkui-schedule-meta">Scheduled content</div>
          </div>
          <div class="mkui-schedule-time">${item[3]}</div>
        </div>
      `).join("")}

      <button class="mkui-btn outline"
        style="margin-top:13px"
        onclick="mkUIToast('Your full publishing calendar will be connected here.')">
        View full schedule →
      </button>
    </div>
  `;
}

function mkUIOpenAccount(id) {
  const s = window.mkUIState;
  s.selectedAccount = id;
  s.page = "account";
  s.chartTab = "Video 1";
  mkUIRender();
}

function mkUIAccountPage() {
  const s = window.mkUIState;
  const a = s.accounts.find(x => x.id === s.selectedAccount);

  if (!a) {
    s.page = "dashboard";
    return mkUIDashboard();
  }

  const video = a.videos.find(v => v.name === s.chartTab) || a.videos[0];

  return `
    <button class="mkui-back" onclick="mkUIGoBack()">
      ← BACK TO OVERVIEW
    </button>

    <div class="mkui-channel-hero">
      <div class="mkui-channel-logo"
        style="background:${a.color}20;color:${a.color}">
        ${a.logo}
      </div>

      <div style="min-width:0">
        <div class="mkui-channel-name">${a.name}</div>
        <div class="mkui-channel-handle">${a.handle}</div>
        <div class="mkui-subtitle" style="margin-top:7px">
          Social media account workspace
        </div>
      </div>

      <div class="mkui-channel-actions">
        <button class="mkui-btn"
          onclick="mkUIPauseAccount()">
          ${s.paused ? "Resume AI bot" : "Pause only bot"}
        </button>

        <button class="mkui-btn outline"
          onclick="mkUIToast('Account settings are ready for platform integration.')">
          Settings
        </button>
      </div>
    </div>

    <div class="mkui-stats">
      <div class="mkui-card">
        <div class="mkui-stat-label">PUBLISHED VIDEOS</div>
        <div class="mkui-stat-number">${a.published}</div>
        <div class="mkui-stat-note">Total published content</div>
      </div>

      <div class="mkui-card">
        <div class="mkui-stat-label">TOTAL CREDITS SPENT</div>
        <div class="mkui-stat-number">${a.credits}</div>
        <div class="mkui-stat-note">Account usage</div>
      </div>

      <div class="mkui-card">
        <div class="mkui-stat-label">TOTAL VIEWS</div>
        <div class="mkui-stat-number">${a.views}</div>
        <div class="mkui-stat-note">Combined account views</div>
      </div>
    </div>

    <div class="mkui-section-title">
      <h3>Video performance</h3>
      <span>SELECT A VIDEO</span>
    </div>

    <div class="mkui-video-list">
      ${a.videos.map(v => `
        <button class="mkui-video-tab ${s.chartTab === v.name ? "active" : ""}"
          onclick="mkUISelectVideo('${v.name}')">
          ${v.name}
        </button>
      `).join("")}
    </div>

    <div class="mkui-card">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
        <div>
          <div style="font-size:12px;font-weight:850">${video.name}</div>
          <div class="mkui-subtitle" style="margin-top:4px">
            Performance overview
          </div>
        </div>

        <select class="mkui-btn"
          onchange="mkUIChangePeriod(this.value)">
          <option>7 days</option>
          <option>30 days</option>
          <option>90 days</option>
        </select>
      </div>

      <div style="display:flex;align-items:baseline;gap:8px;margin-top:18px">
        <div style="font-size:27px;font-weight:850">${video.views}</div>
        <div class="mkui-subtitle">Views</div>
      </div>

      <div class="mkui-chart">
        ${[22,30,26,42,38,55,48,67,61,75,84,100].map(h =>
          `<span style="height:${h}%"></span>`
        ).join("")}
      </div>

      <div class="mkui-chart-labels">
        <span>DAY 1</span>
        <span>DAY 3</span>
        <span>DAY 5</span>
        <span>DAY 7</span>
      </div>

      <div class="mkui-account-metrics">
        <div class="mkui-card">
          <div class="mkui-stat-label">VIDEO VIEWS</div>
          <div class="mkui-stat-number" style="font-size:20px">${video.views}</div>
        </div>

        <div class="mkui-card">
          <div class="mkui-stat-label">NEW FOLLOWERS</div>
          <div class="mkui-stat-number" style="font-size:20px">${video.followers}</div>
        </div>

        <div class="mkui-card">
          <div class="mkui-stat-label">VIDEO STATUS</div>
          <div class="mkui-stat-number" style="font-size:17px;color:#65dba4">Live</div>
        </div>
      </div>
    </div>

    <div class="mkui-section-title">
      <h3>AI activity</h3>
      <span>ACCOUNT OPERATIONS</span>
    </div>

    <div class="mkui-card">
      ${[
        ["✓","Video published","Your video was published successfully.","Today"],
        ["✓","Thumbnail generated","Thumbnail preparation completed.","Today"],
        ["✓","Script generated","The video script was completed.","Today"],
        ["◷","Topic research","Researching the next video topic.","Yesterday"]
      ].map(item => `
        <div class="mkui-activity">
          <div class="mkui-activity-icon">${item[0]}</div>
          <div style="flex:1">
            <div style="font-size:10px;font-weight:850">${item[1]}</div>
            <div class="mkui-subtitle" style="margin-top:4px">${item[2]}</div>
          </div>
          <div class="mkui-subtitle">${item[3]}</div>
        </div>
      `).join("")}
    </div>
  `;
}

function mkUIGoBack() {
  window.mkUIState.page = "dashboard";
  window.mkUIState.selectedAccount = null;
  mkUIRender();
}

function mkUISelectVideo(name) {
  window.mkUIState.chartTab = name;
  mkUIRender();
}

function mkUIChangePeriod(period) {
  window.mkUIState.period = period;
  mkUIToast("Chart period changed to " + period + ". Connect analytics data for real results.");
}

function mkUIPauseAccount() {
  const s = window.mkUIState;
  s.paused = !s.paused;
  mkUIRender();

  mkUIToast(
    s.paused
      ? "AI bot paused in this preview."
      : "AI bot resumed in this preview."
  );
}

function mkUIAutomationPanel() {
  const s = window.mkUIState;

  return `
    <div>
      <div class="mkui-section-title" style="margin-top:5px">
        <h3>Automation settings</h3>
      </div>

      <div class="mkui-subtitle">
        Control what Makora can do automatically.
      </div>

      ${[
        ["AI video generation","Generate videos for your accounts.",true],
        ["Script generation","Create scripts and captions.",true],
        ["Thumbnail creation","Prepare video thumbnails.",true],
        ["Content scheduling","Schedule your content.",true],
        ["Auto publishing","Publish through authorized accounts.",false],
        ["Performance analysis","Analyze views and engagement.",true]
      ].map(item => `
        <div class="mkui-setting">
          <div>
            <div class="mkui-setting-name">${item[0]}</div>
            <div class="mkui-setting-desc">${item[1]}</div>
          </div>
          <input class="mkui-switch" type="checkbox"
            ${item[2] ? "checked" : ""}
            onchange="mkUIToast('Setting changed in UI preview only.')">
        </div>
      `).join("")}

      <div class="mkui-setting">
        <div>
          <div class="mkui-setting-name">Daily publishing limit</div>
          <div class="mkui-setting-desc">Maximum posts per day.</div>
        </div>
      </div>

      <select class="mkui-btn" style="width:100%"
        onchange="mkUIToast('Daily limit changed in preview.')">
        <option>3 posts / day</option>
        <option>1 post / day</option>
        <option>5 posts / day</option>
        <option>10 posts / day</option>
      </select>

      <button class="mkui-pause-all"
        onclick="mkUIPauseAll()">
        ${s.paused ? "RESUME AI OPERATIONS" : "Ⅱ PAUSE ALL AI OPERATIONS"}
      </button>

      <div class="mkui-subtitle" style="margin-top:12px">
        Pausing AI operations should not affect content already published or scheduled.
      </div>
    </div>
  `;
}

function mkUIPauseAll() {
  const s = window.mkUIState;
  s.paused = !s.paused;
  mkUIRender();

  mkUIToast(
    s.paused
      ? "All AI operations paused in this preview."
      : "AI operations resumed in this preview."
  );
}
async function testMakoraResearch() {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.textContent = "Researching with Gemini and Google Search...";

  try {
    const { data: { session } } =
      await supabaseClient.auth.getSession();

    if (!session?.access_token) {
      throw new Error("Please log in to Makora first.");
    }

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/research",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          topic: "The Bermuda Triangle",
          context: "Research accurate historical and scientific facts for a YouTube Short."
        })
      }
    );

    const result = await response.json();

    
if (!response.ok || !result.success) {
  console.error("Research API error:", response.status, result);

  throw new Error(
    `${result.error || "Research failed"} | ${result.details || "No additional details"}`
  );
}


    chatMessages.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = "Research successful!";
    chatMessages.appendChild(heading);

    const report = document.createElement("pre");
    report.style.whiteSpace = "pre-wrap";
    report.style.color = "white";
    report.textContent = result.research;
    chatMessages.appendChild(report);

    const sourceHeading = document.createElement("h3");
    sourceHeading.textContent = "Research sources";
    chatMessages.appendChild(sourceHeading);

    result.sources.forEach(source => {
      const link = document.createElement("a");
      link.textContent = source.title;
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.style.display = "block";
      link.style.margin = "10px 0";
      chatMessages.appendChild(link);
    });

  } catch (error) {
    chatMessages.textContent = "Research error: " + error.message;
  }
}





function openPlatformDemo(platform) {
  const allowedPlatforms = ["YouTube", "Instagram", "Facebook", "X"];

  if (!allowedPlatforms.includes(platform)) return;

  window.makoraFlow = {
    platform,
    request: "",
    understanding: "",
    format: "",
    style: "",
    language: "English"
  };

  const chatMessages = document.getElementById("chatMessages");
  const inputArea = document.querySelector(".chat-input-area");

  if (inputArea) inputArea.style.display = "none";
  if (typeof showChatInput === "function") showChatInput(false);

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:30px auto;padding:15px;color:white;">

      <button class="secondary" onclick="showMakoraPlatformDemo()">
        ← Back to Platforms
      </button>

      <h1 class="theme-text" style="margin-top:25px;">
        ${platform} Content Creator
      </h1>

      <p style="color:#aaa;">
        Tell Makora what you want to create.
      </p>

      <textarea id="makoraCreationRequest"
        placeholder="Example: Create a cinematic video about the Bermuda Triangle..."
        style="width:100%;min-height:140px;box-sizing:border-box;
        padding:15px;margin-top:15px;background:#151515;color:white;
        border:1px solid #444;border-radius:10px;font:inherit;"></textarea>

      <button id="makoraUnderstandButton"
        onclick="understandMakoraRequest()"
        style="width:100%;margin-top:15px;">
        Continue
      </button>

      <p id="makoraRequestStatus"
        style="color:#aaa;margin-top:15px;" role="status"></p>

      <div id="makoraUnderstandingResult"></div>

    </div>
  `;
}


async function understandMakoraRequest() {

  const flow = window.makoraFlow;
  const input = document.getElementById("makoraCreationRequest");
  const button = document.getElementById("makoraUnderstandButton");
  const status = document.getElementById("makoraRequestStatus");
  const result = document.getElementById("makoraUnderstandingResult");

  const request = input.value.trim();

  if (!request) {
    status.textContent = "Please describe what you want to create.";
    return;
  }

  flow.request = request;

  button.disabled = true;
  status.textContent = "Makora is understanding your request...";
  result.innerHTML = "";

  try {
    const { data: { session }, error } =
      await supabaseClient.auth.getSession();

    if (error || !session) {
      throw new Error("Please log in again.");
    }

    const instruction = `
You are MAKORA, an AI social media content manager.

Selected platform: ${flow.platform}

User request:
${request}

Your task is ONLY to understand the request.

Explain:
1. What content the user wants.
2. The main subject or topic.
3. The intended purpose.
4. Any important missing information.

Do not generate the content yet.
Do not invent details.
Do not choose a content format, style or language for the user.

End by asking:
"Is this what you want me to create?"

Keep your response concise and clear.
`;

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ message: instruction })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "Makora could not understand your request.");
    }

    flow.understanding = data.reply || "";

    status.textContent = "Understanding complete. Please review:";

    const explanation = document.createElement("div");
    explanation.style.cssText =
      "padding:18px;background:#1c1c1c;border:1px solid #444;" +
      "border-radius:12px;line-height:1.6;white-space:pre-wrap;";
    explanation.textContent = flow.understanding;

    result.appendChild(explanation);

    const yesButton = document.createElement("button");
    yesButton.textContent = "Yes, continue";
    yesButton.style.cssText = "width:100%;margin-top:15px;";
    yesButton.onclick = confirmMakoraUnderstanding;

    const editButton = document.createElement("button");
    editButton.textContent = "No, edit my request";
    editButton.className = "secondary";
    editButton.style.cssText = "width:100%;margin-top:10px;";
    editButton.onclick = () => {
      input.focus();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      status.textContent = "Edit your request and press Continue again.";
    };

    result.appendChild(yesButton);
    result.appendChild(editButton);

  } catch (error) {
    status.textContent = error.message || "Something went wrong.";
    console.error("Makora understanding error:", error);

  } finally {
    button.disabled = false;
  }
}


function confirmMakoraUnderstanding() {
  showMakoraPreferences();
}


function showMakoraPreferences() {

  const flow = window.makoraFlow;
  const chatMessages = document.getElementById("chatMessages");

  const formats = {
    YouTube: [
      "YouTube Short",
      "YouTube Long Video",
      "YouTube Community Post"
    ],
    Instagram: [
      "Instagram Reel",
      "Instagram Story",
      "Instagram Feed Post",
      "Instagram Carousel"
    ],
    Facebook: [
      "Facebook Reel",
      "Facebook Video",
      "Facebook Story",
      "Facebook Photo/Text Post"
    ],
    X: [
      "X Text Post",
      "X Thread",
      "X Video Post"
    ]
  };

  const styles = [
    "Cinematic",
    "Entertainment",
    "Friendly",
    "Educational",
    "Professional",
    "Funny",
    "Inspirational",
    "Storytelling",
    "Informative",
    "Documentary",
    "Motivational"
  ];

  const languages = [
    "English",
    "Hindi",
    "Tamil",
    "Telugu",
    "Malayalam",
    "Kannada",
    "Bengali",
    "Marathi",
    "Spanish",
    "French",
    "Arabic",
    "Portuguese",
    "Japanese",
    "Korean"
  ];

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:30px auto;padding:15px;color:white;">

      <button class="secondary" onclick="openPlatformDemo('${flow.platform}')">
        ← Back
      </button>

      <h2 class="theme-text" style="margin-top:25px;">
        Customize Your Content
      </h2>

      <p style="color:#aaa;">
        Choose how you want Makora to create your content.
      </p>

      <div style="margin-top:25px;">

        <label for="makoraFormat"><strong>1. Content Format</strong></label>
        <select id="makoraFormat"
          style="display:block;width:100%;padding:13px;margin-top:10px;
          background:#151515;color:white;border:1px solid #444;
          border-radius:8px;">
          ${formats[flow.platform].map(x =>
            `<option value="${x}">${x}</option>`
          ).join("")}
        </select>

        <label for="makoraStyle"
          style="display:block;margin-top:25px;">
          <strong>2. Content Style</strong>
        </label>

        <select id="makoraStyle"
          style="display:block;width:100%;padding:13px;margin-top:10px;
          background:#151515;color:white;border:1px solid #444;
          border-radius:8px;">
          ${styles.map(x =>
            `<option value="${x}">${x}</option>`
          ).join("")}
        </select>

        <label for="makoraLanguage"
          style="display:block;margin-top:25px;">
          <strong>3. Content Language</strong>
        </label>

        <select id="makoraLanguage"
          style="display:block;width:100%;padding:13px;margin-top:10px;
          background:#151515;color:white;border:1px solid #444;
          border-radius:8px;">
          ${languages.map(x =>
            `<option value="${x}">${x}</option>`
          ).join("")}
        </select>

        <button onclick="confirmMakoraPreferences()"
          style="width:100%;margin-top:25px;">
          Continue
        </button>

      </div>
    </div>
  `;
}


function confirmMakoraPreferences() {

  const flow = window.makoraFlow;

  flow.format = document.getElementById("makoraFormat").value;
  flow.style = document.getElementById("makoraStyle").value;
  flow.language = document.getElementById("makoraLanguage").value;

  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:30px auto;padding:15px;color:white;">

      <h2 class="theme-text">Review Your Choices</h2>

      <div style="background:#1c1c1c;border:1px solid #444;
        padding:20px;border-radius:12px;line-height:2;">

        <p><strong>Platform:</strong> ${flow.platform}</p>
        <p><strong>Request:</strong> ${escapeMakoraText(flow.request)}</p>
        <p><strong>Format:</strong> ${flow.format}</p>
        <p><strong>Style:</strong> ${flow.style}</p>
        <p><strong>Language:</strong> ${flow.language}</p>

      </div>

      <p style="color:#aaa;margin-top:20px;">
        Are these choices correct?
      </p>

      <button onclick="finishMakoraSetup()"
        style="width:100%;">
        Confirm Choices
      </button>

      <button class="secondary"
        onclick="showMakoraPreferences()"
        style="width:100%;margin-top:10px;">
        Change Choices
      </button>

    </div>
  `;
}


function escapeMakoraText(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}



async function finishMakoraSetup() {

  const flow = window.makoraFlow;
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:50px auto;padding:15px;color:white;">
      <h2 class="theme-text">Preparing Your Production Plan</h2>
      <p id="makoraPlanStatus" style="color:#aaa;">
        Makora is planning your content...
      </p>
    </div>
  `;

  try {

    const { data: { session }, error } =
      await supabaseClient.auth.getSession();

    if (error || !session) {
      throw new Error("Please log in again.");
    }

    const instruction = `
You are MAKORA, an AI social media content manager.

Prepare a detailed content production plan using these confirmed choices.

PLATFORM: ${flow.platform}
CONTENT REQUEST: ${flow.request}
FORMAT: ${flow.format}
STYLE: ${flow.style}
LANGUAGE: ${flow.language}

Create a platform-appropriate production plan containing:

1. Content concept.
2. Suggested title or opening headline.
3. Opening hook.
4. Scene-by-scene storyboard or post structure.
5. Visual and footage requirements.
6. Full voiceover or written content, as appropriate.
7. On-screen text, where relevant.
8. Background music or sound direction, where relevant.
9. Ending and call to action.
10. Caption or description.
11. Relevant hashtags.

IMPORTANT RULES:

- Match the selected language.
- Match the selected style.
- Adapt the plan to the selected platform and format.
- Make the plan practical and specific.
- Do not invent real footage or claim assets have been obtained.
- Suggest original, licensed or otherwise properly authorized media.
- Do not claim a video, image or post has been generated.
- Do not publish anything.
- This is a production plan for user review only.

Present the plan with clear headings.
`;

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ message: instruction })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "Could not prepare the production plan.");
    }

    flow.productionPlan = data.reply || "";

    showMakoraProductionPlan();

  } catch (error) {

    chatMessages.innerHTML = `
      <div style="max-width:750px;margin:40px auto;padding:15px;color:white;">
        <h2>Could Not Prepare the Plan</h2>
        <p style="color:#aaa;">
          ${escapeMakoraText(error.message)}
        </p>
        <button onclick="finishMakoraSetup()">Try Again</button>
      </div>
    `;

    console.error("Makora production plan error:", error);
  }
}


function showMakoraProductionPlan() {

  const flow = window.makoraFlow;
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:800px;margin:30px auto;padding:15px;color:white;">

      <button class="secondary" onclick="showMakoraPreferences()">
        ← Back to Preferences
      </button>

      <h2 class="theme-text" style="margin-top:25px;">
        Your Content Production Plan
      </h2>

      <p style="color:#aaa;">
        Review Makora's proposed plan before proceeding.
      </p>

      <div style="
        margin-top:20px;
        padding:20px;
        background:#1c1c1c;
        border:1px solid #444;
        border-radius:12px;
        line-height:1.7;
        white-space:pre-wrap;
        overflow-wrap:anywhere;
      ">${escapeMakoraText(flow.productionPlan)}</div>

      <p style="color:#aaa;margin-top:20px;">
        Are you happy with this production plan?
      </p>

      <button onclick="approveMakoraProductionPlan()"
        style="width:100%;">
        Approve Production Plan
      </button>

      <button class="secondary"
        onclick="requestMakoraPlanChanges()"
        style="width:100%;margin-top:10px;">
        Request Changes
      </button>

    </div>
  `;
}


function approveMakoraProductionPlan() {

  const flow = window.makoraFlow;

  document.getElementById("chatMessages").innerHTML = `
    <div style="max-width:750px;margin:40px auto;padding:15px;color:white;">

      <h2 class="theme-text">Production Plan Approved!</h2>

      <p style="color:#aaa;line-height:1.7;">
        Your production plan has been approved.
        The next stage is preparing the actual content.
      </p>

      <div style="padding:20px;background:#1c1c1c;
        border:1px solid #444;border-radius:12px;line-height:2;">

        <p><strong>Platform:</strong> ${escapeMakoraText(flow.platform)}</p>
        <p><strong>Format:</strong> ${escapeMakoraText(flow.format)}</p>
        <p><strong>Style:</strong> ${escapeMakoraText(flow.style)}</p>
        <p><strong>Language:</strong> ${escapeMakoraText(flow.language)}</p>

      </div>

      <p style="color:#ffb454;margin-top:20px;">
        Plan approved. Actual media generation is not connected yet.
      </p>

    </div>
  `;
}


function requestMakoraPlanChanges() {

  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:40px auto;padding:15px;color:white;">

      <h2 class="theme-text">Request Plan Changes</h2>

      <p style="color:#aaa;">
        Tell Makora what you want changed.
      </p>

      <textarea id="makoraPlanChanges"
        placeholder="Example: Make the opening more mysterious and add more scenes..."
        style="width:100%;min-height:130px;box-sizing:border-box;
        padding:15px;background:#151515;color:white;
        border:1px solid #444;border-radius:10px;font:inherit;">
      </textarea>

      <button onclick="reviseMakoraProductionPlan()"
        style="width:100%;margin-top:15px;">
        Revise Production Plan
      </button>

      <button class="secondary"
        onclick="showMakoraProductionPlan()"
        style="width:100%;margin-top:10px;">
        Back to Plan
      </button>

    </div>
  `;
}


async function reviseMakoraProductionPlan() {

  const flow = window.makoraFlow;
  const changes = document.getElementById("makoraPlanChanges").value.trim();

  if (!changes) {
    alert("Please describe the changes you want.");
    return;
  }

  flow.planChanges = changes;

  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:50px auto;padding:15px;color:white;">
      <h2 class="theme-text">Revising Your Plan</h2>
      <p style="color:#aaa;">Makora is applying your changes...</p>
    </div>
  `;

  try {

    const { data: { session }, error } =
      await supabaseClient.auth.getSession();

    if (error || !session) {
      throw new Error("Please log in again.");
    }

    const instruction = `
You are MAKORA.

Revise the following production plan.

ORIGINAL REQUEST:
${flow.request}

PLATFORM: ${flow.platform}
FORMAT: ${flow.format}
STYLE: ${flow.style}
LANGUAGE: ${flow.language}

PREVIOUS PLAN:
${flow.productionPlan}

USER'S REQUESTED CHANGES:
${changes}

Create a complete revised production plan.
Preserve all confirmed preferences.
Do not claim that media has been generated or published.
Return only the revised plan.
`;

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ message: instruction })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "Could not revise the plan.");
    }

    flow.productionPlan = data.reply || "";
    showMakoraProductionPlan();

  } catch (error) {

    chatMessages.innerHTML = `
      <div style="max-width:750px;margin:40px auto;padding:15px;color:white;">
        <h2>Revision Failed</h2>
        <p>${escapeMakoraText(error.message)}</p>
        <button onclick="showMakoraProductionPlan()">Back to Plan</button>
      </div>
    `;

    console.error("Makora revision error:", error);
  }
}

function showPlatformContentCreator(platform) {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div style="max-width:750px;margin:30px auto;padding:20px;color:white;">

      <button class="secondary"
        onclick="openPlatformDemo('${platform}')">
        ← Back
      </button>

      <h1 style="margin-top:25px;">Create ${platform} Content</h1>

      <p style="color:#aaa;margin:10px 0 25px;">
        Create content and review it before publishing.
      </p>

      <label>Content format</label>
      <select id="makoraContentType"
        style="display:block;width:100%;padding:13px;margin:10px 0 20px;background:#151515;color:white;border:1px solid #444;border-radius:8px;">
        <option>Post</option>
        <option>Caption</option>
        <option>Video Script</option>
        <option>Content Ideas</option>
        <option>Hashtags</option>
      </select>

      <label>Describe your topic or idea</label>
      <textarea id="makoraContentTopic"
        placeholder="What should Makora create?"
        style="display:block;width:100%;min-height:130px;padding:14px;margin:10px 0 20px;background:#151515;color:white;border:1px solid #444;border-radius:8px;font:inherit;"></textarea>

      <label>Content style</label>
      <select id="makoraContentTone"
        style="display:block;width:100%;padding:13px;margin:10px 0 20px;background:#151515;color:white;border:1px solid #444;border-radius:8px;">
        <option>Professional</option>
        <option>Friendly</option>
        <option>Educational</option>
        <option>Entertaining</option>
        <option>Creative</option>
      </select>

      <button class="primary" id="makoraGenerateButton"
        onclick="generateMakoraPlatformContent('${platform}')">
        Generate Content
      </button>

      <p id="makoraContentStatus" style="margin-top:18px;color:#aaa;"></p>

      <div id="makoraContentResult"
        style="display:none;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;margin-top:20px;padding:18px;background:#151515;border:1px solid #333;border-radius:10px;">
      </div>

    </div>
  `;
}


async function generateMakoraPlatformContent(platform) {
  const topic = document.getElementById("makoraContentTopic").value.trim();
  const type = document.getElementById("makoraContentType").value;
  const tone = document.getElementById("makoraContentTone").value;
  const status = document.getElementById("makoraContentStatus");
  const result = document.getElementById("makoraContentResult");
  const button = document.getElementById("makoraGenerateButton");

  if (!topic) {
    status.textContent = "Please enter a topic first.";
    return;
  }

  button.disabled = true;
  status.textContent = "Makora is generating your content...";
  result.style.display = "none";

  try {
    const { data: { session } } =
      await supabaseClient.auth.getSession();

    if (!session) throw new Error("Please log in again.");

    const message = `
You are Makora, an expert social media content creator.

Platform: ${platform}
Content format: ${type}
Topic: ${topic}
Style: ${tone}

Create high-quality, platform-appropriate content.
Include relevant hashtags when appropriate.
Make the output ready for the creator to review.
Do not claim that content has been published.
`;

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ message })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "Content generation failed.");
    }

    result.textContent = data.reply || "No content returned.";
    result.style.display = "block";
    status.textContent = "Generated successfully. Review before publishing.";

    await logMakoraActivity({
      action: "Social Media Content Generated",
      category: "content",
      platform: ["Instagram", "YouTube", "Facebook"].includes(platform)
        ? platform.toLowerCase()
        : null,
      status: "success",
      description: `Generated ${type} for ${platform}.`
    });

  } catch (error) {
    status.textContent = error.message || "Generation failed.";

    await logMakoraActivity({
      action: "Social Media Content Generation Failed",
      category: "content",
      platform: ["Instagram", "YouTube", "Facebook"].includes(platform)
        ? platform.toLowerCase()
        : null,
      status: "failed",
      description: `Content generation failed for ${platform}.`,
      error_message: error.message || "Unknown error"
    });

  } finally {
    button.disabled = false;
  }
}


let audioRecorder = null;
let audioChunks = [];
let generatedAudioUrl = null;
let audioContext = null;
let audioDestination = null;





function showAudioGenerator() {
  const chatMessages = document.getElementById("chatMessages");
  if (!chatMessages) return;

  if (typeof showChatInput === "function") {
    showChatInput(false);
  }

  // Add Audio Studio styles once.
  if (!document.getElementById("makora-audio-studio-styles")) {
    const style = document.createElement("style");
    style.id = "makora-audio-studio-styles";

    style.textContent = `
      
/* =========================================
   MAKORA AUDIO STUDIO — COMPLETE UI
========================================= */

.mk-audio-studio {
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 10px 4px 35px;
  color: var(--text-color, #fff);
  font-family: inherit;
  box-sizing: border-box;
}

.mk-audio-studio *,
.mk-audio-studio *::before,
.mk-audio-studio *::after {
  box-sizing: border-box;
}

/* HERO */

.mk-audio-hero {
  padding: 26px;
  border: 1px solid rgba(255,255,255,.09);
  border-radius: 20px;
  background:
    radial-gradient(circle at 90% 10%, rgba(255,48,48,.17), transparent 38%),
    linear-gradient(135deg,#191919,#101010);
  margin-bottom: 22px;
}

.mk-audio-eyebrow {
  color: #ff4545;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 12px;
}

.mk-audio-hero h1 {
  font-size: clamp(27px,5vw,39px);
  margin: 0 0 9px;
  font-weight: 800;
  letter-spacing: -1px;
}

.mk-audio-hero p {
  color: #aaa;
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
  max-width: 580px;
}

/* MAIN LAYOUT */

.mk-audio-layout {
  display: grid;
  grid-template-columns: minmax(0,1.5fr) minmax(260px,.85fr);
  gap: 18px;
  align-items: stretch;
}

.mk-audio-panel {
  background: var(--card-bg, #151515);
  border: 1px solid var(--border-color, #303030);
  border-radius: 17px;
  padding: 21px;
  min-width: 0;
}

.mk-audio-panel-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 17px;
}

.mk-audio-panel-title h3 {
  font-size: 16px;
  margin: 0;
  font-weight: 750;
}

.mk-audio-tag {
  color: #ff6666;
  background: rgba(255,48,48,.10);
  border: 1px solid rgba(255,48,48,.2);
  border-radius: 20px;
  padding: 5px 9px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

/* SCRIPT EDITOR */

.mk-audio-textarea {
  display: block;
  width: 100%;
  min-height: 245px;
  resize: vertical;
  padding: 17px;
  border-radius: 12px;
  border: 1px solid #383838;
  background: #0d0d0d;
  color: #fff;
  font: inherit;
  font-size: 14px;
  line-height: 1.8;
  outline: none;
}

.mk-audio-textarea:focus,
.mk-audio-select:focus {
  border-color: #ff4545;
  box-shadow: 0 0 0 3px rgba(255,48,48,.10);
}

.mk-audio-textarea::placeholder {
  color: #666;
}

.mk-audio-count {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #777;
  font-size: 11px;
  margin-top: 9px;
}

/* VOICE SETTINGS */

.mk-audio-label {
  display: block;
  color: #bbb;
  font-size: 12px;
  font-weight: 700;
  margin: 17px 0 8px;
}

.mk-audio-select {
  display: block;
  width: 100%;
  padding: 12px;
  border: 1px solid #383838;
  border-radius: 10px;
  background: #101010;
  color: #fff;
  font: inherit;
  font-size: 13px;
  outline: none;
}

.mk-audio-slider-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 19px;
}

.mk-audio-slider-row label {
  color: #ccc;
  font-size: 12px;
  font-weight: 650;
}

.mk-audio-slider-value {
  color: #ff5555;
  font-size: 12px;
  font-weight: 750;
}

.mk-audio-slider {
  width: 100%;
  margin: 12px 0 2px;
  accent-color: #ff3030;
  cursor: pointer;
}

.mk-audio-divider {
  height: 1px;
  background: #303030;
  margin: 20px 0;
}

/* ACTION BUTTONS */

.mk-audio-generate {
  width: 100%;
  min-height: 49px;
  border: 0;
  border-radius: 11px;
  background: linear-gradient(135deg,#ff4545,#d71920);
  color: white;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  margin-top: 20px;
}

.mk-audio-generate:hover {
  filter: brightness(1.12);
}

.mk-audio-stop {
  width: 100%;
  min-height: 43px;
  border: 1px solid #393939;
  border-radius: 11px;
  background: #1b1b1b;
  color: #ddd;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 9px;
}

/* AUDIO PREVIEW */

.mk-audio-preview {
  min-height: 180px;
  border: 1px solid #303030;
  background:
    radial-gradient(circle at center,rgba(255,48,48,.10),transparent 65%),
    #101010;
  border-radius: 13px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 20px;
}

.mk-audio-wave {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 45px;
  margin-bottom: 17px;
}

.mk-audio-wave span {
  display: block;
  width: 4px;
  height: 12px;
  border-radius: 5px;
  background: #ff4545;
  opacity: .8;
}

.mk-audio-wave span:nth-child(2),
.mk-audio-wave span:nth-child(6) {
  height: 24px;
}

.mk-audio-wave span:nth-child(3),
.mk-audio-wave span:nth-child(5) {
  height: 36px;
}

.mk-audio-wave span:nth-child(4) {
  height: 44px;
}

.mk-audio-preview strong {
  font-size: 14px;
  margin-bottom: 7px;
}

.mk-audio-preview p {
  color: #888;
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
  max-width: 700px;
}

.mk-audio-status {
  color: #ff7777;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 15px;
  min-height: 20px;
  overflow-wrap: anywhere;
}

.mk-audio-note {
  color: #777;
  font-size: 11px;
  line-height: 1.6;
  margin-top: 15px;
}

/* =========================================
   MOBILE — PRESERVE ORIGINAL LAYOUT
========================================= */

@media (max-width:720px) {
  .mk-audio-layout {
    grid-template-columns: 1fr;
  }

  .mk-audio-hero {
    padding: 21px;
  }

  .mk-audio-panel {
    padding: 17px;
  }

  .mk-audio-textarea {
    min-height: 210px;
  }
}

/* =========================================
   TABLETS
========================================= */

@media (min-width:721px) {
  .mk-audio-studio {
    max-width: 100%;
    padding: 16px 20px 40px;
  }

  .mk-audio-layout {
    grid-template-columns: minmax(0,1.15fr) minmax(260px,.85fr);
    gap: 22px;
  }

  .mk-audio-layout > .mk-audio-panel {
    height: 100%;
  }

  .mk-audio-textarea {
    min-height: 300px;
  }

  .mk-audio-preview {
    min-height: 210px;
    padding: 28px;
  }

  .mk-audio-preview p {
    max-width: 560px;
  }

  #generatedAudio {
    display: block;
    width: 100%;
    max-width: 100%;
  }
}

/* =========================================
   LARGE TABLETS AND SMALL LAPTOPS
========================================= */

@media (min-width:900px) {
  .mk-audio-studio {
    padding: 20px 26px 45px;
  }

  .mk-audio-layout {
    grid-template-columns: minmax(0,1.2fr) minmax(300px,.8fr);
    gap: 26px;
  }

  .mk-audio-layout > .mk-audio-panel {
    padding: 26px;
  }

  .mk-audio-textarea {
    min-height: 340px;
  }

  .mk-audio-preview {
    min-height: 230px;
    padding: 35px;
  }

  .mk-audio-status {
    font-size: 13px;
  }
}

/* =========================================
   LAPTOPS AND DESKTOPS
========================================= */

@media (min-width:1200px) {
  .mk-audio-studio {
    max-width: 1500px;
    padding: 24px 32px 50px;
  }

  .mk-audio-layout {
    grid-template-columns: minmax(0,1.25fr) minmax(340px,.75fr);
    gap: 30px;
  }

  .mk-audio-layout > .mk-audio-panel {
    padding: 28px;
  }

  .mk-audio-textarea {
    min-height: 380px;
  }

  .mk-audio-preview {
    min-height: 250px;
  }

  .mk-audio-preview p {
    max-width: 700px;
    line-height: 1.8;
  }
}

/* =========================================
   LARGE MONITORS
========================================= */

@media (min-width:1600px) {
  .mk-audio-studio {
    max-width: 1750px;
    padding: 28px 40px 55px;
  }

  .mk-audio-layout {
    gap: 34px;
  }

  .mk-audio-layout > .mk-audio-panel {
    padding: 32px;
  }

  .mk-audio-textarea {
    min-height: 420px;
    font-size: 15px;
  }

  .mk-audio-preview {
    min-height: 270px;
  }

  .mk-audio-panel-title h3 {
    font-size: 18px;
  }
}
/* CREDITS REQUIRED */

.mk-audio-credit-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 15px 16px;
  margin-bottom: 18px;
  border: 1px solid rgba(255, 69, 69, .22);
  border-radius: 12px;
  background: rgba(255, 48, 48, .06);
}

.mk-audio-credit-label {
  color: #aaa;
  font-size: 13px;
  font-weight: 650;
}

.mk-audio-credit-value {
  color: #ff5555;
  font-size: 14px;
  font-weight: 800;
}

body.light-theme .mk-audio-credit-row {
  background: #fff5f5;
  border-color: #ffdada;
}

body.light-theme .mk-audio-credit-label {
  color: #555;
}
/* =================================
   MAKORA AUDIO DOWNLOAD SECTION
================================= */

.mk-audio-download-panel {
  position: relative;
  overflow: hidden;
}

.mk-audio-download-panel::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    #ff3030,
    transparent
  );
  opacity: .8;
}

.mk-audio-download-content {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  margin-top: 15px;
  border: 1px solid #303030;
  border-radius: 13px;
  background: linear-gradient(
    110deg,
    rgba(255,48,48,.07),
    rgba(255,255,255,.015)
  );
}

.mk-audio-download-icon {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255,65,65,.35);
  border-radius: 12px;
  background: rgba(255,48,48,.10);
  color: #ff4545;
  font-size: 27px;
  font-weight: 800;
}

.mk-audio-download-info {
  flex: 1;
  min-width: 0;
}

.mk-audio-download-info strong {
  display: block;
  color: #f2f2f2;
  font-size: 13px;
}

.mk-audio-download-info p {
  margin: 5px 0 0;
  color: #858585;
  font-size: 11px;
  line-height: 1.5;
}

.mk-audio-download-status {
  flex-shrink: 0;
  padding: 6px 9px;
  border: 1px solid #444;
  border-radius: 6px;
  color: #999;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .7px;
}

.mk-audio-download-details {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 15px;
}

.mk-audio-download-details > div {
  min-width: 0;
  padding: 13px;
  border: 1px solid #303030;
  border-radius: 10px;
  background: rgba(255,255,255,.025);
}

.mk-audio-download-details span {
  display: block;
  margin-bottom: 7px;
  color: #777;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .8px;
}

.mk-audio-download-details strong {
  display: block;
  overflow-wrap: anywhere;
  color: #ddd;
  font-size: 11px;
}

.mk-audio-download-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  margin-top: 17px;
  border: 1px solid #393939;
  border-radius: 11px;
  background: #202020;
  color: #777;
  font-size: 13px;
  font-weight: 800;
  cursor: not-allowed;
  opacity: .75;
}

.mk-audio-download-button span {
  font-size: 19px;
}

.mk-audio-download-note {
  margin: 11px 0 0;
  color: #777;
  font-size: 11px;
  line-height: 1.6;
  text-align: center;
}

/* LIGHT THEME */

body.light-theme .mk-audio-download-content {
  border-color: #e8dada;
  background: linear-gradient(
    110deg,
    #fff5f5,
    #fff
  );
}

body.light-theme .mk-audio-download-info strong {
  color: #202020;
}

body.light-theme .mk-audio-download-info p,
body.light-theme .mk-audio-download-note {
  color: #777;
}

body.light-theme .mk-audio-download-details > div {
  background: #fafafa;
  border-color: #e5e5e5;
}

body.light-theme .mk-audio-download-details strong {
  color: #333;
}

body.light-theme .mk-audio-download-status {
  border-color: #ddd;
  color: #777;
}

body.light-theme .mk-audio-download-button {
  background: #f1f1f1;
  border-color: #ddd;
  color: #888;
}

/* MOBILE */

@media (max-width: 520px) {
  .mk-audio-download-content {
    flex-wrap: wrap;
    padding: 14px;
  }

  .mk-audio-download-status {
    margin-left: auto;
  }

  .mk-audio-download-details {
    gap: 7px;
  }

  .mk-audio-download-details > div {
    padding: 10px 8px;
  }

  .mk-audio-download-details strong {
    font-size: 10px;
  }
}
/* ==================================
   MAKORA AUDIO STUDIO — LIGHT THEME
================================== */

body.light-theme .mk-audio-studio {
  color: #202124;
}

body.light-theme .mk-audio-hero {
  background:
    radial-gradient(
      circle at 90% 10%,
      rgba(255, 48, 48, .08),
      transparent 38%
    ),
    linear-gradient(135deg, #ffffff, #f5f5f7);
  border: 1px solid #e5e5e9;
}

body.light-theme .mk-audio-hero h1,
body.light-theme .mk-audio-panel-title h3,
body.light-theme .mk-audio-preview strong {
  color: #18181b;
}

body.light-theme .mk-audio-hero p {
  color: #62626b;
}

body.light-theme .mk-audio-panel {
  background: #ffffff;
  border-color: #e5e5e9;
  box-shadow: 0 4px 18px rgba(0, 0, 0, .035);
}

body.light-theme .mk-audio-textarea,
body.light-theme .mk-audio-select {
  background: #fafafa;
  color: #202124;
  border-color: #dedee3;
}

body.light-theme .mk-audio-textarea::placeholder {
  color: #92929a;
}

body.light-theme .mk-audio-label {
  color: #42424a;
}

body.light-theme .mk-audio-tag {
  background: #fff0f0;
  color: #e33b3b;
  border-color: #ffdada;
}

body.light-theme .mk-audio-count {
  color: #777780;
}

body.light-theme .mk-audio-divider {
  background: #e8e8ec;
}

body.light-theme .mk-audio-preview {
  background:
    radial-gradient(
      circle at center,
      rgba(255, 48, 48, .06),
      transparent 65%
    ),
    #fafafa;
  border-color: #e5e5e9;
}

body.light-theme .mk-audio-preview p,
body.light-theme .mk-audio-note {
  color: #73737c;
}

body.light-theme .mk-audio-status {
  color: #d93636;
}

body.light-theme .mk-audio-stop {
  background: #f3f3f5;
  color: #33333a;
  border-color: #dedee3;
}
/* AUDIO HISTORY — FULL WIDTH */

.mk-audio-history-button {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 76px;
  gap: 15px;
  margin-top: 20px;
  padding: 16px 20px;

  border: 1px solid #383838;
  border-radius: 13px;

  background:
    linear-gradient(100deg,
      rgba(255,48,48,.12),
      rgba(255,48,48,.025) 55%,
      transparent
    ),
    #151515;

  color: white;
  text-align: left;
  cursor: pointer;
  transition: .25s ease;
}

.mk-audio-history-button:hover {
  border-color: #ff4545;
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(255,48,48,.10);
}

.mk-audio-history-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border: 1px solid rgba(255,69,69,.35);
  border-radius: 11px;
  background: rgba(255,48,48,.12);
  color: #ff4545;
  font-size: 24px;
}

.mk-audio-history-text {
  flex: 1;
  min-width: 0;
}

.mk-audio-history-text strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
}

.mk-audio-history-text small {
  display: block;
  margin-top: 5px;
  color: #888;
  font-size: 11px;
}

.mk-audio-history-arrow {
  color: #ff4545;
  font-size: 22px;
  transition: transform .2s ease;
}

.mk-audio-history-button:hover .mk-audio-history-arrow {
  transform: translateX(5px);
}

/* LIGHT THEME */

body.light-theme .mk-audio-history-button {
  background: linear-gradient(100deg,#fff0f0,#fff);
  border-color: #e5d5d5;
  color: #202020;
}

body.light-theme .mk-audio-history-text small {
  color: #777;
}

body.light-theme .mk-audio-history-button:hover {
  border-color: #ff4545;
}

/* MOBILE */

@media(max-width:480px) {
  .mk-audio-history-button {
    padding: 13px;
    gap: 11px;
  }

  .mk-audio-history-text strong {
    font-size: 12px;
  }

  .mk-audio-history-text small {
    font-size: 10px;
  }
}


    `;

    document.head.appendChild(style);
  }

  chatMessages.innerHTML = `
    <div class="mk-audio-studio">

      <section class="mk-audio-hero">
        <div class="mk-audio-eyebrow">
          MAKORA CREATIVE STUDIO / AUDIO
        </div>

        <h1>Audio Studio<span style="color:#ff4545">.</span></h1>

        <p>
          Turn your scripts into spoken narration.
          Choose a voice, adjust its delivery and listen to your result.
        </p>
      </section>

      <div class="mk-audio-layout">

        <!-- SCRIPT EDITOR -->
        <section class="mk-audio-panel">

          <div class="mk-audio-panel-title">
            <h3>01. Your Script</h3>
            <span class="mk-audio-tag">TEXT INPUT</span>
          </div>

          <textarea
            id="audioText"
            class="mk-audio-textarea"
            placeholder="Write or paste your narration here...&#10;&#10;Example: Welcome to our channel. Today, we're exploring something amazing."
          ></textarea>

          <div class="mk-audio-count">
            <span id="audioCharacterCount">0 characters</span>
            <span>Script editor</span>
          </div>

          
        </section>

        <!-- VOICE SETTINGS -->
        <section class="mk-audio-panel">

          <div class="mk-audio-panel-title">
            <h3>02. Voice Settings</h3>
            <span class="mk-audio-tag">CUSTOMIZE</span>
          </div>

          <label class="mk-audio-label" for="audioLanguage">
            Language
          </label>

          <select id="audioLanguage" class="mk-audio-select">
            <option value="all">All available languages</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="ta">Tamil</option>
            <option value="te">Telugu</option>
          </select>

          <label class="mk-audio-label" for="audioVoice">
            Select Voice
          </label>

          <select id="audioVoice" class="mk-audio-select">
            <option value="">Default voice</option>
          </select>

          <div class="mk-audio-divider"></div>

          <div class="mk-audio-slider-row">
            <label for="audioRate">Speaking Speed</label>
            <span class="mk-audio-slider-value" id="audioRateValue">1.0×</span>
          </div>

          <input
            id="audioRate"
            class="mk-audio-slider"
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value="1"
          >

          <div class="mk-audio-slider-row">
            <label for="audioPitch">Voice Pitch</label>
            <span class="mk-audio-slider-value" id="audioPitchValue">1.0</span>
          </div>

          <input
            id="audioPitch"
            class="mk-audio-slider"
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value="1"
          >

          <p id="audioSettingsInfo" class="mk-audio-note">
            Speed: 1× | Pitch: 1
          </p>

        </section>

      </div>
      <!-- GENERATE SECTION -->
<section class="mk-audio-panel">

  <div class="mk-audio-panel-title">
    <h3>03. Generate Audio</h3>
    <span class="mk-audio-tag">CREATE</span>
  </div>

  <div class="mk-audio-credit-row">
    <span class="mk-audio-credit-label">
      Credits Required
    </span>

    <span class="mk-audio-credit-value">
      Coming soon
    </span>
  </div>

  <button
    class="mk-audio-generate"
    type="button"
    onclick="generateAudio()"
  >
    ▶ &nbsp; Generate & Play
  </button>

  <button
    class="mk-audio-stop"
    type="button"
    onclick="stopAudio()"
  >
    ■ &nbsp; Stop Playback
  </button>

  <p class="mk-audio-note">
    Review your voice settings and script before generating your audio.
  </p>

</section>


      <!-- PREVIEW -->
      <section class="mk-audio-panel" style="margin-top:18px;">

        <div class="mk-audio-panel-title">
          <h3>03. Audio Preview</h3>
          <span class="mk-audio-tag">LIVE STATUS</span>
        </div>

        <div class="mk-audio-preview">

          <div class="mk-audio-wave" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </div>

          <strong>Ready for playback</strong>

          <p>
            Your spoken narration will play here.
            Enter a script and select Generate & Play.
          </p>

        </div>

        <p id="audioStatus" class="mk-audio-status">
          Waiting for your script...
        </p>

        <audio
          id="generatedAudio"
          controls
          style="display:none;width:100%;margin-top:15px;"
        ></audio>

        <a
          id="downloadAudio"
          style="display:none;margin-top:15px;color:#ff4545;"
          download="makora-audio.wav"
        >
          Download Audio
        </a>

      </section>
            <!-- DOWNLOAD AUDIO -->
      <section class="mk-audio-panel mk-audio-download-panel">

        <div class="mk-audio-panel-title">
          <h3>Download Audio</h3>
          <span class="mk-audio-tag">EXPORT</span>
        </div>

        <div class="mk-audio-download-content">

          <div class="mk-audio-download-icon">
            <span>↓</span>
          </div>

          <div class="mk-audio-download-info">
            <strong>Your audio file</strong>
            <p>Generate your narration to make it available for download.</p>
          </div>

          <span class="mk-audio-download-status">
            NOT READY
          </span>

        </div>

        <div class="mk-audio-download-details">

          <div>
            <span>FILE NAME</span>
            <strong>makora-audio</strong>
          </div>

          <div>
            <span>FORMAT</span>
            <strong>Provider output</strong>
          </div>

          <div>
            <span>FILE SIZE</span>
            <strong>—</strong>
          </div>

        </div>

        <button
          type="button"
          class="mk-audio-download-button"
          disabled
        >
          <span>↓</span> Download Audio
        </button>

        <p class="mk-audio-download-note">
          Your download will become available after audio generation.
        </p>

      </section>
      <!-- AUDIO HISTORY BUTTON -->
<button
  type="button"
  class="mk-audio-history-button"
  onclick="showAudioHistory()"
>
  <span class="mk-audio-history-icon">◷</span>

  <span class="mk-audio-history-text">
    <strong>Audio Generation History</strong>
    <small>View your previously generated audio files</small>
  </span>

  <span class="mk-audio-history-arrow">→</span>
</button>
      

    </div>
  `;

  loadAudioVoices();

  const audioText = document.getElementById("audioText");
  const audioRate = document.getElementById("audioRate");
  const audioPitch = document.getElementById("audioPitch");
  const characterCount = document.getElementById("audioCharacterCount");
  const settingsInfo = document.getElementById("audioSettingsInfo");

  function updateAudioSettings() {
    document.getElementById("audioRateValue").textContent =
      Number(audioRate.value).toFixed(1) + "×";

    document.getElementById("audioPitchValue").textContent =
      Number(audioPitch.value).toFixed(1);

    settingsInfo.textContent =
      `Speed: ${audioRate.value}× | Pitch: ${audioPitch.value}`;
  }

  audioText.addEventListener("input", () => {
    characterCount.textContent =
      `${audioText.value.length} characters`;
  });

  audioRate.addEventListener("input", updateAudioSettings);
  audioPitch.addEventListener("input", updateAudioSettings);

  updateAudioSettings();
}


function loadAudioVoices() {
  const voiceSelect = document.getElementById("audioVoice");
  const languageSelect = document.getElementById("audioLanguage");

  if (!voiceSelect || !languageSelect ||
      !("speechSynthesis" in window)) return;

  function populateVoices() {
    const voices = speechSynthesis.getVoices();
    const selectedLanguage = languageSelect.value;
    const previousVoice = voiceSelect.value;

    const filteredVoices = selectedLanguage === "all"
      ? voices
      : voices.filter(voice =>
          voice.lang.toLowerCase().startsWith(selectedLanguage)
        );

    voiceSelect.innerHTML =
      '<option value="">Default voice</option>';

    filteredVoices.forEach(voice => {
      const index = voices.indexOf(voice);
      const option = document.createElement("option");

      option.value = index;
      option.textContent = `${voice.name} (${voice.lang})`;

      voiceSelect.appendChild(option);
    });

    if (filteredVoices.length === 0) {
      voiceSelect.innerHTML =
        '<option value="">No voices available for this language</option>';
    } else if (
      [...voiceSelect.options].some(option =>
        option.value === previousVoice
      )
    ) {
      voiceSelect.value = previousVoice;
    }
  }

  languageSelect.addEventListener("change", populateVoices);

  populateVoices();
  speechSynthesis.onvoiceschanged = populateVoices;
}

async function generateAudio() {
  const text = document.getElementById("audioText").value.trim();
  const status = document.getElementById("audioStatus");

  if (!text) {
    status.textContent = "Please enter some text.";
    return;
  }

  status.textContent = "Preparing audio...";

  if (!("speechSynthesis" in window)) {
    status.textContent = "Speech synthesis is unavailable.";
    return;
  }

  try {
    speechSynthesis.cancel();

    const voices = speechSynthesis.getVoices();
    const selectedVoice =
      document.getElementById("audioVoice").value;

    const utterance = new SpeechSynthesisUtterance(text);

const selectedLanguage =
  document.getElementById("audioLanguage").value;

const languageCodes = {
  en: "en-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  te: "te-IN"
};

utterance.lang =
  languageCodes[selectedLanguage] || navigator.language;

utterance.rate =
  Number(document.getElementById("audioRate").value);

utterance.pitch =
  Number(document.getElementById("audioPitch").value);
    if (selectedVoice !== "" && voices[Number(selectedVoice)]) {
      
     
      utterance.voice = voices[Number(selectedVoice)];
      utterance.lang = voices[Number(selectedVoice)].lang;
   }

    utterance.onstart = () => {
      status.textContent =
        "Speaking. Recording support is required for downloading.";
    };

    utterance.onend = () => {
      status.textContent =
        "Speech finished. Browser speech cannot automatically be saved as an MP3 or WAV file.";
    };

    utterance.onerror = () => {
      status.textContent = "Audio generation failed.";
    };

    speechSynthesis.speak(utterance);

  } catch (error) {
    status.textContent = "Could not generate audio.";
    console.error(error);
  }
}

function stopAudio() {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  const status = document.getElementById("audioStatus");

  if (status) {
    status.textContent = "Audio stopped.";
  }
  showChatInput(false);
}

// =====================================
// MAKORA MESSAGE ACTIONS
// =====================================

// COPY AI RESPONSE
async function copyAssistantMessage(index, button) {
  const message = currentMessages[index];

  if (!message || message.role !== "assistant") return;

  const text = message.content;

  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";

    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  const original = button.innerHTML;
  button.textContent = "✓ Copied";

  setTimeout(() => {
    button.innerHTML = original;
  }, 1500);
}


// SPEAK AI RESPONSE
function speakAssistantMessage(index, button) {
  const message = currentMessages[index];

  if (!message || message.role !== "assistant") return;
  if (!("speechSynthesis" in window)) {
    alert("Speech is not supported by this browser.");
    return;
  }

  // Clicking again stops the current speech.
  if (
    window.speechSynthesis.speaking &&
    window.makoraSpeakingMessageIndex === index
  ) {
    window.speechSynthesis.cancel();
    window.makoraSpeakingMessageIndex = null;
    button.textContent = "◖)) Speak aloud";
    return;
  }

  // Stop any previous response before starting another.
  window.speechSynthesis.cancel();

  const plainText = message.content
    .replace(/```[\s\S]*?```/g, " Code block. ")
    .replace(/[#*_`~]/g, "")
    .replace(/\n+/g, ". ");

  const utterance = new SpeechSynthesisUtterance(plainText);

  utterance.lang = navigator.language || "en-IN";
  utterance.rate = 1;
  utterance.pitch = 1;

  window.makoraSpeakingMessageIndex = index;

  utterance.onend = () => {
    window.makoraSpeakingMessageIndex = null;
    button.textContent = "◖)) Speak aloud";
  };

  utterance.onerror = () => {
    window.makoraSpeakingMessageIndex = null;
    button.textContent = "◖)) Speak aloud";
  };

  button.textContent = "■ Stop";

  window.speechSynthesis.speak(utterance);
}


// EXPORT INDIVIDUAL AI RESPONSE
function exportAssistantMessage(index) {
  const message = currentMessages[index];

  if (!message || message.role !== "assistant") return;

  const blob = new Blob(
    [message.content],
    { type: "text/plain;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download =
    "makora-ai-response-" + (index + 1) + ".txt";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


// REGENERATE INDIVIDUAL AI RESPONSE
async function regenerateAssistantMessage(index) {
  const message = currentMessages[index];

  if (!message || message.role !== "assistant") return;
  if (message.content === "Thinking...") return;

  // Find the original user prompt immediately before this response.
  let prompt = "";

  for (let i = index - 1; i >= 0; i--) {
    if (currentMessages[i].role === "user") {
      prompt = currentMessages[i].content;
      break;
    }
  }

  if (!prompt) {
    alert("Could not find the original user message.");
    return;
  }

  const previousContent = message.content;

  message.content = "Thinking...";
  renderMessages();

  try {
    const { data: { session } } =
      await supabaseClient.auth.getSession();

    if (!session) {
      throw new Error("Please log in again.");
    }

    const response = await fetch(
      "https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ message: prompt })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "Regeneration failed.");
    }

    message.content =
      data.reply || "I couldn't generate a reply.";

    await logMakoraActivity({
      action: "AI Chat Response Regenerated",
      category: "ai",
      status: "success",
      description: "An AI chat response was regenerated."
    });

  } catch (error) {
    message.content = previousContent;

    console.error("Makora regeneration error:", error);
    alert(error.message || "Could not regenerate this response.");
  }

  renderMessages();

  try {
    await saveCurrentChat();
  } catch (error) {
    alert("The response was generated, but could not be saved: " + error.message);
  }
}
function showAudioHistory() {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div class="mk-audio-history-page">

      <button
        class="mk-audio-history-back"
        onclick="showAudioGenerator()"
      >
        ← Back to Audio Generator
      </button>

      <div class="mk-audio-history-heading">
        <span>MAKORA AUDIO STUDIO</span>
        <h1>Generation History</h1>
        <p>Manage and revisit your generated audio.</p>
      </div>

      <div class="mk-audio-history-empty">

        <div class="mk-audio-history-empty-icon">◷</div>

        <h3>No audio history yet</h3>

        <p>
          Your generated audio files will appear here
          once audio generation and history storage are connected.
        </p>

        <button onclick="showAudioGenerator()">
          Create Your First Audio
        </button>

      </div>

    </div>
  `;

  showChatInput(false);
}
async function sendMessage() {
  const input = document.getElementById("chatInput");
  const message = input.value.trim();

  if (!message) return;

  currentMessages.push({ role: "user", content: message });
  input.value = "";

  // Show a temporary reply while the AI is working.
  currentMessages.push({
    role: "assistant",
    content: "Thinking..."
  });
  renderMessages();

  try {
    
    
    const { data: { session } } =
      
      await supabaseClient.auth.getSession();

    if (!session) {
      
      alert("Please log in again.");
    return;
   }

    const response = await fetch("https://black-boat-3f22ai-youtuber-api.kapil20122504.workers.dev/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`
      },
      body: JSON.stringify({ message })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.reply || "The AI request failed.");
    }

    // Replace the temporary reply with the real AI response.
    currentMessages[currentMessages.length - 1].content =
      data.reply || "I couldn't generate a reply.";
    await logMakoraActivity({
  action: "AI Chat Response Generated",
  category: "ai",
  status: "success",
  description: "Makora successfully completed an AI chat request."
});
  } catch (error) {
  currentMessages[currentMessages.length - 1].content =
    error.message || "Request failed.";

  console.error(error);

  await logMakoraActivity({
    action: "AI Chat Request Failed",
    category: "ai",
    status: "failed",
    description: "Makora could not complete an AI chat request.",
    error_message: error.message || "Unknown AI request error."
  });
}

  renderMessages();

  try {
    await saveCurrentChat();
  } catch (error) {
    alert("The AI replied, but the chat could not be saved: " + error.message);
  }
}
function toggleMute() {
  const button = document.getElementById("muteButton");
  button.textContent = button.textContent.includes("Mute")
    ? "🔇 Unmute"
    : "🔊 Mute";
}

function startVoice() {
  alert("Voice input will be added in a later step.");
}  

async function logout() {
  clearSensitiveAccountFields();
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  // Clear account identity.
  activeWorkspaceUserId = null;
  settingsUserId = null;

  // Clear previous account's chat state.
  currentChatId = null;
  currentMessages = [];

  // Clear profile information.
  document.getElementById("settingsDisplayName").textContent = "Not logged in";
  document.getElementById("settingsEmail").textContent = "Not logged in";
  document.getElementById("settingsVerification").textContent = "Unavailable";
  document.getElementById("settingsCreatedAt").textContent = "Unavailable";

  // Clear wallet display.
  document.getElementById("creditBalance").textContent = "—";
  document.getElementById("creditTransactions").textContent = "";
  document.getElementById("creditWalletStatus").textContent = "";

  // Reset workspace panels.
  document.getElementById("settingsPanel").classList.add("hidden");
  document.querySelector(".chat-main").classList.remove("hidden");

  renderMessages();

  document.querySelectorAll(".menu-item").forEach(item => {
    item.classList.remove("active");
  });

  // Return to welcome page.
  document.getElementById("navLogout").classList.add("hidden");
    document.getElementById("headerCredits").classList.add("hidden");
  document.getElementById("navLogin").classList.remove("hidden");

  showPage("welcome");
}
let settingsUserId = null;

function settingsStorageKey() {
  return settingsUserId
    ? `aiYoutuberSettings_${settingsUserId}`
    : null;
}

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
}
  
function toggleThemeQuick() {
  const isLight = document.body.classList.contains("light-theme");
  const newTheme = isLight ? "dark" : "light";

  applyTheme(newTheme);

  if (settingsUserId) {
    const key = settingsStorageKey();
    const saved = JSON.parse(localStorage.getItem(key) || "{}");

    saved.theme = newTheme;
    localStorage.setItem(key, JSON.stringify(saved));

    document.getElementById("settingsTheme").value = newTheme;
  } else {
    const saved = JSON.parse(
      localStorage.getItem("welcomePreferences") || "{}"
    );

    saved.theme = newTheme;
    localStorage.setItem("welcomePreferences", JSON.stringify(saved));
    document.getElementById("welcomeTheme").value = newTheme;
  }
}
// =====================================
// MAKORA EDITOR MODE SELECTION
// =====================================
function deleteRecentVideo(index) {
  const recentVideos = JSON.parse(
    localStorage.getItem("makoraRecentVideos") || "[]"
  );

  recentVideos.splice(index, 1);

  localStorage.setItem(
    "makoraRecentVideos",
    JSON.stringify(recentVideos)
  );

  showEditor();
}
function showEditor() {
  const chatMessages = document.getElementById("chatMessages");

  const recentVideos = JSON.parse(
    localStorage.getItem("makoraRecentVideos") || "[]"
  );

  const escapeText = value => String(value).replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]
  );

  const formatDuration = seconds => {
    if (!Number.isFinite(seconds)) return "Unknown duration";

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return minutes + ":" + String(secs).padStart(2, "0");
  };

  chatMessages.innerHTML = `
    <style>
      .mk-editor-home {
        width: 100%;
        max-width: 1250px;
        margin: auto;
        padding: clamp(16px, 3vw, 32px);
        color: #f5f5f7;
        box-sizing: border-box;
      }

      .mk-home-heading {
        margin: 12px 0 24px;
      }

      .mk-home-heading h1 {
        font-size: clamp(25px, 4vw, 36px);
        margin-bottom: 9px;
      }

      .mk-home-heading p {
        color: #9999a5;
        line-height: 1.6;
        font-size: 14px;
      }

      .mk-home-actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 30px;
      }

      .mk-home-action {
        min-height: 105px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 18px;
        background: #17171e;
        color: white;
        border: 1px solid #353540;
        border-radius: 15px;
        cursor: pointer;
        font-size: 15px;
        font-weight: 700;
      }

      .mk-home-action span {
        color: #ff4658;
        font-size: 27px;
      }

      .mk-home-action:hover {
        border-color: #ff4658;
        background: #21151a;
      }

      .mk-home-action:disabled {
        opacity: .5;
        cursor: not-allowed;
      }

      .mk-home-section {
        margin-top: 25px;
      }

      .mk-home-section h2 {
        font-size: 19px;
        margin-bottom: 14px;
      }

      .mk-home-video-list {
        display: grid;
        gap: 10px;
      }

      .mk-home-video {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 13px;
        background: #15151b;
        border: 1px solid #30303a;
        border-radius: 12px;
        min-width: 0;
      }

      .mk-home-video-icon {
        width: 48px;
        height: 42px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        background: #29202a;
        color: #ff5969;
        border-radius: 9px;
        font-size: 19px;
      }

      .mk-home-video-info {
        min-width: 0;
        flex: 1;
      }

      .mk-home-video-info strong {
        display: block;
        overflow-wrap: anywhere;
        font-size: 13px;
      }

      .mk-home-video-info p {
        color: #92929e;
        font-size: 11px;
        margin-top: 5px;
      }

      .mk-home-ai-card {
        margin-top: 28px;
        padding: clamp(17px, 3vw, 25px);
        background: linear-gradient(135deg, #241117, #141419);
        border: 1px solid #63303a;
        border-radius: 17px;
      }

      .mk-home-ai-card h2 {
        margin-bottom: 12px;
        font-size: 21px;
      }

      .mk-home-ai-card p {
        color: #c1b5b8;
        font-size: 13px;
        line-height: 1.7;
        margin-bottom: 15px;
      }

      .mk-home-ai-card button {
        background: #ed354b;
        border: none;
        border-radius: 9px;
        padding: 12px 17px;
        color: white;
        font-weight: 700;
        cursor: pointer;
      }

      .mk-home-empty {
        padding: 25px 15px;
        text-align: center;
        background: #15151b;
        border: 1px dashed #383842;
        border-radius: 12px;
        color: #9999a5;
        font-size: 13px;
      }

      body.light-theme .mk-editor-home {
        color: #202027;
      }

      body.light-theme .mk-home-action,
      body.light-theme .mk-home-video {
        background: white;
        color: #202027;
        border-color: #dedee5;
      }

      body.light-theme .mk-home-ai-card {
        background: #fff0f2;
        border-color: #ffc1c9;
      }

      body.light-theme .mk-home-ai-card p {
        color: #5c4247;
      }

      @media(max-width: 550px) {
        .mk-editor-home {
          padding: 16px 12px;
        }

        .mk-home-actions {
          gap: 9px;
        }

        .mk-home-action {
          min-height: 85px;
          flex-direction: column;
          gap: 6px;
          padding: 12px 6px;
          font-size: 12px;
        }
      }
      .mk-home-lower {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 18px;
  align-items: start;
  margin-top: 25px;
}

.mk-home-explanation {
  background: #15151b;
  border: 1px solid #30303a;
  border-radius: 15px;
  padding: 18px;
  min-width: 0;
}

.mk-home-explanation h2 {
  font-size: 19px;
  margin: 0 0 12px;
}

.mk-home-explanation > p {
  color: #aaaab5;
  font-size: 13px;
  line-height: 1.75;
}

.mk-editor-preview {
  margin-top: 17px;
  padding: 12px;
  background: #0b0b10;
  border: 1px solid #30303a;
  border-radius: 12px;
}

.mk-editor-preview h3 {
  font-size: 14px;
  margin: 0 0 9px;
}

.mk-preview-picture {
  height: 105px;
  border-radius: 8px;
  background: #202027;
  border: 1px solid #393943;
  padding: 9px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  overflow: hidden;
}

.mk-preview-screen {
  flex: 1;
  display: grid;
  place-items: center;
  background: #08080c;
  color: #ff5264;
  font-size: 25px;
  border-radius: 5px;
}

.mk-preview-timeline {
  height: 12px;
  background: repeating-linear-gradient(
    90deg,
    #8e3544 0 22px,
    #353541 22px 26px
  );
  border-radius: 3px;
}

.mk-preview-ai {
  height: 105px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}

.mk-preview-ai > div {
  background: #202027;
  border: 1px solid #393943;
  border-radius: 7px;
  padding: 8px;
  color: #aaaab5;
  font-size: 10px;
  overflow: hidden;
}

.mk-preview-ai .mk-ai-visual {
  display: grid;
  place-items: center;
  color: #ff5264;
  font-size: 25px;
  background: #0b0b10;
}

@media(max-width: 750px) {
  .mk-home-lower {
    grid-template-columns: 1fr;
  }
}

body.light-theme .mk-home-explanation {
  background: white;
  border-color: #dedee5;
}

body.light-theme .mk-editor-preview {
  background: #f5f5f7;
}
.mk-home-video-delete {
  flex-shrink: 0;
  padding: 8px 11px;
  border: 1px solid #71313b;
  border-radius: 7px;
  background: transparent;
  color: #ff5264;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.mk-home-video-delete:active {
  background: rgba(255, 48, 64, 0.12);
}
    </style>

    <div class="mk-editor-home">

      <div class="mk-home-heading">
        <h1>Makora Editor Studio</h1>
        <p>
          Your workspace for editing videos and creating
          content with manual tools or AI assistance.
        </p>
      </div>

      <div class="mk-home-actions">

        <button class="mk-home-action"
                onclick="showManualEditor()">
          <span>＋</span>
          New Video
        </button>

        <button class="mk-home-action"
        onclick="showPhotoEditor()">
  <span>＋</span>
  New Photo
</button>

      </div>
      <div class="mk-home-lower">

  <!-- LEFT: VIDEO HISTORY -->

  <section class="mk-home-section">
    <h2>Previous Videos</h2>

    <div class="mk-home-video-list">

      ${
        recentVideos.length
          ? recentVideos.map((item, index)=> `
              <div class="mk-home-video">
                <div class="mk-home-video-icon">▶</div>

                <div class="mk-home-video-info">
                  <strong>${escapeText(item.name)}</strong>
                  <p>
                    ${escapeText(item.createdAt)}
                    · ${formatDuration(item.duration)}
                  </p>
                </div>
                <button
                type="button"
                class="mk-home-video-delete"
                onclick="deleteRecentVideo(${index})">
                Delete
                </button>
              </div>
            `).join("")
          : `
              <div class="mk-home-empty">
                No previous videos yet.
                <p>Start a new video project to see it here.</p>
              </div>
            `
      }

    </div>
  </section>


  <!-- RIGHT: EXPLANATION -->

  <section class="mk-home-explanation">

    <h2>About Makora Editor Studio</h2>

    <p>
      Makora Editor Studio has two editors — Manual and AI.
      The Manual Editor will be a workspace for editors who
      want to edit videos or photos manually using editing
      tools.
    </p>

    <!-- MANUAL EDITOR VISUAL -->

    <div class="mk-editor-preview">

      <h3>✂ Manual Editor</h3>

      <div class="mk-preview-picture">
        <div class="mk-preview-screen">▶</div>
        <div class="mk-preview-timeline"></div>
      </div>

      <p>
        Edit your videos using a timeline, trimming,
        audio, text, effects, filters and other tools.
      </p>

    </div>


    <!-- AI EDITOR VISUAL -->

    <div class="mk-editor-preview">

      <h3>✦ AI Editor</h3>

      <p>
        The AI Editor is Makora's AI agent that edits
        your video or photo using prompts. It does not
        generate new AI content; it edits your existing
        content according to your wishes.
      </p>

      <div class="mk-preview-ai">

        <div>
          <strong>Your instructions</strong>
          <p>Describe the changes you want...</p>
        </div>

        <div class="mk-ai-visual">
          ✦
        </div>

      </div>
      <p>Changing between ai and maunal editor will be in the editor workspace.</p>
      

      <p>
        
        You can edit the same video using both methods
        and change it in the video editing workspace.
      </p>

    </div>

  </section>

</div>

      
    </div>
  `;

  showChatInput(false);
}


let mkPhotoCurrentImage = null;
let mkPhotoCurrentUrl = null;

function showPhotoEditor() {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
  <style>
    .mk-photo-editor {
      --pe-bg: #09090d;
      --pe-panel: #121218;
      --pe-border: #292932;
      --pe-text: #f5f5f7;
      --pe-muted: #92929e;
      --pe-red: #ef4444;

      width: 100%;
      min-height: 85vh;
      color: var(--pe-text);
      background: var(--pe-bg);
      border: 1px solid var(--pe-border);
      border-radius: 16px;
      overflow: hidden;
      font-family: Inter, sans-serif;
      box-sizing: border-box;
    }

    .mk-photo-editor * {
      box-sizing: border-box;
    }

    .mk-pe-topbar {
      min-height: 58px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid var(--pe-border);
      background: #101015;
    }

    .mk-pe-top-left,
    .mk-pe-top-right {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .mk-pe-icon {
      width: 36px;
      height: 36px;
      border: 1px solid var(--pe-border);
      border-radius: 9px;
      background: #191920;
      color: white;
      font-size: 17px;
      cursor: pointer;
    }

    .mk-pe-brand {
      font-size: 15px;
      font-weight: 750;
      letter-spacing: .3px;
    }

    .mk-pe-brand span {
      color: var(--pe-red);
    }

    .mk-pe-filename {
      color: var(--pe-muted);
      font-size: 11px;
      max-width: 100px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mk-pe-export {
      border: 0;
      border-radius: 9px;
      padding: 10px 15px;
      color: white;
      background: #dc303f;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .mk-pe-stage {
      min-height: 390px;
      height: min(58vh, 620px);
      padding: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
      background-color: #08080b;
      background-image:
        linear-gradient(45deg,#15151b 25%,transparent 25%),
        linear-gradient(-45deg,#15151b 25%,transparent 25%),
        linear-gradient(45deg,transparent 75%,#15151b 75%),
        linear-gradient(-45deg,transparent 75%,#15151b 75%);
      background-size: 22px 22px;
      background-position: 0 0,0 11px,11px -11px,-11px 0;
    }

    .mk-pe-empty {
      text-align: center;
      max-width: 280px;
      padding: 25px;
    }

    .mk-pe-empty-icon {
      width: 65px;
      height: 65px;
      margin: 0 auto 16px;
      display: grid;
      place-items: center;
      border: 1px solid #493038;
      border-radius: 19px;
      background: #211318;
      color: #ff5364;
      font-size: 27px;
    }

    .mk-pe-empty h3 {
      margin: 0 0 8px;
      font-size: 18px;
    }

    .mk-pe-empty p {
      color: var(--pe-muted);
      font-size: 12px;
      line-height: 1.6;
    }

    .mk-pe-import {
      margin-top: 13px;
      padding: 12px 20px;
      border: 0;
      border-radius: 9px;
      color: white;
      background: #df3545;
      font-weight: 700;
      cursor: pointer;
    }

    .mk-pe-image {
  display: none;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  min-width: 0;
  min-height: 0;
  object-fit: contain;
  object-position: center;
  flex: 0 1 auto;
  align-self: center;
  border-radius: 4px;
  background: transparent;
  box-shadow: 0 12px 45px #0008;
}

.mk-pe-stage.has-image {
  padding: 18px;
  align-items: center;
  justify-content: center;
}

.mk-pe-stage.has-image .mk-pe-image {
  display: block;
  max-width: 100%;
  max-height: 100%;
}


    .mk-pe-stage-info {
      position: absolute;
      bottom: 10px;
      left: 12px;
      color: #aaa;
      font-size: 10px;
      background: #0009;
      padding: 6px 9px;
      border-radius: 6px;
    }

    .mk-pe-workspace {
      border-top: 1px solid var(--pe-border);
      background: #101015;
    }

    .mk-pe-toolbar {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 10px;
      overflow-x: auto;
      scrollbar-width: none;
      border-bottom: 1px solid var(--pe-border);
    }

    .mk-pe-tool {
      flex: 1 0 65px;
      min-width: 65px;
      padding: 10px 5px;
      border: 1px solid transparent;
      border-radius: 9px;
      background: transparent;
      color: var(--pe-muted);
      font-size: 11px;
      cursor: pointer;
    }

    .mk-pe-tool span {
      display: block;
      margin-bottom: 6px;
      font-size: 19px;
    }

    .mk-pe-tool.active {
      color: white;
      background: #29151a;
      border-color: #71313b;
    }

    .mk-pe-tool.active span {
      color: #ff5264;
    }

    .mk-pe-control-panel {
      min-height: 105px;
      padding: 16px;
    }

    .mk-pe-panel-heading {
      margin: 0 0 7px;
      font-size: 13px;
      font-weight: 700;
    }

    .mk-pe-panel-description {
      margin: 0;
      color: var(--pe-muted);
      font-size: 11px;
      line-height: 1.6;
    }

    .mk-pe-status {
      padding: 9px 14px;
      color: var(--pe-muted);
      font-size: 10px;
      border-top: 1px solid var(--pe-border);
    }

    body.light-theme .mk-photo-editor {
      --pe-bg: #f4f4f7;
      --pe-panel: #fff;
      --pe-border: #dedee5;
      --pe-text: #17171d;
      --pe-muted: #777783;
      background: var(--pe-bg);
      color: var(--pe-text);
    }

    body.light-theme .mk-pe-topbar,
    body.light-theme .mk-pe-workspace {
      background: #fff;
    }

    body.light-theme .mk-pe-icon {
      color: #222;
      background: #f3f3f6;
    }

    body.light-theme .mk-pe-tool.active {
      color: #bd2638;
      background: #fff0f2;
      border-color: #efb9c0;
    }

    @media(max-width:600px) {
      .mk-photo-editor {
        border-radius: 11px;
      }

      .mk-pe-topbar {
        padding: 9px;
      }

      .mk-pe-stage {
        min-height: 330px;
        height: 48vh;
        padding: 10px;
      }

      .mk-pe-brand {
        font-size: 13px;
      }

      .mk-pe-filename {
        max-width: 65px;
      }

      .mk-pe-export {
        padding: 9px 11px;
      }

      .mk-pe-tool {
        flex: 0 0 67px;
      }
    }
    
/* FIX 1: Keep Export fully visible */
.mk-pe-topbar {
  width: 100%;
  min-width: 0;
  padding: 9px 8px;
  gap: 5px;
}

.mk-pe-top-left {
  flex: 1 1 auto;
  min-width: 0;
  gap: 5px;
}

.mk-pe-top-right {
  flex: 0 0 auto;
  gap: 5px;
}

.mk-pe-filename {
  display: none;
}

.mk-pe-icon {
  flex: 0 0 34px;
  width: 34px;
  height: 36px;
  padding: 0;
}

.mk-pe-export {
  flex: 0 0 auto;
  padding: 9px 10px;
  white-space: nowrap;
  font-size: 11px;
}

/* FIX 2: Centre the back arrow */
.mk-pe-top-left > .mk-pe-icon {
  display: grid;
  place-items: center;
  text-align: center;
  line-height: 1;
}

.mk-pe-panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.mk-pe-panel-title > span {
  color: #ef4444;
  font-size: 9px;
  letter-spacing: 1px;
  font-weight: 800;
}

.mk-pe-section {
  padding: 15px 0;
  border-top: 1px solid var(--pe-border);
}

.mk-pe-section h4 {
  margin: 0 0 14px;
  font-size: 12px;
  font-weight: 750;
}

.mk-pe-control {
  margin: 17px 0;
}

.mk-pe-control-label {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 11px;
  color: var(--pe-muted);
}

.mk-pe-control input[type="range"] {
  width: 100%;
  accent-color: #ef4444;
}

.mk-pe-action,
.mk-pe-filter-option {
  padding: 11px 13px;
  margin: 4px;
  border: 1px solid var(--pe-border);
  border-radius: 8px;
  background: var(--pe-panel);
  color: var(--pe-text);
  font-size: 11px;
  cursor: pointer;
}

.mk-pe-action:active,
.mk-pe-filter-option:active {
  border-color: #ef4444;
}

.mk-pe-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0,1fr));
  gap: 7px;
}

.mk-pe-filter-option {
  margin: 0;
  min-height: 55px;
}

.mk-pe-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 14px 0;
  color: var(--pe-muted);
  font-size: 11px;
}

.mk-pe-field select,
.mk-pe-text-input {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--pe-border);
  border-radius: 8px;
  background: var(--pe-panel);
  color: var(--pe-text);
  font-size: 12px;
}

.mk-pe-layer-placeholder,
.mk-pe-history-placeholder {
  padding: 22px 12px;
  text-align: center;
  border: 1px dashed var(--pe-border);
  border-radius: 10px;
  color: var(--pe-muted);
  font-size: 11px;
}

.mk-pe-history-placeholder span {
  display: block;
  font-size: 25px;
  margin-bottom: 10px;
}

.mk-pe-history-placeholder p {
  margin-bottom: 0;
}

.mk-pe-note {
  color: var(--pe-muted);
  font-size: 11px;
  line-height: 1.6;
}

.mk-pe-control-panel {
  max-height: 55vh;
  overflow-y: auto;
  overscroll-behavior: contain;
}

#mkPeExportOverlay {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: #08080c;
  color: #f5f5f7;
  overflow-y: auto;
}

.mk-pe-export-screen {
  width: 100%;
  max-width: 650px;
  min-height: 100%;
  margin: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.mk-pe-export-header {
  display: flex;
  align-items: center;
  gap: 14px;
}

.mk-pe-export-header button {
  width: 38px;
  height: 38px;
  border: 1px solid #303039;
  border-radius: 9px;
  background: #17171e;
  color: white;
  font-size: 20px;
}

.mk-pe-export-header strong {
  flex: 1;
  font-size: 17px;
}

.mk-pe-export-header span {
  color: #ef4444;
  font-size: 10px;
  font-weight: 800;
}


.mk-pe-export-preview {
  width: 100%;
  height: 190px;
  min-height: 190px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: #191920;
  border: 1px solid #303039;
  border-radius: 12px;
  overflow: hidden;
}

.mk-pe-export-preview img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 5px;
}

.mk-pe-export-header,
.mk-pe-export-settings,
.mk-pe-export-settings h3,
.mk-pe-export-settings label {
  color: #ffffff !important;
}

.mk-pe-export-header strong {
  color: #ffffff !important;
  text-shadow: 0 1px 4px #000000;
}

.mk-pe-export-header span {
  color: #ff5264 !important;
}

.mk-pe-export-settings select,
.mk-pe-export-settings input {
  color: #ffffff;
  background-color: #191920;
}

.mk-pe-export-settings select option {
  background: #191920;
  color: #ffffff;
}

.mk-pe-export-settings label {
  font-weight: 600;
}


.mk-pe-export-settings {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.mk-pe-export-settings h3 {
  font-size: 15px;
}

.mk-pe-export-settings label {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12px;
  color: #aaaab5;
}

.mk-pe-export-settings select {
  width: 100%;
  padding: 13px;
  color: white;
  background: #17171e;
  border: 1px solid #303039;
  border-radius: 8px;
}

.mk-pe-export-settings input {
  width: 100%;
  accent-color: #ef4444;
}

.mk-pe-export-final {
  width: 100%;
  margin-top: auto;
  padding: 15px;
  border: 0;
  border-radius: 10px;
  background: #e63849;
  color: white;
  font-weight: 750;
}
/* Main photo crop overlay */
.mk-pe-main-crop-overlay {
  position: absolute;
  z-index: 10;
  box-sizing: border-box;
  pointer-events: none;
}

.mk-pe-main-crop-overlay[hidden] {
  display: none !important;
}

.mk-pe-main-crop-overlay #mkTransformCropFrame {
  position: absolute;
  inset: 8%;
  box-sizing: border-box;
  border: 1.5px solid #fff;
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.48);
  pointer-events: auto;
}

/* ==========================================
   MAKORA PHOTO EDITOR — PREMIUM UI FOUNDATION
   ========================================== */

.mk-photo-editor {
  --pe-bg: #0b0b10;
  --pe-panel: #14141c;
  --pe-surface: #1b1b25;
  --pe-border: rgba(255,255,255,.09);
  --pe-text: #f5f5f8;
  --pe-muted: #9999a8;
  --pe-red: #f04455;

  border: 1px solid var(--pe-border);
  border-radius: 20px;
  background:
    radial-gradient(
      ellipse at 50% -20%,
      rgba(240,68,85,.09),
      transparent 55%
    ),
    var(--pe-bg);
  box-shadow:
    0 25px 70px rgba(0,0,0,.25),
    inset 0 1px rgba(255,255,255,.035);
}

/* TOP BAR */

.mk-photo-editor .mk-pe-topbar {
  min-height: 68px;
  padding: 12px 18px;
  background: rgba(20,20,28,.96);
  border-bottom: 1px solid var(--pe-border);
  gap: 12px;
}

.mk-photo-editor .mk-pe-top-left,
.mk-photo-editor .mk-pe-top-right {
  gap: 10px;
}

.mk-photo-editor .mk-pe-brand {
  font-size: 15px;
  font-weight: 850;
  letter-spacing: 1.1px;
}

.mk-photo-editor .mk-pe-brand span {
  color: var(--pe-red);
  letter-spacing: 1.5px;
}

.mk-photo-editor .mk-pe-filename {
  max-width: 125px;
  padding-left: 11px;
  border-left: 1px solid var(--pe-border);
  font-size: 11px;
}

.mk-photo-editor .mk-pe-icon {
  width: 38px;
  height: 38px;
  border: 1px solid var(--pe-border);
  border-radius: 12px;
  background: var(--pe-surface);
  color: var(--pe-text);
  transition: .2s ease;
}

.mk-photo-editor .mk-pe-icon:hover {
  border-color: rgba(240,68,85,.55);
  background: rgba(240,68,85,.10);
  color: var(--pe-red);
}

.mk-photo-editor .mk-pe-export {
  min-height: 39px;
  padding: 0 19px;
  border-radius: 11px;
  background: linear-gradient(135deg,#ff5364,#d9273d);
  box-shadow: 0 5px 18px rgba(220,48,63,.22);
  letter-spacing: .2px;
  transition: .2s ease;
}

.mk-photo-editor .mk-pe-export:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

/* MAIN PHOTO CANVAS */

.mk-photo-editor .mk-pe-stage {
  min-height: 420px;
  height: min(62vh,680px);
  padding: 28px;
  background-color: #09090e;
  background-image:
    linear-gradient(45deg,#111119 25%,transparent 25%),
    linear-gradient(-45deg,#111119 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#111119 75%),
    linear-gradient(-45deg,transparent 75%,#111119 75%);
  background-size: 26px 26px;
  background-position:
    0 0,0 13px,13px -13px,-13px 0;
}

.mk-photo-editor .mk-pe-image {
  border-radius: 5px;
  box-shadow:
    0 18px 65px rgba(0,0,0,.55),
    0 0 0 1px rgba(255,255,255,.08);
}

.mk-photo-editor .mk-pe-stage-info {
  bottom: 14px;
  left: 14px;
  padding: 7px 11px;
  border: 1px solid rgba(255,255,255,.09);
  border-radius: 9px;
  background: rgba(12,12,17,.78);
  color: #d0d0d8;
  backdrop-filter: blur(12px);
  font-size: 10px;
  letter-spacing: .3px;
}

/* EMPTY CANVAS */

.mk-photo-editor .mk-pe-empty {
  max-width: 340px;
  padding: 32px 24px;
}

.mk-photo-editor .mk-pe-empty-icon {
  width: 76px;
  height: 76px;
  border: 1px solid rgba(240,68,85,.28);
  border-radius: 23px;
  background:
    linear-gradient(145deg,rgba(240,68,85,.17),rgba(240,68,85,.035));
  box-shadow: 0 12px 35px rgba(240,68,85,.08);
  font-size: 31px;
}

.mk-photo-editor .mk-pe-empty h3 {
  font-size: 19px;
  letter-spacing: -.3px;
}

.mk-photo-editor .mk-pe-empty p {
  font-size: 12px;
  line-height: 1.8;
}

.mk-photo-editor .mk-pe-import {
  min-height: 43px;
  padding: 0 23px;
  border-radius: 12px;
  background: linear-gradient(135deg,#fa4b5d,#d92c41);
  box-shadow: 0 8px 22px rgba(220,48,63,.19);
}

/* TOOL WORKSPACE */

.mk-photo-editor .mk-pe-workspace {
  border-top: 1px solid var(--pe-border);
  background: var(--pe-panel);
}

.mk-photo-editor .mk-pe-toolbar {
  gap: 8px;
  padding: 13px 14px;
  background: var(--pe-panel);
  border-bottom: 1px solid var(--pe-border);
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}

.mk-photo-editor .mk-pe-tool {
  position: relative;
  flex: 1 0 76px;
  min-width: 76px;
  min-height: 70px;
  padding: 11px 8px;
  border: 1px solid transparent;
  border-radius: 13px;
  background: transparent;
  color: var(--pe-muted);
  font-size: 11px;
  font-weight: 650;
  transition:
    background .2s ease,
    border-color .2s ease,
    color .2s ease,
    transform .2s ease;
}

.mk-photo-editor .mk-pe-tool span {
  margin-bottom: 8px;
  font-size: 22px;
  line-height: 1;
}

.mk-photo-editor .mk-pe-tool:hover {
  color: var(--pe-text);
  background: rgba(255,255,255,.045);
  border-color: var(--pe-border);
}

.mk-photo-editor .mk-pe-tool.active {
  color: #ff6877;
  background:
    linear-gradient(
      145deg,
      rgba(240,68,85,.17),
      rgba(240,68,85,.055)
    );
  border-color: rgba(240,68,85,.35);
  box-shadow: inset 0 1px rgba(255,255,255,.035);
}

.mk-photo-editor .mk-pe-tool.active span {
  color: #ff596c;
}

.mk-photo-editor .mk-pe-tool.active::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 30%;
  width: 40%;
  height: 2px;
  border-radius: 5px;
  background: var(--pe-red);
}

/* EDITING PANEL */

.mk-photo-editor .mk-pe-control-panel {
  min-height: 130px;
  padding: 22px;
  background: var(--pe-panel);
}

.mk-photo-editor .mk-pe-panel-heading {
  margin-bottom: 9px;
  color: var(--pe-text);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -.2px;
}

.mk-photo-editor .mk-pe-panel-description {
  color: var(--pe-muted);
  font-size: 12px;
  line-height: 1.8;
}

.mk-photo-editor .mk-pe-status {
  padding: 11px 17px;
  border-top: 1px solid var(--pe-border);
  background: rgba(255,255,255,.015);
  color: var(--pe-muted);
  font-size: 10px;
  letter-spacing: .25px;
}

/* LIGHT THEME */

body.light-theme .mk-photo-editor {
  --pe-bg: #f2f3f7;
  --pe-panel: #ffffff;
  --pe-surface: #f5f5f8;
  --pe-border: #e5e5ec;
  --pe-text: #191922;
  --pe-muted: #777786;

  background:
    radial-gradient(
      ellipse at 50% -20%,
      rgba(240,68,85,.055),
      transparent 55%
    ),
    var(--pe-bg);

  box-shadow:
    0 20px 55px rgba(30,30,50,.08),
    inset 0 1px #ffffff;
}

body.light-theme .mk-photo-editor .mk-pe-topbar {
  background: rgba(255,255,255,.96);
}

body.light-theme .mk-photo-editor .mk-pe-icon {
  background: #f6f6f9;
  color: #292934;
  border-color: #e7e7ed;
}

body.light-theme .mk-photo-editor .mk-pe-icon:hover {
  background: #fff0f2;
  color: #d52d42;
}

body.light-theme .mk-photo-editor .mk-pe-stage {
  background-color: #e7e8ed;
  background-image:
    linear-gradient(45deg,#dfe0e6 25%,transparent 25%),
    linear-gradient(-45deg,#dfe0e6 25%,transparent 25%),
    linear-gradient(45deg,transparent 75%,#dfe0e6 75%),
    linear-gradient(-45deg,transparent 75%,#dfe0e6 75%);
}

body.light-theme .mk-photo-editor .mk-pe-stage-info {
  background: rgba(255,255,255,.88);
  border-color: rgba(0,0,0,.07);
  color: #454552;
}

body.light-theme .mk-photo-editor .mk-pe-tool:hover {
  background: #f6f6f9;
}

body.light-theme .mk-photo-editor .mk-pe-tool.active {
  color: #c72d40;
  background: linear-gradient(145deg,#fff0f2,#fff8f9);
  border-color: #f0c4ca;
}

body.light-theme .mk-photo-editor .mk-pe-tool.active span {
  color: #d93248;
}

/* ACCESSIBILITY AND MOTION */

.mk-photo-editor button:focus-visible {
  outline: 2px solid var(--pe-red);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .mk-photo-editor *,
  .mk-photo-editor *::before,
  .mk-photo-editor *::after {
    scroll-behavior: auto !important;
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}

/* RESPONSIVE */

@media (max-width:600px) {
  .mk-photo-editor {
    border-radius: 15px;
  }

  .mk-photo-editor .mk-pe-topbar {
    min-height: 61px;
    padding: 9px 8px;
    gap: 5px;
  }

  .mk-photo-editor .mk-pe-top-left,
  .mk-photo-editor .mk-pe-top-right {
    gap: 5px;
  }

  .mk-photo-editor .mk-pe-brand {
    font-size: 12px;
    letter-spacing: .5px;
  }

  .mk-photo-editor .mk-pe-filename {
    max-width: 62px;
    font-size: 10px;
    padding-left: 6px;
  }

  .mk-photo-editor .mk-pe-icon {
    width: 33px;
    height: 33px;
    border-radius: 10px;
  }

  .mk-photo-editor .mk-pe-export {
    min-height: 35px;
    padding: 0 12px;
    font-size: 11px;
  }

  .mk-photo-editor .mk-pe-stage {
    min-height: 340px;
    height: 49vh;
    padding: 12px;
  }

  .mk-photo-editor .mk-pe-toolbar {
    gap: 7px;
    padding: 10px;
  }

  .mk-photo-editor .mk-pe-tool {
    flex: 0 0 76px;
    min-width: 76px;
    min-height: 68px;
  }

  .mk-photo-editor .mk-pe-control-panel {
    padding: 17px 14px;
  }
}

@media (min-width:601px) and (max-width:900px) {
  .mk-photo-editor .mk-pe-stage {
    height: 55vh;
  }

  .mk-photo-editor .mk-pe-control-panel {
    padding: 20px;
  }
}

/* ==========================================
   MAKORA — CINEMATIC MOTION DESIGN
   ========================================== */

.mk-photo-editor {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}

/* Moving ambient light */

.mk-photo-editor::before {
  content: "";
  position: absolute;
  z-index: 0;
  pointer-events: none;
  inset: -45%;
  background:
    radial-gradient(
      ellipse at 20% 15%,
      rgba(255,40,65,.13),
      transparent 28%
    ),
    radial-gradient(
      ellipse at 85% 65%,
      rgba(180,20,50,.10),
      transparent 30%
    );
  animation: mkStudioAmbient 16s ease-in-out infinite alternate;
}

.mk-photo-editor > * {
  position: relative;
  z-index: 1;
}

@keyframes mkStudioAmbient {
  0% {
    transform: translate3d(-3%, -2%, 0) rotate(0deg);
  }
  50% {
    transform: translate3d(3%, 2%, 0) rotate(5deg);
  }
  100% {
    transform: translate3d(-1%, 4%, 0) rotate(-4deg);
  }
}

/* Animated top-bar light trail */

.mk-photo-editor .mk-pe-topbar {
  position: relative;
  overflow: hidden;
}

.mk-photo-editor .mk-pe-topbar::after {
  content: "";
  position: absolute;
  left: -45%;
  bottom: 0;
  width: 45%;
  height: 2px;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent,
    #ff334e,
    #ff8791,
    transparent
  );
  box-shadow: 0 0 15px #ff334e;
  animation: mkRedTrail 7s linear infinite;
}

@keyframes mkRedTrail {
  0% {
    left: -45%;
  }
  100% {
    left: 110%;
  }
}

/* Cinematic canvas lighting */

.mk-photo-editor .mk-pe-stage {
  isolation: isolate;
}

.mk-photo-editor .mk-pe-stage::before {
  content: "";
  position: absolute;
  z-index: 0;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse at 50% 45%,
      rgba(255,255,255,.035),
      transparent 50%
    ),
    radial-gradient(
      ellipse at 15% 10%,
      rgba(240,45,65,.10),
      transparent 35%
    );
  animation: mkCanvasGlow 9s ease-in-out infinite alternate;
}

.mk-photo-editor .mk-pe-stage > * {
  position: relative;
  z-index: 1;
}

@keyframes mkCanvasGlow {
  from {
    opacity: .45;
    transform: scale(.96);
  }
  to {
    opacity: 1;
    transform: scale(1.04);
  }
}

/* Decorative canvas corner details */

.mk-photo-editor .mk-pe-stage::after {
  content: "";
  position: absolute;
  z-index: 2;
  inset: 13px;
  pointer-events: none;
  border: 1px solid rgba(255,255,255,.035);
  border-radius: 8px;
}

/* Premium floating tool surfaces */

.mk-photo-editor .mk-pe-toolbar {
  position: relative;
  background:
    linear-gradient(
      180deg,
      rgba(255,255,255,.025),
      transparent
    ),
    var(--pe-panel);
}

.mk-photo-editor .mk-pe-tool {
  overflow: hidden;
  transform: translateY(0);
}

.mk-photo-editor .mk-pe-tool::before {
  content: "";
  position: absolute;
  inset: 0;
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(
    120deg,
    transparent 15%,
    rgba(255,255,255,.10) 50%,
    transparent 85%
  );
  transform: translateX(-110%);
}

.mk-photo-editor .mk-pe-tool:hover::before {
  opacity: 1;
  animation: mkToolShine .7s ease;
}

@keyframes mkToolShine {
  to {
    transform: translateX(110%);
  }
}

.mk-photo-editor .mk-pe-tool.active {
  box-shadow:
    0 5px 22px rgba(240,50,75,.12),
    inset 0 0 18px rgba(240,50,75,.045);
}

.mk-photo-editor .mk-pe-tool.active span {
  text-shadow: 0 0 15px rgba(255,65,90,.55);
}

/* Editing panel entrance */

.mk-photo-editor .mk-pe-control-panel {
  position: relative;
  background:
    radial-gradient(
      ellipse at 0% 0%,
      rgba(240,50,75,.045),
      transparent 45%
    ),
    var(--pe-panel);
  animation: mkPanelReveal .35s ease both;
}

@keyframes mkPanelReveal {
  from {
    opacity: .65;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Panel heading accent */

.mk-photo-editor .mk-pe-panel-heading {
  position: relative;
  display: inline-block;
  padding-bottom: 9px;
}

.mk-photo-editor .mk-pe-panel-heading::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  width: 34px;
  height: 2px;
  border-radius: 5px;
  background: linear-gradient(90deg,#ff4058,transparent);
}

/* Smooth interaction */

.mk-photo-editor button {
  -webkit-tap-highlight-color: transparent;
}

.mk-photo-editor .mk-pe-import:active,
.mk-photo-editor .mk-pe-export:active {
  transform: scale(.97);
}

/* Light theme adjustments */

body.light-theme .mk-photo-editor::before {
  opacity: .48;
}

body.light-theme .mk-photo-editor .mk-pe-stage::before {
  background:
    radial-gradient(
      ellipse at 50% 45%,
      rgba(255,255,255,.12),
      transparent 50%
    ),
    radial-gradient(
      ellipse at 15% 10%,
      rgba(240,45,65,.055),
      transparent 35%
    );
}

body.light-theme .mk-photo-editor .mk-pe-stage::after {
  border-color: rgba(0,0,0,.06);
}

body.light-theme .mk-photo-editor .mk-pe-control-panel {
  background:
    radial-gradient(
      ellipse at 0% 0%,
      rgba(240,50,75,.035),
      transparent 45%
    ),
    #fff;
}

/* Reduced motion support */

@media (prefers-reduced-motion: reduce) {
  .mk-photo-editor::before,
  .mk-photo-editor .mk-pe-topbar::after,
  .mk-photo-editor .mk-pe-stage::before,
  .mk-photo-editor .mk-pe-tool::before,
  .mk-photo-editor .mk-pe-control-panel {
    animation: none !important;
  }
}
/* ======================================
   MAKORA PREVIEW — LAYOUT REPAIR
====================================== */

/* Hide the import screen after an image loads */
.mk-photo-editor .mk-pe-stage.has-image .mk-pe-empty {
  display: none !important;
}

/* Keep the canvas as a centred preview */
.mk-photo-editor .mk-pe-stage {
  position: relative !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  overflow: hidden !important;
}

/* Display the actual image at its natural proportions */
.mk-photo-editor .mk-pe-stage.has-image > #mkPeImage {
  position: relative !important;
  display: block !important;
  z-index: 2 !important;
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: contain !important;
  flex: 0 1 auto !important;
  margin: auto !important;
}

/* The crop overlay must sit ON the image,
   not become another flex item */
.mk-photo-editor .mk-pe-stage > #mkPeMainCropOverlay {
  position: absolute !important;
  z-index: 4 !important;
  margin: 0 !important;
  flex: none !important;
}

/* Keep canvas information in its corner */
.mk-photo-editor .mk-pe-stage > #mkPeDimensions {
  position: absolute !important;
  z-index: 5 !important;
  bottom: 14px !important;
  left: 14px !important;
  width: auto !important;
  height: auto !important;
  margin: 0 !important;
  flex: none !important;
  pointer-events: none !important;
}
/* Keep adjusted canvas centred */
.mk-photo-editor #mkPeAdjustedPreview {
  display: block;
  position: relative;
  z-index: 2;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  margin: auto;
  flex: 0 1 auto;
}

/* Crop frame follows the visible canvas */
.mk-photo-editor #mkPeMainCropOverlay {
  position: absolute !important;
  z-index: 5 !important;
  margin: 0 !important;
  flex: none !important;
  pointer-events: none;
}

.mk-photo-editor #mkPeMainCropOverlay #mkTransformCropFrame {
  pointer-events: auto;
}
/* ======================================
   FIX: REMOVE DUPLICATE PHOTO PREVIEW
====================================== */

/* When adjusted canvas exists, hide original image */
.mk-photo-editor #mkPeStage:has(#mkPeAdjustedPreview)
#mkPeImage {
  display: none !important;
}

/* Show only the adjusted canvas */
.mk-photo-editor #mkPeStage #mkPeAdjustedPreview {
  display: block !important;
  position: relative !important;
  z-index: 2 !important;
  width: auto !important;
  height: auto !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: contain !important;
  margin: auto !important;
}
/* RGB white ball — light theme visibility fix */
body.light-theme .mk-photo-editor .mk-rgb-channel.rgb-ball {
  background: #ffffff !important;
  border: 2px solid #55545c !important;
  box-shadow:
    0 0 0 2px rgba(0, 0, 0, 0.10),
    inset 0 0 0 1px #ffffff !important;
  opacity: 1 !important;
}

/* Keep the white ball visible when selected */
body.light-theme .mk-photo-editor
.mk-rgb-channel.rgb-ball.active {
  border: 2px solid #292832 !important;
  box-shadow:
    0 0 0 3px rgba(240, 68, 85, 0.22),
    inset 0 0 0 1px #ffffff !important;
}
  </style>

  <div class="mk-photo-editor">

    <header class="mk-pe-topbar">
      <div class="mk-pe-top-left">
        <button class="mk-pe-icon"
          onclick="showEditor()">←</button>

        <div class="mk-pe-brand">
          MAKORA <span>PHOTO</span>
        </div>

        <span class="mk-pe-filename"
          id="mkPeFilename">Untitled</span>
      </div>

      <div class="mk-pe-top-right">
        <button class="mk-pe-icon"
          title="Undo">↶</button>

        <button class="mk-pe-icon"
          title="Redo">↷</button>

        <button class="mk-pe-export"
  type="button"
  onclick="mkPhotoOpenExport()">
  Export
</button>
      </div>
    </header>

    <main class="mk-pe-stage" id="mkPeStage">

      <div class="mk-pe-empty">
        <div class="mk-pe-empty-icon">▧</div>

        <h3>Start editing your photo</h3>

        <p>
          Import an image to begin working
          inside the Makora editing workspace.
        </p>

        <button class="mk-pe-import"
          onclick="mkPhotoOpenImage()">
          Import Image
        </button>
      </div>

      <img id="mkPeImage"
        class="mk-pe-image"
        alt="Photo editing preview">
      <div
  class="mk-pe-main-crop-overlay"
  id="mkPeMainCropOverlay"
  hidden
>
  <div class="mk-pe-crop-outline" id="mkTransformCropFrame">

    <div class="mk-pe-crop-grid-lines">
      <span></span>
      <span></span>
      <span></span>
      <span></span>
    </div>

    <i class="mk-pe-crop-handle tl" data-handle="tl"></i>
    <i class="mk-pe-crop-handle tr" data-handle="tr"></i>
    <i class="mk-pe-crop-handle bl" data-handle="bl"></i>
    <i class="mk-pe-crop-handle br" data-handle="br"></i>

    <i class="mk-pe-crop-edge top" data-handle="top"></i>
    <i class="mk-pe-crop-edge bottom" data-handle="bottom"></i>
    <i class="mk-pe-crop-edge left" data-handle="left"></i>
    <i class="mk-pe-crop-edge right" data-handle="right"></i>

  </div>
</div>

      <div class="mk-pe-stage-info"
        id="mkPeDimensions">
        Canvas · No image
      </div>

    </main>

    <input type="file"
      id="mkPeFileInput"
      accept="image/jpeg,image/png,image/webp"
      hidden
      onchange="mkPhotoLoadImage(this)">

    <section class="mk-pe-workspace">

      
<nav class="mk-pe-toolbar" id="mkPeToolbar">

  <button class="mk-pe-tool active" onclick="mkPhotoSelectTool(this,'Transform')">
    <span>⌗</span>Transform
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Light')">
    <span>◐</span>Light
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Colour')">
    <span>◉</span>Colour
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Filters')">
    <span>◈</span>Filters
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Retouch')">
    <span>✧</span>Retouch
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Background')">
    <span>▧</span>Background
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Text')">
    <span>T</span>Text
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Layers')">
    <span>▱</span>Layers
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'Draw')">
    <span>✎</span>Draw
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'AI Tools')">
    <span>✦</span>AI Tools
  </button>

  <button class="mk-pe-tool" onclick="mkPhotoSelectTool(this,'History')">
    <span>↶</span>History
  </button>

  

</nav>

<div class="mk-pe-control-panel" id="mkPeControlPanel">
  <h3 class="mk-pe-panel-heading">Transform</h3>
  <p class="mk-pe-panel-description">
    Crop, rotate and resize your image.
  </p>
</div>


      <div class="mk-pe-status"
        id="mkPeStatus">
        Ready · No image loaded
      </div>

    </section>
  </div>
  `;

  showChatInput(false);
}

/* =====================================
   RESET ADJUSTMENTS FOR NEW PHOTO
===================================== */

function mkPhotoResetForNewImage() {

  // Clear all saved adjustment values.
  window.mkPhotoAdjustments = {};

  // Reset all adjustment sliders and displays.
  document.querySelectorAll(
    "#mkPeControlPanel .mk-pe-control"
  ).forEach(control => {

    const slider = control.querySelector(
      "input[type='range']"
    );

    const labels = control.querySelectorAll(
      ".mk-pe-control-label span"
    );

    if (slider) {
      slider.value = 0;
    }

    if (labels[1]) {
      labels[1].textContent =
        labels[0]?.textContent.trim().toLowerCase() === "hue"
          ? "0°"
          : "0";
    }

  });

}

function mkPhotoOpenImage() {
  document.getElementById("mkPeFileInput").click();
}

function mkPhotoLoadImage(input) {
  const file = input.files && input.files[0];

  if (!file) return;
  mkPhotoResetForNewImage();

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    alert("Please choose a JPG, PNG, or WEBP image.");
    input.value = "";
    return;
  }

  if (mkPhotoCurrentUrl) {
    URL.revokeObjectURL(mkPhotoCurrentUrl);
  }

  mkPhotoCurrentUrl = URL.createObjectURL(file);
  mkPhotoCurrentImage = file;

  const image = document.getElementById("mkPeImage");
  const stage = document.getElementById("mkPeStage");

  image.onload = function() {
    stage.classList.add("has-image");

    document.getElementById("mkPeFilename").textContent =
      file.name;

    document.getElementById("mkPeDimensions").textContent =
      image.naturalWidth + " × " + image.naturalHeight;

    document.getElementById("mkPeStatus").textContent =
      "Image loaded · " + file.name;
    mkPhotoApplyAdjustments();
  };

  image.onerror = function() {
    alert("Could not open this image.");
  };

  image.src = mkPhotoCurrentUrl;
  input.value = "";
}


function mkPhotoSelectTool(button, tool) {

  document.querySelectorAll(".mk-pe-tool").forEach(item => {
    item.classList.remove("active");
  });

  button.classList.add("active");

  const panel = document.getElementById("mkPeControlPanel");

  const slider = (name, min = 0, max = 100, value = 50) => `
    <div class="mk-pe-control">
      <div class="mk-pe-control-label">
        <span>${name}</span>
        <span>${value}</span>
      </div>
      <input type="range" min="${min}" max="${max}" value="${value}">
    </div>
  `;

  const action = (name) => `
    <button type="button" class="mk-pe-action">${name}</button>
  `;

  const section = (heading, content) => `
    <div class="mk-pe-section">
      <h4>${heading}</h4>
      ${content}
    </div>
  `;

  const select = (name, options) => `
    <label class="mk-pe-field">
      <span>${name}</span>
      <select>
        ${options.map(o => `<option>${o}</option>`).join("")}
      </select>
    </label>
  `;

  const panels = {

    "Transform": `
  <div class="mk-pe-transform">

    <div class="mk-pe-transform-header">
      <div>
        <h3>Transform</h3>
        <p>Crop, rotate and adjust perspective</p>
      </div>
      <button class="mk-pe-transform-reset" onclick="mkTransformReset()">
        Reset
      </button>
    </div>

    

    <div class="mk-pe-transform-toolbar">

      <button onclick="mkTransformSetMode('crop')" class="active" id="mkTransformCropTab">
        <span>▣</span>
        Crop
      </button>

      <button onclick="mkTransformSetMode('straighten')" id="mkTransformStraightenTab">
        <span>↗</span>
        Straighten
      </button>

      <button onclick="mkTransformSetMode('perspective')" id="mkTransformPerspectiveTab">
        <span>◇</span>
        Perspective
      </button>

    </div>

    <div class="mk-pe-transform-controls" id="mkTransformControls">

      <div class="mk-pe-transform-control-group">

        <div class="mk-pe-transform-control-heading">
          <span>Aspect Ratio</span>
        </div>

        <div class="mk-pe-aspect-ratios">

          <button onclick="mkTransformSetRatio('original')" class="active">Original</button>
          <button onclick="mkTransformSetRatio('free')">Free</button>
          <button onclick="mkTransformSetRatio('1:1')">1:1</button>
          <button onclick="mkTransformSetRatio('4:5')">4:5</button>
          <button onclick="mkTransformSetRatio('3:4')">3:4</button>
          <button onclick="mkTransformSetRatio('16:9')">16:9</button>
          <button onclick="mkTransformSetRatio('9:16')">9:16</button>

        </div>

      </div>

      <div class="mk-pe-transform-control-group">

        <div class="mk-pe-transform-control-heading">
          <span>Rotate</span>
          <span id="mkTransformRotationValue">0°</span>
        </div>

        <div class="mk-pe-transform-buttons">
          <button onclick="mkTransformRotate(-90)">↶ Rotate Left</button>
          <button onclick="mkTransformRotate(90)">↷ Rotate Right</button>
          <button onclick="mkTransformFlip('horizontal')">↔ Flip</button>
          <button onclick="mkTransformFlip('vertical')">↕ Flip</button>
        </div>

      </div>

      <div class="mk-pe-transform-control-group">

        <div class="mk-pe-transform-control-heading">
          <span>Straighten</span>
          <span id="mkTransformStraightenValue">0°</span>
        </div>

        <input
          type="range"
          id="mkTransformStraighten"
          min="-45"
          max="45"
          value="0"
          step="0.1"
          oninput="mkTransformUpdateStraighten(this.value)"
        >

      </div>

      <div class="mk-pe-transform-control-group">

        <div class="mk-pe-transform-control-heading">
          <span>Vertical Perspective</span>
          <span id="mkTransformVerticalValue">0</span>
        </div>

        <input
          type="range"
          id="mkTransformVertical"
          min="-100"
          max="100"
          value="0"
          oninput="mkTransformUpdatePerspective()"
        >

      </div>

      <div class="mk-pe-transform-control-group">

        <div class="mk-pe-transform-control-heading">
          <span>Horizontal Perspective</span>
          <span id="mkTransformHorizontalValue">0</span>
        </div>

        <input
          type="range"
          id="mkTransformHorizontal"
          min="-100"
          max="100"
          value="0"
          oninput="mkTransformUpdatePerspective()"
        >

      </div>

    </div>

    <div class="mk-pe-transform-footer">
      <button onclick="mkTransformCancel()">Cancel</button>
      <button onclick="mkTransformApply()">Done</button>
    </div>

  </div>
`,

    "Light": `
      ${section("Basic Light", `
        ${slider("Brightness",-100,100,0)}
        ${slider("Exposure",-100,100,0)}
        ${slider("Contrast",-100,100,0)}
      `)}
      ${section("Light Details", `
        ${slider("Highlights",-100,100,0)}
        ${slider("Shadows",-100,100,0)}
        ${slider("Whites",-100,100,0)}
        ${slider("Blacks",-100,100,0)}
      `)}
      ${action("Reset Light Adjustments")}
    `,

    "Colour": `
      ${section("Colour Intensity", `
        ${slider("Saturation",-100,100,0)}
        ${slider("Vibrance",-100,100,0)}
        ${slider("Hue",-180,180,0)}
      `)}
      ${section("Colour Temperature", `
        ${slider("Temperature",-100,100,0)}
        ${slider("Tint",-100,100,0)}
      `)}
      ${section("RGB Curves", `
  <div class="mk-rgb-curves">

    <div class="mk-rgb-channels">
  <button type="button" class="mk-rgb-channel active rgb-ball"
    data-rgb-channel="rgb" aria-label="RGB" title="RGB"></button>

  <button type="button" class="mk-rgb-channel red-ball"
    data-rgb-channel="red" aria-label="Red" title="Red"></button>

  <button type="button" class="mk-rgb-channel blue-ball"
    data-rgb-channel="blue" aria-label="Blue" title="Blue"></button>

  <button type="button" class="mk-rgb-channel green-ball"
    data-rgb-channel="green" aria-label="Green" title="Green"></button>
</div>

    <div class="mk-rgb-graph-wrap">
      <svg
        id="mkRGBGraph"
        viewBox="0 0 256 256"
        preserveAspectRatio="none"
        class="mk-rgb-graph"
      >
        <path class="mk-rgb-grid"
          d="M0 64H256 M0 128H256 M0 192H256
             M64 0V256 M128 0V256 M192 0V256"/>
        <path id="mkRGBCurve" class="mk-rgb-curve"
          d="M0 256 L256 0"/>
        <g id="mkRGBPoints">
          <circle cx="0" cy="256" r="5"/>
          <circle cx="256" cy="0" r="5"/>
        </g>
      </svg>
    </div>

    <div class="mk-rgb-graph-labels">
      <span>Shadows</span>
      <span>Midtones</span>
      <span>Highlights</span>
    </div>

    <button type="button" id="mkRGBReset">
      Reset channel
    </button>

    <p class="mk-rgb-help">
      Tap to add a point. Drag points to adjust the curve.
      Double-tap a point to remove it.
    </p>

  </div>
`)}
      ${section("HSL Controls", `
  ${select("Colour channel", [
    "Red","Orange","Yellow","Green",
    "Cyan","Blue","Purple","Magenta"
  ])}
  ${slider("HSL Hue",-100,100,0)}
  ${slider("HSL Saturation",-100,100,0)}
  ${slider("HSL Lightness",-100,100,0)}
`)}
    `,
"Filters": `
    ${section("Filter Library", `


  <div class="mk-pe-filter-grid">
${[
  {name:"Original",category:"All"},
  {name:"Warm",category:"Portrait"},
  {name:"Cool",category:"Cinema"},
  
  {name:"Matte",category:"Vintage"},
  {name:"Moody",category:"Cinema"},
  {name:"Sepia",category:"Vintage"},
  
  {name:"Vivid",category:"Classic"},
  {name:"Vivid Warm",category:"Portrait"},
  {name:"Vivid Cool",category:"Cinema"},
  
  {name:"Drama",category:"Cinema"},
  {name:"Dramatic Warm",category:"Cinema"},
  {name:"Dramatic Cool",category:"Cinema"},
  
  {name:"Fade",category:"Vintage"},
  {name:"Cinematic",category:"Cinema"},
  {name:"Vintage",category:"Vintage"},
  
  {name:"Soft",category:"Portrait"},
  {name:"Portrait",category:"Portrait"},
  {name:"Retro",category:"Vintage"},
  
  {name:"Noir",category:"Classic"},
  {name:"Mono",category:"Classic"},
  {name:"Silvertone",category:"Classic"},
  
   
].map(filter => `
      <button
        class="mk-pe-filter-option"
        type="button"
        data-filter-name="${filter.name}"
        data-filter-category="${filter.category}">

        <div class="mk-filter-thumbnail"
          data-filter-preview="${filter.name}">
          <canvas class="mk-filter-preview-canvas"></canvas>
        </div>

        <span class="mk-filter-name">${filter.name}</span>

      </button>
    `).join("")}

  </div>

  ${slider("Filter Intensity",0,100,100)}

`)}
      ${section("Effects", `
  ${slider("Grain",0,100,0)}
  ${slider("Blur",0,100,0)}
  ${slider("Sharpen",0,100,0)}
  ${slider("Vignette",0,100,0)}
  ${slider("Clarity",-100,100,0)}
  ${slider("Noise Reduction",0,100,0)}
  ${slider("Fade",0,100,0)}
`)}
    `,

    "Retouch": `
      ${section("Retouch Tools", `
        ${action("Healing Brush")}
        ${action("Blemish Removal")}
        ${action("Red-eye Correction")}
        ${action("Object Cleanup")}
        ${action("Skin Retouch")}
      `)}
      ${section("Brush Settings", `
        ${slider("Brush Size",1,200,30)}
        ${slider("Brush Softness",0,100,50)}
        ${slider("Strength",0,100,50)}
      `)}
    `,

    "Background": `
      ${section("Background Tools", `
        ${action("Remove Background")}
        ${action("Blur Background")}
        ${action("Replace Background")}
      `)}
      ${section("Background Options", `
        ${action("Transparent")}
        ${action("Choose Colour")}
        ${action("Use Image Background")}
      `)}
      ${section("Refinement", `
        ${slider("Edge Refinement",0,100,50)}
        ${slider("Feather",0,100,0)}
      `)}
    `,

    "Text": `
      ${section("Add Text", `
        <input class="mk-pe-text-input" type="text" placeholder="Enter your text">
        ${action("Add Text")}
      `)}
      ${section("Typography", `
        ${select("Font", ["Arial","Inter","Roboto","Georgia","Times New Roman","Courier New"])}
        ${slider("Font Size",8,200,40)}
        ${action("Text Colour")}
        ${action("Text Alignment")}
      `)}
      ${section("Text Styling", `
        ${action("Bold")}
        ${action("Italic")}
        ${action("Outline")}
        ${action("Shadow")}
        ${action("Curved Text")}
      `)}
    `,

    "Layers": `
      ${section("Composition", `
        ${action("Add Image Layer")}
        ${action("Add Text Layer")}
        ${action("Add Shape")}
        ${action("Add Sticker")}
      `)}
      ${section("Layer Properties", `
        ${slider("Opacity",0,100,100)}
        ${slider("Scale",10,200,100)}
        ${slider("Rotation",-180,180,0)}
      `)}
      ${section("Layer Arrangement", `
        ${action("Move Forward")}
        ${action("Move Backward")}
        ${action("Duplicate Layer")}
        ${action("Delete Layer")}
      `)}
      ${section("Layer List", `
        <div class="mk-pe-layer-placeholder">
          No additional layers yet.
        </div>
      `)}
    `,

    "Draw": `
      ${section("Drawing Tools", `
        ${action("Brush")}
        ${action("Eraser")}
        ${action("Pen")}
        ${action("Line")}
        ${action("Rectangle")}
        ${action("Circle")}
      `)}
      ${section("Brush Properties", `
        ${slider("Brush Size",1,100,10)}
        ${slider("Opacity",0,100,100)}
        ${action("Choose Colour")}
      `)}
    `,

    "AI Tools": `
      ${section("AI Image Tools", `
        ${action("AI Image Enhancement")}
        ${action("AI Upscaling")}
        ${action("AI Background Removal")}
        ${action("AI Object Removal")}
        ${action("AI Object Replacement")}
        ${action("AI Image Expansion")}
        ${action("AI Background Generation")}
        ${action("AI Style Transformation")}
      `)}
      <p class="mk-pe-note">
        AI processing will be connected to providers later.
        These controls are currently interface previews.
      </p>
    `,

    "History": `
      ${section("Editing History", `
        <div class="mk-pe-history-placeholder">
          <span>◷</span>
          <strong>No editing actions yet</strong>
          <p>Your editing steps will appear here.</p>
        </div>
        ${action("Undo")}
        ${action("Redo")}
        ${action("Reset Image")}
      `)}
      ${section("Comparison", `
        ${action("Before / After")}
        ${action("Editing Preview")}
      `)}
    `,

    "Export": `
      ${section("Export Image", `
        ${select("File Format", ["JPG","PNG","WEBP"])}
        ${slider("Image Quality",1,100,90)}
        ${select("Resolution", ["Original","HD","Full HD","Custom"])}
        ${action("Export Image")}
      `)}
      ${section("Save Options", `
        ${action("Save to Device")}
        ${action("Save to Makora")}
        ${action("Share Image")}
      `)}
    `
  };

  panel.innerHTML = `
    <div class="mk-pe-panel-title">
      <h3 class="mk-pe-panel-heading">${tool}</h3>
      <span>PHOTO WORKSPACE</span>
    </div>
    ${panels[tool] || ""}
  `;
    mkPhotoRestoreControls();
  if (tool === "Transform") {
  requestAnimationFrame(() => {
    mkPhotoPositionTransformOverlay();
  });
} else {
  const overlay = document.getElementById("mkPeMainCropOverlay");
  if (overlay) overlay.hidden = true;
}



// Generate filter previews when Filters is opened
if (tool === "Filters") {
  requestAnimationFrame(() => {
    mkPhotoUpdateFilterThumbnails();
  });
}

document.getElementById("mkPeStatus").textContent =
  tool + " workspace";
}
function mkPhotoPositionTransformOverlay() {
  const stage = document.getElementById("mkPeStage");
  const image = document.getElementById("mkPeImage");
  const overlay = document.getElementById("mkPeMainCropOverlay");

  if (!stage || !image || !overlay) return;

  // Use the visible adjusted canvas when available.
  const canvas = document.getElementById("mkPeAdjustedPreview");

  const preview =
    canvas && canvas.style.display !== "none"
      ? canvas
      : image;

  if (
    !stage.classList.contains("has-image") ||
    !preview ||
    !preview.getBoundingClientRect().width
  ) {
    overlay.hidden = true;
    return;
  }

  const stageRect = stage.getBoundingClientRect();
  const previewRect = preview.getBoundingClientRect();

  overlay.style.position = "absolute";
  overlay.style.left =
    (previewRect.left - stageRect.left) + "px";

  overlay.style.top =
    (previewRect.top - stageRect.top) + "px";

  overlay.style.width = previewRect.width + "px";
  overlay.style.height = previewRect.height + "px";

  overlay.hidden = false;

  mkPhotoEnableCropInteraction();
}
/* =====================================
   MAKORA PHOTO EDITING ENGINE
   HSL SELECTIVE COLOUR ENGINE
   IMPROVED VERSION
===================================== */

function mkPhotoApplyHSL(data, adjustments, selectedChannel) {

  const channels = {
    Red: 0,
    Orange: 30,
    Yellow: 60,
    Green: 120,
    Cyan: 180,
    Blue: 240,
    Purple: 270,
    Magenta: 300
  };

  const targetHue = channels[selectedChannel];

  if (targetHue === undefined) return;

  const channelAdjustments =
  adjustments.hslChannels?.[selectedChannel] || {};

const hueAdjustment =
  (Number(channelAdjustments.hsl_hue) || 0) * 1.8;

const saturationAdjustment =
  (Number(channelAdjustments.hsl_saturation) || 0) / 100;

const lightnessAdjustment =
  (Number(channelAdjustments.hsl_lightness) || 0) / 100;
  if (
    hueAdjustment === 0 &&
    saturationAdjustment === 0 &&
    lightnessAdjustment === 0
  ) return;

  function smoothStep(edge0, edge1, value) {
    const t = Math.max(
      0,
      Math.min(1, (value - edge0) / (edge1 - edge0))
    );

    return t * t * (3 - 2 * t);
  }

  for (let i = 0; i < data.length; i += 4) {

    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    let s = 0;
    let l = (max + min) / 2;

    if (delta > 0) {

      s = delta / (1 - Math.abs(2 * l - 1));

      if (max === r) {
        h = 60 * (((g - b) / delta) % 6);
      } else if (max === g) {
        h = 60 * ((b - r) / delta + 2);
      } else {
        h = 60 * ((r - g) / delta + 4);
      }
    }

    if (h < 0) h += 360;

    // Ignore grey and nearly colourless pixels
    const saturationWeight = smoothStep(0.12, 0.35, s);

    if (saturationWeight <= 0) continue;

    // Calculate distance from selected colour
    let distance = Math.abs(h - targetHue);
    distance = Math.min(distance, 360 - distance);

    // Narrower colour selection
    const colourWeight =
      1 - smoothStep(12, 35, distance);

    const weight = colourWeight * saturationWeight;

    if (weight <= 0) continue;

    // Apply selective HSL adjustments
    h = (h + hueAdjustment * weight + 360) % 360;

    s = Math.max(
      0,
      Math.min(1, s + saturationAdjustment * weight)
    );

    l = Math.max(
      0,
      Math.min(1, l + lightnessAdjustment * weight)
    );

    // Convert HSL back to RGB
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;

    let nr = 0;
    let ng = 0;
    let nb = 0;

    if (h < 60) {
      nr = c;
      ng = x;
    } else if (h < 120) {
      nr = x;
      ng = c;
    } else if (h < 180) {
      ng = c;
      nb = x;
    } else if (h < 240) {
      ng = x;
      nb = c;
    } else if (h < 300) {
      nr = x;
      nb = c;
    } else {
      nr = c;
      nb = x;
    }

    data[i] = Math.round((nr + m) * 255);
    data[i + 1] = Math.round((ng + m) * 255);
    data[i + 2] = Math.round((nb + m) * 255);
  }
}



function mkPhotoApplyEffects(pixels, adjustments, width, height) {

  const data = pixels.data;
  const clamp = v => Math.max(0, Math.min(255, v));

  const grain = Number(adjustments.grain) || 0;
  const blur = Number(adjustments.blur) || 0;
  const sharpen = Number(adjustments.sharpen) || 0;
  const vignette = Number(adjustments.vignette) || 0;
  const clarity = Number(adjustments.clarity) || 0;
  const noiseReduction = Number(adjustments.noise_reduction) || 0;
  const fade = Number(adjustments.fade) || 0;

  if (
    !grain && !blur && !sharpen && !vignette &&
    !clarity && !noiseReduction && !fade
  ) return;

  const original = new Uint8ClampedArray(data);
  const length = data.length;

  // Gaussian-like soft image.
  function makeBlurred(source) {

    const result = new Uint8ClampedArray(source.length);

    const weights = [1,2,1,2,4,2,1,2,1];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {

        const index = (y * width + x) * 4;

        for (let c = 0; c < 3; c++) {

          let total = 0;
          let totalWeight = 0;
          let k = 0;

          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {

              const nx = Math.max(0, Math.min(width - 1, x + ox));
              const ny = Math.max(0, Math.min(height - 1, y + oy));

              const weight = weights[k++];

              total += source[(ny * width + nx) * 4 + c] * weight;
              totalWeight += weight;
            }
          }

          result[index + c] = total / totalWeight;
        }

        result[index + 3] = source[index + 3];
      }
    }

    return result;
  }

  // 1. EDGE-AWARE NOISE REDUCTION
  if (noiseReduction > 0) {

    const source = new Uint8ClampedArray(data);
    const amount = noiseReduction / 100;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {

        const index = (y * width + x) * 4;

        for (let c = 0; c < 3; c++) {

          let total = 0;
          let totalWeight = 0;

          const center = source[index + c];

          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {

              const neighbour =
                source[((y + oy) * width + (x + ox)) * 4 + c];

              const difference = Math.abs(neighbour - center);

              const spatialWeight =
                ox === 0 && oy === 0 ? 1 : 0.7;

              const rangeWeight =
                Math.exp(
                  -(difference * difference) / 1800
                );

              const weight = spatialWeight * rangeWeight;

              total += neighbour * weight;
              totalWeight += weight;
            }
          }

          const filtered = total / totalWeight;

          data[index + c] = clamp(
            center + (filtered - center) * amount
          );
        }
      }
    }
  }

  // 2. DEFINITION
  // Enhances local contrast and fine details.
  if (clarity > 0) {

    const source = new Uint8ClampedArray(data);
    const softened = makeBlurred(source);

    const amount = clarity / 100 * 1.8;

    for (let i = 0; i < length; i += 4) {

      const r = source[i];
      const g = source[i + 1];
      const b = source[i + 2];

      const brightness =
        r * 0.299 + g * 0.587 + b * 0.114;

      const localBrightness =
        softened[i] * 0.299 +
        softened[i + 1] * 0.587 +
        softened[i + 2] * 0.114;

      const detail = brightness - localBrightness;

      // Avoid excessive amplification in flat areas.
      const strength = Math.min(
        1,
        Math.abs(detail) / 32
      );

      const boost = detail * amount * strength;

      for (let c = 0; c < 3; c++) {
        data[i + c] = clamp(source[i + c] + boost);
      }
    }
  }

  // 3. SHARPNESS
  // Unsharp-mask style edge enhancement.
  if (sharpen > 0) {

    const source = new Uint8ClampedArray(data);
    const softened = makeBlurred(source);

    const amount = sharpen / 100 * 2.2;

    for (let i = 0; i < length; i += 4) {

      for (let c = 0; c < 3; c++) {

        const detail = source[i + c] - softened[i + c];

        data[i + c] = clamp(
          source[i + c] + detail * amount
        );
      }
    }
  }

  // 4. BLUR
  if (blur > 0) {

    let source = new Uint8ClampedArray(data);

    const passes = Math.max(
      1,
      Math.ceil(blur / 13)
    );

    const amount = (blur % 13 || 13) / 13;

    for (let p = 0; p < passes; p++) {
      source = makeBlurred(source);
    }

    const blend = Math.min(1, amount);

    for (let i = 0; i < length; i += 4) {
      for (let c = 0; c < 3; c++) {

        data[i + c] = clamp(
          data[i + c] +
          (source[i + c] - data[i + c]) * blend
        );
      }
    }
  }

  // 5. FADE
  if (fade > 0) {

    const amount = fade / 100;

    for (let i = 0; i < length; i += 4) {
      for (let c = 0; c < 3; c++) {

        const value = data[i + c];

        data[i + c] = clamp(
          value * (1 - amount * 0.25) +
          255 * amount * 0.12
        );
      }
    }
  }

  // 6. VIGNETTE
  if (vignette > 0) {

    const cx = (width - 1) / 2;
    const cy = (height - 1) / 2;

    const amount = vignette / 100;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {

        const dx = (x - cx) / Math.max(1, cx);
        const dy = (y - cy) / Math.max(1, cy);

        const distance = Math.sqrt(dx * dx + dy * dy);

        const edge = Math.max(
          0,
          Math.min(1, (distance - 0.45) / 0.55)
        );

        const smooth = edge * edge * (3 - 2 * edge);
        const factor = 1 - smooth * amount * 0.65;

        const index = (y * width + x) * 4;

        for (let c = 0; c < 3; c++) {
          data[index + c] = clamp(data[index + c] * factor);
        }
      }
    }
  }

  // 7. GRAIN
  if (grain > 0) {

    const amount = grain / 100 * 28;

    for (let i = 0; i < length; i += 4) {

      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const noise = (seed - Math.floor(seed) - 0.5) * amount;

      for (let c = 0; c < 3; c++) {
        data[i + c] = clamp(data[i + c] + noise);
      }
    }
  }
}

/* =====================================
   MAKORA VIBRANCE ENGINE
   Shared by Preview and Export
===================================== */

function mkPhotoApplyVibrance(data, amount) {

  const vibrance = Math.max(
    -100,
    Math.min(100, Number(amount) || 0)
  ) / 100;

  if (vibrance === 0) return;

  for (let i = 0; i < data.length; i += 4) {

    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    if (delta === 0) continue;

    const lightness = (max + min) / 2;

    let saturation =
      delta / (1 - Math.abs(2 * lightness - 1));

    // Increase muted colours more than vivid colours.
    if (vibrance > 0) {
      saturation +=
        (1 - saturation) * vibrance * 0.75;
    } else {
      saturation *= (1 + vibrance);
    }

    saturation = Math.max(0, Math.min(1, saturation));

    let hue = 0;

    if (max === r) {
      hue = 60 * (((g - b) / delta) % 6);
    } else if (max === g) {
      hue = 60 * ((b - r) / delta + 2);
    } else {
      hue = 60 * ((r - g) / delta + 4);
    }

    if (hue < 0) hue += 360;

    const chroma =
      (1 - Math.abs(2 * lightness - 1)) * saturation;

    const x =
      chroma * (1 - Math.abs((hue / 60) % 2 - 1));

    const m = lightness - chroma / 2;

    let nr = 0, ng = 0, nb = 0;

    if (hue < 60) {
      nr = chroma; ng = x;
    } else if (hue < 120) {
      nr = x; ng = chroma;
    } else if (hue < 180) {
      ng = chroma; nb = x;
    } else if (hue < 240) {
      ng = x; nb = chroma;
    } else if (hue < 300) {
      nr = x; nb = chroma;
    } else {
      nr = chroma; nb = x;
    }

    data[i] = (nr + m) * 255;
    data[i + 1] = (ng + m) * 255;
    data[i + 2] = (nb + m) * 255;
  }
}
function mkPhotoUpdateFilterThumbnails() {

  const image = document.getElementById("mkPeImage");

  if (!image) return;

  // Wait until the imported image is ready
  if (!image.complete || !image.naturalWidth) {

    image.addEventListener(
      "load",
      mkPhotoUpdateFilterThumbnails,
      { once: true }
    );

    return;
  }

  const buttons = document.querySelectorAll(
    "#mkPeControlPanel .mk-pe-filter-option"
  );

  buttons.forEach(button => {

    const canvas = button.querySelector(
      ".mk-filter-preview-canvas"
    );

    if (!canvas) return;

    const name = button.dataset.filterName;

    const width = 140;

    const height = Math.max(
      1,
      Math.round(width * image.naturalHeight / image.naturalWidth)
    );

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    ctx.drawImage(image, 0, 0, width, height);

    const pixels = ctx.getImageData(
      0, 0, width, height
    );

    const previewAdjustments = {
      ...window.mkPhotoAdjustments,
      filterName: name,
      filter_intensity: 100
    };

    mkPhotoApplyFilters(
      pixels,
      previewAdjustments
    );

    ctx.putImageData(pixels, 0, 0);

  });
}
/* MAKORA PHOTO FILTER ENGINE */

function mkPhotoApplyFilters(data, adjustments) {

  // FIX: Support both ImageData and direct pixel arrays
  const pixels = data.data || data;

  const filterName = adjustments.filterName || "Original";

  const intensity = Math.max(0, Math.min(100,
    Number(adjustments.filter_intensity ?? 100)
  )) / 100;

  if (filterName === "Original" || intensity === 0) return;

  const presets = {

  Cinematic: {
    contrast: 1.22, saturation: 0.85,
    red: 5, green: -2, blue: -8, fade: 0
  },

  Vintage: {
    contrast: 0.92, saturation: 0.72,
    red: 18, green: 5, blue: -15, fade: 12
  },

  Noir: {
    contrast: 1.3, saturation: 0,
    red: 0, green: 0, blue: 0, fade: 0
  },

  Warm: {
    contrast: 1.02, saturation: 1.12,
    red: 15, green: 4, blue: -12, fade: 0
  },

  Cool: {
    contrast: 1.04, saturation: 1.05,
    red: -12, green: 2, blue: 16, fade: 0
  },

  Portrait: {
    contrast: 0.96, saturation: 0.92,
    red: 7, green: 2, blue: -4, fade: 3
  },

  Drama: {
    contrast: 1.4, saturation: 1.18,
    red: 5, green: -3, blue: -5, fade: 0
  },

  Fade: {
    contrast: 0.82, saturation: 0.85,
    red: 5, green: 5, blue: 5, fade: 25
  },

  Mono: {
    contrast: 1.08, saturation: 0,
    red: 0, green: 0, blue: 0, fade: 0
  },

  Retro: {
    contrast: 0.95, saturation: 0.8,
    red: 20, green: 8, blue: -18, fade: 15
  },

  Soft: {
    contrast: 0.88, saturation: 0.9,
    red: 4, green: 3, blue: 1, fade: 8
  },

  Vivid: {
    contrast: 1.12, saturation: 1.4,
    red: 2, green: 2, blue: 2, fade: 0
  },

  "Vivid Warm": {
    contrast: 1.12, saturation: 1.35,
    red: 17, green: 5, blue: -13, fade: 0
  },

  "Vivid Cool": {
    contrast: 1.12, saturation: 1.35,
    red: -13, green: 3, blue: 19, fade: 0
  },

  "Dramatic Warm": {
    contrast: 1.48, saturation: 1.15,
    red: 19, green: 4, blue: -14, fade: 0
  },

  "Dramatic Cool": {
    contrast: 1.48, saturation: 1.12,
    red: -16, green: 2, blue: 20, fade: 0
  },

  Silvertone: {
    contrast: 1.2, saturation: 0,
    red: 5, green: 3, blue: 2, fade: 5
  },

  Matte: {
    contrast: 0.78, saturation: 0.82,
    red: 8, green: 7, blue: 5, fade: 32
  },

  Moody: {
    contrast: 1.32, saturation: 0.72,
    red: -5, green: -3, blue: 8, fade: 3
  },

  Sepia: {
    contrast: 0.95, saturation: 0.65,
    red: 25, green: 10, blue: -18, fade: 18
  }

};

  const preset = presets[filterName];

  if (!preset) return;

  function clamp(value) {
    return Math.max(0, Math.min(255, value));
  }

  for (let i = 0; i < pixels.length; i += 4) {

    const originalR = pixels[i];
    const originalG = pixels[i + 1];
    const originalB = pixels[i + 2];

    let r = originalR;
    let g = originalG;
    let b = originalB;

    const luminance =
      0.2126 * r +
      0.7152 * g +
      0.0722 * b;

    if (preset.saturation === 0) {

      r = g = b = luminance;

    } else {

      r = luminance + (r - luminance) * preset.saturation;
      g = luminance + (g - luminance) * preset.saturation;
      b = luminance + (b - luminance) * preset.saturation;

    }

    r = (r - 128) * preset.contrast + 128 + preset.red;
    g = (g - 128) * preset.contrast + 128 + preset.green;
    b = (b - 128) * preset.contrast + 128 + preset.blue;

    r = r * (1 - preset.fade / 255) + preset.fade;
    g = g * (1 - preset.fade / 255) + preset.fade;
    b = b * (1 - preset.fade / 255) + preset.fade;

    pixels[i] = clamp(
      originalR + (r - originalR) * intensity
    );

    pixels[i + 1] = clamp(
      originalG + (g - originalG) * intensity
    );

    pixels[i + 2] = clamp(
      originalB + (b - originalB) * intensity
    );

  }
}
function mkPhotoEnableCropInteraction() {
  const overlay = document.getElementById("mkPeMainCropOverlay");
  const frame = document.getElementById("mkTransformCropFrame");

  if (!overlay || !frame) return;

  // Prevent duplicate event listeners
  if (frame.dataset.dragReady === "true") return;

  frame.dataset.dragReady = "true";

  let dragging = false;
  let mode = "move";

  let startX = 0;
  let startY = 0;

  let startLeft = 0;
  let startTop = 0;
  let startWidth = 0;
  let startHeight = 0;

  const minimumSize = 40;

  frame.addEventListener("pointerdown", function(e) {
    e.preventDefault();

    const handle = e.target.closest(
      ".mk-pe-crop-handle, .mk-pe-crop-edge"
    );

    mode = handle
      ? handle.dataset.handle
      : "move";

    const overlayRect = overlay.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();

    startX = e.clientX;
    startY = e.clientY;

    startLeft = frameRect.left - overlayRect.left;
    startTop = frameRect.top - overlayRect.top;

    startWidth = frameRect.width;
    startHeight = frameRect.height;

    frame.style.inset = "auto";
    frame.style.left = startLeft + "px";
    frame.style.top = startTop + "px";
    frame.style.width = startWidth + "px";
    frame.style.height = startHeight + "px";

    dragging = true;

    frame.setPointerCapture(e.pointerId);
  });

  frame.addEventListener("pointermove", function(e) {
    if (!dragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    const maxWidth = overlay.clientWidth;
    const maxHeight = overlay.clientHeight;

    let left = startLeft;
    let top = startTop;
    let width = startWidth;
    let height = startHeight;

    if (mode === "move") {
      left = Math.max(
        0,
        Math.min(maxWidth - width, startLeft + dx)
      );

      top = Math.max(
        0,
        Math.min(maxHeight - height, startTop + dy)
      );
    }

    else {
      if (mode.includes("l")) {
        const change = Math.max(
          -startLeft,
          Math.min(startWidth - minimumSize, dx)
        );

        left = startLeft + change;
        width = startWidth - change;
      }

      if (mode.includes("r")) {
        width = Math.max(
          minimumSize,
          Math.min(
            maxWidth - startLeft,
            startWidth + dx
          )
        );
      }

      if (mode.includes("t")) {
        const change = Math.max(
          -startTop,
          Math.min(startHeight - minimumSize, dy)
        );

        top = startTop + change;
        height = startHeight - change;
      }

      if (mode.includes("b")) {
        height = Math.max(
          minimumSize,
          Math.min(
            maxHeight - startTop,
            startHeight + dy
          )
        );
      }

      // Handle individual edge names
      if (mode === "left") {
        left = Math.max(0, Math.min(
          startLeft + startWidth - minimumSize,
          startLeft + dx
        ));
        width = startWidth + startLeft - left;
      }

      if (mode === "right") {
        width = Math.max(
          minimumSize,
          Math.min(maxWidth - startLeft, startWidth + dx)
        );
      }

      if (mode === "top") {
        top = Math.max(0, Math.min(
          startTop + startHeight - minimumSize,
          startTop + dy
        ));
        height = startHeight + startTop - top;
      }

      if (mode === "bottom") {
        height = Math.max(
          minimumSize,
          Math.min(maxHeight - startTop, startHeight + dy)
        );
      }
    }

    frame.style.left = left + "px";
    frame.style.top = top + "px";
    frame.style.width = width + "px";
    frame.style.height = height + "px";
  });

  function stopDragging(e) {
    if (!dragging) return;

    dragging = false;

    if (frame.hasPointerCapture(e.pointerId)) {
      frame.releasePointerCapture(e.pointerId);
    }
  }

  frame.addEventListener("pointerup", stopDragging);
  frame.addEventListener("pointercancel", stopDragging);
}
/* =====================================
   MAKORA RGB COLOUR ENGINE
===================================== */

function mkPhotoApplyRGB(data, adjustments) {

  const channels = ["rgb", "red", "green", "blue"];

  adjustments.rgbCurves = adjustments.rgbCurves || {};

  channels.forEach(channel => {
    if (!adjustments.rgbCurves[channel]) {
      adjustments.rgbCurves[channel] = [
        { x: 0, y: 0 },
        { x: 255, y: 255 }
      ];
    }
  });

  function createLUT(points) {

    const sorted = [...points].sort((a, b) => a.x - b.x);
    const lut = new Uint8ClampedArray(256);

    for (let x = 0; x < 256; x++) {

      let left = sorted[0];
      let right = sorted[sorted.length - 1];

      for (let j = 0; j < sorted.length - 1; j++) {
        if (x >= sorted[j].x && x <= sorted[j + 1].x) {
          left = sorted[j];
          right = sorted[j + 1];
          break;
        }
      }

      const distance = right.x - left.x;

      const t = distance === 0
        ? 0
        : (x - left.x) / distance;

      lut[x] = Math.round(
        left.y + (right.y - left.y) * t
      );
    }

    return lut;
  }

  const rgb = createLUT(adjustments.rgbCurves.rgb);
  const red = createLUT(adjustments.rgbCurves.red);
  const green = createLUT(adjustments.rgbCurves.green);
  const blue = createLUT(adjustments.rgbCurves.blue);

  for (let i = 0; i < data.length; i += 4) {

    data[i] = red[rgb[data[i]]];
    data[i + 1] = green[rgb[data[i + 1]]];
    data[i + 2] = blue[rgb[data[i + 2]]];

  }
}
(function () {

  if (window.mkRGBEventsInstalled) return;
  window.mkRGBEventsInstalled = true;

  window.mkPhotoRGBChannel = "rgb";
  window.mkRGBActivePoint = null;

  const defaults = () => [
    { x: 0, y: 0 },
    { x: 255, y: 255 }
  ];

  function getCurves() {

    const adjustments = window.mkPhotoAdjustments;

    adjustments.rgbCurves = adjustments.rgbCurves || {};

    ["rgb", "red", "green", "blue"].forEach(channel => {
      if (!adjustments.rgbCurves[channel]) {
        adjustments.rgbCurves[channel] = defaults();
      }
    });

    return adjustments.rgbCurves;
  }

  window.mkPhotoDrawRGBGraph = function () {

    const svg = document.getElementById("mkRGBGraph");
    const path = document.getElementById("mkRGBCurve");
    const pointsGroup = document.getElementById("mkRGBPoints");

    if (!svg || !path || !pointsGroup) return;

    const channel = window.mkPhotoRGBChannel;
    const points = getCurves()[channel];

    const sorted = [...points].sort((a, b) => a.x - b.x);

    path.setAttribute(
      "d",
      sorted.map((p, i) =>
        `${i === 0 ? "M" : "L"} ${p.x} ${255 - p.y}`
      ).join(" ")
    );

    const colours = {
      rgb: "#ffffff",
      red: "#ff5555",
      green: "#4bd878",
      blue: "#559cff"
    };

    path.style.stroke = colours[channel];

    pointsGroup.innerHTML = sorted.map((p, i) => `
      <circle
        cx="${p.x}"
        cy="${255 - p.y}"
        r="5"
        fill="${colours[channel]}"
        data-point="${i}"
      />
    `).join("");

    document.querySelectorAll(".mk-rgb-channel").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.rgbChannel === channel
      );
    });
  };

  function getPosition(event, svg) {

    const rect = svg.getBoundingClientRect();

    return {
      x: Math.max(0, Math.min(255,
        (event.clientX - rect.left) / rect.width * 255
      )),

      y: Math.max(0, Math.min(255,
        255 - (event.clientY - rect.top) / rect.height * 255
      ))
    };
  }

  document.addEventListener("click", function (event) {

    const button = event.target.closest(".mk-rgb-channel");

    if (!button) return;

    window.mkPhotoRGBChannel = button.dataset.rgbChannel;

    window.mkPhotoDrawRGBGraph();
  });

  document.addEventListener("click", function (event) {

    if (event.target.id !== "mkRGBReset") return;

    getCurves()[window.mkPhotoRGBChannel] = defaults();

    window.mkRGBActivePoint = null;

    window.mkPhotoDrawRGBGraph();

    mkPhotoApplyAdjustments();
  });

  document.addEventListener("pointerdown", function (event) {

    const svg = event.target.closest("#mkRGBGraph");

    if (!svg) return;

    event.preventDefault();

    const position = getPosition(event, svg);
    const points = getCurves()[window.mkPhotoRGBChannel];

    let nearest = -1;
    let nearestDistance = 14;

    points.forEach((point, index) => {

      const dx = point.x - position.x;
      const dy = point.y - position.y;

      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    });

    if (nearest >= 0) {

      if (event.detail >= 2 && nearest !== 0 &&
          nearest !== points.length - 1) {

        points.splice(nearest, 1);

        window.mkRGBActivePoint = null;

        window.mkPhotoDrawRGBGraph();

        mkPhotoApplyAdjustments();

        return;
      }

      window.mkRGBActivePoint = nearest;

    } else {

      points.push({
        x: Math.round(position.x),
        y: Math.round(position.y)
      });

      points.sort((a, b) => a.x - b.x);

      window.mkRGBActivePoint = points.findIndex(p =>
        p.x === Math.round(position.x) &&
        p.y === Math.round(position.y)
      );
    }

    svg.setPointerCapture(event.pointerId);

    window.mkPhotoDrawRGBGraph();

    mkPhotoApplyAdjustments();
  });

  document.addEventListener("pointermove", function (event) {

    if (window.mkRGBActivePoint === null) return;

    const svg = document.getElementById("mkRGBGraph");

    if (!svg || !svg.hasPointerCapture(event.pointerId)) return;

    event.preventDefault();

    const points = getCurves()[window.mkPhotoRGBChannel];
    const index = window.mkRGBActivePoint;

    const position = getPosition(event, svg);

    if (index === 0 || index === points.length - 1) return;

    const minimum = points[index - 1].x + 1;
    const maximum = points[index + 1].x - 1;

    points[index].x = Math.round(
      Math.max(minimum, Math.min(maximum, position.x))
    );

    points[index].y = Math.round(position.y);

    window.mkPhotoDrawRGBGraph();

    mkPhotoApplyAdjustments();
  });

  function finishDrag() {
    window.mkRGBActivePoint = null;
  }

  document.addEventListener("pointerup", finishDrag);
  document.addEventListener("pointercancel", finishDrag);

})();
function mkPhotoCreateAdjustedCanvas(maxSide = 0) {
  const image = document.getElementById("mkPeImage");

  if (!image || !image.naturalWidth) return null;

  const a = window.mkPhotoAdjustments || {};

  let width = image.naturalWidth;
  let height = image.naturalHeight;

  if (maxSide > 0) {
    const scale = Math.min(
      1,
      maxSide / Math.max(width, height)
    );

    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", {
    willReadFrequently: true
  });

  // Always start with the original image.
  ctx.drawImage(image, 0, 0, width, height);

  const pixels = ctx.getImageData(
    0, 0, width, height
  );

  const data = pixels.data;

[
  "Red",
  "Orange",
  "Yellow",
  "Green",
  "Cyan",
  "Blue",
  "Purple",
  "Magenta"
].forEach(channel => {
  mkPhotoApplyHSL(data, a, channel);
});

mkPhotoApplyVibrance(data, a.vibrance);
mkPhotoApplyRGB(data, a);
mkPhotoApplyFilters(data, a);

  // Basic Light
  const brightness =
    (1 + (Number(a.brightness) || 0) / 100) *
    Math.pow(2, (Number(a.exposure) || 0) / 100);

  const contrast = 1 + (Number(a.contrast) || 0) / 100;

  // Colour
  const saturation =
    Math.max(0, 1 + (Number(a.saturation) || 0) / 100);

  const hue = Number(a.hue) || 0;

  // Light Details
  const highlights = (Number(a.highlights) || 0) / 100;
  const shadows = (Number(a.shadows) || 0) / 100;
  const whites = (Number(a.whites) || 0) / 100;
  const blacks = (Number(a.blacks) || 0) / 100;

  // Colour temperature and tint
  const temperature = Number(a.temperature) || 0;
  const tint = Number(a.tint) || 0;

  function smoothStep(edge0, edge1, value) {
    const t = Math.max(
      0,
      Math.min(1, (value - edge0) / (edge1 - edge0))
    );

    return t * t * (3 - 2 * t);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);

    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;

      s = l > 0.5
        ? d / (2 - max - min)
        : d / (max + min);

      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        default:
          h = (r - g) / d + 4;
      }

      h /= 6;
    }

    return [h, s, l];
  }

  function hueToRgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;

    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;

    return p;
  }

  function hslToRgb(h, s, l) {
    if (s === 0) {
      const value = l * 255;
      return [value, value, value];
    }

    const q = l < 0.5
      ? l * (1 + s)
      : l + s - l * s;

    const p = 2 * l - q;

    return [
      hueToRgb(p, q, h + 1 / 3) * 255,
      hueToRgb(p, q, h) * 255,
      hueToRgb(p, q, h - 1 / 3) * 255
    ];
  }

  for (let i = 0; i < data.length; i += 4) {

    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Brightness and Exposure
    r *= brightness;
    g *= brightness;
    b *= brightness;

    // Contrast
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;

    // Saturation and Hue
    let hsl = rgbToHsl(r, g, b);

    hsl[0] = (hsl[0] + hue / 360 + 1) % 1;
    hsl[1] = Math.max(0, Math.min(1, hsl[1] * saturation));

    [r, g, b] = hslToRgb(
      hsl[0],
      hsl[1],
      hsl[2]
    );

    // Calculate luminance
    const luminance =
      (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    const highlightMask =
      smoothStep(0.35, 0.95, luminance);

    const shadowMask =
      1 - smoothStep(0.05, 0.65, luminance);

    const whiteMask =
      smoothStep(0.65, 1, luminance);

    const blackMask =
      1 - smoothStep(0, 0.35, luminance);

    // Light Details
    const adjustment =
      highlights * highlightMask * 65 +
      shadows * shadowMask * 65 +
      whites * whiteMask * 45 +
      blacks * blackMask * 45;

    r += adjustment;
    g += adjustment;
    b += adjustment;

    // Temperature
    r += temperature * 0.55;
    g += temperature * 0.12;
    b -= temperature * 0.55;

    // Tint
    r += tint * 0.35;
    g -= tint * 0.55;
    b += tint * 0.35;

    // Final pixel values
    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }

    // Apply Effects before exporting
  mkPhotoApplyEffects(
    pixels,
    a,
    width,
    height
  );

  ctx.putImageData(pixels, 0, 0);

  return canvas;
}
function mkPhotoOpenExport() {
  const existing = document.getElementById("mkPeExportOverlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "mkPeExportOverlay";

  overlay.innerHTML = `
    <div class="mk-pe-export-screen">

      <div class="mk-pe-export-header">
        <button type="button" onclick="mkPhotoCloseExport()">←</button>
        <strong>Export Image</strong>
        <span>MAKORA</span>
      </div>

      <div class="mk-pe-export-preview">
  <img id="mkPeExportPreview"
    alt="Edited export preview">
</div>

      <div class="mk-pe-export-settings">
        <h3>Export Settings</h3>

        <label>
          File Format
          <select id="mkPeExportFormat">
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WEBP</option>
          </select>
        </label>

        <label>
          Quality
          <input type="range" id="mkPeExportQuality"
            min="10" max="100" value="90">
          <span id="mkPeExportQualityValue">90%</span>
        </label>

        <label>
          Resolution
          <select id="mkPeExportResolution">
            <option value="original">Original</option>
            <option value="1920">Full HD</option>
            <option value="1280">HD</option>
          </select>
        </label>
      </div>

      <button class="mk-pe-export-final"
        type="button" onclick="mkPhotoDownloadExport()">
        Download Image
      </button>

    </div>
  `;

  document.body.appendChild(overlay);
    const preview = document.getElementById(
    "mkPeExportPreview"
  );

  const previewCanvas = mkPhotoCreateAdjustedCanvas(900);

  if (preview && previewCanvas) {
    preview.src = previewCanvas.toDataURL("image/png");
  }

  document.getElementById("mkPeExportQuality").oninput = function() {
    document.getElementById("mkPeExportQualityValue").textContent =
      this.value + "%";
  };
}

function mkPhotoCloseExport() {
  document.getElementById("mkPeExportOverlay")?.remove();
}

function mkPhotoDownloadExport() {
  const image = document.getElementById("mkPeImage");

  if (!image || !image.naturalWidth) {
    alert("Import an image before exporting.");
    return;
  }

  const format = document.getElementById("mkPeExportFormat").value;

  const quality =
    Number(document.getElementById("mkPeExportQuality").value) / 100;

  const resolution =
    document.getElementById("mkPeExportResolution").value;

  let width = image.naturalWidth;
  let height = image.naturalHeight;

  if (resolution !== "original") {
    const maxSide = Number(resolution);

    const scale = Math.min(
      1,
      maxSide / Math.max(width, height)
    );

    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  let adjustedCanvas;

  try {
    adjustedCanvas = mkPhotoCreateAdjustedCanvas(
      Math.max(width, height)
    );
  } catch (error) {
    console.error("Photo rendering failed:", error);
    alert("Could not process the edited image. Please try again.");
    return;
  }

  if (!adjustedCanvas) {
    alert("Could not prepare the edited image.");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (format === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }

  context.drawImage(
    adjustedCanvas,
    0,
    0,
    width,
    height
  );

  canvas.toBlob(blob => {
    if (!blob) {
      alert("Export failed. Please try again.");
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;

    link.download =
      "makora-photo." +
      (format === "image/jpeg" ? "jpg" :
       format === "image/png" ? "png" : "webp");

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1500);

    mkPhotoCloseExport();

  }, format, quality);
}
/* =====================================
   MAKORA PHOTO EDITING ENGINE
   STEP 1: PERSISTENT ADJUSTMENT STATE
===================================== */

window.mkPhotoAdjustments = {};

function mkPhotoKey(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}


function mkPhotoApplyAdjustments() {
  const image = document.getElementById("mkPeImage");
  const stage = document.getElementById("mkPeStage");

  if (!image || !stage || !image.naturalWidth) return;

  const a = window.mkPhotoAdjustments;

  /* Keep existing Basic Light and Colour Intensity working */
  const brightness =
    (1 + (Number(a.brightness) || 0) / 100) *
    Math.pow(2, (Number(a.exposure) || 0) / 100);

  const contrast = 1 + (Number(a.contrast) || 0) / 100;
  const saturation = 1 + (Number(a.saturation) || 0) / 100;
  const hue = Number(a.hue) || 0;

  const filter = `
    brightness(${Math.max(0.01, brightness)})
    contrast(${Math.max(0.01, contrast)})
    saturate(${Math.max(0, saturation)})
    hue-rotate(${hue}deg)
  `;

  image.style.filter = filter;

  /* Create the adjusted preview canvas */
  let canvas = document.getElementById("mkPeAdjustedPreview");

  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "mkPeAdjustedPreview";
    canvas.style.maxWidth = "100%";
    canvas.style.maxHeight = "100%";
    canvas.style.objectFit = "contain";
    canvas.style.display = "block";
    canvas.style.borderRadius = "3px";

    stage.appendChild(canvas);
  }

  /* Limit preview processing for mobile performance */
  const maxSide = 900;
  const scale = Math.min(
    1,
    maxSide / Math.max(image.naturalWidth, image.naturalHeight)
  );

  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const ctx = canvas.getContext("2d", {
    willReadFrequently: true
  });

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.filter = filter;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.filter = "none";

  let pixels;

  try {
    pixels = ctx.getImageData(
      0, 0, canvas.width, canvas.height
    );
  } catch (error) {
    console.error("Makora preview processing failed:", error);
    return;
  }

  const data = pixels.data;
  mkPhotoApplyVibrance(data, a.vibrance);
  mkPhotoApplyRGB(data, a);
  [
  "Red",
  "Orange",
  "Yellow",
  "Green",
  "Cyan",
  "Blue",
  "Purple",
  "Magenta"
].forEach(channel => {
  mkPhotoApplyHSL(data, a, channel);
mkPhotoUpdateFilterThumbnails();
});
  /* Apply selected photo filter */
mkPhotoApplyFilters(data, a);

  const highlights = (Number(a.highlights) || 0) / 100;
  const shadows = (Number(a.shadows) || 0) / 100;
  const whites = (Number(a.whites) || 0) / 100;
  const blacks = (Number(a.blacks) || 0) / 100;
  const temperature = Number(a.temperature) || 0;
  const tint = Number(a.tint) || 0;

  function smoothStep(edge0, edge1, value) {
    const t = Math.max(
      0,
      Math.min(1, (value - edge0) / (edge1 - edge0))
    );

    return t * t * (3 - 2 * t);
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const luminance =
      (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    const highlightMask = smoothStep(0.35, 0.95, luminance);
    const shadowMask = 1 - smoothStep(0.05, 0.65, luminance);
    const whiteMask = smoothStep(0.65, 1, luminance);
    const blackMask = 1 - smoothStep(0, 0.35, luminance);

    const adjustment =
      highlights * highlightMask * 65 +
      shadows * shadowMask * 65 +
      whites * whiteMask * 45 +
      blacks * blackMask * 45;

    data[i] = Math.max(0, Math.min(255, r + adjustment));
    data[i + 1] = Math.max(0, Math.min(255, g + adjustment));
    data[i + 2] = Math.max(0, Math.min(255, b + adjustment));
        // Temperature: warm or cool
    data[i] += temperature * 0.55;
    data[i + 1] += temperature * 0.12;
    data[i + 2] -= temperature * 0.55;

    // Tint: magenta or green
    data[i] += tint * 0.35;
    data[i + 1] -= tint * 0.55;
    data[i + 2] += tint * 0.35;
  }
  

  mkPhotoApplyEffects(
    pixels,
    a,
    canvas.width,
    canvas.height
  );

  ctx.putImageData(pixels, 0, 0);

  /* Show processed preview instead of the original image */
  image.style.display = "none";
  canvas.style.display = "block";
}

/* MAKORA FILTER SELECTION */

document.addEventListener("click", function(event) {

  const button = event.target.closest(
    "#mkPeControlPanel .mk-pe-filter-option"
  );

  if (!button) return;

  const name = button.dataset.filterName;

  window.mkPhotoAdjustments.filterName = name;

  document.querySelectorAll(
    "#mkPeControlPanel .mk-pe-filter-option"
  ).forEach(option => {
    option.classList.toggle(
      "active",
      option === button
    );
  });

  mkPhotoApplyAdjustments();

});
/* Save slider values and update the preview */

document.addEventListener("input", function(event) {

  const input = event.target;

  if (!input.matches("#mkPeControlPanel input[type='range']")) {
    return;
  }

  const control = input.closest(".mk-pe-control");
  if (!control) return;

  const labels = control.querySelectorAll(
    ".mk-pe-control-label span"
  );

  if (!labels.length) return;

  const name = labels[0].textContent.trim();
  const key = mkPhotoKey(name);

  const hslKeys = [
    "hsl_hue",
    "hsl_saturation",
    "hsl_lightness"
  ];

  if (hslKeys.includes(key)) {

    window.mkPhotoAdjustments.hslChannels =
      window.mkPhotoAdjustments.hslChannels || {};

    const channel = window.mkPhotoHSLChannel || "Red";

    window.mkPhotoAdjustments.hslChannels[channel] =
      window.mkPhotoAdjustments.hslChannels[channel] || {};

    window.mkPhotoAdjustments.hslChannels[channel][key] =
      Number(input.value);

  } else {

    window.mkPhotoAdjustments[key] = Number(input.value);

  }

  if (labels[1]) {
    labels[1].textContent =
      input.value + (key.includes("hue") ? "°" : "");
  }

  mkPhotoApplyAdjustments();

});
  /* HSL selected colour channel */

window.mkPhotoHSLChannel = "Red";

document.addEventListener("change", function(event) {

  const select = event.target;

  if (!select.matches("#mkPeControlPanel select")) return;

  const validChannels = [
    "Red", "Orange", "Yellow", "Green",
    "Cyan", "Blue", "Purple", "Magenta"
  ];

  const options = Array.from(select.options)
    .map(option => option.value || option.textContent.trim());

  const isHSLSelector = validChannels.every(channel =>
    options.includes(channel)
  );

  if (!isHSLSelector) return;

  window.mkPhotoHSLChannel =
  select.value || select.options[select.selectedIndex].textContent.trim();

const channelValues =
  window.mkPhotoAdjustments.hslChannels?.[window.mkPhotoHSLChannel] || {};

const hslKeys = [
  "hsl_hue",
  "hsl_saturation",
  "hsl_lightness"
];

document.querySelectorAll(
  "#mkPeControlPanel .mk-pe-control"
).forEach(control => {

  const label = control.querySelector(
    ".mk-pe-control-label span"
  );

  const slider = control.querySelector("input[type='range]");

  if (!label || !slider) return;

  const key = mkPhotoKey(label.textContent.trim());

  if (!hslKeys.includes(key)) return;

  const value = Number(channelValues[key]) || 0;

  slider.value = value;

  const valueLabel = control.querySelectorAll(
    ".mk-pe-control-label span"
  )[1];

  if (valueLabel) {
    valueLabel.textContent =
      value + (key.includes("hue") ? "°" : "");
  }
});

mkPhotoApplyAdjustments();
});
/* Restore saved values whenever a tool is opened */

function mkPhotoRestoreControls() {
  const controls = document.querySelectorAll(
    "#mkPeControlPanel .mk-pe-control"
  );

  controls.forEach(control => {
    const labels = control.querySelectorAll(
      ".mk-pe-control-label span"
    );

    const slider = control.querySelector(
      "input[type='range']"
    );

    if (!labels.length || !slider) return;

    const key = mkPhotoKey(labels[0].textContent);

    if (
      Object.prototype.hasOwnProperty.call(
        window.mkPhotoAdjustments,
        key
      )
    ) {
      slider.value = window.mkPhotoAdjustments[key];

      if (labels[1]) {
        labels[1].textContent =
          slider.value + (key.includes("hue") ? "°" : "");
      }
    } else {
      window.mkPhotoAdjustments[key] = Number(slider.value);
    }
  });
}

/* Reset all Light adjustments */

document.addEventListener("click", function(event) {
  const button = event.target.closest("button");
  if (!button) return;

  if (
    button.textContent.trim() !==
    "Reset Light Adjustments"
  ) return;

  const resetNames = [
    "brightness",
    "exposure",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks"
  ];

  resetNames.forEach(name => {
    window.mkPhotoAdjustments[name] = 0;
  });

  document.querySelectorAll(
    "#mkPeControlPanel .mk-pe-control"
  ).forEach(control => {
    const labels = control.querySelectorAll(
      ".mk-pe-control-label span"
    );

    const slider = control.querySelector(
      "input[type='range']"
    );

    if (!labels.length || !slider) return;

    const key = mkPhotoKey(labels[0].textContent);

    if (resetNames.includes(key)) {
      slider.value = 0;

      if (labels[1]) {
        labels[1].textContent = "0";
      }
    }
  });

  mkPhotoApplyAdjustments();
});

// =====================================
// MAKORA AI EDITOR
// FRONT-END PROTOTYPE
// =====================================

function showAIEditor() {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    
<style>
  .mk-ai-editor {
    --ai-bg: #09090d;
    --ai-panel: #121218;
    --ai-panel-hover: #191920;
    --ai-border: #292932;
    --ai-text: #f5f5f7;
    --ai-muted: #92929e;
    --ai-red: #ef4444;

    width: 100%;
    max-width: 1250px;
    margin: auto;
    padding: clamp(12px, 2vw, 26px);
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 16px;
    color: var(--ai-text);
    background: var(--ai-bg);
    border: 1px solid var(--ai-border);
    border-radius: 18px;
    box-sizing: border-box;
    font-family: Inter, -apple-system, BlinkMacSystemFont,
      "Segoe UI", sans-serif;
  }

  .mk-ai-editor * {
    box-sizing: border-box;
  }

  .mk-ai-editor h2 {
    grid-column: 1 / -1;
    margin: 8px 0 0;
    font-size: clamp(24px, 3vw, 34px);
    font-weight: 750;
    letter-spacing: -1px;
  }

  .mk-ai-editor > p {
    grid-column: 1 / -1;
    margin: -10px 0 8px;
    color: var(--ai-muted) !important;
    font-size: 14px;
  }

  .mk-ai-menu {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 5px;
  }

  .mk-ai-card {
    min-width: 0;
    padding: 20px;
    margin: 0;
    background: var(--ai-panel);
    border: 1px solid var(--ai-border);
    border-radius: 15px;
    transition: border-color .2s, background .2s;
  }

  .mk-ai-card:hover {
    border-color: #41414d;
  }

  .mk-ai-editor h3 {
    margin: 0 0 14px;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -.2px;
  }

  .mk-ai-editor label {
    display: block;
    margin: 15px 0 8px;
    color: #c7c7d0;
    font-size: 12px;
    font-weight: 650;
  }

  .mk-ai-editor input:not([type="file"]),
  .mk-ai-editor textarea,
  .mk-ai-editor select {
    width: 100%;
    min-height: 44px;
    padding: 12px 14px;
    background: #0b0b10;
    color: var(--ai-text);
    border: 1px solid #30303a;
    border-radius: 9px;
    outline: none;
    font: inherit;
    font-size: 13px;
  }

  .mk-ai-editor textarea {
    min-height: 145px;
    resize: vertical;
    line-height: 1.6;
  }

  .mk-ai-editor input:focus,
  .mk-ai-editor textarea:focus,
  .mk-ai-editor select:focus {
    border-color: var(--ai-red);
  }

  .mk-ai-upload {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 125px;
    padding: 20px;
    border: 1px dashed #454550;
    border-radius: 12px;
    background: #0c0c12;
    color: #e5e5eb;
    text-align: center;
    cursor: pointer;
    font-size: 13px;
    font-weight: 650;
    transition: .2s;
  }

  .mk-ai-upload:hover {
    border-color: var(--ai-red);
    background: #171116;
  }

  .mk-ai-primary {
    grid-column: 1 / -1;
    width: 100%;
    min-height: 52px;
    padding: 14px 20px;
    border: 0;
    border-radius: 11px;
    background: linear-gradient(110deg, #ef4444, #c92e35);
    color: white;
    font-size: 14px;
    font-weight: 750;
    cursor: pointer;
    box-shadow: 0 7px 25px #ef444422;
    transition: .2s;
  }

  .mk-ai-primary:hover {
    filter: brightness(1.12);
    transform: translateY(-1px);
  }

  .mk-ai-secondary {
    min-height: 40px;
    padding: 9px 14px;
    background: #191920;
    border: 1px solid #30303a;
    color: white;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
  }

  .mk-ai-secondary:hover {
    background: #24242d;
    border-color: #555;
  }

  .mk-ai-credit {
    color: #ff7777;
    font-size: 20px;
    font-weight: 750;
  }

  .mk-ai-preview-images {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 14px;
  }

  .mk-ai-preview-images img {
    width: 82px;
    height: 82px;
    object-fit: cover;
    border: 1px solid #383842;
    border-radius: 10px;
  }

  .mk-ai-result {
    white-space: pre-wrap;
    color: #d2d2dc;
    line-height: 1.7;
    font-size: 13px;
  }

  .mk-ai-editor > .mk-ai-card:nth-child(5),
  .mk-ai-editor > .mk-ai-card:nth-child(6) {
    min-height: 190px;
  }

  .mk-ai-editor > .mk-ai-card:nth-child(7),
  .mk-ai-editor > .mk-ai-card:nth-child(8),
  .mk-ai-editor > .mk-ai-card:nth-child(10),
  .mk-ai-editor > .mk-ai-card:nth-child(11) {
    grid-column: 1 / -1;
  }

  .mk-ai-editor > .mk-ai-card:nth-child(8) {
    background: linear-gradient(120deg, #191217, #121218);
    border-color: #553038;
  }

  .mk-ai-editor > .mk-ai-card:nth-child(11) {
    margin-top: 4px;
  }

  .mk-ai-editor button:focus-visible,
  .mk-ai-editor label:focus-visible {
    outline: 2px solid var(--ai-red);
    outline-offset: 3px;
  }

  @media (max-width: 650px) {
    .mk-ai-editor {
      grid-template-columns: minmax(0, 1fr);
      padding: 10px;
      gap: 11px;
      border-radius: 12px;
    }

    .mk-ai-editor h2,
    .mk-ai-editor > p,
    .mk-ai-menu,
    .mk-ai-primary,
    .mk-ai-editor > .mk-ai-card {
      grid-column: 1;
    }

    .mk-ai-card {
      padding: 15px;
    }

    .mk-ai-upload {
      min-height: 105px;
    }
  }

    </style>

    <div class="mk-ai-editor">

      <div class="mk-ai-menu">
        <button class="mk-ai-secondary"
                id="mkAIMenuButton">☰</button>

        <button class="mk-ai-secondary"
                id="mkAIHistoryButton">AI Editing History</button>
      </div>

      <div id="mkAIMenuPanel"
           class="mk-ai-card"
           hidden>

        <button class="mk-ai-secondary"
                onclick="showEditor()">
          Choose Editor
        </button>

        <button class="mk-ai-secondary"
                onclick="showManualEditor()">
          Manual Editor
        </button>

        <button class="mk-ai-secondary"
                onclick="showAIEditorHistory()">
          AI Editing History
        </button>

        <button class="mk-ai-secondary"
                onclick="showManualEditorHistory()">
          Manual Editing History
        </button>
      </div>

      <h2>✦ AI Video Editor</h2>

      <p style="color:#999">
        Describe your vision. Prepare an editing plan.
      </p>

      <div class="mk-ai-card">

        <h3>1. Upload your video</h3>

        <label class="mk-ai-upload">
          ＋ Choose Video
          <input id="mkAIVideoInput"
                 type="file"
                 accept="video/*"
                 hidden>
        </label>

        <p id="mkAIVideoName"
           style="color:#aaa;font-size:12px">
          No video selected
        </p>

      </div>

      <div class="mk-ai-card">

        <h3>2. Reference images</h3>

        <p style="color:#999;font-size:13px">
          Upload images to guide the visual style
          you want.
        </p>

        <label class="mk-ai-upload">
          ＋ Add Reference Images
          <input id="mkAIReferenceInput"
                 type="file"
                 accept="image/*"
                 multiple
                 hidden>
        </label>

        <div id="mkAIReferencePreview"
             class="mk-ai-preview-images"></div>

      </div>

      <div class="mk-ai-card">

        <h3>3. Describe your edits</h3>

        <label>Editing instructions</label>

        <textarea id="mkAIInstructions"
          placeholder="Example: Add subtitles, improve the pacing, use the reference image for the visual style, and add smooth transitions."></textarea>

        <label>Editing style</label>

        <select id="mkAIStyle">
          <option value="Cinematic">Cinematic</option>
          <option value="Professional">Professional</option>
          <option value="Vlog">Vlog</option>
          <option value="Short-form">Short-form</option>
          <option value="Documentary">Documentary</option>
          <option value="Custom">Custom</option>
        </select>

        <label>Output format</label>

        <select id="mkAIFormat">
          <option value="16:9">16:9 Landscape</option>
          <option value="9:16">9:16 Portrait</option>
          <option value="1:1">1:1 Square</option>
        </select>

      </div>

      <div class="mk-ai-card">

        <h3>4. Estimated credits</h3>

        <p class="mk-ai-credit"
           id="mkAICreditEstimate">
          Estimated prototype cost: 50 credits
        </p>

        <p style="color:#999;font-size:12px">
          Demonstration estimate only. No credits
          are deducted in this prototype.
        </p>

      </div>

      <button class="mk-ai-primary"
              id="mkAICreatePlan">
        Create AI Editing Plan
      </button>

      <div class="mk-ai-card"
           id="mkAIResult"
           hidden>

        <h3>Your Editing Plan</h3>

        <div class="mk-ai-result"
             id="mkAIResultText"></div>

        <p style="color:#999;font-size:12px">
          This is a front-end demonstration.
          No AI processing or video modification
          has taken place.
        </p>

      </div>

      <div class="mk-ai-card">

        <h3>AI Editing History</h3>

        <div id="mkAIHistoryPreview">
          No AI editing projects yet.
        </div>

      </div>

    </div>
  `;

  showChatInput(false);

  const videoInput =
    document.getElementById("mkAIVideoInput");

  const referenceInput =
    document.getElementById("mkAIReferenceInput");

  const videoName =
    document.getElementById("mkAIVideoName");

  const referencePreview =
    document.getElementById("mkAIReferencePreview");

  const instructions =
    document.getElementById("mkAIInstructions");

  const historyKey = "makoraAIEditorHistory";

  let referenceFiles = [];

  videoInput.addEventListener("change", () => {
    const file = videoInput.files[0];

    videoName.textContent = file
      ? file.name
      : "No video selected";
  });

  referenceInput.addEventListener("change", () => {
    referenceFiles = Array.from(referenceInput.files || []);

    referencePreview.innerHTML = "";

    referenceFiles.forEach(file => {
      const imageURL = URL.createObjectURL(file);

      const image = document.createElement("img");
      image.src = imageURL;
      image.alt = "Reference image";

      referencePreview.appendChild(image);
    });
  });

  document.getElementById("mkAIMenuButton")
    .addEventListener("click", () => {
      const menu = document.getElementById("mkAIMenuPanel");
      menu.hidden = !menu.hidden;
    });

  document.getElementById("mkAIHistoryButton")
    .addEventListener("click", showAIEditorHistory);

  document.getElementById("mkAICreatePlan")
    .addEventListener("click", () => {

      const videoFile = videoInput.files[0];
      const instruction = instructions.value.trim();

      if (!videoFile) {
        alert("Please upload a video first.");
        return;
      }

      if (!instruction) {
        alert("Please enter your editing instructions.");
        return;
      }

      const style =
        document.getElementById("mkAIStyle").value;

      const format =
        document.getElementById("mkAIFormat").value;

      const estimatedCredits =
        50 + (referenceFiles.length * 10);

      const project = {
        id: Date.now(),
        videoName: videoFile.name,
        instructions: instruction,
        style: style,
        format: format,
        referenceCount: referenceFiles.length,
        estimatedCredits: estimatedCredits,
        status: "Editing plan created",
        createdAt: new Date().toLocaleString()
      };

      const history = JSON.parse(
        localStorage.getItem(historyKey) || "[]"
      );

      history.unshift(project);

      localStorage.setItem(
        historyKey,
        JSON.stringify(history.slice(0, 50))
      );

      document.getElementById("mkAIResultText")
        .textContent =
          "Video: " + project.videoName +
          "\n\nInstructions: " + instruction +
          "\n\nStyle: " + style +
          "\n\nFormat: " + format +
          "\n\nReference images: " + referenceFiles.length +
          "\n\nEstimated credits: " + estimatedCredits +
          "\n\nStatus: Editing plan created. " +
          "Actual AI video editing is not connected yet.";

      document.getElementById("mkAIResult").hidden = false;

      renderAIHistoryPreview();
    });

  function renderAIHistoryPreview() {
    const history = JSON.parse(
      localStorage.getItem(historyKey) || "[]"
    );

    const container =
      document.getElementById("mkAIHistoryPreview");

    if (!container) return;

    container.innerHTML = history.length
      ? history.slice(0, 5).map(project => `
          <div style="padding:12px 0;border-bottom:1px solid #333">
            <strong>${escapeHTML(project.videoName)}</strong>
            <p style="color:#aaa;font-size:12px">
              ${escapeHTML(project.createdAt)}
            </p>
            <p style="color:#aaa;font-size:12px">
              ${escapeHTML(project.status)}
            </p>
          </div>
        `).join("")
      : "No AI editing projects yet.";
  }

  renderAIHistoryPreview();
}


// =====================================
// AI EDITING HISTORY
// =====================================

function showAIEditorHistory() {
  const history = JSON.parse(
    localStorage.getItem("makoraAIEditorHistory") || "[]"
  );

  const chatMessages =
    document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div class="mk-ai-editor" style="color:white">

      <button class="mk-ai-secondary"
              onclick="showAIEditor()">
        ← Back to AI Editor
      </button>

      <h2 style="margin-top:25px">
        AI Editing History
      </h2>

      ${
        history.length
          ? history.map(project => `
              <div class="mk-ai-card">
                <strong>${escapeHTML(project.videoName)}</strong>

                <p style="color:#aaa">
                  ${escapeHTML(project.createdAt)}
                </p>

                <p>${escapeHTML(project.instructions)}</p>

                <p style="color:#ff7777">
                  ${escapeHTML(project.status)}
                </p>

                <p style="color:#aaa;font-size:12px">
                  Estimated credits: ${project.estimatedCredits}
                </p>
              </div>
            `).join("")
          : "<p>No AI editing history yet.</p>"
      }

    </div>
  `;

  showChatInput(false);
}


// =====================================
// MANUAL EDITING HISTORY PLACEHOLDER
// =====================================

function showManualEditorHistory() {
  const chatMessages =
    document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <div class="mk-ai-editor" style="color:white">
      <button class="mk-ai-secondary"
              onclick="showManualEditor()">
        ← Back to Manual Editor
      </button>

      <h2>Manual Editing History</h2>

      <p style="color:#aaa">
        Manual project history will appear here
        when project saving is implemented.
      </p>
    </div>
  `;

  showChatInput(false);
}
function showManualEditor() {
  const chatMessages = document.getElementById("chatMessages");

  chatMessages.innerHTML = `
    <style>
      /* MAKORA EDITOR STUDIO — UI UPGRADE */

.studio {
  --studio-accent: #f04444;
  --studio-accent-dark: #c92e35;
  --studio-bg: #0b0b0e;
  --studio-card: #15151a;
  --studio-card-2: #1c1c23;
  --studio-border: #2d2d36;
  --studio-text: #f5f5f7;
  --studio-muted: #9b9ba7;

  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: clamp(10px, 2vw, 22px);
  color: var(--studio-text);
  background: var(--studio-bg);
  border: 1px solid var(--studio-border);
  border-radius: 20px;
  box-sizing: border-box;
  font-family: Inter, -apple-system, BlinkMacSystemFont,
    "Segoe UI", Arial, sans-serif;
  overflow: hidden;
}

.studio * {
  box-sizing: border-box;
}

.studio h2,
.studio h3 {
  color: var(--studio-text);
  letter-spacing: -.025em;
}

.studio h3 {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 700;
}

.studio .editorheading {
  color: var(--studio-text);
  margin: 0 0 4px;
  font-size: clamp(19px, 3vw, 25px);
  font-weight: 800;
}

.studio button,
.studio input,
.studio select {
  font: inherit;
}

.studio button {
  min-height: 42px;
  padding: 10px 14px;
  color: var(--studio-text);
  background: var(--studio-card-2);
  border: 1px solid var(--studio-border);
  border-radius: 11px;
  font-size: 13px;
  font-weight: 650;
  transition: background .18s ease, border-color .18s ease,
    transform .18s ease;
  cursor: pointer;
}

.studio button:hover:not(:disabled) {
  border-color: #77717b;
  background: #29252c;
}

.studio button:active:not(:disabled) {
  transform: scale(.98);
}

.studio button:disabled {
  opacity: .38;
  cursor: not-allowed;
}

.studio button.active {
  color: #fff;
  background: var(--studio-accent-dark);
  border-color: var(--studio-accent);
}

.studio .studio-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 4px 0 17px;
  border-bottom: 1px solid var(--studio-border);
}

.studio .studio-top > div:first-child {
  min-width: 170px;
}

.studio .studio-top .studio-row {
  justify-content: flex-end;
}

.studio .studio-muted {
  color: var(--studio-muted);
  font-size: 12px;
  line-height: 1.5;
}

.studio .studio-preview-area,
.studio .studio-timeline,
.studio .studio-panel {
  margin-top: 16px;
  padding: clamp(13px, 2vw, 20px);
  color: var(--studio-text);
  background: var(--studio-card);
  border: 1px solid var(--studio-border);
  border-radius: 16px;
}

.studio .studio-preview-area > .studio-row:first-child {
  margin-bottom: 15px !important;
}

.studio #studioRatio {
  max-width: 100%;
  color: var(--studio-text) !important;
  background: var(--studio-card-2) !important;
  border: 1px solid var(--studio-border);
  border-radius: 10px;
  padding: 9px 12px !important;
}

.studio .studio-preview {
  width: 100%;
  max-width: 760px;
  height: auto;
  aspect-ratio: 16 / 9;
  min-height: 180px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  background: #050507;
  border: 1px solid #33333b;
  border-radius: 13px;
}

.studio .studio-preview video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.studio .studio-preview-area > .studio-row:last-child {
  justify-content: center;
  gap: 10px;
  margin-top: 14px;
}

.studio #studioPlay {
  background: var(--studio-accent-dark);
  border-color: var(--studio-accent-dark);
  color: #fff;
}

.studio .studio-tools {
  display: flex;
  flex-wrap: nowrap;
  gap: 9px;
  overflow-x: auto;
  padding: 12px 1px 7px;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.studio .studio-tools button {
  min-width: 86px;
  flex: 0 0 auto;
}

.studio > h3 {
  margin: 20px 0 0 !important;
  font-size: 17px;
}

.studio #studioToolPanel {
  min-height: 74px;
}

.studio .studio-timeline {
  overflow-x: auto;
}

.studio .studio-timeline > .studio-row {
  margin-bottom: 14px;
}

.studio .studio-track {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0;
  min-width: 440px;
}

.studio .studio-track-name {
  width: 58px;
  flex: 0 0 58px;
  color: var(--studio-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .1em;
}

.studio .studio-track-content {
  flex: 1;
  min-height: 68px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  overflow-x: auto;
  background: var(--studio-card-2);
  border: 1px dashed #4a4650;
  border-radius: 10px;
}

.studio .studio-clip {
  min-width: 112px;
  max-width: 240px;
  height: 48px;
  flex: 0 0 auto;
  padding: 8px 10px;
  color: #fff;
  background: linear-gradient(135deg, #8d292f, #c43b42);
  border: 1px solid #f06469;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 650;
  text-align: left;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.studio .studio-clip.selected {
  background: #df4148;
  border: 2px solid #fff;
  box-shadow: 0 0 0 2px #df414855;
}

.studio input[type="range"] {
  width: 100%;
  accent-color: var(--studio-accent);
}

.studio .studio-panel input[type="text"],
.studio .studio-panel textarea,
.studio .studio-panel select,
.studio .studio-panel input:not([type="range"]):not([type="file"]) {
  max-width: 100%;
  padding: 11px 12px;
  color: var(--studio-text);
  background: var(--studio-card-2);
  border: 1px solid var(--studio-border);
  border-radius: 10px;
}

.studio .studio-panel input[type="file"] {
  max-width: 100%;
  color: var(--studio-muted);
  font-size: 12px;
}

.studio .studio-panel button {
  margin-top: 6px;
}

.studio .studio-export {
  color: #fff !important;
  background: var(--studio-accent-dark) !important;
  border-color: var(--studio-accent-dark) !important;
}

.studio #studioStatus {
  display: block;
  padding-top: 10px;
  border-top: 1px solid var(--studio-border);
}

/* LIGHT THEME */

body.light-theme .studio {
  --studio-bg: #f5f5f7;
  --studio-card: #ffffff;
  --studio-card-2: #f1f1f4;
  --studio-border: #dedee5;
  --studio-text: #202027;
  --studio-muted: #666674;

  color: var(--studio-text);
  background: var(--studio-bg);
  border-color: var(--studio-border);
}

body.light-theme .studio h2,
body.light-theme .studio h3,
body.light-theme .studio .editorheading {
  color: #202027 !important;
}

body.light-theme .studio button {
  color: #24242b;
  background: #fff;
  border-color: #dedee5;
}

body.light-theme .studio button.active,
body.light-theme .studio #studioPlay,
body.light-theme .studio .studio-export {
  color: #fff !important;
  background: #c92e35 !important;
  border-color: #c92e35 !important;
}

body.light-theme .studio .studio-preview {
  background: #08080a;
  border-color: #d0d0d8;
}

body.light-theme .studio #studioRatio {
  color: #222 !important;
  background: #fff !important;
}

body.light-theme .studio .studio-track-content {
  border-color: #c9c9d2;
}

body.light-theme .studio .studio-clip {
  color: #fff;
}

body.light-theme .studio .studio-panel input[type="text"],
body.light-theme .studio .studio-panel textarea,
body.light-theme .studio .studio-panel select,
body.light-theme .studio .studio-panel input:not([type="range"]):not([type="file"]) {
  color: #222;
  background: #fff;
  border-color: #d8d8e0;
}

/* RESPONSIVE */

@media (min-width: 900px) {
  .studio .studio-preview-area {
    padding: 22px;
  }

  .studio .studio-preview {
    max-width: 820px;
  }
}

@media (max-width: 600px) {
  .studio {
    padding: 11px;
    border-radius: 14px;
  }

  .studio .studio-top {
    align-items: flex-start;
  }

  .studio .studio-top .studio-row {
    width: 100%;
    justify-content: flex-start;
  }

  .studio .studio-top .studio-row button {
    flex: 1;
    padding: 9px 8px;
  }

  .studio .studio-preview-area,
  .studio .studio-timeline,
  .studio .studio-panel {
    padding: 12px;
    border-radius: 13px;
  }

  .studio .studio-preview {
    min-height: 190px;
  }

  .studio .studio-tools button {
    min-width: 78px;
    min-height: 40px;
    padding: 9px 11px;
  }

  .studio .studio-track {
    min-width: 390px;
  }

  .studio .studio-track-content {
    min-height: 60px;
  }
}


/* ==========================================
   MAKORA EDITOR — NOTEBOOK LAYOUT
========================================== */

.studio,
.studio * {
  box-sizing: border-box;
}

.studio {
  display: grid !important;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  grid-template-columns: minmax(220px, 0.27fr) minmax(0, 0.73fr);
  grid-template-areas:
    "top top"
    "library preview"
    "timeline timeline"
    "tools-heading tools-heading"
    "tools tools"
    "toolpanel toolpanel";
  gap: 14px;
  padding: 18px;
  overflow: hidden;
  align-items: stretch;
}

.studio > * {
  min-width: 0;
}

/* TOP BAR */

.studio .studio-top {
  grid-area: top;
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

/* LEFT MEDIA LIBRARY */

.studio > .studio-panel:not(#studioToolPanel) {
  grid-area: library;
  width: 100%;
  min-width: 0;
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.studio #studioMediaList {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* LARGE VIDEO PREVIEW */

.studio .studio-preview-area {
  grid-area: preview;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 18px;
}

.studio .studio-preview {
  width: 100%;
  max-width: none;
  min-width: 0;
  min-height: 280px;
  aspect-ratio: 16 / 9;
  position: relative;
  overflow: hidden;
}

.studio .studio-preview video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* TIMELINE BELOW PREVIEW */

.studio .studio-timeline {
  grid-area: timeline;
  width: 100%;
  min-width: 0;
  margin: 0;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
}

.studio .studio-track {
  width: 100%;
  min-width: 650px;
}

.studio .studio-track-content {
  min-width: 500px;
  min-height: 68px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

/* TOOLS HEADING */

.studio > h3 {
  grid-area: tools-heading;
  margin: 0 !important;
}

/* ONE HORIZONTAL TOOLS ROW */

.studio .studio-tools {
  grid-area: tools;
  display: flex !important;
  flex-direction: row;
  flex-wrap: nowrap !important;
  gap: 10px;
  width: 100%;
  min-width: 0;
  padding: 8px 2px 14px;
  overflow-x: auto !important;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.studio .studio-tools button {
  flex: 0 0 auto;
  min-width: 95px;
  min-height: 44px;
}

/* SELECTED TOOL CONTROLS */

.studio #studioToolPanel {
  grid-area: toolpanel;
  width: 100%;
  min-width: 0;
  margin: 0;
}

/* TABLETS */

@media (min-width: 768px) {
  .studio {
    grid-template-columns:
      minmax(230px, 0.28fr)
      minmax(0, 0.72fr);
    gap: 16px;
    padding: 20px;
  }

  .studio .studio-preview {
    min-height: 300px;
  }

  .studio .studio-tools button {
    min-width: 105px;
  }
}

/* LAPTOPS */

@media (min-width: 1024px) {
  .studio {
    grid-template-columns:
      minmax(260px, 0.25fr)
      minmax(0, 0.75fr);
    gap: 18px;
    padding: 24px;
  }

  .studio .studio-preview {
    min-height: 380px;
  }

  .studio .studio-track {
    min-width: 750px;
  }
}

/* LARGE SCREENS */

@media (min-width: 1440px) {
  .studio {
    grid-template-columns:
      minmax(300px, 0.23fr)
      minmax(0, 0.77fr);
    gap: 22px;
    padding: 28px;
  }

  .studio .studio-preview {
    min-height: 460px;
  }
}

/* MOBILE — STACK WITHOUT PAGE SIDE SCROLL */

@media (max-width: 767px) {
  .studio {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "top"
      "library"
      "preview"
      "timeline"
      "tools-heading"
      "tools"
      "toolpanel";
    gap: 12px;
    padding: 10px;
  }

  .studio .studio-top {
    align-items: center;
  }

  .studio .studio-preview-area {
    padding: 12px;
  }

  .studio .studio-preview {
    min-height: 190px;
  }

  .studio .studio-track {
    min-width: 650px;
  }

  .studio .studio-track-content {
    min-height: 60px;
  }

  .studio .studio-tools button {
    min-width: 88px;
    min-height: 42px;
  }

  .studio .studio-panel,
  .studio .studio-timeline {
    padding: 12px;
  }
}

/* ============================================
   MAKORA — NOTEBOOK LAYOUT
   SAME STRUCTURE ON ALL DEVICE SIZES
============================================ */

.studio {
  display: grid !important;
  width: 100% !important;
  max-width: 1800px !important;
  min-width: 0 !important;
  margin: 0 auto !important;
  padding: clamp(7px, 1.8vw, 24px) !important;

  box-sizing: border-box;
  overflow: hidden !important;

  grid-template-columns:
    minmax(105px, 0.30fr)
    minmax(0, 0.70fr) !important;

  grid-template-areas:
    "top top"
    "library preview"
    "library timeline"
    "tools-heading tools-heading"
    "tools tools"
    "toolpanel toolpanel" !important;

  gap: clamp(6px, 1.2vw, 16px) !important;
  align-items: start;
}

.studio > * {
  min-width: 0 !important;
  max-width: 100%;
}

/* TOP BAR */

.studio .studio-top {
  grid-area: top !important;
  width: 100%;
  min-width: 0;
  margin: 0;
}

/* LEFT — MEDIA IMPORT AND IMPORTED FILES */

.studio .studio-media-library {
  grid-area: library !important;
  width: 100%;
  min-width: 0;
  height: 100%;
  margin: 0 !important;
  align-self: stretch;
  overflow: hidden;
}

/* Keep imported media information in the left panel */

.studio .studio-media-list {
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
}

.studio .makora-upload-card {
  width: 100%;
  min-width: 0;
}

/* RIGHT — LARGE VIDEO PREVIEW */

.studio .studio-preview-area {
  grid-area: preview !important;
  width: 100%;
  min-width: 0;
  margin: 0 !important;
  padding: clamp(7px, 1.5vw, 20px);
}

.studio .studio-preview {
  width: 100%;
  max-width: none !important;
  min-width: 0;
  min-height: 0;
  height: auto;
  aspect-ratio: 16 / 9;
  margin: 0 auto;
}

.studio .studio-preview video {
  width: 100%;
  height: 100%;
  max-width: 100%;
  object-fit: contain;
}

/* VIDEO AND AUDIO TIMELINES */

.studio .studio-timeline {
  grid-area: timeline !important;
  width: 100%;
  min-width: 0;
  margin: 0 !important;
  overflow-x: auto !important;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
}

.studio .studio-track {
  width: 100%;
  min-width: 600px;
}

.studio .studio-track-content {
  min-width: 500px;
  overflow-x: auto !important;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
}

/* TOOLS HEADING */

.studio > h3 {
  grid-area: tools-heading !important;
  margin: 0 !important;
  align-self: center;
}

/* ALL TOOLS IN ONE HORIZONTAL ROW */

.studio .studio-tools {
  grid-area: tools !important;

  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;

  width: 100%;
  min-width: 0;
  gap: 9px;

  padding: 8px 2px 12px;

  overflow-x: auto !important;
  overflow-y: hidden;

  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.studio .studio-tools button {
  flex: 0 0 auto !important;
  min-width: 82px;
  min-height: 42px;
  white-space: nowrap;
}

/* SELECTED TOOL CONTROLS */

.studio #studioToolPanel {
  grid-area: toolpanel !important;
  width: 100%;
  min-width: 0;
  margin: 0 !important;
  overflow: hidden;
}

.studio #studioToolPanel input,
.studio #studioToolPanel select,
.studio #studioToolPanel textarea {
  max-width: 100%;
  min-width: 0;
}

/* RESPONSIVE SIZING — SAME LAYOUT */

/* Small phones */

@media (max-width: 420px) {
  .studio {
    grid-template-columns:
      minmax(100px, 0.32fr)
      minmax(0, 0.68fr) !important;

    gap: 6px !important;
    padding: 6px !important;
  }

  .studio .studio-preview-area,
  .studio .studio-timeline,
  .studio .studio-media-library {
    padding: 7px;
    border-radius: 9px;
  }

  .studio .studio-preview {
    min-height: 0;
  }

  .studio .studio-top {
    gap: 6px;
  }

  .studio .studio-top > div:first-child {
    min-width: 0;
  }

  .studio .studio-tools {
    gap: 6px;
  }

  .studio .studio-tools button {
    min-width: 76px;
    min-height: 38px;
    padding: 7px;
    font-size: 11px;
  }

  .studio .upload-action {
    padding: 6px;
  }
}

/* Tablets */

@media (min-width: 600px) {
  .studio {
    grid-template-columns:
      minmax(170px, 0.28fr)
      minmax(0, 0.72fr) !important;
  }

  .studio .studio-preview-area {
    padding: 14px;
  }

  .studio .studio-tools button {
    min-width: 90px;
  }
}

/* Laptops */

@media (min-width: 1024px) {
  .studio {
    grid-template-columns:
      minmax(230px, 0.25fr)
      minmax(0, 0.75fr) !important;

    gap: 16px !important;
  }

  .studio .studio-preview-area {
    padding: 20px;
  }

  .studio .studio-tools button {
    min-width: 100px;
  }
}

/* Large monitors */

@media (min-width: 1500px) {
  .studio {
    grid-template-columns:
      minmax(270px, 0.23fr)
      minmax(0, 0.77fr) !important;

    gap: 20px !important;
  }

  .studio .studio-preview-area {
    padding: 26px;
  }
}

/* =========================================
   MAKORA — FULL WIDTH SINGLE COLUMN EDITOR
========================================= */

.studio {
  display: flex !important;
  flex-direction: column !important;
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  margin: 0 !important;
  padding: clamp(10px, 2vw, 24px) !important;
  gap: 14px !important;
  border-radius: 0 !important;
  overflow: hidden !important;
}

.studio > * {
  width: 100% !important;
  min-width: 0 !important;
  margin: 0 !important;
  grid-area: auto !important;
}

.studio .studio-top {
  display: flex !important;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding-bottom: 14px;
}

.studio .studio-top .studio-row {
  width: auto !important;
  display: flex;
  flex-direction: row;
  gap: 8px;
}

.studio .studio-preview-area {
  padding: clamp(10px, 2vw, 22px) !important;
}

.studio .studio-preview {
  width: 100% !important;
  max-width: none !important;
  height: auto !important;
  min-height: 0 !important;
  aspect-ratio: 16 / 9 !important;
  border-radius: 12px;
}

.studio .studio-preview video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.studio .studio-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.studio .studio-timeline,
.studio .studio-panel {
  width: 100% !important;
  overflow: hidden;
}

.studio .studio-track {
  width: 100%;
  min-width: 0 !important;
}

.studio .studio-track-content {
  min-width: 0;
  overflow-x: auto;
}

.studio .studio-tools {
  display: flex;
  flex-wrap: nowrap;
  width: 100%;
  overflow-x: auto;
  gap: 8px;
  padding: 8px 2px;
  scrollbar-width: thin;
}

.studio .studio-tools button {
  flex: 0 0 auto;
  min-width: 80px;
}
.studio #studioToolPanel {
  grid-area: toolpanel !important;
  width: 100%;
  min-width: 0;
  min-height: 90px;
  max-height: 30vh;
  margin: 0 !important;

  overflow-y: auto !important;
  overflow-x: hidden !important;

  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: contain;
  scrollbar-width: thin;
}


.studio .makora-upload-card {
  width: 100%;
  padding: 14px;
}

.studio .studio-media-library {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.studio #studioMediaList {
  width: 100%;
  overflow-wrap: anywhere;
}

@media (max-width: 600px) {
  .studio {
    padding: 9px !important;
    gap: 10px !important;
  }

  .studio .studio-top {
    align-items: center;
  }

  .studio .studio-top > div:first-child {
    min-width: 0;
  }

  .studio .studio-top .studio-row {
    width: auto !important;
  }

  .studio .studio-top .studio-row button {
    flex: 0 1 auto;
  }

  .studio .studio-preview-area,
  .studio .studio-timeline,
  .studio .studio-panel {
    padding: 11px !important;
  }

  .studio .studio-track {
    gap: 5px;
  }

  .studio .studio-track-name {
    flex: 0 0 42px;
    width: 42px;
  }

  .studio .studio-track-content {
    min-height: 52px;
  }

  .studio .makora-upload-card {
    padding: 10px;
  }
}

/* =========================================
   MAKORA — REFERENCE-STYLE VIDEO EDITOR
========================================= */

.makora-mobile-editor {
  --mk-bg: #151515;
  --mk-panel: #202020;
  --mk-panel-2: #292929;
  --mk-line: #393939;
  --mk-text: #eeeeee;
  --mk-muted: #999999;
  --mk-cyan: #00c5d5;

  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  min-height: 100vh;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--mk-bg) !important;
  color: var(--mk-text);
  display: flex !important;
  flex-direction: column !important;
  gap: 0 !important;
  overflow: hidden !important;
  font-family: Arial, sans-serif;
}

.makora-mobile-editor * {
  box-sizing: border-box;
}

/* TOP HEADER */

.mk-editor-header {
  min-height: 76px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: #151515;
}

.mk-header-left,
.mk-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mk-editor-header button {
  border: 0 !important;
  background: transparent !important;
  color: white !important;
  min-width: 42px;
  min-height: 44px;
  padding: 6px;
}

.mk-editor-header svg,
.mk-playback-actions svg {
  width: 28px;
  height: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.mk-editor-header select {
  min-height: 48px;
  padding: 0 14px;
  border: 0;
  border-radius: 14px;
  background: #292929;
  color: white;
  font-size: 17px;
  font-weight: 700;
}

.mk-editor-header .mk-export-button {
  min-height: 48px;
  padding: 0 20px;
  border-radius: 14px;
  background: var(--mk-cyan) !important;
  color: #001416 !important;
  font-size: 17px;
  font-weight: 700;
}

/* MENU AND HELP */

.mk-editor-drawer,
.mk-editor-help {
  position: relative;
  z-index: 20;
  padding: 14px;
  margin: 0 12px 10px;
  background: #292929;
  border: 1px solid #444;
  border-radius: 12px;
}

.mk-editor-drawer button {
  display: block;
  width: 100%;
  text-align: left;
  margin: 4px 0;
}

.mk-editor-help p {
  color: #c7c7c7;
  font-size: 13px;
  line-height: 1.5;
}

#studioCloseHelp {
  float: right;
}

/* PREVIEW */

.mk-preview-section {
  width: 100%;
  background: #000;
  display: flex;
  justify-content: center;
  align-items: center;
}

.mk-video-stage {
  position: relative;
  width: 100%;
  height: clamp(240px, 56vw, 520px);
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.mk-video-stage video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.mk-video-stage #studioPlaceholder {
  color: #888;
  font-size: 14px;
}

#studioTextOverlay {
  position: absolute;
  z-index: 5;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
  color: white;
  font-size: 28px;
  font-weight: bold;
  text-align: center;
  text-shadow: 2px 2px 5px black;
  pointer-events: none;
  overflow-wrap: anywhere;
}

/* PLAYBACK BAR */

.mk-playback-bar {
  min-height: 76px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: #171717;
  border-bottom: 1px solid #303030;
}

#studioTime {
  color: #bcbcbc;
  font-size: 15px;
  white-space: nowrap;
}

.mk-playback-actions {
  display: flex;
  align-items: center;
  gap: 7px;
}

.mk-playback-actions button {
  min-width: 38px;
  min-height: 42px;
  padding: 5px;
  border: 0;
  background: transparent;
  color: #d4d4d4;
}

.mk-playback-actions button:disabled {
  opacity: .35;
}

/* TIMELINE */

.mk-timeline-section {
  position: relative;
  width: 100%;
  padding: 10px 0 14px;
  background: #1b1b1b;
  overflow: hidden;
}

.mk-time-ruler {
  height: 35px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #999;
  font-size: 12px;
  border-bottom: 1px solid #333;
}

.mk-track-area {
  position: relative;
  padding: 20px 0 12px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
}

.mk-track-row {
  display: flex;
  align-items: stretch;
  min-width: 100%;
  min-height: 76px;
  margin-bottom: 8px;
}

.mk-track-label {
  flex: 0 0 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #aaa;
  font-size: 9px;
  font-weight: 700;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.mk-track-row .studio-track-content {
  flex: 1;
  min-width: 0;
  min-height: 70px;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px;
  overflow-x: auto;
  overflow-y: hidden;
  border: 0;
  border-radius: 0;
  background: #292929;
}

.mk-video-track .studio-clip {
  height: 64px;
  min-width: 90px;
  flex: 0 0 90px;
  padding: 5px;
  border-radius: 3px;
  background: #333;
  border: 1px solid #555;
  font-size: 10px;
}

.mk-video-track .studio-clip.selected {
  border: 2px solid var(--mk-cyan);
  background: #25454a;
}

/* AUDIO TRACK */

.mk-audio-track {
  min-height: 64px !important;
  background: #292929 !important;
  border-bottom: 5px solid #00bdcc !important;
}

.mk-audio-track > div {
  color: #fff;
  font-size: 11px;
}

/* PLAYHEAD */

.mk-playhead-control {
  padding: 0 12px 0 40px;
}

#studioPlayhead {
  width: 100%;
  height: 22px;
  accent-color: white;
  cursor: pointer;
}

/* TIMELINE FOOTER */

.mk-timeline-footer {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 14px;
  color: #999;
  font-size: 11px;
}

/* TOOL SETTINGS */

.mk-tool-settings {
  width: 100%;
  max-height: 34vh;
  overflow-y: auto;
  padding: 14px;
  background: #202020;
  border-top: 1px solid #353535;
  border-bottom: 1px solid #353535;
}

.mk-tool-settings:empty {
  display: none;
}

.mk-tool-settings input,
.mk-tool-settings select,
.mk-tool-settings textarea {
  width: 100%;
  max-width: 100%;
}

/* BOTTOM TOOLBAR */

.mk-bottom-toolbar {
  position: sticky;
  bottom: 0;
  z-index: 15;
  width: 100%;
  min-height: 86px;
  display: flex;
  align-items: center;
  gap: 0;
  padding: 8px 5px;
  background: #1c1c1c;
  border-top: 1px solid #333;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.mk-bottom-toolbar::-webkit-scrollbar {
  display: none;
}

.mk-bottom-toolbar button {
  flex: 0 0 76px;
  min-width: 76px;
  min-height: 70px;
  padding: 5px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  color: #d0d0d0;
  background: transparent;
  border: 0;
  border-radius: 8px;
  font-size: 11px;
}

.mk-bottom-toolbar button.active {
  color: var(--mk-cyan);
  background: #00c5d51a;
}

.mk-tool-icon {
  font-size: 27px;
  line-height: 1;
}

.mk-hidden-file {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
  opacity: 0 !important;
}

.mk-editor-status {
  padding: 6px 12px;
  margin: 0;
  color: #999;
  background: #171717;
  font-size: 11px;
}

/* RESPONSIVE */

@media (min-width: 700px) {
  .mk-video-stage {
    height: min(60vh, 650px);
  }

  .mk-timeline-section {
    padding-left: 4%;
    padding-right: 4%;
  }

  .mk-bottom-toolbar {
    justify-content: center;
  }
}

@media (max-width: 420px) {
  .mk-editor-header {
    min-height: 68px;
    padding: 8px 10px;
  }

  .mk-header-left,
  .mk-header-right {
    gap: 5px;
  }

  .mk-editor-header select {
    min-height: 42px;
    padding: 0 9px;
    font-size: 14px;
  }

  .mk-editor-header .mk-export-button {
    min-height: 42px;
    padding: 0 13px;
    font-size: 15px;
  }

  .mk-video-stage {
    height: 56vw;
    min-height: 220px;
  }

  .mk-playback-bar {
    min-height: 65px;
    padding: 7px;
  }

  .mk-playback-actions {
    gap: 1px;
  }

  .mk-playback-actions button {
    min-width: 32px;
  }

  .mk-playback-actions svg {
    width: 23px;
    height: 23px;
  }

  .mk-bottom-toolbar button {
    flex-basis: 68px;
    min-width: 68px;
  }
}
.mk-import-media {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 14px;
  background: #171717;
}

.mk-import-button {
  min-height: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 1px solid #444;
  border-radius: 12px;
  background: #292929;
  color: white;
  cursor: pointer;
}

.mk-import-button span {
  font-size: 25px;
  color: #FF0000;
}

.mk-import-button strong {
  font-size: 14px;
}
/* =====================================
   MAKORA — TIMELINE / TOOL MODE SWITCH
===================================== */

.makora-mobile-editor {
  min-height: 100dvh;
  min-height: 100vh;
}

.makora-mobile-editor.tool-mode .mk-timeline-section {
  display: none !important;
}

.makora-mobile-editor.tool-mode #studioToolPanel {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 32vh;
  max-height: none !important;
  overflow: hidden !important;
  padding: 0;
  border: 0;
  background: #202020;
}

.mk-tool-panel-header {
  min-height: 54px;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #202020;
  border-bottom: 1px solid #393939;
}

.mk-tool-panel-header[hidden] {
  display: none !important;
}

.mk-tool-panel-title {
  color: #eeeeee;
  font-size: 14px;
  font-weight: 700;
}

.mk-tool-close {
  width: 42px;
  min-width: 42px;
  height: 42px;
  padding: 0 !important;
  border: 1px solid #444 !important;
  border-radius: 50% !important;
  background: #303030 !important;
  color: #ffffff !important;
  font-size: 25px !important;
}

#studioToolContent {
  flex: 1 1 auto;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}

#studioToolContent h3 {
  margin-top: 0;
}

@media (max-width: 600px) {
  .makora-mobile-editor.tool-mode #studioToolPanel {
    min-height: 35vh;
  }

  #studioToolContent {
    padding: 13px;
  }
}
.studio-adjust-control {
  margin: 17px 0;
}

.studio-adjust-control label {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  color: var(--studio-text);
  font-size: 13px;
  font-weight: 650;
}

.studio-adjust-control input {
  width: 100%;
  accent-color: #ff354d;
}

.studio-adjust-control span {
  color: #ff5969;
  font-variant-numeric: tabular-nums;
}

/* MAKORA RED AUDIO TIMELINE */

.mk-audio-track {
  min-height: 76px !important;
  align-items: stretch !important;
  background: #292929 !important;
  border-bottom: 0 !important;
  gap: 0 !important;
}

.mk-audio-clip {
  position: relative;
  flex: 0 0 auto;
  height: 68px;
  min-width: 180px;
  overflow: hidden;
  border: 1px solid #393939;
  border-radius: 5px;
  background: #292929;
}

.mk-audio-clip canvas {
  display: block;
  width: 100%;
  height: 66px;
}

.mk-audio-clip-name {
  position: absolute;
  z-index: 2;
  top: 0;
  left: 0;
  bottom: 0;
  width: min(180px, 38%);
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  overflow: hidden;
  background: linear-gradient(
    90deg,
    #292929 88%,
    rgba(41, 41, 41, 0.92)
  );
  color: #eeeeee;
  font-size: 12px;
  font-weight: 600;
}

.mk-audio-music-icon {
  flex-shrink: 0;
  color: #ff3048;
  font-size: 22px;
}

.mk-audio-name-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* MAKORA — CLEAN CAPCUT-STYLE MOBILE LAYOUT */

.makora-mobile-editor {
  width: 100%;
  max-width: none;
  min-height: 100dvh;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: #090909;
  overflow-x: hidden;
}

/* Compact top bar */
.mk-editor-header {
  min-height: 52px;
  padding: 5px 10px;
  gap: 8px;
  flex-wrap: nowrap;
  background: #111;
  border-bottom: 1px solid #292929;
}

.mk-header-left,
.mk-header-right {
  gap: 6px;
}

#studioHelpButton {
  display: none;
}

.mk-editor-header button,
.mk-editor-header select {
  min-height: 36px;
  border-radius: 7px;
  font-size: 12px;
}

.mk-editor-header select {
  padding: 0 6px;
  max-width: 75px;
}

.mk-editor-header .mk-export-button {
  min-height: 36px;
  padding: 0 13px;
  background: #e6323d;
  border: 0;
  border-radius: 7px;
}

/* Preview */
.mk-preview-section {
  margin: 0;
  padding: 8px 0;
  background: #090909;
}

.mk-video-stage {
  width: 100%;
  height: min(34vh, 245px);
  min-height: 190px;
  margin: 0 auto;
  border: 0;
  border-radius: 0;
  background: #000;
}

/* Playback */
.mk-playback-bar {
  min-height: 45px;
  padding: 4px 12px;
  background: #111;
  border: 0;
}

#studioTime {
  font-size: 12px;
}

.mk-playback-actions {
  gap: 5px;
}

.mk-playback-actions button {
  min-height: 34px;
  min-width: 34px;
}

/* Timeline */
.mk-timeline-section {
  margin: 0;
  padding: 5px 0 8px;
  background: #171717;
  border-top: 1px solid #303030;
  border-bottom: 1px solid #303030;
}

.mk-time-ruler {
  height: 25px;
  font-size: 10px;
}

.mk-track-area {
  padding: 9px 0 5px;
}

.mk-track-row {
  min-height: 62px;
  margin-bottom: 5px;
}

.mk-track-label {
  flex-basis: 34px;
  font-size: 8px;
}

.mk-track-row .studio-track-content {
  min-height: 58px;
  background: #252525;
  border-radius: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
}

.mk-video-track .studio-clip {
  height: 52px;
  min-width: 0;
  flex: 0 0 auto;
  box-sizing: border-box;
  border-color: #555;
  background: #343434;
}

.mk-video-track .studio-clip.selected {
  border: 2px solid #f04444;
  background: #482326;
  box-sizing: border-box;
}

.mk-audio-track {
  min-height: 58px !important;
  border-bottom: 2px solid #e04444 !important;
}

.mk-audio-clip {
  height: 52px;
  border-color: #b83b43;
  background: #482126;
}

.mk-audio-clip canvas {
  height: 32px;
}

.mk-audio-clip-name {
  color: #ffdadd;
  font-size: 8px;
}

.mk-playhead-control {
  padding: 0 8px 0 34px;
}

#studioPlayhead {
  height: 18px;
  accent-color: #f04444;
}

.mk-timeline-footer {
  padding: 3px 10px;
  font-size: 10px;
}

/* Bottom tools */
.mk-bottom-toolbar {
  position: sticky;
  bottom: 0;
  min-height: 70px;
  padding: 4px 3px;
  background: #111;
  border-top: 1px solid #303030;
  justify-content: flex-start;
}

.mk-bottom-toolbar button {
  flex: 0 0 64px;
  min-width: 64px;
  min-height: 60px;
  gap: 4px;
  font-size: 10px;
}

.mk-tool-icon {
  font-size: 23px;
}

.mk-bottom-toolbar button.active {
  color: #ff555f;
  background: #e6323d18;
}

/* Remove the permanently visible import cards */
.mk-import-media {
  display: none !important;
}

/* Tool workspace */
.makora-mobile-editor.tool-mode #studioToolPanel {
  min-height: 40vh;
  background: #151515;
}

.mk-tool-panel-header {
  min-height: 48px;
  background: #151515;
}

.mk-tool-close {
  border-radius: 8px !important;
  border-color: #444 !important;
  background: #292929 !important;
}

#studioToolContent {
  padding: 12px;
}

.mk-editor-status {
  padding: 4px 10px;
  font-size: 10px;
  background: #090909;
}

@media (max-width: 380px) {
  .mk-editor-header select {
    max-width: 64px;
    font-size: 11px;
  }

  .mk-bottom-toolbar button {
    flex-basis: 59px;
    min-width: 59px;
  }
}
.mk-media-import-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 18px;
}

.mk-media-import-options .mk-import-button {
  min-height: 90px;
  background: #242424;
  border: 1px solid #414141;
}

.mk-media-import-options .mk-import-button span {
  color: #ff4a55;
}
/* SHARED VERTICAL TIMELINE PLAYHEAD */

.mk-timeline-playhead {
  position: absolute;
  z-index: 20;
  top: 8px;
  bottom: 12px;
  left: 40px;
  width: 26px;
  background: transparent;
  pointer-events: auto;
  touch-action: none;
  cursor: ew-resize;
  transform: translateX(-13px);
}
.mk-playhead-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 12px;
  width: 2px;
  background: #ff3030;
  box-shadow: 0 0 5px rgba(255, 48, 48, .6);
}

.mk-playhead-handle {
  position: absolute;
  top: -5px;
  left: 7px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ff3030;
}
.mk-video-track .studio-clip {
  position: relative;
  flex: 0 0 auto;
  height: 64px;
  min-width: 2px;
  padding: 0;
  overflow: hidden;
  border: 1px solid #555;
  border-radius: 4px;
  background: #222;
}

.mk-video-track .studio-clip.selected {
  border: 2px solid #ff3030;
}

.mk-video-track .studio-clip canvas {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* MAKORA — SINGLE SHARED TIMELINE */

.mk-track-area {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  touch-action: pan-x;
}

/* Video and audio rows share one scrolling surface */
.mk-track-row {
  display: flex;
  align-items: stretch;
  width: max-content;
  min-width: 100%;
  flex: 0 0 auto;
  margin-bottom: 8px;
}

/* Fixed track labels */
.mk-track-label {
  position: sticky;
  left: 0;
  z-index: 12;
  flex: 0 0 40px;
  min-width: 40px;
  background: #1b1b1b;
}

/* No independent scrolling inside either track */
.mk-track-row .studio-track-content {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  align-items: stretch;
  width: max-content;
  min-width: calc(100vw - 40px);
  min-height: 70px;
  gap: 3px;
  overflow: visible !important;
  box-sizing: border-box;
  background: #292929;
}

/* Video clips */
.mk-video-track .studio-clip {
  flex: 0 0 auto;
  min-width: 2px;
  box-sizing: border-box;
}

/* Audio clips */
.mk-audio-track .mk-audio-clip {
  flex: 0 0 auto;
  box-sizing: border-box;
}
.mk-time-ruler {
  position: relative;
  display: block;
  flex: 0 0 auto;
  height: 28px;
  min-width: 100%;
  padding: 0;
  box-sizing: border-box;
  white-space: nowrap;
  border-bottom: 1px solid #383838;
  background: #1b1b1b;
}

.mk-time-ruler span {
  position: absolute;
  top: 6px;
  transform: translateX(-50%);
  color: #aaa;
  font-size: 10px;
  white-space: nowrap;
}
    </style>

    
<div class="studio makora-mobile-editor">

  <!-- TOP BAR -->
  <header class="mk-editor-header">

    <div class="mk-header-left">
      <button type="button" id="studioMenuButton" aria-label="Open menu">
        <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>

      <button type="button" id="studioHelpButton" aria-label="Help">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/>
          <path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.2 1.1-1.9 1.4-1.9 3"/>
          <path d="M12 17.5h.01"/>
        </svg>
      </button>
    </div>

    <div class="mk-header-right">
      <select id="studioRatio" aria-label="Aspect ratio">

  <option value="16:9" selected>16:9</option>

  <option value="9:16">9:16</option>

  <option value="1:1">1:1</option>

</select>
      
      <select id="studioResolution" aria-label="Export resolution">
        <option value="720">720P</option>
        <option value="1080" selected>1080P</option>
        <option value="1440">1440P</option>
      </select>

      <button type="button" id="studioExport" class="mk-export-button">
        Export
      </button>
    </div>
  </header>

  <!-- MENU DRAWER -->
  <div id="studioMenuDrawer" class="mk-editor-drawer" hidden>

  <button type="button"
          data-editor-menu="choose">
    Choose Editor
  </button>

  <button type="button"
          data-editor-menu="manual">
    Manual Editor
  </button>

  <button type="button"
          data-editor-menu="ai">
    AI Editor
  </button>

  <hr>

  <button type="button"
          data-editor-menu="manual-history">
    Manual Editing History
  </button>

  <button type="button"
          data-editor-menu="ai-history">
    AI Editing History
  </button>

  <hr>

  <button type="button"
          data-editor-menu="media">
    Media Library
  </button>

  <button type="button"
          data-editor-menu="settings">
    Editor Settings
  </button>

</div>

  <!-- HELP PANEL -->
  <div id="studioHelpPanel" class="mk-editor-help" hidden>
    <button type="button" id="studioCloseHelp">✕</button>
    <h3>Editor Help</h3>
    <p>Select a clip on the timeline, move the playhead, and choose an editing tool.</p>
    <p>Use the Media tool to import videos and audio.</p>
    <p>Use Export to render your edited video.</p>
  </div>

  <!-- PREVIEW -->
  <section class="mk-preview-section">

    <div class="mk-video-stage" id="studioPreview">

      <span id="studioPlaceholder">
        Import a video to start editing
      </span>

      <video id="studioVideo" playsinline style="display:none;"></video>

      <div id="studioTextOverlay"></div>

    </div>

    <!-- Existing aspect ratio support -->
   

  </section>

  <!-- PLAYBACK BAR -->
  <section class="mk-playback-bar">

    <span id="studioTime">00:00 / 00:00</span>

    <div class="mk-playback-actions">

      <button type="button" id="studioPlay" aria-label="Play">
        <svg viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg>
      </button>

      <button type="button" id="studioPause" aria-label="Pause">
        <svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>
      </button>

      <button type="button" id="studioUndo" aria-label="Undo" disabled>
        <svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/></svg>
      </button>

      <button type="button" id="studioRedo" aria-label="Redo" disabled>
        <svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h2"/></svg>
      </button>

      

    </div>
  </section>

  <!-- TIMELINE -->
  <section class="mk-timeline-section">

    <div class="mk-track-area">

  <div class="mk-time-ruler" id="studioTimeRuler"></div>
      <!-- VIDEO TRACK -->
      <div class="mk-track-row">
        <div class="mk-track-label">VIDEO</div>
        <div class="studio-track-content mk-video-track" id="videoTrack">
          <span class="studio-muted">Import video clips</span>
        </div>
      </div>

      <!-- AUDIO TRACK -->
      <div class="mk-track-row">
        <div class="mk-track-label">AUDIO</div>
        <div class="studio-track-content mk-audio-track" id="audioTrack">
          <span class="studio-muted">Import audio</span>
        </div>
      </div>

      <!-- PLAYHEAD -->
            <!-- SHARED VERTICAL PLAYHEAD -->
      <div class="mk-timeline-playhead" id="studioTimelinePlayhead">
        <div class="mk-playhead-line"></div>
        <div class="mk-playhead-handle"></div>
      </div>

      <!-- Keep the existing seek control for JavaScript -->
      <input id="studioPlayhead" type="range"
        min="0" max="0" value="0" step="0.1"
        disabled hidden>

    </div>

    <div class="mk-timeline-footer">
      <span id="studioDuration">No clips</span>
      <span>Position: <span id="studioPosition">0.0s</span></span>
    </div>

  </section>

  <!-- SELECTED TOOL SETTINGS -->
  <section id="studioToolPanel" class="mk-tool-settings">

  <div class="mk-tool-panel-header" id="studioToolHeader" hidden>
    <span class="mk-tool-panel-title" id="studioToolTitle">
      TOOL WORKSPACE
    </span>

    <button
      type="button"
      id="studioToolClose"
      class="mk-tool-close"
      aria-label="Return to timeline">
      ×
    </button>
  </div>

  <div id="studioToolContent">
    <span class="studio-muted">
      Select a tool below to begin.
    </span>
  </div>

</section>

  <!-- BOTTOM TOOLBAR -->
  <nav class="mk-bottom-toolbar">
  
    <button type="button" data-tool="media">
      <span class="mk-tool-icon">▧</span>
      <span>Media</span>
    </button>

    <button type="button" data-tool="trim">
      <span class="mk-tool-icon">✂</span>
      <span>Edit</span>
    </button>

    <button type="button" data-tool="audio">
      <span class="mk-tool-icon">♫</span>
      <span>Audio</span>
    </button>

    <button type="button" data-tool="text">
      <span class="mk-tool-icon">T</span>
      <span>Text</span>
    </button>

    <button type="button" data-tool="filters">
      <span class="mk-tool-icon">✧</span>
      <span>Effects</span>
    </button>
    
    <button type="button" data-tool="adjust">
      <span class="mk-tool-icon">☼</span>
      <span>Adjust</span>
    </button>

    

    <button type="button" data-tool="filters">
      <span class="mk-tool-icon">◉</span>
      <span>Filters</span>
    </button>

    <button type="button" data-tool="speed">
      <span class="mk-tool-icon">⏩</span>
      <span>Speed</span>
    </button>

    <button type="button" data-tool="split">
      <span class="mk-tool-icon">⫽</span>
      <span>Split</span>
    </button>

  </nav>
  <div class="mk-import-media">

  <label for="studioVideoInput" class="mk-import-button">
    <span>＋</span>
    <strong>Add Video</strong>
  </label>

  <label for="studioAudioInput" class="mk-import-button">
    <span>＋</span>
    <strong>Add Audio</strong>
  </label>

</div>

  <!-- HIDDEN FILE INPUTS: KEEP EXISTING IDs -->
  <input id="studioVideoInput"
    class="mk-hidden-file"
    type="file"
    accept="video/*"
    multiple>
  <input id="studioAudioInput"
  class="mk-hidden-file"
  type="file"
  accept="audio/*,.mp3,.m4a,.wav,.aac,.aiff,.flac,.ogg,.opus"
  multiple>

  

  <div id="studioMediaList" hidden></div>

  <p id="studioStatus" class="mk-editor-status">
    Ready to edit.
  </p>

</div>

    

      

     
`;

  const video = document.getElementById("studioVideo");
  const videoInput = document.getElementById("studioVideoInput");
  const videoTrack = document.getElementById("videoTrack");
  const audioInput = document.getElementById("studioAudioInput");
  const audioTrack = document.getElementById("audioTrack");
  

  const playhead = document.getElementById("studioPlayhead");
  const visualPlayhead = document.getElementById("studioTimelinePlayhead");
  const timelineRuler = document.getElementById("studioTimeRuler");

const TIMELINE_PX_PER_SECOND = 18;
const TIMELINE_LABEL_WIDTH = 40;
  const status = document.getElementById("studioStatus");
  const panel = document.getElementById("studioToolContent");

  const editorRoot = document.querySelector(".makora-mobile-editor");
  const timelineSection = document.querySelector(".mk-timeline-section");

const toolHeader = document.getElementById("studioToolHeader");
const toolTitle = document.getElementById("studioToolTitle");
const toolClose = document.getElementById("studioToolClose");
  const placeholder = document.getElementById("studioPlaceholder");
  video.addEventListener("volumechange", () => {
  console.log("Video volume:", video.volume);
  console.log("Video muted:", video.muted);
});

  // Each imported file is stored once.
  const sources = {};
  // Store imported audio files.
  let audioSources = [];
  let audioPlayer = new Audio();
  
  audioPlayer.preload = "auto";

  // Each timeline segment refers to an imported source.
  let clips = [];
  

  let selectedClipId = null;
  let currentClipId = null;
  let clipCounter = 0;
  let sourceCounter = 0;

  let history = [];
  let historyIndex = -1;
  let pendingLoad = null;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return minutes + ":" + String(secs).padStart(2, "0");
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;",
      "<":"&lt;",
      ">":"&gt;",
      '"':"&quot;",
      "'":"&#39;"
    })[char]);
  }

  function getClip(id) {
    return clips.find(clip => clip.id === id);
  }

  function clipDuration(clip) {
    return clip.end - clip.start;
  }
async function createAudioWaveform(file) {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) return [];

  const context = new AudioContextClass();

  try {
    const buffer = await file.arrayBuffer();
    const audioBuffer = await context.decodeAudioData(buffer);

    const channel = audioBuffer.getChannelData(0);
    const samples = 180;
    const blockSize = Math.max(
      1,
      Math.floor(channel.length / samples)
    );

    const waveform = [];

    for (let i = 0; i < samples; i++) {
      let peak = 0;

      const start = i * blockSize;
      const end = Math.min(
        start + blockSize,
        channel.length
      );

      for (let j = start; j < end; j++) {
        peak = Math.max(peak, Math.abs(channel[j]));
      }

      waveform.push(peak);
    }

    return waveform;

  } catch (error) {
    console.error("Waveform generation failed:", error);
    return [];

  } finally {
    await context.close();
  }
}
function applyExportFilter(ctx, filterName) {
  const canvas = ctx.canvas;

  if (!filterName || filterName === "none") return;

  // Safari-compatible blur approximation.
  if (filterName === "blur") {
    const smallCanvas = document.createElement("canvas");
    smallCanvas.width = Math.max(1, Math.round(canvas.width / 4));
    smallCanvas.height = Math.max(1, Math.round(canvas.height / 4));

    const smallCtx = smallCanvas.getContext("2d");
    smallCtx.drawImage(
      canvas,
      0, 0,
      smallCanvas.width,
      smallCanvas.height
    );

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      smallCanvas,
      0, 0,
      canvas.width,
      canvas.height
    );
    return;
  }

  const image = ctx.getImageData(
    0, 0,
    canvas.width,
    canvas.height
  );

  const pixels = image.data;

  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i];
    let g = pixels[i + 1];
    let b = pixels[i + 2];

    if (filterName === "grayscale") {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = g = b = gray;
    }

    else if (
      filterName === "sepia" ||
      filterName === "vintage"
    ) {
      const oldR = r;
      const oldG = g;
      const oldB = b;

      r = 0.393 * oldR + 0.769 * oldG + 0.189 * oldB;
      g = 0.349 * oldR + 0.686 * oldG + 0.168 * oldB;
      b = 0.272 * oldR + 0.534 * oldG + 0.131 * oldB;

      if (filterName === "vintage") {
        r = r * 1.1 * 0.9;
        g = g * 1.1 * 0.9;
        b = b * 1.1 * 0.9;
      }
    }

    else if (filterName === "bright") {
      r *= 1.3;
      g *= 1.3;
      b *= 1.3;
    }

    else if (filterName === "contrast") {
      r = (r - 128) * 1.5 + 128;
      g = (g - 128) * 1.5 + 128;
      b = (b - 128) * 1.5 + 128;
    }

    else if (filterName === "warm") {
      const oldR = r;
      const oldG = g;
      const oldB = b;

      r = oldR * 0.75 + (0.393 * oldR + 0.769 * oldG + 0.189 * oldB) * 0.25;
      g = oldG * 0.75 + (0.349 * oldR + 0.686 * oldG + 0.168 * oldB) * 0.25;
      b = oldB * 0.75 + (0.272 * oldR + 0.534 * oldG + 0.131 * oldB) * 0.25;
    }

    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
  }

  ctx.putImageData(image, 0, 0);
}
  
async function exportEditedVideo() {
  if (!clips.length) {
    status.textContent = "Import videos before exporting.";
    return;
  }

  if (!window.MediaRecorder ||
      !HTMLCanvasElement.prototype.captureStream) {
    status.textContent =
      "Video export is not supported in this browser.";
    return;
  }

  const exportButton = document.getElementById("studioExport");
  exportButton.disabled = true;
  status.textContent = "Preparing video export...";

  const canvas = document.createElement("canvas");
  const ratio = document.getElementById("studioRatio").value;

  
const resolution = Number(
  document.getElementById("studioResolution").value
) || 1080;

if (ratio === "9:16") {
  canvas.width = Math.round(resolution * 9 / 16);
  canvas.height = resolution;
} else if (ratio === "1:1") {
  canvas.width = resolution;
  canvas.height = resolution;
} else {
  canvas.width = resolution;
  canvas.height = Math.round(resolution * 9 / 16);
}


  const ctx = canvas.getContext("2d");
  const stream = canvas.captureStream(30);
  let audioContext = null;
  let audioDestination = null;
  let importedAudioSource = null;

  const mimeTypes = [
    "video/mp4",
    "video/webm;codecs=vp8",
    "video/webm;codecs=vp9",
    "video/webm",
  ];

  const mimeType = mimeTypes.find(type =>
    MediaRecorder.isTypeSupported(type)
  );

  if (!mimeType) {
    stream.getTracks().forEach(track => track.stop());
    exportButton.disabled = false;
    status.textContent = "No supported export format found.";
    return;
  }

  let recorder;
  const chunks = [];

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Audio export is not supported in this browser.");
    }

    audioContext = new AudioContextClass();
    audioDestination = audioContext.createMediaStreamDestination();

    const audioTrack = audioDestination.stream.getAudioTracks()[0];

    if (audioTrack) {
      stream.addTrack(audioTrack);
    }

    await audioContext.resume();

    // Add imported audio directly to the export audio stream.
if (audioSources.length > 0) {
  const response = await fetch(audioSources[0].url);

  if (!response.ok) {
    throw new Error("Could not load imported audio.");
  }

  const audioData = await response.arrayBuffer();

  const importedAudioBuffer =
    await audioContext.decodeAudioData(audioData);

  importedAudioSource = audioContext.createBufferSource();
  importedAudioSource.buffer = importedAudioBuffer;
  importedAudioSource.connect(audioDestination);
}

    recorder = new MediaRecorder(stream, { mimeType });

    recorder.ondataavailable = event => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    const recordingFinished = new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = () => reject(
        new Error("Video recording failed.")
      );
    });

    recorder.start(1000);

    if (importedAudioSource) {
      importedAudioSource.start(0);
    }

    for (let index = 0; index < clips.length; index++) {
      const clip = clips[index];
      const source = sources[clip.sourceId];

      if (!source) {
        throw new Error("A video source is missing.");
      }

      status.textContent =
        `Rendering clip ${index + 1} of ${clips.length}...`;

      const player = document.createElement("video");
      player.src = source.url;
player.muted = false;
player.volume = Math.max(
  0,
  Math.min(1, Number(clip.volume ?? 1))
);
player.playbackRate = Number(clip.speed) || 1;
player.playsInline = true;
player.preload = "auto";
      await new Promise((resolve, reject) => {
        player.onloadedmetadata = resolve;
        player.onerror = () => reject(
          new Error("Could not load " + source.name)
        );
        player.load();
      });
      const clipAudioNode =
  audioContext.createMediaElementSource(player);

clipAudioNode.connect(audioDestination);
      



      await new Promise((resolve, reject) => {
        player.onseeked = resolve;
        player.onerror = reject;
        player.currentTime = clip.start;
      });

      const filters = {
        none: "none",
        grayscale: "grayscale(100%)",
        sepia: "sepia(100%)",
        vintage: "sepia(45%) contrast(110%) brightness(90%)",
        blur: "blur(3px)",
        bright: "brightness(130%)",
        contrast: "contrast(150%)",
        warm: "sepia(25%) saturate(140%)"
      };

      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await player.play();

      while (player.currentTime < clip.end && !player.ended) {
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        
ctx.save();

const a = clip.adjustments || {};

ctx.filter = [
  `brightness(${(a.brightness ?? 100) * Math.pow(2, (a.exposure ?? 0) / 100) / 100})`,
  `contrast(${(a.contrast ?? 100) / 100})`,
  `saturate(${(a.saturation ?? 100) / 100})`,
  `blur(${a.blur ?? 0}px)`
].join(" ");

ctx.globalAlpha = (a.opacity ?? 100) / 100;


        const scale = Math.min(
          canvas.width / player.videoWidth,
          canvas.height / player.videoHeight
        );

        const width = player.videoWidth * scale;
        const height = player.videoHeight * scale;

        ctx.drawImage(
          player,
          (canvas.width - width) / 2,
          (canvas.height - height) / 2,
          width,
          height
        );
        applyExportFilter(ctx, clip.filter || "none");

        ctx.restore();

        if (clip.text) {
          ctx.fillStyle = "white";
          ctx.font = `bold ${clip.textSize || 28}px Arial`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.shadowColor = "black";
          ctx.shadowBlur = 6;

          ctx.fillText(
            clip.text,
            canvas.width / 2,
            canvas.height / 2,
            canvas.width * 0.85
          );

          ctx.shadowBlur = 0;
        }

        await new Promise(resolve =>
          requestAnimationFrame(resolve)
        );
      }

      player.pause();
      player.removeAttribute("src");
      player.load();
    }

    recorder.stop();
    await recordingFinished;

    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);

    const extension = mimeType.includes("mp4") ? "mp4" : "webm";

    const link = document.createElement("a");
    link.href = url;
    link.download = `makora-edited-video.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    status.textContent = "Video export completed!";
    
  } catch (error) {
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    console.error("Makora export error:", error);
    status.textContent = error.message || "Video export failed.";

  } finally {
    stream.getTracks().forEach(track => track.stop());
    exportButton.disabled = false;
  }
}


  function totalDuration() {
    return clips.reduce(
      (total, clip) => total + clipDuration(clip), 0
    );
  }

  function selectedIndex() {
    return clips.findIndex(
      clip => clip.id === selectedClipId
    );
  }

  function updateHistoryButtons() {
    document.getElementById("studioUndo").disabled =
      historyIndex <= 0;

    document.getElementById("studioRedo").disabled =
      historyIndex >= history.length - 1;
  }

  function saveEdit() {
    const snapshot = {
      clips: JSON.parse(JSON.stringify(clips)),
      selectedClipId
    };

    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    historyIndex++;

    updateHistoryButtons();
  }
  async function createVideoFilmstrip(source, clip, canvas) {
  if (!source || !source.url) return;

  const player = document.createElement("video");

  player.preload = "auto";
  player.muted = true;
  player.playsInline = true;
  player.src = source.url;

  try {
    await new Promise((resolve, reject) => {
      player.onloadedmetadata = resolve;
      player.onerror = reject;
      player.load();
    });

    const duration = clip.end - clip.start;

    const frameCount = Math.max(
      2,
      Math.min(20, Math.ceil(duration * 2))
    );

    canvas.width = frameCount * 80;
    canvas.height = 64;

    const ctx = canvas.getContext("2d");

    for (let i = 0; i < frameCount; i++) {
      const time = Math.min(
        clip.end - 0.05,
        clip.start + (duration * i / frameCount)
      );

      player.currentTime = Math.max(0, time);

      await new Promise(resolve => {
        player.onseeked = resolve;
      });

      ctx.drawImage(
        player,
        i * 80,
        0,
        80,
        64
      );
    }
  } catch (error) {
    console.warn("Filmstrip generation failed:", error);
  } finally {
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
}

  function updateTimeline() {
  const total = totalDuration();
  const timelineWidth =
  Math.max(0, total * TIMELINE_PX_PER_SECOND);

const trackArea = document.querySelector(".mk-track-area");

const viewportWidth = trackArea
  ? trackArea.clientWidth - 40
  : 300;

const contentWidth = Math.max(
  timelineWidth,
  viewportWidth
);

// Give both tracks exactly the same width.
[videoTrack, audioTrack].forEach(track => {
  track.style.width = contentWidth + "px";
  track.style.minWidth = contentWidth + "px";
  track.style.flex = "0 0 " + contentWidth + "px";
});
  // Generate ruler markings using the shared timeline scale.
const rulerStep = total > 180 ? 10 : total > 60 ? 5 : 2;

const rulerWidth = Math.max(
  document.querySelector(".mk-track-area").clientWidth,
  TIMELINE_LABEL_WIDTH + total * TIMELINE_PX_PER_SECOND
);

timelineRuler.style.width = rulerWidth + "px";
timelineRuler.innerHTML = "";

for (let seconds = 0; seconds <= total; seconds += rulerStep) {
  const tick = document.createElement("span");

  tick.textContent = formatTime(seconds);
  tick.style.position = "absolute";
  tick.style.left =
    (TIMELINE_LABEL_WIDTH + seconds * TIMELINE_PX_PER_SECOND) + "px";

  timelineRuler.appendChild(tick);
}

  document.getElementById("studioDuration").textContent =
    clips.length + " clips · " + formatTime(total);

  playhead.max = total;
  playhead.disabled = clips.length === 0;

  if (clips.length === 0) {
    videoTrack.innerHTML =
      '<span class="studio-muted">No clips</span>';
    return;
  }

  videoTrack.innerHTML = "";

  clips.forEach((clip, index) => {
    const source = sources[clip.sourceId];

    const durationMs = Math.round(
      clipDuration(clip) * 1000
    );

    const clipBox = document.createElement("button");

    clipBox.type = "button";
    clipBox.className = "studio-clip" +
      (clip.id === selectedClipId ? " selected" : "");

    clipBox.dataset.clipId = clip.id;

    // 18 pixels per second, calculated using milliseconds.
    const clipWidth =
  durationMs * TIMELINE_PX_PER_SECOND / 1000;

clipBox.style.width = clipWidth + "px";
clipBox.style.minWidth = "0";
clipBox.style.maxWidth = "none";
clipBox.style.flex = "0 0 " + clipWidth + "px";
clipBox.style.boxSizing = "border-box";

    const filmstrip = document.createElement("canvas");

    
    clipBox.appendChild(filmstrip);
    filmstrip.style.width = "100%";
filmstrip.style.height = "100%";
filmstrip.style.display = "block";
filmstrip.style.objectFit = "cover";

    clipBox.title =
      (source ? source.name : "Video") +
      " · " + durationMs + " ms";

    clipBox.addEventListener("click", () => {
      selectClip(clip.id);
    });

    videoTrack.appendChild(clipBox);

    createVideoFilmstrip(
      source,
      clip,
      filmstrip
    );
  });
}

  function updateMediaList() {
    const list = document.getElementById("studioMediaList");

    list.innerHTML = Object.values(sources).map(source => `
      <p class="studio-muted" style="margin:6px 0;">
        🎬 ${escapeHTML(source.name)}
        · ${formatTime(source.duration)}
      </p>
    `).join("");
  }

  function getGlobalPosition() {
    let position = 0;

    for (const clip of clips) {
      if (clip.id === currentClipId) {
        return position + Math.max(
          0,
          Math.min(video.currentTime - clip.start, clipDuration(clip))
        );
      }

      position += clipDuration(clip);
    }

    return 0;
  }

  function updateClock() {
    const position = getGlobalPosition();
    const total = totalDuration();

    playhead.value = position;
    if (visualPlayhead) {
  const trackLabel = document.querySelector(
    ".mk-track-label"
  );

  const labelWidth = trackLabel
    ? trackLabel.offsetWidth
    : 40;

  const pixelsPerSecond = 18;

  const playheadPosition =
    labelWidth + (position * pixelsPerSecond);

  visualPlayhead.style.left =
    playheadPosition + "px";
}

document.getElementById("studioPosition").textContent =
  position.toFixed(1) + "s";

document.getElementById("studioTime").textContent =
  formatTime(position) + " / " + formatTime(total);
  }
  function applyClipEffects(clip) {
  if (!clip) return;

  const overlay = document.getElementById("studioTextOverlay");

  // Text overlay
  overlay.textContent = clip.text || "";
  overlay.style.display = clip.text ? "block" : "none";
  overlay.style.fontSize = (clip.textSize || 28) + "px";

  // Visual filters
  const filters = {
    none: "none",
    grayscale: "grayscale(100%)",
    sepia: "sepia(100%)",
    vintage: "sepia(45%) contrast(110%) brightness(90%)",
    blur: "blur(3px)",
    bright: "brightness(130%)",
    contrast: "contrast(150%)",
    warm: "sepia(25%) saturate(140%)"
  };

  
const a = clip.adjustments || {};

video.style.filter = [
  filters[clip.filter || "none"],
  `brightness(${(a.brightness ?? 100) * Math.pow(2, (a.exposure ?? 0) / 100) / 100})`,
  `contrast(${(a.contrast ?? 100) / 100})`,
  `saturate(${(a.saturation ?? 100) / 100})`,
  `blur(${a.blur ?? 0}px)`
].join(" ");

video.style.opacity = (a.opacity ?? 100) / 100;


  // Playback speed
  video.playbackRate = Number(clip.speed) || 1;
  video.volume = Math.max(
  0,
  Math.min(1, Number(clip.volume ?? 1))
);
  }

  function loadClip(id, sourceTime, autoplay = false) {
    const clip = getClip(id);

    if (!clip) return;

    const source = sources[clip.sourceId];

    if (!source) return;

    selectedClipId = id;
    currentClipId = id;
    applyClipEffects(clip);
    

    video.style.display = "block";
    placeholder.style.display = "none";

    const sameSource =
      video.dataset.sourceId === clip.sourceId &&
      video.readyState >= 1;

    if (sameSource) {
      video.currentTime = Math.max(
        clip.start,
        Math.min(sourceTime, clip.end)
      );

      if (autoplay) {
        video.play().catch(() => {
          status.textContent = "Could not play this video.";
        });
      }
    } else {
      pendingLoad = {
        id,
        time: Math.max(clip.start, Math.min(sourceTime, clip.end)),
        autoplay
      };

      video.pause();
      video.dataset.sourceId = clip.sourceId;
      video.src = source.url;
      video.load();
    


      video.onloadedmetadata = () => {
        if (currentClipId !== id) return;
        

        applyClipEffects(clip);

        if (pendingLoad && pendingLoad.id === id) {
          video.currentTime = pendingLoad.time;

          if (pendingLoad.autoplay) {
            video.play().catch(() => {
              status.textContent = "Could not play this video.";
        });
       }

          pendingLoad = null;
  }
};
    }

    updateTimeline();
    updateClock();
  }

  function selectClip(id) {
    const clip = getClip(id);

    if (!clip) return;

    video.pause();
    loadClip(id, clip.start);
    status.textContent = "Selected: " + sources[clip.sourceId].name;
  }

  function findNextClip() {
    const index = clips.findIndex(
      clip => clip.id === currentClipId
    );

    if (index >= 0 && index < clips.length - 1) {
      return clips[index + 1];
    }

    return null;
  }

  
  let clipTransitionInProgress = false;
  
  function playNextClip() {
  if (clipTransitionInProgress) return;

  const next = findNextClip();

  if (next) {
    clipTransitionInProgress = true;
    loadClip(next.id, next.start, true);
  } else {
    video.pause();
    status.textContent = "Timeline playback finished.";
  }
}

  video.addEventListener("loadedmetadata", () => {
    if (!pendingLoad) return;

    const request = pendingLoad;
    pendingLoad = null;

    const clip = getClip(request.id);

    if (!clip) return;

    video.currentTime = request.time;
    clipTransitionInProgress = false;

    updateClock();

    if (request.autoplay) {
      video.play().catch(() => {
        status.textContent = "Could not play this video.";
      });
    }
  });

  video.addEventListener("timeupdate", () => {
    const clip = getClip(currentClipId);

    if (!clip) return;

    if (video.currentTime >= clip.end - 0.04) {
      if (!video.paused) {
        playNextClip();
      }

      return;
    }

    updateClock();
  });

  video.addEventListener("ended", () => {
    playNextClip();
  });

  // Import multiple videos and read their durations.
  videoInput.addEventListener("change", async () => {
    const files = Array.from(videoInput.files || []);

    if (!files.length) return;

    let imported = 0;

    for (const file of files) {
      if (!file.type.startsWith("video/")) {
        status.textContent = "Skipped an invalid video file.";
        continue;
      }

      if (file.size > 100 * 1024 * 1024) {
        status.textContent = "Skipped a video larger than 100 MB.";
        continue;
      }

      status.textContent = "Reading " + file.name + "...";

      const url = URL.createObjectURL(file);

      const duration = await new Promise(resolve => {
        const probe = document.createElement("video");

        probe.preload = "metadata";
        probe.onloadedmetadata = () => resolve(probe.duration);
        probe.onerror = () => resolve(0);
        probe.src = url;
      });

      if (!Number.isFinite(duration) || duration <= 0) {
        URL.revokeObjectURL(url);
        status.textContent = "Could not read " + file.name;
        continue;
      }

      const sourceId = "source_" + (++sourceCounter);

      sources[sourceId] = {
        name: file.name,
        url,
        duration
      };

      const clip = {
        id: "clip_" + (++clipCounter),
        sourceId,
        start: 0,
        end: duration
      };

      clips.push(clip);
      imported++;
    }

    // Save imported videos for the Editor home screen.
if (imported > 0) {
  const recentVideos = JSON.parse(
    localStorage.getItem("makoraRecentVideos") || "[]"
  );

  const newlyImported = clips.slice(-imported).map(clip => {
    const source = sources[clip.sourceId];

    return {
      name: source.name,
      duration: clip.end - clip.start,
      createdAt: new Date().toLocaleString()
    };
  });

  localStorage.setItem(
    "makoraRecentVideos",
    JSON.stringify([...newlyImported, ...recentVideos].slice(0, 20))
  );
}

videoInput.value = "";

updateMediaList();
updateTimeline();
saveEdit();

    if (!selectedClipId && clips.length) {
      selectClip(clips[0].id);
    }

    status.textContent =
      imported + " video(s) imported successfully.";
  });
  // Import multiple audio files and read their durations.
audioInput.addEventListener("change", async () => {
  const files = Array.from(audioInput.files || []);

  if (!files.length) return;

  let imported = 0;

  for (const file of files) {
    if (file.type && !file.type.startsWith("audio/")) {
      status.textContent = "Skipped an invalid audio file.";
      continue;
    }

    status.textContent = "Reading " + file.name + "...";

    const url = URL.createObjectURL(file);

    const duration = await new Promise(resolve => {
      const probe = new Audio();

      probe.preload = "metadata";
      probe.onloadedmetadata = () => resolve(probe.duration);
      probe.onerror = () => resolve(0);
      probe.src = url;
      probe.load();
    });

    if (!Number.isFinite(duration) || duration <= 0) {
      URL.revokeObjectURL(url);
      status.textContent = "Could not read " + file.name;
      continue;
    }

    const waveform = await createAudioWaveform(file);

audioSources.push({
  name: file.name,
  url,
  duration,
  waveform,
  start: 0
});
    if (audioSources.length === 1) {
      audioPlayer.src = audioSources[0].url;
      audioPlayer.load();
   }
      
    imported++;
  }

  audioInput.value = "";

  // Render audio files as timeline clips.
function renderAudioTimeline() {
  audioTrack.innerHTML = "";

  if (!audioSources.length) {
    audioTrack.innerHTML =
      '<span class="studio-muted">Import audio</span>';
    return;
  }

  audioSources.forEach((audio, index) => {
    const width = Math.max(180, audio.duration * 18);

    const clip = document.createElement("div");
    clip.className = "mk-audio-clip";
    clip.style.width = width + "px";

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = 66;

    const ctx = canvas.getContext("2d");

    // Reserve space on the left for the audio name.
    const labelSpace = Math.min(180, canvas.width * 0.38);
    const waveformWidth = canvas.width - labelSpace;

    if (audio.waveform && audio.waveform.length) {
      const barWidth = waveformWidth / audio.waveform.length;

      audio.waveform.forEach((value, i) => {
        const barHeight = Math.max(2, value * 58);

        ctx.fillStyle = "#ff3048";

        ctx.fillRect(
          labelSpace + i * barWidth,
          (canvas.height - barHeight) / 2,
          Math.max(1, barWidth - 1),
          barHeight
        );
      });
    } else {
      ctx.fillStyle = "#ff3048";
      ctx.fillRect(
        labelSpace,
        32,
        waveformWidth,
        2
      );
    }

    const name = document.createElement("div");
    name.className = "mk-audio-clip-name";

    const musicIcon = document.createElement("span");
    musicIcon.className = "mk-audio-music-icon";
    musicIcon.textContent = "♫";

    const nameText = document.createElement("span");
    nameText.className = "mk-audio-name-text";
    nameText.textContent = audio.name;

    name.appendChild(musicIcon);
    name.appendChild(nameText);

    clip.appendChild(canvas);
    clip.appendChild(name);

    audioTrack.appendChild(clip);
  });
}

renderAudioTimeline();

  status.textContent =
    imported + " audio file(s) imported successfully.";
});
  // Keep audio playback synchronised with video.
video.addEventListener("play", () => {
  if (!audioPlayer.src) return;

  if (audioPlayer.ended) {
    audioPlayer.currentTime = 0;
  }

  audioPlayer.play().catch(() => {
    status.textContent = "Could not play the audio.";
  });
});

video.addEventListener("pause", () => {
  audioPlayer.pause();
});

  // Playback controls.
  document.getElementById("studioPlay").addEventListener("click", () => {
    if (!clips.length) {
      status.textContent = "Import a video first.";
      return;
    }

    let clip = getClip(currentClipId);

    if (!clip) {
      clip = clips[0];
      loadClip(clip.id, clip.start);
    }

    if (
      video.currentTime < clip.start ||
      video.currentTime >= clip.end
    ) {
      video.currentTime = clip.start;
    }

    video.play().catch(() => {
      status.textContent = "Could not play this video.";
    });
  });

  document.getElementById("studioPause").addEventListener("click", () => {
    video.pause();
  });

  // Seek through the entire timeline.
  function seekTimeline(position) {
    if (!clips.length) return;

    let remaining = Math.max(
      0,
      Math.min(position, totalDuration())
    );

    for (const clip of clips) {
      const duration = clipDuration(clip);

      if (remaining <= duration) {
        loadClip(clip.id, clip.start + remaining);
        return;
      }

      remaining -= duration;
    }

    const last = clips[clips.length - 1];
    loadClip(last.id, last.end);
  }

  playhead.addEventListener("input", () => {
    video.pause();
    seekTimeline(Number(playhead.value));
  });
  // Drag the visible timeline playhead.
const trackArea = document.querySelector(".mk-track-area");

let draggingTimelinePlayhead = false;

function seekFromTimelinePointer(event) {
  const rect = trackArea.getBoundingClientRect();

  const labelWidth = 40;
  const pixelsPerSecond = 18;

  const x =
    event.clientX -
    rect.left +
    trackArea.scrollLeft -
    labelWidth;

  const position = Math.max(
    0,
    Math.min(totalDuration(), x / pixelsPerSecond)
  );

  video.pause();

  playhead.value = position;
  seekTimeline(position);
}

visualPlayhead.addEventListener("pointerdown", event => {
  draggingTimelinePlayhead = true;

  visualPlayhead.setPointerCapture(event.pointerId);

  seekFromTimelinePointer(event);
  event.preventDefault();
});

visualPlayhead.addEventListener("pointermove", event => {
  if (!draggingTimelinePlayhead) return;

  seekFromTimelinePointer(event);
});

visualPlayhead.addEventListener("pointerup", () => {
  draggingTimelinePlayhead = false;
});

visualPlayhead.addEventListener("pointercancel", () => {
  draggingTimelinePlayhead = false;
});

  // Change preview shape.
  document.getElementById("studioRatio").addEventListener("change", event => {
    const preview = document.getElementById("studioPreview");
    const ratio = event.target.value;

    if (ratio === "9:16") {
      preview.style.maxWidth = "230px";
      preview.style.height = "400px";
    } else if (ratio === "1:1") {
      preview.style.maxWidth = "350px";
      preview.style.height = "350px";
    } else {
      preview.style.maxWidth = "650px";
      preview.style.height = "320px";
    }

    preview.style.aspectRatio = ratio.replace(":", "/");
  });

  // Real split: create two timeline segments from one clip.
  function splitSelectedClip() {
    const index = selectedIndex();

    if (index < 0) {
      status.textContent = "Select a clip first.";
      return;
    }

    const clip = clips[index];

    if (currentClipId !== clip.id) {
      status.textContent = "Select the clip you want to split.";
      return;
    }

    const splitTime = video.currentTime;

    if (
      splitTime <= clip.start + 0.1 ||
      splitTime >= clip.end - 0.1
    ) {
      status.textContent =
        "Move the playhead inside the selected clip before splitting.";
      return;
    }

    const left = {
      ...clip,
      id: "clip_" + (++clipCounter),
      end: splitTime
    };

    const right = {
      ...clip,
      id: "clip_" + (++clipCounter),
      start: splitTime
    };

    clips.splice(index, 1, left, right);

    selectedClipId = right.id;

    saveEdit();
    updateTimeline();
    loadClip(right.id, right.start);

    status.textContent = "Clip successfully split into two segments.";
  }

  // Tool panels.
  function openTool(tool) {
        // Decide whether this tool needs the timeline.
const timelineRequiredTools = [
  "trim",
  "split"
];

const needsTimeline = timelineRequiredTools.includes(tool);

// Switch workspace intelligently.
if (needsTimeline) {
  editorRoot.classList.remove("tool-mode");
  timelineSection.style.display = "";
} else {
  editorRoot.classList.add("tool-mode");
  timelineSection.style.display = "none";
}

// Show tool header.
toolHeader.hidden = false;

const activeButton = document.querySelector(
  `[data-tool="${tool}"]`
);

toolTitle.textContent = activeButton
  ? activeButton.innerText.trim().replace(/\s+/g, " ") + " WORKSPACE"
  : "TOOL WORKSPACE";
    document.querySelectorAll("[data-tool]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.tool === tool
      );
    });

    if (tool === "media") {
  panel.innerHTML = `
    <h3>Media</h3>

    <div class="mk-media-import-options">
      <label for="studioVideoInput" class="mk-import-button">
        <span>＋</span>
        <strong>Import video</strong>
      </label>

      <label for="studioAudioInput" class="mk-import-button">
        <span>＋</span>
        <strong>Import audio</strong>
      </label>
    </div>
  `;
}

    if (tool === "split") {
      panel.innerHTML = `
        <h3>Split Clip</h3>
        <p class="studio-muted" style="margin:10px 0;">
          Select a clip, move the playhead to the split point,
          and press the button.
        </p>
        <button id="studioDoSplit">Split Selected Clip</button>
      `;

      document.getElementById("studioDoSplit").addEventListener(
        "click",
        splitSelectedClip
      );
    }

    if (tool === "trim") {
      const clip = getClip(selectedClipId);

      if (!clip) {
        panel.innerHTML = `
          <h3>Trim Clip</h3>
          <p class="studio-muted">Select a timeline clip first.</p>
        `;
        return;
      }

      const source = sources[clip.sourceId];

      panel.innerHTML = `
        <h3>Trim Selected Clip</h3>

        <p class="studio-muted" style="margin-top:12px;">
          Start: <span id="trimStartValue">${clip.start.toFixed(1)}</span>s
        </p>

        <input id="trimStart" type="range"
          min="0" max="${source.duration}"
          step="0.1" value="${clip.start}">

        <p class="studio-muted" style="margin-top:12px;">
          End: <span id="trimEndValue">${clip.end.toFixed(1)}</span>s
        </p>

        <input id="trimEnd" type="range"
          min="0" max="${source.duration}"
          step="0.1" value="${clip.end}">

        <button id="applyTrim" style="margin-top:12px;">
          Apply Trim
        </button>

        <p class="studio-muted" style="margin-top:10px;">
          Trim changes the selected timeline segment's boundaries.
        </p>
      `;

      const start = document.getElementById("trimStart");
      const end = document.getElementById("trimEnd");

      start.addEventListener("input", () => {
        document.getElementById("trimStartValue").textContent =
          Number(start.value).toFixed(1);
      });

      end.addEventListener("input", () => {
        document.getElementById("trimEndValue").textContent =
          Number(end.value).toFixed(1);
      });

      document.getElementById("applyTrim").addEventListener("click", () => {
        const newStart = Number(start.value);
        const newEnd = Number(end.value);

        if (newEnd <= newStart + 0.1) {
          status.textContent = "End time must be after start time.";
          return;
        }

        clip.start = newStart;
        clip.end = newEnd;

        video.pause();

        saveEdit();
        updateTimeline();
        loadClip(clip.id, clip.start);

        status.textContent = "Trim applied to the timeline.";
        openTool("trim");
      });
    }
    if (tool === "text") {
  const clip = getClip(selectedClipId);

  if (!clip) {
    panel.innerHTML = `
      <h3>Text Editor</h3>
      <p class="studio-muted">Select a video clip first.</p>
    `;
    return;
  }

  if (clip.text === undefined) clip.text = "";

  panel.innerHTML = `
    <h3>Text Overlay</h3>

    <p class="studio-muted" style="margin:10px 0;">
      Enter the text you want to display over your video.
    </p>

    <input id="studioTextInput"
      type="text"
      maxlength="100"
      placeholder="Enter your text..."
      value="${escapeHTML(clip.text)}">

    <p class="studio-muted" style="margin:12px 0 6px;">
      Text size
    </p>

    <input id="studioTextSize"
      type="range" min="14" max="60" value="${clip.textSize || 28}">

    <button id="studioApplyText" style="margin-top:12px;">
      Apply Text
    </button>

    <button id="studioRemoveText" style="margin-top:12px;">
      Remove Text
    </button>
  `;

  document.getElementById("studioApplyText")
    .addEventListener("click", () => {
      clip.text = document.getElementById("studioTextInput").value;
      clip.textSize = Number(document.getElementById("studioTextSize").value);

      const overlay = document.getElementById("studioTextOverlay");
      overlay.textContent = clip.text;
      overlay.style.fontSize = clip.textSize + "px";
      overlay.style.display = clip.text ? "block" : "none";

      saveEdit();
      status.textContent = "Text applied to selected clip.";
    });

  document.getElementById("studioRemoveText")
    .addEventListener("click", () => {
      clip.text = "";
      const overlay = document.getElementById("studioTextOverlay");
      overlay.textContent = "";
      overlay.style.display = "none";

      saveEdit();
      status.textContent = "Text removed.";
      openTool("text");
    });
}
    if (tool === "filters") {
  const clip = getClip(selectedClipId);

  if (!clip) {
    panel.innerHTML = `
      <h3>Video Filters</h3>
      <p class="studio-muted">Select a video clip first.</p>
    `;
    return;
  }

  if (!clip.filter) clip.filter = "none";

  panel.innerHTML = `
    <h3>Video Filters</h3>

    <p class="studio-muted" style="margin:10px 0;">
      Choose a visual effect for your selected clip.
    </p>

    <select id="studioFilterSelect"
      style="width:100%;padding:12px;background:#252525;color:white;border:1px solid #444;border-radius:7px;">

      <option value="none">Original</option>
      <option value="grayscale">Black and White</option>
      <option value="sepia">Sepia</option>
      <option value="vintage">Vintage</option>
      <option value="blur">Blur</option>
      <option value="bright">Bright</option>
      <option value="contrast">High Contrast</option>
      <option value="warm">Warm</option>
    </select>

    <button id="studioApplyFilter" style="margin-top:12px;">
      Apply Filter
    </button>
  `;

  const filterSelect = document.getElementById("studioFilterSelect");
  filterSelect.value = clip.filter;

  document.getElementById("studioApplyFilter")
    .addEventListener("click", () => {
      clip.filter = filterSelect.value;

      applyClipEffects(clip);
      saveEdit();

      status.textContent = "Filter applied to selected clip.";
    });
}
    
if (tool === "adjust") {
  const clip = getClip(selectedClipId);

  if (!clip) {
    panel.innerHTML = `
      <h3>Visual Adjustments</h3>
      <p class="studio-muted">Select a video clip first.</p>
    `;
    return;
  }

  clip.adjustments ||= {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    exposure: 0,
    blur: 0,
    opacity: 100,
    temperature: 0
  };

  const a = clip.adjustments;

  panel.innerHTML = `
    <h3>Visual Adjustments</h3>
    <p class="studio-muted">Fine-tune the appearance of your video.</p>

    <div class="studio-adjust-control">
      <label>Brightness: <span id="adjBrightnessValue">${a.brightness}%</span></label>
      <input id="adjBrightness" type="range" min="0" max="200" value="${a.brightness}">
    </div>

    <div class="studio-adjust-control">
      <label>Contrast: <span id="adjContrastValue">${a.contrast}%</span></label>
      <input id="adjContrast" type="range" min="0" max="200" value="${a.contrast}">
    </div>

    <div class="studio-adjust-control">
      <label>Saturation: <span id="adjSaturationValue">${a.saturation}%</span></label>
      <input id="adjSaturation" type="range" min="0" max="200" value="${a.saturation}">
    </div>

    <div class="studio-adjust-control">
      <label>Exposure: <span id="adjExposureValue">${a.exposure}</span></label>
      <input id="adjExposure" type="range" min="-100" max="100" value="${a.exposure}">
    </div>

    <div class="studio-adjust-control">
      <label>Blur: <span id="adjBlurValue">${a.blur}px</span></label>
      <input id="adjBlur" type="range" min="0" max="15" value="${a.blur}">
    </div>

    <div class="studio-adjust-control">
      <label>Opacity: <span id="adjOpacityValue">${a.opacity}%</span></label>
      <input id="adjOpacity" type="range" min="0" max="100" value="${a.opacity}">
    </div>

    <div class="studio-adjust-control">
      <label>Temperature: <span id="adjTemperatureValue">${a.temperature}</span></label>
      <input id="adjTemperature" type="range" min="-100" max="100" value="${a.temperature}">
    </div>

    <div class="studio-row">
      <button id="studioResetAdjustments">Reset</button>
      <button id="studioApplyAdjustments" class="primary">Apply Changes</button>
    </div>
  `;

  const controls = [
    ["Brightness", "brightness", "%"],
    ["Contrast", "contrast", "%"],
    ["Saturation", "saturation", "%"],
    ["Exposure", "exposure", ""],
    ["Blur", "blur", "px"],
    ["Opacity", "opacity", "%"],
    ["Temperature", "temperature", ""]
  ];

  controls.forEach(([label, key, suffix]) => {
    const input = document.getElementById("adj" + label);
    const output = document.getElementById("adj" + label + "Value");

    input.addEventListener("input", () => {
      a[key] = Number(input.value);
      output.textContent = input.value + suffix;
      applyClipEffects(clip);
    });
  });

  document.getElementById("studioApplyAdjustments")
    .addEventListener("click", () => {
      clip.adjustments = {...a};
      applyClipEffects(clip);
      saveEdit();
      status.textContent = "Visual adjustments saved.";
    });

  document.getElementById("studioResetAdjustments")
    .addEventListener("click", () => {
      Object.assign(a, {
        brightness: 100,
        contrast: 100,
        saturation: 100,
        exposure: 0,
        blur: 0,
        opacity: 100,
        temperature: 0
      });

      openTool("adjust");
      applyClipEffects(clip);
      saveEdit();
      status.textContent = "Adjustments reset.";
    });
}

    if (tool === "speed") {
  const clip = getClip(selectedClipId);

  if (!clip) {
    panel.innerHTML = `
      <h3>Playback Speed</h3>
      <p class="studio-muted">Select a video clip first.</p>
    `;
    return;
  }

  if (!clip.speed) clip.speed = 1;

  panel.innerHTML = `
    <h3>Playback Speed</h3>

    <p class="studio-muted" style="margin:10px 0;">
      Change how fast or slow your selected clip plays.
    </p>

    <select id="studioSpeedSelect"
      style="width:100%;padding:12px;background:#252525;color:white;border:1px solid #444;border-radius:7px;">

      <option value="0.25">0.25× Very Slow</option>
      <option value="0.5">0.5× Slow</option>
      <option value="0.75">0.75×</option>
      <option value="1">1× Normal</option>
      <option value="1.25">1.25×</option>
      <option value="1.5">1.5× Fast</option>
      <option value="2">2× Very Fast</option>
      <option value="3">3×</option>
    </select>

    <button id="studioApplySpeed" style="margin-top:12px;">
      Apply Speed
    </button>
  `;

  const speedSelect = document.getElementById("studioSpeedSelect");
  speedSelect.value = String(clip.speed);

  document.getElementById("studioApplySpeed")
    .addEventListener("click", () => {
      clip.speed = Number(speedSelect.value);

      applyClipEffects(clip);
      saveEdit();

      status.textContent =
        "Playback speed set to " + clip.speed + "×.";
    });
}
    if (tool === "audio") {
      
      const clip = getClip(selectedClipId);
      

      if (!clip) {
        
        panel.innerHTML = `
        
        <h3>Audio Controls</h3>
        <p class="studio-muted">Select a video clip first.</p>
       `;
        return;
        }

      if (clip.volume === undefined) clip.volume = 1;

        panel.innerHTML = `
        <h3>Audio Controls</h3>

        <p class="studio-muted" style="margin:12px 0;">
        Adjust the original audio volume of this clip.
        </p>

        <label>
        Volume: 
        <span id="studioVolumeValue">
          ${Math.round(clip.volume * 100)}%
        </span>
        </label>

       <input id="studioVolume"
         type="range"
         min="0"
         max="1"
         step="0.01"
         value="${clip.volume}">

       <button id="studioMute" style="margin-top:12px;">
         ${clip.volume === 0 ? "Restore Volume" : "Mute"}
       </button>

       <button id="studioApplyVolume" style="margin-top:12px;">
         Save Volume
       </button>
       `;

    const volume = document.getElementById("studioVolume");
    const volumeValue = document.getElementById("studioVolumeValue");

    volume.addEventListener("input", () => {
      
      const player = document.getElementById("studioVideo");

      if (player) {
        player.muted = false;
        player.volume = Number(volume.value);
        
        volumeValue.textContent =
          Math.round(Number(volume.value) * 100) + "%";
      }
    
    });

   document.getElementById("studioMute").addEventListener("click", () => {
     volume.value = Number(volume.value) === 0 ? 1 : 0;
     volume.dispatchEvent(new Event("input"));
  });

   document.getElementById("studioApplyVolume")
     .addEventListener("click", () => {
       
      clip.volume = Number(volume.value);
      applyClipEffects(clip);
      saveEdit();
      status.textContent = "Clip volume saved.";
    });
}
  }
  // Return to the original timeline workspace.
toolClose.addEventListener("click", () => {

  editorRoot.classList.remove("tool-mode");

  timelineSection.style.display = "";

  toolHeader.hidden = true;

  panel.innerHTML = `
    <span class="studio-muted">
      Select a tool below to begin.
    </span>
  `;

  document.querySelectorAll("[data-tool]").forEach(button => {
    button.classList.remove("active");
  });

  status.textContent = "Returned to timeline.";

});
    
    
    
    


  document.querySelectorAll("[data-tool]").forEach(button => {
    button.addEventListener("click", () => {
      openTool(button.dataset.tool);
    });
  });

  // Delete selected clip.
  function deleteSelectedClip() {
    const index = selectedIndex();

    if (index < 0) return;

    const wasCurrent = currentClipId === selectedClipId;

    clips.splice(index, 1);

    selectedClipId = clips[index]?.id ||
      clips[index - 1]?.id || null;

    if (wasCurrent) {
      video.pause();
      currentClipId = null;
    }

    saveEdit();
    updateTimeline();

    if (selectedClipId) {
      selectClip(selectedClipId);
    } else {
      video.removeAttribute("src");
      video.style.display = "none";
      placeholder.style.display = "block";
      updateClock();
    }

    status.textContent = "Selected clip deleted.";
  }

  // Move a selected clip left or right.
  function moveSelectedClip(direction) {
    const index = selectedIndex();
    const newIndex = index + direction;

    if (
      index < 0 ||
      newIndex < 0 ||
      newIndex >= clips.length
    ) return;

    const [clip] = clips.splice(index, 1);
    clips.splice(newIndex, 0, clip);

    saveEdit();
    updateTimeline();

    status.textContent = "Clip order changed.";
  }

  function showSelectedClipControls() {
    const clip = getClip(selectedClipId);

    if (!clip) return;

    panel.innerHTML = `
      <h3>Selected Clip</h3>

      <p class="studio-muted" style="margin:10px 0;">
        ${escapeHTML(sources[clip.sourceId].name)}
        · ${clipDuration(clip).toFixed(1)} seconds
      </p>

      <div class="studio-row">
        <button id="moveClipLeft">← Move Left</button>
        <button id="moveClipRight">Move Right →</button>
        <button id="deleteClip">Delete Clip</button>
      </div>
    `;

    document.getElementById("moveClipLeft").addEventListener(
      "click", () => moveSelectedClip(-1)
    );

    document.getElementById("moveClipRight").addEventListener(
      "click", () => moveSelectedClip(1)
    );

    document.getElementById("deleteClip").addEventListener(
      "click", deleteSelectedClip
    );
  }

  // Undo and redo restore timeline structure.
  function restoreHistory(index) {
    const state = history[index];

    if (!state) return;

    video.pause();

    clips = JSON.parse(JSON.stringify(state.clips));

    selectedClipId = clips.some(
      clip => clip.id === state.selectedClipId
    ) ? state.selectedClipId : clips[0]?.id || null;

    historyIndex = index;

    updateTimeline();
    updateHistoryButtons();

    if (selectedClipId) {
      selectClip(selectedClipId);
    } else {
      currentClipId = null;
      video.removeAttribute("src");
      video.style.display = "none";
      placeholder.style.display = "block";
    }

    status.textContent = "Timeline history restored.";
  }

  document.getElementById("studioUndo").addEventListener("click", () => {
    if (historyIndex > 0) {
      restoreHistory(historyIndex - 1);
    }
  });

  document.getElementById("studioRedo").addEventListener("click", () => {
    if (historyIndex < history.length - 1) {
      restoreHistory(historyIndex + 1);
    }
  });

  document.getElementById("studioExport").addEventListener("click", () => {
    exportEditedVideo();
  });

  // Initial history state.
  saveEdit();

  updateTimeline();

  // Show clip controls whenever a clip is selected.
  const originalSelectClip = selectClip;

  // Keep the main selection function connected to the controls.
  videoTrack.addEventListener("click", event => {
    if (event.target.closest("[data-clip-id]")) {
      setTimeout(showSelectedClipControls, 0);
    }
  });
  
// MAKORA EDITOR HEADER CONTROLS

const menuButton = document.getElementById("studioMenuButton");
const menuDrawer = document.getElementById("studioMenuDrawer");

menuButton.addEventListener("click", () => {
  menuDrawer.hidden = !menuDrawer.hidden;
});

document.querySelectorAll("[data-editor-menu]").forEach(button => {
  button.addEventListener("click", () => {

    const action = button.dataset.editorMenu;

    if (action === "choose") {
      showEditor();
      return;
    }

    if (action === "manual") {
      showManualEditor();
      return;
    }

    if (action === "ai") {
      showAIEditor();
      return;
    }

    if (action === "manual-history") {
      showManualEditorHistory();
      return;
    }

    if (action === "ai-history") {
      showAIEditorHistory();
      return;
    }

    if (action === "media") {
      openTool("media");
      menuDrawer.hidden = true;
      return;
    }

    if (action === "settings") {
      menuDrawer.hidden = true;
      status.textContent = "Editor settings selected.";
    }

  });
});

const helpButton = document.getElementById("studioHelpButton");
const helpPanel = document.getElementById("studioHelpPanel");

helpButton.addEventListener("click", () => {
  helpPanel.hidden = !helpPanel.hidden;
});

document.getElementById("studioCloseHelp")
  .addEventListener("click", () => {
    helpPanel.hidden = true;
  });


  showChatInput(false);
}






function loadSettings() {
  const key = settingsStorageKey();
  if (!key) return;

  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");

    const selectedLanguage =
      saved.language ||
      localStorage.getItem("activeInterfaceLanguage") ||
      JSON.parse(localStorage.getItem("welcomePreferences") || "{}").language ||
      "English";

    document.getElementById("settingsLanguage").value =
      selectedLanguage;

    document.getElementById("settingsTheme").value =
      saved.theme || "dark";

    document.getElementById("settingsVideoLanguage").value =
      saved.videoLanguage || "English";

    document.getElementById("settingsStyle").value =
      saved.style || "Informative";

    applyInterfaceLanguage(selectedLanguage);
    applyTheme(saved.theme || "dark");

  } catch (error) {
    console.error("Could not load settings:", error);
    applyTheme("dark");
  }
}

function saveSettings() {
  const key = settingsStorageKey();
  if (!key) return;

  const settings = {
    language: document.getElementById("settingsLanguage").value,
    theme: document.getElementById("settingsTheme").value,
    videoLanguage: document.getElementById("settingsVideoLanguage").value,
    style: document.getElementById("settingsStyle").value
  };
  applyInterfaceLanguage(document.getElementById("settingsLanguage").value);

  localStorage.setItem(key, JSON.stringify(settings));
  applyTheme(settings.theme);

  document.querySelector(".settings-note").textContent =
    "Preferences saved on this device. AI behavior will use them when AI features are connected.";
}

[
  "settingsLanguage",
  "settingsTheme",
  "settingsVideoLanguage",
  "settingsStyle"
].forEach(id => {
  document.getElementById(id).addEventListener("change", saveSettings);
});

function openWelcomeSettings() {
  const saved = JSON.parse(
    localStorage.getItem("welcomePreferences") || "{}"
  );

  document.getElementById("welcomeLanguage").value =
    saved.language || "English";

  const theme = saved.theme || "dark";

  document.getElementById("welcomeTheme").value = theme;

  applyTheme(theme);
  updateWelcomeThemeSelection(theme);

  showPage("welcomeSettings");
}

function setWelcomeTheme(theme) {
  if (theme !== "dark" && theme !== "light") return;

  // Apply theme immediately
  applyTheme(theme);

  // Update hidden theme selector
  document.getElementById("welcomeTheme").value = theme;

  // Update selected theme card
  updateWelcomeThemeSelection(theme);

  // Save selected theme
  const saved = JSON.parse(
    localStorage.getItem("welcomePreferences") || "{}"
  );

  saved.theme = theme;

  localStorage.setItem(
    "welcomePreferences",
    JSON.stringify(saved)
  );
}

function updateWelcomeThemeSelection(theme) {
  document.querySelectorAll(".welcome-theme-option").forEach(button => {
    const selected = button.dataset.themeChoice === theme;

    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}


function saveWelcomeSettings() {
  const preferences = {
    language: document.getElementById("welcomeLanguage").value,
    theme: document.getElementById("welcomeTheme").value
  };

  localStorage.setItem("welcomePreferences", JSON.stringify(preferences));
  applyInterfaceLanguage(preferences.language);

  // Apply the selected theme immediately.
  applyTheme(preferences.theme);

  document.getElementById("welcomeSettingsMessage").textContent =
    "Preferences saved on this device.";
}

function loadWelcomePreferences() {
  const saved = JSON.parse(localStorage.getItem("welcomePreferences") || "{}");
  applyTheme(saved.theme || "dark");
}

loadWelcomePreferences();
async function checkSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    showPage("welcome");
    return;
  }

  if (data.session) {
    showDashboard(data.session.user);
  } else {
    const preferences = JSON.parse(
      localStorage.getItem("welcomePreferences") || "{}"
    );

    applyInterfaceLanguage(preferences.language || "English");
    applyTheme(preferences.theme || "dark");
    showPage("welcome");
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
  showPage("passwordReset");
  return;
}
  if (event === "SIGNED_IN" && session) {
    showDashboard(session.user);
  }
  if (event === "SIGNED_OUT") {

    activeWorkspaceUserId = null;

    settingsUserId = null;

    currentChatId = null;

    currentMessages = [];
    document.getElementById("settingsPanel").classList.add("hidden");

    document.querySelector(".chat-main").classList.remove("hidden");

    document.getElementById("navLogout").classList.add("hidden");

    document.getElementById("navLogin").classList.remove("hidden");

    showPage("welcome");
  }
});
// SHOW / HIDE PASSWORD FOR ALL PASSWORD FIELDS

function addShowPasswordButtons() {

  const passwordInputs = document.querySelectorAll(
    'input[type="password"]'
  );

  passwordInputs.forEach(input => {

    // Prevent duplicate buttons
    if (input.parentElement.classList.contains(
      "password-field-wrapper"
    )) {
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "password-field-wrapper";

    input.parentNode.insertBefore(wrapper, input);

    wrapper.appendChild(input);

    const toggleButton = document.createElement("button");

    toggleButton.type = "button";
    toggleButton.className = "password-toggle-btn";
    toggleButton.textContent = "Show";
    toggleButton.setAttribute("aria-label", "Show password");

    toggleButton.addEventListener("click", () => {

      const isHidden = input.type === "password";

      input.type = isHidden ? "text" : "password";

      toggleButton.textContent = isHidden ? "Hide" : "Show";

      toggleButton.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
      );

    });

    wrapper.appendChild(toggleButton);

  });

}

addShowPasswordButtons();
checkSession();

function openLegal() {
  pageBeforeLegal = document.getElementById("legal").classList.contains("hidden")
    ? getCurrentPage()
    : pageBeforeLegal;

  showPage("legal");
}

function getCurrentPage() {
  return pages.find(id =>
    !document.getElementById(id).classList.contains("hidden")
  ) || "welcome";
}

function backFromLegal() {
  showPage(pageBeforeLegal);
  
}
document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
});
window.showDeleteAccountConfirmation = function () {
    const confirmation =
        document.getElementById("deleteAccountConfirmation");

    if (!confirmation) {
        alert("Confirmation section not found!");
        return;
    }

    confirmation.classList.remove("hidden");

    alert("Delete Account confirmation opened!");
};

window.cancelDeleteAccount = function () {
    const confirmation =
        document.getElementById("deleteAccountConfirmation");

    confirmation.classList.add("hidden");

    document.getElementById("deleteAccountText").value = "";
    document.getElementById("deleteAccountPassword").value = "";
};

window.deleteMakoraAccount = async function () {
  

    const confirmationText =
        document.getElementById("deleteAccountText").value.trim();

    const password =
        document.getElementById("deleteAccountPassword").value;

    if (confirmationText !== "DELETE") {
        alert('Please type DELETE exactly to confirm.');
        return;
    }

    if (!password) {
        alert("Please enter your current password.");
        return;
    }

    const confirmed = confirm(
        "Are you absolutely sure you want to permanently delete your Makora account?"
    );

    if (!confirmed) return;

    alert("Verifying your password...");

    try {
        const { data, error } =
            await supabaseClient.functions.invoke("smart-action", {
                body: {
                    password: password,
                    confirm_delete: true
                }
            });

        if (error) {
            let details = error.message;

            if (error.context) {
                try {
                    details += "\n" +
                        await error.context.clone().text();
                } catch (e) {}
            }

            alert("ACCOUNT DELETION FAILED:\n" + details);
            return;
        }

        if (!data || data.success !== true || data.deleted !== true) {
            alert("Deletion was not confirmed by the server.");
            return;
        }

        alert("Makora account deletion completed.");

        await supabaseClient.auth.signOut();

        window.location.reload();

    } catch (error) {
        alert("ERROR:\n" + error.message);
    }
};
window.testDeleteAccountPasswordCheck = async function () {
    alert("Step 1: Test function started.");

    const passwordInput =
        document.getElementById("deleteAccountPassword");

    if (!passwordInput || !passwordInput.value) {
        alert("Please enter your current password.");
        return;
    }

    alert("Step 2: Password found. Connecting to Supabase...");

    try {
        const { data, error } =
            await supabaseClient.functions.invoke("smart-action", {
                body: {
                    password: passwordInput.value,
                    dry_run: true
                    
                }
            });

        if (error) {
            let details = error.message;

            if (error.context) {
                try {
                    details += "\n" +
                        await error.context.clone().text();
                } catch (e) {}
            }

            alert("TEST FAILED:\n" + details);
            return;
        }

        alert("TEST RESULT:\n" + JSON.stringify(data));

    } catch (error) {
        alert("ERROR:\n" + error.message);
    }
};
document.addEventListener("DOMContentLoaded", function () {
    const testButton =
        document.getElementById("testPasswordButton");

    if (!testButton) {
        console.error("Test button not found!");
        return;
    }

    testButton.addEventListener("click", function () {
        alert("Test button is working!");

        if (typeof window.testDeleteAccountPasswordCheck === "function") {
            window.testDeleteAccountPasswordCheck();
        } else {
            alert("Password test function was not found!");
        }
    });
});
function clearSensitiveAccountFields() {
    const passwordField =
        document.getElementById("deleteAccountPassword");

    const confirmationField =
        document.getElementById("deleteAccountText");

    if (passwordField) {
        passwordField.value = "";
    }

    if (confirmationField) {
        confirmationField.value = "";
    }

    const confirmation =
        document.getElementById("deleteAccountConfirmation");

    if (confirmation) {
        confirmation.classList.add("hidden");
    }
}

window.resendSignupVerificationEmail = async function() {

    const button = document.getElementById(
        "signupResendVerificationButton"
    );

    const status = document.getElementById(
        "signupResendVerificationStatus"
    );

    const email = localStorage.getItem("pendingSignupEmail");

    if (!email) {
        status.textContent = "Please sign up again.";
        return;
    }

    button.disabled = true;
    button.textContent = "Sending...";
    status.textContent = "";

    try {

        const { error } = await supabaseClient.auth.resend({
            type: "signup",
            email: email
        });

        if (error) throw error;

        status.textContent =
            "Verification email sent. Please check your inbox.";

    } catch (error) {

        status.textContent =
            "Could not send email: " + error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Resend Verification Email";

    }
};
function openPublicInfo(section = "about") {
  showPage("publicInfo");
  showPublicInfoSection(section);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function showPublicInfoSection(section) {
  const allowed = ["about", "help", "privacy", "terms"];

  if (!allowed.includes(section)) {
    section = "about";
  }

  document.querySelectorAll(".public-info-section").forEach(panel => {
    panel.classList.toggle(
      "hidden",
      panel.id !== "publicInfo-" + section
    );
  });

  document.querySelectorAll("[data-public-tab]").forEach(button => {
    const active = button.dataset.publicTab === section;

    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openLegal() {
  openPublicInfo("terms");
}




