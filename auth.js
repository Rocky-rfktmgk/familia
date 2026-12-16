
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: auth.js
// Authentication and session management
// ============================================================

(function () {

    "use strict";

    const db = window.familiaDB;
    const utils = window.FamiliaUtils;
    const config = window.FAMILIA_CONFIG;
    const ui = window.FamiliaAuthUI;

    let busy = false;
    let ready = false;
    let recoverySession = false;
    let confirmationEmail = "";
    let currentSession = null;

    const $ = id => document.getElementById(id);

    // ========================================================
    // 1. BILINGUAL AUTHENTICATION MESSAGES
    // ========================================================

    const messages = {

        en: {

            unavailable:
                "Familia could not connect to its authentication service.",

            invalidCredentials:
                "Incorrect email or password. Please try again.",

            emailRequired:
                "Please enter your email address.",

            emailNotConfirmed:
                "Please confirm your email address before signing in.",

            passwordMismatch:
                "Your passwords do not match.",

            passwordTooShort:
                "Your password must contain at least 8 characters.",

            nameRequired:
                "Please enter your full name.",

            signupSuccess:
                "Check your email for a confirmation link if your account requires verification.",

            resetSent:
                "If an account exists with this email, a password reset link will be sent.",

            passwordUpdated:
                "Your password has been updated successfully.",

            confirmationSent:
                "Check your email for a confirmation link.",

            recoveryExpired:
                "This recovery link is invalid or expired. Please request a new password reset link.",

            recoveryRequired:
                "Open your password reset link from your email first.",

            rateLimit:
                "Too many requests. Please try again later.",

            networkError:
                "Unable to connect. Check your internet connection and try again.",

            genericError:
                "Something went wrong. Please try again.",

            working:
                "Please wait...",

            signedOut:
                "You have been signed out.",

            accountRequired:
                "Please sign in to continue.",

            weakPassword:
                "Choose a stronger password.",

            signupDisabled:
                "Account registration is currently unavailable.",

            missingHousehold:
                "Please select or create a household.",

            invalidHouseholdName:
                "Enter a valid household name.",

            invalidInvitation:
                "Enter a valid household invitation code."

        },

        es: {

            unavailable:
                "Familia no pudo conectarse al servicio de autenticación.",

            invalidCredentials:
                "Correo electrónico o contraseña incorrectos. Inténtalo nuevamente.",

            emailRequired:
                "Ingresa tu correo electrónico.",

            emailNotConfirmed:
                "Confirma tu correo electrónico antes de ingresar.",

            passwordMismatch:
                "Las contraseñas no coinciden.",

            passwordTooShort:
                "Tu contraseña debe tener al menos 8 caracteres.",

            nameRequired:
                "Ingresa tu nombre completo.",

            signupSuccess:
                "Revisa tu correo para encontrar un enlace de confirmación si tu cuenta requiere verificación.",

            resetSent:
                "Si existe una cuenta con este correo, recibirás un enlace para recuperar tu contraseña.",

            passwordUpdated:
                "Tu contraseña se actualizó correctamente.",

            confirmationSent:
                "Revisa tu correo electrónico para encontrar el enlace de confirmación.",

            recoveryExpired:
                "Este enlace no es válido o ha expirado. Solicita un nuevo enlace de recuperación.",

            recoveryRequired:
                "Primero abre el enlace de recuperación desde tu correo electrónico.",

            rateLimit:
                "Demasiadas solicitudes. Inténtalo más tarde.",

            networkError:
                "No se pudo conectar. Revisa tu conexión a internet.",

            genericError:
                "Ocurrió un error. Inténtalo nuevamente.",

            working:
                "Espera un momento...",

            signedOut:
                "Has cerrado sesión.",

            accountRequired:
                "Inicia sesión para continuar.",

            weakPassword:
                "Elige una contraseña más segura.",

            signupDisabled:
                "El registro de cuentas no está disponible actualmente.",

            missingHousehold:
                "Selecciona o crea un hogar.",

            invalidHouseholdName:
                "Ingresa un nombre válido para el hogar.",

            invalidInvitation:
                "Ingresa un código de invitación válido."

        }

    };

    function language() {

        return ui?.getLanguage?.()
            || utils?.getLanguage?.()
            || "en";

    }

    function translate(key) {

        return messages[language()]?.[key]
            || messages.en[key]
            || key;

    }

    function requireDB() {

        if (!db) {
            throw new Error(
                translate("unavailable")
            );
        }

        return db;

    }

    // ========================================================
    // 2. ERROR HANDLING
    // ========================================================

    function friendlyError(error) {

        const code = String(error?.code || "");

        const message = String(
            error?.message || ""
        ).toLowerCase();

        if (
            code === "invalid_credentials"
            || message.includes("invalid login credentials")
        ) {
            return translate("invalidCredentials");
        }

        if (
            code === "email_not_confirmed"
            || message.includes("email not confirmed")
        ) {
            return translate("emailNotConfirmed");
        }

        if (
            code === "weak_password"
            || message.includes("weak password")
        ) {
            return translate("weakPassword");
        }

        if (
            error?.status === 429
            || code.includes("rate_limit")
            || message.includes("rate limit")
            || message.includes("too many requests")
        ) {
            return translate("rateLimit");
        }

        if (
            code === "signup_disabled"
            || message.includes("signup is disabled")
        ) {
            return translate("signupDisabled");
        }

        if (
            code === "otp_expired"
            || code === "flow_state_expired"
            || message.includes("expired")
        ) {
            return translate("recoveryExpired");
        }

        if (
            message.includes("fetch")
            || message.includes("network")
        ) {
            return translate("networkError");
        }

        if (
            Object.values(messages.en).includes(error?.message)
            || Object.values(messages.es).includes(error?.message)
        ) {
            return error.message;
        }

        return translate("genericError");

    }

    function showError(error) {

        ui?.showMessage(
            friendlyError(error),
            "error"
        );

    }

    function showSuccess(key) {

        ui?.showMessage(
            translate(key),
            "success"
        );

    }

    function showResendConfirmation(email) {

        confirmationEmail = email;

        if ($("resendSection")) {
            $("resendSection").hidden = false;
        }

    }

    // ========================================================
    // 3. FORM LOADING STATES
    // ========================================================

    function setBusy(value) {

        busy = Boolean(value);

        if (!ui) {
            return;
        }

        ui.setBusy(busy || !ready);

        const resendButton =
            $("resendConfirmationButton");

        if (resendButton) {
            resendButton.disabled = busy || !ready;
        }

        if (ui.getMode() === "reset") {

            const updateButton =
                $("updatePasswordButton");

            if (updateButton) {

                updateButton.disabled =
                    busy || !ready || !recoverySession;

            }

        }

    }

    async function executeAction(action) {

        if (busy || !ready) {
            return;
        }

        setBusy(true);
        ui?.clearMessage();

        try {

            await action();

        } catch (error) {

            showError(error);

        } finally {

            setBusy(false);

        }

    }

    function formValue(id, trim = true) {

        const value = $(id)?.value || "";

        return trim ? value.trim() : value;

    }

    function validPassword(password, confirmation) {

        if (password.length < 8) {

            throw new Error(
                translate("passwordTooShort")
            );

        }

        if (password !== confirmation) {

            throw new Error(
                translate("passwordMismatch")
            );

        }

    }

    // ========================================================
    // 4. NAVIGATION AND AUTH REDIRECTS
    // ========================================================

    function route(file) {

        return utils.pageURL(file);

    }

    function goToDashboard() {

        if (recoverySession) {
            return;
        }

        window.location.replace(
            route(config.routes.dashboard)
        );

    }

    function goToLogin() {

        window.location.replace(
            route(config.routes.login)
        );

    }

    function clearAuthURL() {

        const url = new URL(window.location.href);

        [
            "code",
            "error",
            "error_code",
            "error_description",
            "token_hash",
            "type"
        ].forEach(key => {

            url.searchParams.delete(key);

        });

        url.hash = "";

        window.history.replaceState(
            {},
            "",
            url.pathname + url.search
        );

    }

    function requestedRecovery() {

        const url = new URL(window.location.href);

        const hash = new URLSearchParams(
            url.hash.replace(/^#/, "")
        );

        return (
            url.searchParams.get("mode") === "reset"
            || hash.get("type") === "recovery"
            || url.searchParams.get("type") === "recovery"
        );

    }

    // ========================================================
    // 5. SIGN IN
    // ========================================================

    async function signIn(email, password) {

        requireDB();

        const { data, error } =
            await db.auth.signInWithPassword({

                email: email.trim(),

                password: password

            });

        if (error) {
            throw error;
        }

        currentSession = data.session;

        return data;

    }

    async function handleSignIn(event) {

        event.preventDefault();

        await executeAction(async () => {

            const email = formValue("signinEmail");

            const password = formValue(
                "signinPassword", false
            );

            try {

                await signIn(email, password);

                goToDashboard();

            } catch (error) {

                if (
                    error?.code === "email_not_confirmed"
                    || String(error?.message || "")
                        .toLowerCase()
                        .includes("email not confirmed")
                ) {

                    showResendConfirmation(email);

                }

                throw error;

            }

        });

    }

    // ========================================================
    // 6. ACCOUNT REGISTRATION
    // ========================================================

    async function signUp(
        fullName,
        email,
        password,
        preferredLanguage = "en"
    ) {

        requireDB();

        if (!fullName.trim()) {

            throw new Error(
                translate("nameRequired")
            );

        }

        if (password.length < 8) {

            throw new Error(
                translate("passwordTooShort")
            );

        }

        const { data, error } =
            await db.auth.signUp({

                email: email.trim(),

                password: password,

                options: {

                    emailRedirectTo: route(
                        "login.html"
                    ),

                    data: {

                        full_name:
                            fullName.trim().slice(0, 120),

                        language:
                            preferredLanguage === "es"
                                ? "es"
                                : "en"

                    }

                }

            });

        if (error) {
            throw error;
        }

        currentSession = data.session;

        return data;

    }

    async function handleSignUp(event) {

        event.preventDefault();

        await executeAction(async () => {

            const fullName =
                formValue("signupName");

            const email =
                formValue("signupEmail");

            const password =
                formValue("signupPassword", false);

            const confirmation =
                formValue(
                    "signupConfirmPassword", false
                );

            validPassword(password, confirmation);

            const data = await signUp(

                fullName,

                email,

                password,

                language()

            );

            if (data.session) {

                goToDashboard();

                return;

            }

            ui.setMode("signin");

            if ($("signinEmail")) {
                $("signinEmail").value = email;
            }

            if ($("signupPassword")) {
                $("signupPassword").value = "";
            }

            if ($("signupConfirmPassword")) {
                $("signupConfirmPassword").value = "";
            }

            showSuccess("signupSuccess");

            showResendConfirmation(email);

        });

    }

    // ========================================================
    // 7. EMAIL CONFIRMATION
    // ========================================================

    async function resendConfirmation(email) {

        requireDB();

        const { error } =
            await db.auth.resend({

                type: "signup",

                email: email.trim(),

                options: {

                    emailRedirectTo:
                        route("login.html")

                }

            });

        if (error) {
            throw error;
        }

        return true;

    }

    async function handleResendConfirmation() {

        await executeAction(async () => {

            const email =
                confirmationEmail
                || formValue("signinEmail");

            if (!email) {

                throw new Error(
                    translate("emailRequired")
                );

            }

            await resendConfirmation(email);

            showSuccess("confirmationSent");

        });

    }

    // ========================================================
    // 8. PASSWORD RECOVERY
    // ========================================================

    async function requestPasswordReset(email) {

        requireDB();

        const { error } =
            await db.auth.resetPasswordForEmail(

                email.trim(),

                {

                    redirectTo: route(
                        "login.html?mode=reset"
                    )

                }

            );

        if (error) {
            throw error;
        }

        return true;

    }

    async function handleForgotPassword(event) {

        event.preventDefault();

        await executeAction(async () => {

            const email = formValue("resetEmail");

            if (!email) {

                throw new Error(
                    translate("emailRequired")
                );

            }

            await requestPasswordReset(email);

            showSuccess("resetSent");

        });

    }

    async function handlePasswordUpdate(event) {

        event.preventDefault();

        await executeAction(async () => {

            if (!recoverySession) {

                throw new Error(
                    translate("recoveryRequired")
                );

            }

            const password =
                formValue("newPassword", false);

            const confirmation =
                formValue(
                    "confirmNewPassword", false
                );

            validPassword(password, confirmation);

            const { error } =
                await db.auth.updateUser({

                    password: password

                });

            if (error) {
                throw error;
            }

            recoverySession = false;

            if ($("newPassword")) {
                $("newPassword").value = "";
            }

            if ($("confirmNewPassword")) {
                $("confirmNewPassword").value = "";
            }

            showSuccess("passwordUpdated");

            // Require the user to sign in
            // again using their new password.

            const { error: signoutError } =
                await db.auth.signOut({

                    scope: "local"

                });

            if (signoutError) {
                throw signoutError;
            }

            currentSession = null;

            utils.setActiveHousehold(null);

            window.history.replaceState(
                {},
                "",
                route("login.html")
            );

            ui.setMode("signin");

            showSuccess("passwordUpdated");

        });

    }

    // ========================================================
    // 9. SESSION MANAGEMENT
    // ========================================================

    async function getSession() {

        requireDB();

        const { data, error } =
            await db.auth.getSession();

        if (error) {
            throw error;
        }

        currentSession = data.session;

        return currentSession;

    }

    async function getCurrentUser() {

        requireDB();

        const { data, error } =
            await db.auth.getUser();

        if (error) {
            throw error;
        }

        return data.user;

    }

    async function requireUser(
        redirect = true
    ) {

        try {

            const user = await getCurrentUser();

            if (!user) {

                if (redirect) {
                    goToLogin();
                }

                return null;

            }

            return user;

        } catch (error) {

            if (redirect) {
                goToLogin();
                return null;
            }

            throw error;

        }

    }

    async function signOut(
        redirect = true
    ) {

        requireDB();

        const { error } =
            await db.auth.signOut({

                scope: "local"

            });

        if (error) {
            throw error;
        }

        currentSession = null;

        utils.setActiveHousehold(null);

        utils.removePreference(
            config.storage.activePage
        );

        if (redirect) {
            goToLogin();
        }

        return true;

    }

    // ========================================================
    // 10. USER PROFILES
    // ========================================================

    async function getProfile() {

        const user = await requireUser(false);

        if (!user) {

            throw new Error(
                translate("accountRequired")
            );

        }

        const { data, error } = await db

            .from("profiles")

            .select("*")

            .eq("id", user.id)

            .single();

        if (error) {
            throw error;
        }

        return data;

    }

    async function updateProfile(changes) {

        const user = await requireUser(false);

        if (!user) {

            throw new Error(
                translate("accountRequired")
            );

        }

        // Only allow user-editable profile fields.

        const allowedFields = [

            "full_name",

            "avatar_url",

            "language",

            "theme",

            "interface_mode",

            "timezone",

            "onboarding_completed"

        ];

        const updates = {};

        for (const key of allowedFields) {

            if (Object.hasOwn(changes, key)) {

                updates[key] = changes[key];

            }

        }

        if (Object.keys(updates).length === 0) {

            return getProfile();

        }

        const { data, error } = await db

            .from("profiles")

            .update(updates)

            .eq("id", user.id)

            .select()

            .single();

        if (error) {
            throw error;
        }

        return data;

    }

    // ========================================================
    // 11. HOUSEHOLD MEMBERSHIP
    // ========================================================

    async function getHouseholds() {

        const user = await requireUser(false);

        if (!user) {

            throw new Error(
                translate("accountRequired")
            );

        }

        const { data, error } = await db

            .from("household_members")

            .select(`

                id,

                household_id,

                user_id,

                role,

                status,

                joined_at,

                households (

                    id,

                    name,

                    currency,

                    country,

                    household_type,

                    is_demo

                )

            `)

            .eq("user_id", user.id)

            .eq("status", "active")

            .order("joined_at", {

                ascending: true

            });

        if (error) {
            throw error;
        }

        return (data || [])

            .filter(item => item.households)

            .map(item => ({

                ...item.households,

                membership_id: item.id,

                role: item.role,

                joined_at: item.joined_at

            }));

    }

    async function createHousehold({

        name,

        householdType = "family",

        currency = "USD",

        isDemo = false

    }) {

        requireDB();

        if (
            typeof name !== "string"
            || !name.trim()
            || name.trim().length > 120
        ) {

            throw new Error(
                translate("invalidHouseholdName")
            );

        }

        const { data, error } =
            await db.rpc("create_household", {

                p_name: name.trim(),

                p_household_type: householdType,

                p_currency: currency,

                p_is_demo: Boolean(isDemo)

            });

        if (error) {
            throw error;
        }

        if (!data) {

            throw new Error(
                translate("genericError")
            );

        }

        utils.setActiveHousehold(data);

        return data;

    }

    async function acceptInvitation(code) {

        requireDB();

        const cleanedCode =
            String(code || "").trim();

        const uuidPattern =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (!uuidPattern.test(cleanedCode)) {

            throw new Error(
                translate("invalidInvitation")
            );

        }

        const { data, error } =
            await db.rpc(

                "accept_household_invitation",

                {

                    p_invitation_code: cleanedCode

                }

            );

        if (error) {
            throw error;
        }

        utils.setActiveHousehold(data);

        return data;

    }

    async function selectHousehold(householdId) {

        const households =
            await getHouseholds();

        const selected = households.find(

            household =>
                household.id === householdId

        );

        if (!selected) {

            throw new Error(
                translate("missingHousehold")
            );

        }

        utils.setActiveHousehold(selected.id);

        return selected;

    }

    async function getActiveHousehold() {

        const households =
            await getHouseholds();

        const savedId =
            utils.getActiveHousehold();

        const selected =

            households.find(
                household =>
                    household.id === savedId
            )

            || households[0]

            || null;

        utils.setActiveHousehold(

            selected?.id || null

        );

        return selected;

    }

    // ========================================================
    // 12. ONBOARDING HELPERS
    // ========================================================

    async function getOnboardingState() {

        const [profile, households] =
            await Promise.all([

                getProfile(),

                getHouseholds()

            ]);

        return {

            profile,

            households,

            needsHousehold:
                households.length === 0,

            needsOnboarding:
                !profile.onboarding_completed
                || households.length === 0

        };

    }

    async function completeOnboarding(preferences = {}) {

        const households =
            await getHouseholds();

        if (!households.length) {

            throw new Error(
                translate("missingHousehold")
            );

        }

        return updateProfile({

            ...preferences,

            onboarding_completed: true

        });

    }

    // ========================================================
    // 13. APPLICATION PERMISSION HELPERS
    // ========================================================

    function getRolePermissions(role) {

        if (
            !role
            || !Object.hasOwn(config.roles, role)
        ) {

            return {

                viewFinances: false,

                manageFinances: false,

                manageMembers: false,

                deleteHousehold: false

            };

        }

        return {

            ...config.roles[role]

        };

    }

    function canViewFinances(role) {

        return getRolePermissions(role)
            .viewFinances === true;

    }

    function canManageFinances(role) {

        return getRolePermissions(role)
            .manageFinances === true;

    }

    function canManageMembers(role) {

        return getRolePermissions(role)
            .manageMembers === true;

    }

    // ========================================================
    // 14. PUBLIC AUTHENTICATION INTERFACE
    // ========================================================

    window.FamiliaAuth = Object.freeze({

        signIn,

        signUp,

        signOut,

        getSession,

        getCurrentUser,

        requireUser,

        getProfile,

        updateProfile,

        getHouseholds,

        createHousehold,

        acceptInvitation,

        selectHousehold,

        getActiveHousehold,

        getOnboardingState,

        completeOnboarding,

        resendConfirmation,

        requestPasswordReset,

        getRolePermissions,

        canViewFinances,

        canManageFinances,

        canManageMembers,

        friendlyError,

        goToLogin,

        goToDashboard

    });

    // ========================================================
    // 15. INITIALIZE LOGIN PAGE
    // ========================================================

    async function initializeLogin() {

        // When loaded by app.html, the login
        // interface is not present.

        if (!ui) {
            return;
        }

        if (!db || !utils || !config) {

            ui.showMessage(

                translate("unavailable"),

                "error"

            );

            ui.setBusy(true);

            if ($("connectionStatus")) {

                $("connectionStatus").textContent =
                    translate("unavailable");

            }

            return;

        }

        const url =
            new URL(window.location.href);

        const hash =
            new URLSearchParams(
                url.hash.replace(/^#/, "")
            );

        const isRecoveryRequest =
            requestedRecovery();

        const redirectError =

            url.searchParams.get("error_code")

            || url.searchParams.get("error")

            || hash.get("error_code")

            || hash.get("error");

        let recoveryEventSeen = false;

        // Do not make asynchronous Supabase requests
        // directly inside the authentication callback.

        db.auth.onAuthStateChange(

            (event, session) => {

                currentSession = session;

                if (event === "PASSWORD_RECOVERY") {

                    recoveryEventSeen = true;

                    recoverySession = Boolean(session);

                    if (recoverySession) {

                        ui.setMode("reset");

                        setBusy(busy);

                    }

                }

                if (event === "SIGNED_OUT") {

                    recoverySession = false;

                    currentSession = null;

                }

            }

        );

        try {

            const session = await getSession();

            ready = true;

            ui.setReady();

            // Bind form submissions.

            $("signinForm")
                ?.addEventListener(
                    "submit",
                    handleSignIn
                );

            $("signupForm")
                ?.addEventListener(
                    "submit",
                    handleSignUp
                );

            $("forgotPasswordForm")
                ?.addEventListener(
                    "submit",
                    handleForgotPassword
                );

            $("resetPasswordForm")
                ?.addEventListener(
                    "submit",
                    handlePasswordUpdate
                );

            $("resendConfirmationButton")
                ?.addEventListener(
                    "click",
                    handleResendConfirmation
                );

            // Handle errors returned through
            // authentication email redirects.

            if (redirectError) {

                recoverySession = false;

                clearAuthURL();

                ui.setMode(

                    isRecoveryRequest
                        ? "forgot"
                        : "signin"

                );

                ui.showMessage(

                    translate("recoveryExpired"),

                    "error"

                );

                setBusy(false);

                return;

            }

            // Only enable the password reset form
            // after a password recovery auth event.

            if (isRecoveryRequest || recoveryEventSeen) {

                if (recoveryEventSeen && session) {

                    recoverySession = true;

                    clearAuthURL();

                    ui.setMode("reset");

                } else {

                    recoverySession = false;

                    ui.setMode("forgot");

                    ui.showMessage(

                        translate("recoveryRequired"),

                        "error"

                    );

                }

                setBusy(false);

                return;

            }

            if (session) {

                goToDashboard();

                return;

            }

            setBusy(false);

        } catch (error) {

            ready = false;

            showError(error);

            setBusy(false);

        }

    }

    // ========================================================
    // 16. START AUTHENTICATION
    // ========================================================

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initializeLogin,

            { once: true }

        );

    } else {

        initializeLogin();

    }

})();
