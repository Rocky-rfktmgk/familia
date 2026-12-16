
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: config.js
// ============================================================

"use strict";

// SUPABASE CONNECTION
// Replace these two values with your Familia project credentials.

const SUPABASE_URL = "https://ylbeuhnxzmcorgkvjftt.supabase.co";

const SUPABASE_KEY = "sb_publishable_bdvQd7MASayQs_Iv0JYRig_mVIkkwym";

// APPLICATION CONFIGURATION

window.FAMILIA_CONFIG = Object.freeze({

    name: "Familia",

    company: "Scola Software",

    version: "1.0 Ultimate",

    slogan: "Financial stability for every family.",

    defaultLanguage: "en",

    supportedLanguages: ["en", "es"],

    defaultCurrency: "USD",

    defaultCountry: "US",

    defaultTimezone: "America/New_York",

    defaultTheme: "system",

    defaultInterfaceMode: "simple",

    // BRAND COLORS

    branding: Object.freeze({

        primary: "#56816C",

        secondary: "#355B49",

        cream: "#F5F1E8",

        gold: "#D4AD68",

        danger: "#C77865"

    }),

    // APPLICATION ROUTES

    routes: Object.freeze({

        home: "index.html",

        login: "login.html",

        signup: "login.html?mode=signup",

        dashboard: "app.html",

        resetPassword: "login.html?mode=reset"

    }),

    // FEATURE CONFIGURATION

    features: Object.freeze({

        dashboard: true,

        income: true,

        expenses: true,

        transactions: true,

        accounts: true,

        budgeting: true,

        envelopes: true,

        paycheckPlanner: true,

        familyManagement: true,

        allowances: true,

        familyTasks: true,

        activities: true,

        familyEvents: true,

        calendar: true,

        debtManagement: true,

        debtSimulator: true,

        creditUtilization: true,

        savingsGoals: true,

        emergencyFund: true,

        netWorth: true,

        wealthPlanning: true,

        retirementPlanning: true,

        subscriptions: true,

        shoppingPlanner: true,

        financialSimulations: true,

        purchasePlanner: true,

        careerPlanning: true,

        sideHustles: true,

        smartAssistant: true,

        emergencyMode: true,

        financialRoadmap: true,

        milestones: true,

        financialAcademy: true,

        communityResources: true,

        assistanceTracker: true,

        financialReports: true,

        csvExport: true,

        pdfExport: true,

        householdInvitations: true,

        householdPermissions: true,

        notifications: true,

        demoMode: true,

        bilingual: true,

        darkMode: true,

        simpleMode: true,

        advancedMode: true,

        bankConnections: false,

        paymentProcessing: false,

        externalAI: false,

        premiumRestrictions: false

    }),

    // HOUSEHOLD ROLES

    roles: Object.freeze({

        owner: {
            label: "Owner",
            labelEs: "Propietario",
            viewFinances: true,
            manageFinances: true,
            manageMembers: true,
            deleteHousehold: true
        },

        adult: {
            label: "Adult",
            labelEs: "Adulto",
            viewFinances: true,
            manageFinances: true,
            manageMembers: false,
            deleteHousehold: false
        },

        limited: {
            label: "Limited Member",
            labelEs: "Miembro limitado",
            viewFinances: false,
            manageFinances: false,
            manageMembers: false,
            deleteHousehold: false
        },

        viewer: {
            label: "Viewer",
            labelEs: "Observador",
            viewFinances: true,
            manageFinances: false,
            manageMembers: false,
            deleteHousehold: false
        }

    }),

    // LOCAL STORAGE KEYS

    storage: Object.freeze({

        language: "familia-language",

        theme: "familia-theme",

        interfaceMode: "familia-interface-mode",

        activeHousehold: "familia-active-household",

        activePage: "familia-active-page",

        sidebarCollapsed: "familia-sidebar-collapsed",

        session: "familia-auth-session"

    }),

    // APPLICATION LIMITS

    limits: Object.freeze({

        defaultPageSize: 50,

        maxPageSize: 100,

        maxSimulationMonths: 120,

        maxDebtProjectionMonths: 600,

        maxWealthProjectionYears: 100,

        maxReportRangeDays: 3660,

        invitationExpiryHours: 48,

        assessmentReviewDays: 30

    })

});

// INITIALIZE SUPABASE CLIENT

window.familiaDB = null;
window.familiaConnectionError = null;

(function initializeFamilia() {

    try {

        if (
            SUPABASE_URL.includes("YOUR_SUPABASE") ||
            SUPABASE_KEY.includes("YOUR_SUPABASE")
        ) {

            throw new Error(
                "Familia Supabase credentials have not been configured."
            );

        }

        if (!window.supabase?.createClient) {

            throw new Error(
                "Supabase JavaScript library could not be loaded."
            );

        }

        if (SUPABASE_KEY.startsWith("sb_secret_")) {

            throw new Error(
                "Secret keys must never be used in frontend code."
            );

        }

        if (
            !SUPABASE_KEY.startsWith("sb_publishable_")
        ) {

            // Validate legacy JWT key role.
            // This is an accidental-exposure safeguard,
            // not an authentication or security boundary.

            const parts = SUPABASE_KEY.split(".");

            if (parts.length !== 3) {
                throw new Error("Invalid Supabase API key.");
            }

            const payload = parts[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const padded = payload.padEnd(
                Math.ceil(payload.length / 4) * 4,
                "="
            );

            const decoded = JSON.parse(atob(padded));

            if (decoded.role !== "anon") {

                throw new Error(
                    "Only publishable or legacy anon keys are allowed."
                );

            }

        }

        window.familiaDB = window.supabase.createClient(

            SUPABASE_URL,

            SUPABASE_KEY,

            {

                db: {
                    schema: "public"
                },

                auth: {

                    autoRefreshToken: true,

                    persistSession: true,

                    detectSessionInUrl: true,

                    storageKey:
                        FAMILIA_CONFIG.storage.session

                }

            }

        );

        console.info(
            "Familia V1.0 Ultimate client initialized."
        );

    } catch (error) {

        window.familiaConnectionError = error.message;

        console.error(
            "Familia initialization error:",
            error.message
        );

    }

})();

// APPLICATION HELPERS

window.FamiliaUtils = Object.freeze({

    getPreference(key, fallback = null) {

        try {

            return localStorage.getItem(key) ?? fallback;

        } catch {

            return fallback;

        }

    },

    setPreference(key, value) {

        try {

            localStorage.setItem(key, String(value));

        } catch {

            // Continue if browser storage is unavailable.

        }

    },

    removePreference(key) {

        try {

            localStorage.removeItem(key);

        } catch {

            // Continue if browser storage is unavailable.

        }

    },

    getLanguage() {

        const language = this.getPreference(
            FAMILIA_CONFIG.storage.language,
            FAMILIA_CONFIG.defaultLanguage
        );

        return FAMILIA_CONFIG.supportedLanguages
            .includes(language)
            ? language
            : FAMILIA_CONFIG.defaultLanguage;

    },

    formatCurrency(
        amount,
        currency = FAMILIA_CONFIG.defaultCurrency
    ) {

        if (
            amount === null ||
            amount === undefined ||
            amount === "" ||
            !Number.isFinite(Number(amount))
        ) {
            return "—";
        }

        return new Intl.NumberFormat(

            this.getLanguage() === "es"
                ? "es-US"
                : "en-US",

            {
                style: "currency",
                currency: currency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }

        ).format(Number(amount));

    },

    formatNumber(value, decimals = 0) {

        if (
            value === null ||
            value === undefined ||
            value === "" ||
            !Number.isFinite(Number(value))
        ) {
            return "—";
        }

        return new Intl.NumberFormat(

            this.getLanguage() === "es"
                ? "es-US"
                : "en-US",

            {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            }

        ).format(Number(value));

    },

    formatDate(value) {

        if (!value) {
            return "—";
        }

        const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
            ? new Date(value + "T12:00:00")
            : new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return new Intl.DateTimeFormat(

            this.getLanguage() === "es"
                ? "es-US"
                : "en-US",

            {
                year: "numeric",
                month: "short",
                day: "numeric"
            }

        ).format(date);

    },

    today() {

        const date = new Date();

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;

    },

    escapeHTML(value) {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    },

    getActiveHousehold() {

        return this.getPreference(
            FAMILIA_CONFIG.storage.activeHousehold
        );

    },

    setActiveHousehold(householdId) {

        if (householdId) {

            this.setPreference(
                FAMILIA_CONFIG.storage.activeHousehold,
                householdId
            );

        } else {

            this.removePreference(
                FAMILIA_CONFIG.storage.activeHousehold
            );

        }

    },

    pageURL(file) {

        return new URL(
            file,
            window.location.href
        ).href;

    },

    resolveTheme(theme) {

        if (theme === "light" || theme === "dark") {

            return theme;

        }

        return window.matchMedia(
            "(prefers-color-scheme: dark)"
        ).matches
            ? "dark"
            : "light";

    },

    applyTheme(theme) {

        const validTheme = ["system", "light", "dark"]
            .includes(theme)
            ? theme
            : "system";

        document.documentElement.dataset.theme =
            this.resolveTheme(validTheme);

        this.setPreference(
            FAMILIA_CONFIG.storage.theme,
            validTheme
        );

    },

    requireDatabase() {

        if (!window.familiaDB) {

            throw new Error(
                window.familiaConnectionError ||
                "Familia database is unavailable."
            );

        }

        return window.familiaDB;

    }

});
config.js
