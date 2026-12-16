
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: app.js
// Central application engine
// ============================================================

(function () {
    "use strict";

    const db = window.familiaDB;
    const config = window.FAMILIA_CONFIG;
    const utils = window.FamiliaUtils;
    const auth = window.FamiliaAuth;

    const $ = id => document.getElementById(id);
    const $$ = selector =>
        Array.from(document.querySelectorAll(selector));

    const state = {
        user: null,
        profile: null,
        households: [],
        household: null,
        dashboard: null,
        page: "dashboard",
        language: "en",
        theme: "system",
        interfaceMode: "simple",
        onboardingStep: 1,
        loading: false,
        navigationId: 0,
        charts: {},
        initialized: false
    };

    const pages = {};
    const quickActions = {};

    // ========================================================
    // 1. TRANSLATIONS
    // ========================================================

    const fallbackText = {
        dashboard: ["Dashboard", "Panel principal"],
        welcome: ["Welcome", "Bienvenido"],
        loading: ["Loading...", "Cargando..."],
        save: ["Save", "Guardar"],
        cancel: ["Cancel", "Cancelar"],
        confirm: ["Confirm", "Confirmar"],
        edit: ["Edit", "Editar"],
        delete: ["Delete", "Eliminar"],
        add: ["Add", "Agregar"],
        view: ["View", "Ver"],
        name: ["Name", "Nombre"],
        amount: ["Amount", "Monto"],
        date: ["Date", "Fecha"],
        status: ["Status", "Estado"],
        description: ["Description", "Descripción"],
        income: ["Income", "Ingresos"],
        expenses: ["Expenses", "Gastos"],
        noRecords: ["Nothing here yet", "Todavía no hay registros"],
        noRecordsDescription: [
            "Your records will appear here.",
            "Tus registros aparecerán aquí."
        ],
        saved: ["Saved successfully.", "Guardado correctamente."],
        deleted: ["Record deleted.", "Registro eliminado."],
        error: [
            "Something went wrong. Please try again.",
            "Ocurrió un error. Inténtalo nuevamente."
        ],
        accessDenied: [
            "You do not have permission to perform this action.",
            "No tienes permiso para realizar esta acción."
        ],
        modulePending: [
            "This module is still being installed.",
            "Este módulo todavía se está instalando."
        ],
        dashboardSubtitle: [
            "Your household financial overview.",
            "Resumen financiero de tu hogar."
        ],
        limitedDashboardIntro: [
            "Your activities and family responsibilities.",
            "Tus actividades y responsabilidades familiares."
        ],
        signOut: ["Sign Out", "Cerrar sesión"],
        manageHouseholds: ["Manage Households", "Administrar hogares"],
        createHousehold: ["Create Household", "Crear hogar"],
        joinHousehold: ["Join Household", "Unirse a un hogar"],
        householdName: ["Household Name", "Nombre del hogar"],
        invitationCode: ["Invitation Code", "Código de invitación"],
        family: ["Family", "Familia"],
        individual: ["Individual", "Individual"],
        couple: ["Couple", "Pareja"],
        owner: ["Owner", "Propietario"],
        adult: ["Adult", "Adulto"],
        limited: ["Limited Member", "Miembro limitado"],
        viewer: ["Viewer", "Observador"],
        notifications: ["Notifications", "Notificaciones"],
        markAsRead: ["Mark as read", "Marcar como leído"],
        noNotifications: [
            "You have no notifications.",
            "No tienes notificaciones."
        ],
        selectHousehold: [
            "Select Household",
            "Seleccionar hogar"
        ],
        noFinancialData: [
            "Add financial records to see your progress.",
            "Agrega registros financieros para ver tu progreso."
        ],
        signOutConfirm: [
            "Are you sure you want to sign out?",
            "¿Seguro que quieres cerrar sesión?"
        ]
    };

    function t(key, fallback = "") {

        const translations = window.FamiliaTranslations;

        if (typeof translations?.t === "function") {

            const result = translations.t(
                key,
                state.language
            );

            if (result && result !== key) {
                return result;
            }

        }

        const dictionary =
            translations?.[state.language];

        if (dictionary?.[key]) {
            return dictionary[key];
        }

        const local = fallbackText[key];

        if (local) {
            return local[state.language === "es" ? 1 : 0];
        }

        return fallback || key;
    }

    function localize(en, es) {
        return state.language === "es" ? es : en;
    }

    function applyTranslations(root = document) {

        root.querySelectorAll("[data-i18n]")
            .forEach(element => {

                if (!element.dataset.defaultText) {
                    element.dataset.defaultText =
                        element.textContent.trim();
                }

                element.textContent = t(
                    element.dataset.i18n,
                    element.dataset.defaultText
                );

            });

        document.documentElement.lang =
            state.language;

        ["languageButton", "onboardingLanguageButton"]
            .forEach(id => {

                if ($(id)) {
                    $(id).textContent =
                        state.language === "en" ? "ES" : "EN";
                }

            });

    }

    // ========================================================
    // 2. GENERAL UTILITIES
    // ========================================================

    function el(tag, className = "", text = null) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== null && text !== undefined) {
            element.textContent = String(text);
        }

        return element;
    }

    function clear(element) {
        element?.replaceChildren();
    }

    function setText(id, value) {

        if ($(id)) {
            $(id).textContent =
                value === null || value === undefined
                    ? "—"
                    : String(value);
        }

    }

    function money(value) {

        return utils.formatCurrency(
            value,
            state.household?.currency || "USD"
        );

    }

    function number(value, decimals = 0) {
        return utils.formatNumber(value, decimals);
    }

    function date(value) {
        return utils.formatDate(value);
    }

    function pretty(value) {

        return String(value ?? "")
            .replace(/_/g, " ")
            .replace(/-/g, " ")
            .replace(/\b\w/g, letter =>
                letter.toUpperCase()
            );

    }

    function currentHouseholdId() {

        if (!state.household?.id) {
            throw new Error(t("selectHousehold"));
        }

        return state.household.id;
    }

    function canWrite() {

        return Boolean(
            state.household &&
            auth.canManageFinances(
                state.household.role
            )
        );

    }

    function canViewFinances() {

        return Boolean(
            state.household &&
            auth.canViewFinances(
                state.household.role
            )
        );

    }

    function requireWrite() {

        if (!canWrite()) {
            throw new Error(t("accessDenied"));
        }

    }

    function safeError(error) {

        return auth?.friendlyError?.(error)
            || t("error");

    }

    function assertResult(result) {

        if (result.error) {
            throw result.error;
        }

        return result.data;

    }

    // ========================================================
    // 3. DATABASE OPERATIONS
    // ========================================================

    async function listRecords(table, options = {}) {

        let query = db.from(table).select(
            options.select || "*"
        );

        if (options.household !== false) {

            query = query.eq(
                "household_id",
                currentHouseholdId()
            );

        }

        for (const [column, value] of Object.entries(
            options.filters || {}
        )) {

            query = value === null
                ? query.is(column, null)
                : query.eq(column, value);

        }

        for (const condition of options.conditions || []) {

            const [column, operator, value] = condition;

            if (!["gte", "lte", "gt", "lt", "neq", "in"]
                .includes(operator)) {
                throw new Error("Unsupported filter.");
            }

            query = query[operator](column, value);

        }

        if (options.order) {

            query = query.order(options.order, {
                ascending: options.ascending ?? true
            });

        }

        if (options.offset !== undefined) {

            const limit = options.limit || 50;

            query = query.range(
                options.offset,
                options.offset + limit - 1
            );

        } else if (options.limit) {

            query = query.limit(options.limit);

        }

        return assertResult(await query) || [];

    }

    async function getRecord(table, id) {

        return assertResult(
            await db.from(table)
                .select("*")
                .eq("household_id", currentHouseholdId())
                .eq("id", id)
                .single()
        );

    }

    async function createRecord(table, values) {

        requireWrite();

        const data = {
            ...values,
            household_id: currentHouseholdId()
        };

        delete data.id;

        return assertResult(
            await db.from(table)
                .insert(data)
                .select()
                .single()
        );

    }

    async function updateRecord(table, id, values) {

        requireWrite();

        const data = { ...values };

        delete data.id;
        delete data.household_id;

        return assertResult(
            await db.from(table)
                .update(data)
                .eq("household_id", currentHouseholdId())
                .eq("id", id)
                .select()
                .single()
        );

    }

    async function deleteRecord(table, id) {

        requireWrite();

        return assertResult(
            await db.from(table)
                .delete()
                .eq("household_id", currentHouseholdId())
                .eq("id", id)
                .select("id")
                .single()
        );

    }

    async function rpc(name, parameters = {}) {

        return assertResult(
            await db.rpc(name, parameters)
        );

    }

    // ========================================================
    // 4. NOTICES AND MESSAGES
    // ========================================================

    function toast(message, type = "success") {

        const container = $("toastContainer");

        if (!container) return;

        const safeType = [
            "success", "error", "warning", "info"
        ].includes(type) ? type : "info";

        const item = el("div", "toast " + safeType);

        item.append(
            el("span", "", message)
        );

        const close = el("button", "icon-button", "×");

        close.type = "button";
        close.setAttribute("aria-label", t("cancel"));

        close.addEventListener("click", () => {
            item.remove();
        });

        item.append(close);
        container.append(item);

        setTimeout(() => item.remove(), 5000);

    }

    function globalError(message) {

        setText("globalErrorMessage", message);

        $("globalErrorBanner").hidden = false;

    }

    function pageError(error) {

        setText("pageError", safeError(error));

        $("pageError").hidden = false;

    }

    function onboardingMessage(message, type = "error") {

        const target = $("onboardingMessage");

        target.className = "message " + type;
        target.textContent = message;
        target.hidden = false;

    }

    // ========================================================
    // 5. REUSABLE INTERFACE COMPONENTS
    // ========================================================

    function button(label, callback, options = {}) {

        const element = el(
            "button",
            "button button-" + (options.variant || "primary"),
            label
        );

        element.type = "button";

        if (options.writeOnly) {

            element.dataset.writeOnly = "";
            element.hidden = !canWrite();

        }

        if (options.small) {
            element.classList.add("button-small");
        }

        element.addEventListener("click", async () => {

            if (element.disabled) return;

            element.disabled = true;

            try {

                await callback();

            } catch (error) {

                toast(safeError(error), "error");

            } finally {

                element.disabled = false;

            }

        });

        return element;

    }

    function panel(title, content = null) {

        const wrapper = el("article", "panel");
        const header = el("div", "panel-header");

        header.append(el("h3", "", title));
        wrapper.append(header);

        if (content) {
            wrapper.append(content);
        }

        return wrapper;

    }

    function emptyState(
        title = t("noRecords"),
        description = t("noRecordsDescription"),
        action = null
    ) {

        const fragment = $("emptyStateTemplate")
            .content.cloneNode(true);

        fragment.querySelector(".empty-state-title")
            .textContent = title;

        fragment.querySelector(".empty-state-description")
            .textContent = description;

        if (action && canWrite()) {

            const target = fragment.querySelector(
                ".empty-state-action"
            );

            target.textContent = action.label;
            target.hidden = false;

            target.addEventListener("click", action.onClick);

        }

        return fragment;

    }

    function badge(value) {

        const status = String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "");

        return el(
            "span",
            "status-badge status-" + status,
            t(status, pretty(value))
        );

    }

    function metric(label, value, caption = "") {

        const card = el("article", "metric-card");

        card.append(
            el("span", "metric-label", label),
            el("strong", "metric-value", value)
        );

        if (caption) {

            card.append(
                el("span", "metric-caption", caption)
            );

        }

        return card;

    }

    function progress(value, target, label = "") {

        const percentage =
            target > 0
                ? Math.max(0, Number(value) / target * 100)
                : 0;

        const wrapper = el("div", "progress-item");
        const heading = el("div", "progress-label");

        heading.append(
            el("span", "", label),
            el("strong", "", number(percentage, 1) + "%")
        );

        const track = el("div", "progress-track");
        const fill = el("div", "progress-fill");

        fill.style.width =
            Math.min(100, percentage) + "%";

        track.setAttribute("role", "progressbar");
        track.setAttribute("aria-valuemin", "0");
        track.setAttribute("aria-valuemax", "100");
        track.setAttribute(
            "aria-valuenow",
            String(Math.min(100, percentage))
        );

        track.setAttribute("aria-label", label);

        track.append(fill);

        wrapper.append(heading, track);

        return wrapper;

    }

    function table(columns, rows, actions = null) {

        if (!rows.length) {
            return emptyState();
        }

        const wrapper = el("div", "table-container");
        const tableElement = el("table");
        const head = el("thead");
        const heading = el("tr");

        columns.forEach(column => {

            const th = el(
                "th",
                column.numeric ? "numeric" : "",
                column.label
            );

            th.scope = "col";
            heading.append(th);

        });

        if (actions) {

            heading.append(
                el("th", "", localize("Actions", "Acciones"))
            );

        }

        head.append(heading);

        const body = el("tbody");

        rows.forEach(row => {

            const tr = el("tr");

            columns.forEach(column => {

                const td = el(
                    "td",
                    column.numeric ? "numeric" : ""
                );

                const value = column.render
                    ? column.render(row)
                    : row[column.key];

                if (value instanceof Node) {
                    td.append(value);
                } else {
                    td.textContent = value ?? "—";
                }

                tr.append(td);

            });

            if (actions) {

                const td = el("td");
                const actionContainer =
                    el("div", "table-actions");

                const controls = actions(row) || [];

                controls.forEach(control => {

                    if (control instanceof Node) {
                        actionContainer.append(control);
                    }

                });

                td.append(actionContainer);
                tr.append(td);

            }

            body.append(tr);

        });

        tableElement.append(head, body);
        wrapper.append(tableElement);

        return wrapper;

    }

    // ========================================================
    // 6. DYNAMIC FORMS
    // ========================================================

    function createField(field) {

        const wrapper = el(
            "div",
            "form-group" +
            (field.fullWidth ? " field-full" : "")
        );

        const id = "dynamic-field-" + field.name;

        const label = el(
            "label",
            "",
            field.label || pretty(field.name)
        );

        label.htmlFor = id;

        let input;

        if (field.type === "select") {

            input = el("select");

            if (!field.required) {

                const option = el(
                    "option",
                    "",
                    localize("None", "Ninguno")
                );

                option.value = "";
                input.append(option);

            }

            (field.options || []).forEach(option => {

                const item = el(
                    "option",
                    "",
                    typeof option === "object"
                        ? option.label
                        : pretty(option)
                );

                item.value =
                    typeof option === "object"
                        ? option.value
                        : option;

                input.append(item);

            });

        } else if (field.type === "textarea") {

            input = el("textarea");

        } else {

            input = el("input");
            input.type = field.type || "text";

        }

        input.id = id;
        input.name = field.name;
        input.required = Boolean(field.required);

        [
            "min", "max", "step",
            "placeholder", "maxLength"
        ].forEach(key => {

            if (field[key] !== undefined) {
                input[key] = field[key];
            }

        });

        if (field.type === "checkbox") {

            input.checked = Boolean(field.value);

            label.className = "checkbox-label";
            label.prepend(input);
            wrapper.append(label);

        } else {

            input.value = field.value ?? "";
            wrapper.append(label, input);

        }

        if (field.help) {

            wrapper.append(
                el("p", "helper-text", field.help)
            );

        }

        return wrapper;

    }

    function openForm(options) {

        if (options.writeOnly !== false) {
            requireWrite();
        }

        const dialog = $("formDialog");
        const form = $("dynamicForm");
        const container = $("dynamicFormFields");
        const message = $("formDialogMessage");
        const submit = $("dynamicFormSubmit");

        const householdId = state.household?.id;

        setText("formDialogTitle", options.title);
        setText(
            "formDialogDescription",
            options.description || ""
        );

        submit.textContent =
            options.submitLabel || t("save");

        submit.disabled = false;
        message.hidden = true;

        clear(container);

        const fields = options.fields || [];

        fields.forEach(field => {

            container.append(createField(field));

        });

        form.onsubmit = async event => {

            event.preventDefault();

            if (submit.disabled) return;

            if (householdId !== state.household?.id) {

                dialog.close();
                return;

            }

            if (options.writeOnly !== false) {

                if (!canWrite()) {

                    message.textContent = t("accessDenied");
                    message.hidden = false;
                    return;

                }

            }

            const values = {};

            fields.forEach(field => {

                const input =
                    form.elements.namedItem(field.name);

                if (field.type === "checkbox") {

                    values[field.name] = input.checked;

                } else if (
                    field.type === "number" ||
                    field.type === "range"
                ) {

                    values[field.name] =
                        input.value === ""
                            ? null
                            : Number(input.value);

                } else {

                    values[field.name] =
                        input.value.trim() || null;

                }

            });

            submit.disabled = true;
            message.hidden = true;

            try {

                await options.onSubmit(values);

                dialog.close();

                toast(
                    options.successMessage || t("saved")
                );

                if (options.refresh !== false) {
                    await navigate(state.page);
                }

            } catch (error) {

                message.className = "message error";
                message.textContent = safeError(error);
                message.hidden = false;

            } finally {

                submit.disabled = false;

            }

        };

        if (!dialog.open) {
            dialog.showModal();
        }

    }

    function openDetails(title, content, actions = []) {

        const dialog = $("detailDialog");

        setText("detailDialogTitle", title);

        clear($("detailDialogContent"));
        clear($("detailDialogActions"));

        if (content instanceof Node) {

            $("detailDialogContent").append(content);

        } else {

            setText("detailDialogContent", content);

        }

        actions.forEach(action => {

            $("detailDialogActions").append(action);

        });

        if (!dialog.open) {
            dialog.showModal();
        }

    }

    function confirmAction(options) {

        const dialog = $("confirmDialog");
        const input = $("confirmTextInput");

        if (dialog.open) {
            return Promise.resolve(false);
        }

        setText(
            "confirmDialogTitle",
            options.title || t("confirm")
        );

        setText("confirmDialogMessage", options.message);

        const requiredText = options.requiredText || "";

        $("confirmTextGroup").hidden = !requiredText;

        setText(
            "confirmTextLabel",
            requiredText
                ? localize("Type ", "Escribe ") + requiredText
                : ""
        );

        input.value = "";

        const accept = $("confirmActionButton");

        accept.disabled = Boolean(requiredText);

        input.oninput = () => {

            accept.disabled =
                Boolean(requiredText) &&
                input.value !== requiredText;

        };

        return new Promise(resolve => {

            let accepted = false;

            accept.onclick = () => {

                if (
                    requiredText &&
                    input.value !== requiredText
                ) return;

                accepted = true;
                dialog.close();

            };

            $("confirmCancelButton").onclick = () => {
                dialog.close();
            };

            dialog.addEventListener("close", () => {

                accept.onclick = null;
                input.oninput = null;

                resolve(accepted);

            }, { once: true });

            dialog.showModal();

        });

    }

    // ========================================================
    // 7. APPLICATION PREFERENCES
    // ========================================================

    function applyTheme() {

        utils.applyTheme(state.theme);

        const actual =
            document.documentElement.dataset.theme;

        ["themeButton", "onboardingThemeButton"]
            .forEach(id => {

                if ($(id)) {

                    $(id).textContent =
                        actual === "dark" ? "☀" : "☾";

                }

            });

    }

    async function setPreference(key, value) {

        const definitions = {

            language: {
                field: "language",
                state: "language",
                allowed: ["en", "es"]
            },

            theme: {
                field: "theme",
                state: "theme",
                allowed: ["light", "dark", "system"]
            },

            interfaceMode: {
                field: "interface_mode",
                state: "interfaceMode",
                allowed: ["simple", "advanced"]
            }

        };

        const definition = definitions[key];

        if (!definition?.allowed.includes(value)) {
            return;
        }

        state[definition.state] = value;

        utils.setPreference(
            config.storage[key],
            value
        );

        if (state.user) {

            try {

                state.profile = await auth.updateProfile({
                    [definition.field]: value
                });

            } catch (error) {

                toast(safeError(error), "error");

            }

        }

        applyTheme();
        applyTranslations();
        applyPermissions();

        if (!$("appShell").hidden) {
            await navigate(state.page);
        }

    }

    async function toggleLanguage() {

        await setPreference(
            "language",
            state.language === "en" ? "es" : "en"
        );

    }

    async function toggleTheme() {

        await setPreference(
            "theme",
            document.documentElement.dataset.theme === "dark"
                ? "light"
                : "dark"
        );

    }

    // ========================================================
    // 8. PERMISSIONS
    // ========================================================

    function isPageAllowed(page) {

        const role = state.household?.role;

        if (!role) return false;

        const navigation = $$(".nav-item[data-page]")
            .find(item => item.dataset.page === page);

        if (!navigation) return false;

        const allowed = (
            navigation.dataset.roles || ""
        ).split(",");

        return allowed.includes(role);

    }

    function applyPermissions() {

        const role = state.household?.role;

        $$(".nav-item[data-page]").forEach(item => {

            const allowed = (
                item.dataset.roles || ""
            ).split(",").includes(role);

            const advancedOnly =
                item.dataset.advanced === "true";

            item.hidden =
                !allowed ||
                (
                    advancedOnly &&
                    state.interfaceMode !== "advanced"
                );

        });

        $$(".nav-group").forEach(group => {

            group.hidden = !Array.from(
                group.querySelectorAll(".nav-item")
            ).some(item => !item.hidden);

        });

        $$("[data-write-only]").forEach(element => {

            element.hidden = !canWrite();

        });

        $$("#pageContent [data-advanced]").forEach(element => {

            element.hidden =
                state.interfaceMode !== "advanced";

        });

        if ($("readonlyBanner")) {

            $("readonlyBanner").hidden =
                canWrite() || !state.household;

        }

    }

    // ========================================================
    // 9. HOUSEHOLD ONBOARDING
    // ========================================================

    function onboardingStep(step) {

        state.onboardingStep = step;

        $$("[data-onboarding-step]").forEach(section => {

            section.hidden =
                Number(section.dataset.onboardingStep) !== step;

        });

        $$("[data-onboarding-indicator]").forEach(indicator => {

            const value = Number(
                indicator.dataset.onboardingIndicator
            );

            indicator.classList.toggle(
                "active",
                value === step
            );

            indicator.classList.toggle(
                "completed",
                value < step
            );

        });

        $("onboardingMessage").hidden = true;

        applyTranslations();

    }

    function showOnboarding() {

        $("startupScreen").hidden = true;
        $("appShell").hidden = true;
        $("onboardingScreen").hidden = false;

        $("onboardingName").value =
            state.profile?.full_name ||
            state.user?.user_metadata?.full_name ||
            "";

        $("onboardingLanguage").value =
            state.language;

        $("onboardingMode").value =
            state.interfaceMode;

        onboardingStep(1);

    }

    function selectHouseholdOption(option) {

        $$("[data-household-option]").forEach(item => {

            item.classList.toggle(
                "active",
                item.dataset.householdOption === option
            );

        });

        $("createHouseholdForm").hidden =
            option !== "create";

        $("joinHouseholdForm").hidden =
            option !== "join";

        $("demoHouseholdPanel").hidden =
            option !== "demo";

        $("onboardingMessage").hidden = true;

    }

    async function handleProfileOnboarding(event) {

        event.preventDefault();

        const name = $("onboardingName").value.trim();

        if (!name) return;

        state.profile = await auth.updateProfile({

            full_name: name,

            language: $("onboardingLanguage").value,

            interface_mode: $("onboardingMode").value

        });

        state.language = state.profile.language || "en";

        state.interfaceMode =
            state.profile.interface_mode || "simple";

        utils.setPreference(
            config.storage.language,
            state.language
        );

        utils.setPreference(
            config.storage.interfaceMode,
            state.interfaceMode
        );

        if (state.households.length > 0) {

            state.household =
                await auth.getActiveHousehold();

            showOnboardingSummary();

        } else {

            onboardingStep(2);

        }

    }

    async function refreshHouseholds() {

        state.households = await auth.getHouseholds();

        const previousId =
            utils.getActiveHousehold();

        state.household =

            state.households.find(
                household => household.id === previousId
            )

            || state.households[0]

            || null;

        utils.setActiveHousehold(
            state.household?.id || null
        );

        return state.households;

    }

    function showOnboardingSummary() {

        const container = $("onboardingHouseholdSummary");

        clear(container);

        container.append(
            el("h3", "", state.household?.name || "Familia"),
            el(
                "p",
                "muted",
                t(
                    state.household?.household_type,
                    pretty(state.household?.household_type)
                )
                + " · "
                + (state.household?.currency || "USD")
            )
        );

        onboardingStep(3);

    }

    async function createOnboardingHousehold(event) {

        event.preventDefault();

        await auth.createHousehold({

            name: $("householdName").value.trim(),

            householdType: $("householdType").value,

            currency: $("householdCurrency").value

        });

        await refreshHouseholds();

        showOnboardingSummary();

    }

    async function joinOnboardingHousehold(event) {

        event.preventDefault();

        await auth.acceptInvitation(
            $("invitationCode").value.trim()
        );

        await refreshHouseholds();

        showOnboardingSummary();

    }

    async function createDemoHousehold() {

        await auth.createHousehold({

            name: localize(
                "Demo Family",
                "Familia de demostración"
            ),

            householdType: "family",

            currency: "USD",

            isDemo: true

        });

        await refreshHouseholds();

        showOnboardingSummary();

    }

    async function finishOnboarding() {

        state.profile = await auth.completeOnboarding({

            language: state.language,

            theme: state.theme,

            interface_mode: state.interfaceMode

        });

        await startWorkspace();

    }

    function bindAsync(id, event, handler, onboarding = false) {

        const element = $(id);

        if (!element) return;

        element.addEventListener(event, async evt => {

            if (element.dataset.busy === "true") return;

            element.dataset.busy = "true";

            const controls =
                element.tagName === "FORM"
                    ? Array.from(
                        element.querySelectorAll(
                            "button[type=submit]"
                        )
                    )
                    : [element];

            controls.forEach(control => {

                control.disabled = true;

            });

            try {

                await handler(evt);

            } catch (error) {

                if (onboarding) {

                    onboardingMessage(safeError(error));

                } else {

                    toast(safeError(error), "error");

                }

            } finally {

                delete element.dataset.busy;

                controls.forEach(control => {

                    control.disabled = false;

                });

            }

        });

    }

    // ========================================================
    // 10. HOUSEHOLD SWITCHING
    // ========================================================

    function renderHouseholdSwitcher() {

        const select = $("householdSelect");

        clear(select);

        state.households.forEach(household => {

            const option = el(
                "option",
                "",
                household.name
            );

            option.value = household.id;
            select.append(option);

        });

        const manage = el(
            "option",
            "",
            t("manageHouseholds") + "..."
        );

        manage.value = "__manage__";
        select.append(manage);

        if (state.household) {

            select.value = state.household.id;

            setText(
                "householdAvatar",
                state.household.name.charAt(0).toUpperCase()
            );

            setText(
                "householdRole",
                t(state.household.role)
            );

            setText(
                "breadcrumbHousehold",
                state.household.name
            );

            $("demoBanner").hidden =
                !state.household.is_demo;

        }

    }

    async function switchHousehold(id) {

        state.navigationId++;

        destroyCharts();

        clear($("pageContent"));
        clear($("pageActions"));
        clear($("notificationsList"));

        state.dashboard = null;

        $$("dialog[open]").forEach(dialog => {
            dialog.close();
        });

        state.household = await auth.selectHousehold(id);

        renderHouseholdSwitcher();
        applyPermissions();

        await navigate("dashboard");

        await loadNotifications();

    }

    function openHouseholdManager() {

        const container = $("availableHouseholds");

        clear(container);

        state.households.forEach(household => {

            const row = el("div", "list-item");

            const details = el("div");

            details.append(
                el("strong", "", household.name),
                el("div", "muted", t(household.role))
            );

            row.append(details);

            if (household.id !== state.household?.id) {

                row.append(
                    button(
                        localize("Open", "Abrir"),
                        () => switchHousehold(household.id),
                        { variant: "secondary", small: true }
                    )
                );

            }

            container.append(row);

        });

        $("householdDialog").showModal();

    }

    function newHouseholdForm() {

        $("householdDialog").close();

        openForm({

            title: t("createHousehold"),

            writeOnly: false,

            fields: [

                {
                    name: "name",
                    label: t("householdName"),
                    required: true,
                    maxLength: 120
                },

                {
                    name: "householdType",
                    label: localize("Type", "Tipo"),
                    type: "select",
                    required: true,
                    value: "family",
                    options: [
                        "family", "individual",
                        "couple", "shared", "other"
                    ]
                },

                {
                    name: "currency",
                    label: localize("Currency", "Moneda"),
                    type: "select",
                    required: true,
                    value: "USD",
                    options: [
                        "USD", "EUR", "CAD", "GBP",
                        "MXN", "COP", "PEN"
                    ]
                }

            ],

            refresh: false,

            async onSubmit(values) {

                await auth.createHousehold(values);
                await refreshHouseholds();

                renderHouseholdSwitcher();

                await navigate("dashboard");

            }

        });

    }

    function joinHouseholdForm() {

        $("householdDialog").close();

        openForm({

            title: t("joinHousehold"),

            writeOnly: false,

            fields: [

                {
                    name: "code",
                    label: t("invitationCode"),
                    required: true,
                    maxLength: 36,
                    fullWidth: true
                }

            ],

            refresh: false,

            async onSubmit(values) {

                await auth.acceptInvitation(values.code);

                await refreshHouseholds();

                renderHouseholdSwitcher();

                await navigate("dashboard");

            }

        });

    }

    // ========================================================
    // 11. NAVIGATION SYSTEM
    // ========================================================

    function registerPage(name, definition) {

        if (
            typeof name !== "string" ||
            typeof definition?.render !== "function"
        ) {

            throw new Error("Invalid page registration.");

        }

        pages[name] = definition;

    }

    function registerQuickAction(name, handler) {

        if (typeof handler === "function") {
            quickActions[name] = handler;
        }

    }

    function pageLabel(name) {

        const item = $$(".nav-item[data-page]")
            .find(element =>
                element.dataset.page === name
            );

        const label = item?.querySelector("[data-i18n]");

        return label
            ? t(label.dataset.i18n, label.textContent.trim())
            : pretty(name);

    }

    function closeMobileMenu() {

        $("sidebar").classList.remove("mobile-open");

        $("mobileOverlay").hidden = true;

        $("mobileMenuButton").setAttribute(
            "aria-expanded", "false"
        );

    }

    function destroyCharts() {

        Object.values(state.charts).forEach(chart => {

            try {
                chart.destroy();
            } catch {
                // Chart already removed.
            }

        });

        state.charts = {};

    }

    async function navigate(
        requestedPage,
        options = {}
    ) {

        if (!state.household) return;

        const page = isPageAllowed(requestedPage)
            ? requestedPage
            : "dashboard";

        const navigationId = ++state.navigationId;

        const householdId = currentHouseholdId();

        state.page = page;

        destroyCharts();

        clear($("pageContent"));
        clear($("pageActions"));

        $("pageError").hidden = true;
        $("pageLoading").hidden = false;

        state.loading = true;

        $$(".nav-item").forEach(item => {

            item.classList.toggle(
                "active",
                item.dataset.page === page
            );

            if (item.dataset.page === page) {

                item.setAttribute("aria-current", "page");

            } else {

                item.removeAttribute("aria-current");

            }

        });

        const definition = pages[page];

        const title = definition?.title
            ? (
                typeof definition.title === "function"
                    ? definition.title()
                    : definition.title
            )
            : pageLabel(page);

        setText("pageTitle", title);
        setText("breadcrumbPage", title);

        setText(
            "pageSubtitle",
            definition?.subtitle
                ? (
                    typeof definition.subtitle === "function"
                        ? definition.subtitle()
                        : definition.subtitle
                )
                : ""
        );

        $("breadcrumbPage").removeAttribute("data-i18n");

        utils.setPreference(
            config.storage.activePage,
            page
        );

        if (!options.skipHistory) {

            window.history.replaceState(
                {},
                "",
                "#" + page
            );

        }

        closeMobileMenu();

        // Render into detached containers to prevent
        // outdated requests from replacing another page.

        const content = el("div");
        const actions = el("div");

        const context = {

            content,
            actions,
            householdId,
            household: { ...state.household },

            isCurrent() {

                return (
                    navigationId === state.navigationId &&
                    householdId === state.household?.id
                );

            }

        };

        try {

            if (definition) {

                await definition.render(context);

            } else {

                content.append(
                    emptyState(
                        pageLabel(page),
                        t("modulePending")
                    )
                );

            }

            if (!context.isCurrent()) return;

            $("pageContent").replaceChildren(
                ...Array.from(content.childNodes)
            );

            $("pageActions").replaceChildren(
                ...Array.from(actions.childNodes)
            );

            applyTranslations($("pageContent"));
            applyPermissions();

            if (definition?.afterRender) {
                await definition.afterRender(context);
            }

        } catch (error) {

            if (context.isCurrent()) {

                pageError(error);

                console.error(
                    "Familia page error:",
                    page,
                    error
                );

            }

        } finally {

            if (context.isCurrent()) {

                $("pageLoading").hidden = true;
                state.loading = false;

            }

        }

    }

    // ========================================================
    // 12. CHART ENGINE
    // ========================================================

    function renderChart(id, configuration) {

        const container = $(id);

        if (!container) return;

        if (state.charts[id]) {

            state.charts[id].destroy();
            delete state.charts[id];

        }

        clear(container);

        if (!window.Chart) {

            container.append(
                el(
                    "p",
                    "muted",
                    localize(
                        "Chart unavailable.",
                        "Gráfico no disponible."
                    )
                )
            );

            return;

        }

        const canvas = el("canvas");

        canvas.setAttribute("role", "img");

        canvas.setAttribute(
            "aria-label",
            configuration.options?.plugins?.title?.text
            || container.id
        );

        container.append(canvas);

        const style = getComputedStyle(
            document.documentElement
        );

        const textColor =
            style.getPropertyValue("--muted").trim();

        const borderColor =
            style.getPropertyValue("--border").trim();

        window.Chart.defaults.color = textColor;
        window.Chart.defaults.borderColor = borderColor;

        state.charts[id] = new window.Chart(canvas, {

            ...configuration,

            options: {

                responsive: true,

                maintainAspectRatio: false,

                animation: false,

                ...configuration.options

            }

        });

    }

    function monthlyDates(count) {

        const result = [];
        const now = new Date();

        for (let i = count - 1; i >= 0; i--) {

            const month = new Date(
                now.getFullYear(),
                now.getMonth() - i,
                1
            );

            result.push({

                key:
                    month.getFullYear() + "-" +
                    String(month.getMonth() + 1)
                        .padStart(2, "0"),

                label: new Intl.DateTimeFormat(
                    state.language === "es"
                        ? "es-US"
                        : "en-US",
                    {
                        month: "short",
                        year: "2-digit"
                    }
                ).format(month)

            });

        }

        return result;

    }

    function monthStart() {

        const now = new Date();

        return (
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0")
            + "-01"
        );

    }

    function nextMonthStart() {

        const now = new Date(
            new Date().getFullYear(),
            new Date().getMonth() + 1,
            1
        );

        return (
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0")
            + "-01"
        );

    }

    async function loadIncomeExpenseChart(count = 6) {

        if (!canViewFinances()) return;

        const navigationId = state.navigationId;

        const months = monthlyDates(count);

        const rows = await listRecords(
            "v_monthly_cashflow",
            {
                conditions: [
                    ["month", "gte", months[0].key + "-01"]
                ],
                order: "month",
                limit: 24
            }
        );

        if (
            navigationId !== state.navigationId ||
            state.page !== "dashboard"
        ) return;

        const findMonth = key => rows.find(row =>
            String(row.month).slice(0, 7) === key
        );

        renderChart("incomeExpenseChart", {

            type: "bar",

            data: {

                labels: months.map(month => month.label),

                datasets: [

                    {
                        label: t("income"),
                        data: months.map(month =>
                            Number(
                                findMonth(month.key)?.total_income || 0
                            )
                        ),
                        backgroundColor: "#56816C",
                        borderRadius: 5
                    },

                    {
                        label: t("expenses"),
                        data: months.map(month =>
                            Number(
                                findMonth(month.key)?.total_expenses || 0
                            )
                        ),
                        backgroundColor: "#D4AD68",
                        borderRadius: 5
                    }

                ]

            },

            options: {

                plugins: {

                    legend: { position: "bottom" },

                    tooltip: {

                        callbacks: {

                            label(context) {

                                return context.dataset.label
                                    + ": "
                                    + money(context.raw);

                            }

                        }

                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        ticks: {

                            callback: value => money(value)

                        }

                    }

                }

            }

        });

    }

    async function loadSpendingChart() {

        const navigationId = state.navigationId;

        const rows = await listRecords(
            "transactions",
            {
                select: `
                    amount,
                    categories(name,name_es)
                `,
                filters: {
                    transaction_type: "expense",
                    status: "completed"
                },
                conditions: [
                    ["transaction_date", "gte", monthStart()],
                    ["transaction_date", "lt", nextMonthStart()]
                ],
                limit: 1000
            }
        );

        if (navigationId !== state.navigationId) return;

        const totals = new Map();

        rows.forEach(row => {

            const category =
                (
                    state.language === "es"
                        ? row.categories?.name_es
                        : row.categories?.name
                )
                || row.categories?.name
                || localize("Uncategorized", "Sin categoría");

            totals.set(
                category,
                (totals.get(category) || 0)
                    + Number(row.amount || 0)
            );

        });

        const sorted = Array.from(totals.entries())
            .sort((a, b) => b[1] - a[1]);

        if (!sorted.length) {

            $("spendingChart").append(
                emptyState(
                    t("noRecords"),
                    t("noFinancialData")
                )
            );

            return;

        }

        const top = sorted.slice(0, 7);

        if (sorted.length > 7) {

            top.push([
                localize("Other", "Otros"),
                sorted.slice(7)
                    .reduce((sum, row) => sum + row[1], 0)
            ]);

        }

        renderChart("spendingChart", {

            type: "doughnut",

            data: {

                labels: top.map(row => row[0]),

                datasets: [{

                    data: top.map(row => row[1]),

                    backgroundColor: [
                        "#56816C",
                        "#D4AD68",
                        "#355B49",
                        "#A8CDB5",
                        "#C77865",
                        "#8197A8",
                        "#B9A5C8",
                        "#D5D8C8"
                    ],

                    borderWidth: 0

                }]

            },

            options: {

                cutout: "68%",

                plugins: {

                    legend: { position: "bottom" },

                    tooltip: {

                        callbacks: {

                            label: context =>
                                context.label + ": "
                                + money(context.raw)

                        }

                    }

                }

            }

        });

        if (rows.length === 1000) {

            $("spendingChart").append(
                el(
                    "p",
                    "helper-text",
                    localize(
                        "Chart includes up to 1,000 records.",
                        "El gráfico incluye hasta 1,000 registros."
                    )
                )
            );

        }

    }

    // ========================================================
    // 13. DASHBOARD COMPONENTS
    // ========================================================

    function renderSimpleList(
        container,
        records,
        getTitle,
        getSubtitle,
        getValue = null
    ) {

        clear(container);

        if (!records.length) {

            container.append(emptyState());

            return;

        }

        records.forEach(record => {

            const row = el("div", "list-item");
            const details = el("div", "list-item-content");

            details.append(
                el(
                    "span",
                    "list-item-title",
                    getTitle(record)
                )
            );

            const subtitle = getSubtitle?.(record);

            if (subtitle) {

                details.append(
                    el("span", "list-item-subtitle", subtitle)
                );

            }

            row.append(details);

            if (getValue) {

                row.append(
                    el(
                        "span",
                        "list-item-amount",
                        getValue(record)
                    )
                );

            }

            container.append(row);

        });

    }

    async function loadDashboardSummary() {

        const rows = await listRecords(
            "v_dashboard_overview",
            { limit: 1 }
        );

        return rows[0] || null;

    }

    function renderDashboardMetrics(summary) {

        const metrics = {

            metricIncome:
                summary?.recorded_monthly_income,

            metricExpenses:
                summary?.recorded_monthly_expenses,

            metricCashflow:
                summary?.recorded_monthly_income_less_expenses,

            metricAvailableCash:
                summary?.recorded_liquid_account_balance,

            metricSavings:
                summary?.total_designated_savings,

            metricDebt:
                summary?.total_debt,

            metricNetWorth:
                summary?.net_worth

        };

        Object.entries(metrics).forEach(([id, value]) => {

            setText(id, money(value));

        });

        setText(
            "metricEmergencyCoverage",
            summary?.emergency_months_covered == null
                ? "—"
                : number(
                    summary.emergency_months_covered,
                    1
                ) + localize(" months", " meses")
        );

        const cashflow = $("metricCashflow");

        if (
            cashflow &&
            summary?.recorded_monthly_income_less_expenses != null
        ) {

            cashflow.classList.toggle(
                "positive",
                Number(
                    summary.recorded_monthly_income_less_expenses
                ) >= 0
            );

            cashflow.classList.toggle(
                "negative",
                Number(
                    summary.recorded_monthly_income_less_expenses
                ) < 0
            );

        }

        $("emergencyBanner").hidden =
            !summary?.emergency_mode;

        const suggestions = Number(
            summary?.active_recommendations || 0
        );

        setText("assistantCount", suggestions);

        $("assistantCount").hidden =
            suggestions === 0;

    }

    async function dashboardPanel(
        id,
        loader,
        renderer
    ) {

        const navigationId = state.navigationId;

        try {

            const data = await loader();

            if (
                navigationId !== state.navigationId ||
                !$(id)
            ) return;

            renderer($(id), data);

        } catch (error) {

            if (
                navigationId !== state.navigationId ||
                !$(id)
            ) return;

            clear($(id));

            $(id).append(
                el(
                    "p",
                    "helper-text",
                    localize(
                        "Unable to load this section.",
                        "No se pudo cargar esta sección."
                    )
                )
            );

            console.error("Dashboard panel:", id, error);

        }

    }

    async function renderFinancialDashboard(context) {

        context.content.append(
            $("dashboardTemplate").content.cloneNode(true)
        );

    }

    async function afterFinancialDashboard(context) {

        const firstName = (
            state.profile?.full_name ||
            state.user?.user_metadata?.full_name ||
            ""
        ).trim().split(/\s+/)[0];

        setText(
            "dashboardGreeting",
            t("welcome") + (
                firstName ? ", " + firstName : ""
            )
        );

        setText(
            "dashboardWelcomeMessage",
            t("dashboardSubtitle")
        );

        await Promise.allSettled([

            dashboardPanel(
                "metricIncome",
                loadDashboardSummary,
                (_, summary) => {

                    state.dashboard = summary;

                    renderDashboardMetrics(summary);

                }
            ),

            dashboardPanel(
                "incomeExpenseChart",
                () => loadIncomeExpenseChart(6),
                () => {}
            ),

            dashboardPanel(
                "spendingChart",
                loadSpendingChart,
                () => {}
            ),

            dashboardPanel(
                "dashboardTransactions",

                () => listRecords("transactions", {
                    order: "transaction_date",
                    ascending: false,
                    limit: 6
                }),

                (container, rows) => {

                    container.append(
                        table([

                            {
                                label: t("description"),
                                key: "description"
                            },

                            {
                                label: t("date"),
                                render: row =>
                                    date(row.transaction_date)
                            },

                            {
                                label: t("status"),
                                render: row =>
                                    badge(row.status)
                            },

                            {
                                label: t("amount"),
                                numeric: true,
                                render: row =>
                                    money(row.amount)
                            }

                        ], rows)
                    );

                }
            ),

            dashboardPanel(
                "dashboardBudgets",

                () => listRecords("v_budget_summary", {
                    limit: 4
                }),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row => row.name || row.budget_name || "Budget",
                        row => t(row.status, pretty(row.status))
                    );

                }
            ),

            dashboardPanel(
                "dashboardSavings",

                () => listRecords("v_savings_progress", {
                    limit: 4
                }),

                (container, rows) => {

                    clear(container);

                    if (!rows.length) {

                        container.append(emptyState());

                        return;

                    }

                    rows.forEach(row => {

                        container.append(
                            progress(
                                row.current_saved,
                                row.target_amount,
                                row.name || row.goal_name || ""
                            )
                        );

                        container.append(
                            el(
                                "p",
                                "helper-text",
                                money(row.current_saved)
                                    + " / "
                                    + money(row.target_amount)
                            )
                        );

                    });

                }
            ),

            dashboardPanel(
                "dashboardUpcoming",

                () => listRecords("v_family_calendar", {
                    conditions: [
                        ["event_date", "gte", utils.today()]
                    ],
                    order: "event_date",
                    limit: 5
                }),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row => row.title,
                        row => date(row.event_date),
                        row => money(row.amount)
                    );

                }
            ),

            dashboardPanel(
                "dashboardRecommendations",

                () => listRecords(
                    "v_smart_suggestions",
                    { limit: 3 }
                ),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row =>
                            (
                                state.language === "es"
                                    ? row.title_es
                                    : row.title
                            )
                            || row.title,
                        row => pretty(row.priority)
                    );

                }
            ),

            dashboardPanel(
                "dashboardRoadmap",

                () => listRecords(
                    "v_financial_roadmap",
                    { limit: 1 }
                ),

                (container, rows) => {

                    clear(container);

                    if (!rows.length) {

                        container.append(emptyState());

                        return;

                    }

                    const row = rows[0];

                    const stage =
                        row.current_stage ||
                        row.selected_stage ||
                        row.suggested_stage;

                    container.append(
                        el(
                            "h3",
                            "",
                            localize(
                                "Current Stage",
                                "Etapa actual"
                            )
                            + ": " + (stage ?? "—")
                        )
                    );

                    if (row.next_action) {

                        container.append(
                            el(
                                "p",
                                "muted",
                                row.next_action
                            )
                        );

                    }

                }
            )

        ]);

        if (!context.isCurrent()) return;

        $("dashboardChartPeriod")
            ?.addEventListener("change", async event => {

                try {

                    await loadIncomeExpenseChart(
                        Number(event.target.value)
                    );

                } catch (error) {

                    toast(safeError(error), "error");

                }

            });

    }

    // ========================================================
    // 14. LIMITED MEMBER DASHBOARD
    // ========================================================

    async function renderLimitedDashboard(context) {

        context.content.append(
            $("limitedDashboardTemplate")
                .content.cloneNode(true)
        );

        context.content.querySelector(
            "#limitedGreeting"
        ).textContent =
            t("welcome") + ", " +
            (state.profile?.full_name || "");

    }

    async function afterLimitedDashboard(context) {

        const familyMembers = await listRecords(
            "family_members",
            {
                filters: {
                    linked_user_id: state.user.id
                },
                limit: 1
            }
        );

        if (!context.isCurrent()) return;

        const member = familyMembers[0];

        if (!member) {

            [
                "limitedActivities",
                "limitedAllowances",
                "limitedTasks",
                "limitedCalendar"
            ].forEach(id => {

                $(id)?.append(emptyState());

            });

            return;

        }

        const filters = {
            family_member_id: member.id
        };

        await Promise.allSettled([

            dashboardPanel(
                "limitedActivities",

                () => listRecords("activities", {
                    filters,
                    limit: 10
                }),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row => row.name,
                        row => row.organization || ""
                    );

                }
            ),

            dashboardPanel(
                "limitedAllowances",

                () => listRecords("allowances", {
                    filters,
                    limit: 10
                }),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row => row.name,
                        row => pretty(row.frequency),
                        row => money(row.amount)
                    );

                }
            ),

            dashboardPanel(
                "limitedTasks",

                () => listRecords("family_tasks", {
                    filters,
                    limit: 10
                }),

                (container, rows) => {

                    clear(container);

                    if (!rows.length) {

                        container.append(emptyState());

                        return;

                    }

                    rows.forEach(row => {

                        const item = el("div", "list-item");

                        item.append(
                            el("span", "", row.title),
                            badge(row.status)
                        );

                        if (
                            ["pending", "in_progress"]
                                .includes(row.status)
                        ) {

                            item.append(
                                button(
                                    localize(
                                        "Complete",
                                        "Completar"
                                    ),

                                    async () => {

                                        await rpc(
                                            "complete_family_task",
                                            {
                                                p_task_id: row.id
                                            }
                                        );

                                        toast(t("saved"));

                                        await navigate("dashboard");

                                    },

                                    {
                                        variant: "secondary",
                                        small: true
                                    }
                                )
                            );

                        }

                        container.append(item);

                    });

                }
            ),

            dashboardPanel(
                "limitedCalendar",

                () => listRecords("calendar_events", {
                    filters,
                    order: "start_date",
                    conditions: [
                        ["start_date", "gte", utils.today()]
                    ],
                    limit: 10
                }),

                (container, rows) => {

                    renderSimpleList(
                        container,
                        rows,
                        row => row.title,
                        row => date(row.start_date)
                    );

                }
            )

        ]);

    }

    registerPage("dashboard", {

        title: () => t("dashboard"),

        subtitle: () => canViewFinances()
            ? t("dashboardSubtitle")
            : t("limitedDashboardIntro"),

        render: context => canViewFinances()
            ? renderFinancialDashboard(context)
            : renderLimitedDashboard(context),

        afterRender: context => canViewFinances()
            ? afterFinancialDashboard(context)
            : afterLimitedDashboard(context)

    });

    // ========================================================
    // 15. NOTIFICATIONS
    // ========================================================

    async function loadNotifications() {

        if (!state.household || !state.user) return;

        const householdId = state.household.id;

        const container = $("notificationsList");

        clear(container);

        try {

            const rows = await listRecords(
                "notifications",
                {
                    filters: {
                        user_id: state.user.id
                    },
                    order: "created_at",
                    ascending: false,
                    limit: 50
                }
            );

            if (householdId !== state.household?.id) return;

            const unread = rows.filter(row =>
                row.is_read === false ||
                (
                    row.is_read === undefined &&
                    row.read_at === null
                )
            ).length;

            setText("notificationCount", unread);

            $("notificationCount").hidden =
                unread === 0;

            if (!rows.length) {

                container.append(
                    emptyState(
                        t("noNotifications"),
                        ""
                    )
                );

                return;

            }

            rows.forEach(row => {

                const item = el(
                    "article",
                    "notification-item"
                );

                const title =
                    (
                        state.language === "es"
                            ? row.title_es
                            : row.title
                    ) || row.title || t("notifications");

                const message =
                    (
                        state.language === "es"
                            ? row.message_es
                            : row.message
                    ) || row.message || "";

                item.append(
                    el("h4", "", title),
                    el("p", "", message),
                    el(
                        "small",
                        "muted",
                        date(row.created_at)
                    )
                );

                if (
                    row.is_read === false ||
                    (
                        row.is_read === undefined &&
                        row.read_at === null
                    )
                ) {

                    item.classList.add("unread");

                    item.append(
                        button(
                            t("markAsRead"),
                            async () => {

                                await rpc(
                                    "mark_notification_read",
                                    {
                                        p_notification_id: row.id
                                    }
                                );

                                await loadNotifications();

                            },
                            {
                                variant: "text",
                                small: true
                            }
                        )
                    );

                }

                container.append(item);

            });

        } catch (error) {

            if (householdId !== state.household?.id) return;

            $("notificationCount").hidden = true;

            container.append(
                el(
                    "p",
                    "muted",
                    localize(
                        "Notifications could not be loaded.",
                        "No se pudieron cargar las notificaciones."
                    )
                )
            );

            console.error("Notification error:", error);

        }

    }

    // ========================================================
    // 16. GLOBAL ACTIONS
    // ========================================================

    async function signOut() {

        const confirmed = await confirmAction({

            title: t("signOut"),

            message: t("signOutConfirm")

        });

        if (confirmed) {

            destroyCharts();

            await auth.signOut();

        }

    }

    function toggleSidebar() {

        const shell = $("appShell");

        const collapsed =
            shell.classList.toggle("sidebar-collapsed");

        utils.setPreference(
            config.storage.sidebarCollapsed,
            collapsed
        );

        $("collapseSidebarButton").textContent =
            collapsed ? "›" : "‹";

        $("collapseSidebarButton").setAttribute(
            "aria-expanded",
            String(!collapsed)
        );

    }

    function toggleMobileMenu() {

        const open =
            $("sidebar").classList.toggle("mobile-open");

        $("mobileOverlay").hidden = !open;

        $("mobileMenuButton").setAttribute(
            "aria-expanded",
            String(open)
        );

    }

    async function handleQuickAction(name) {

        requireWrite();

        $("quickAddDialog").close();

        if (quickActions[name]) {

            await quickActions[name]();

            return;

        }

        const destinations = {

            income: "income",
            expense: "expenses",
            transfer: "transactions",
            budget: "budgets",
            savings: "savings",
            debt: "debts",
            event: "events",
            family: "family"

        };

        await navigate(
            destinations[name] || "dashboard"
        );

    }

    function bindEvents() {

        bindAsync(
            "onboardingProfileForm",
            "submit",
            handleProfileOnboarding,
            true
        );

        bindAsync(
            "createHouseholdForm",
            "submit",
            createOnboardingHousehold,
            true
        );

        bindAsync(
            "joinHouseholdForm",
            "submit",
            joinOnboardingHousehold,
            true
        );

        bindAsync(
            "createDemoButton",
            "click",
            createDemoHousehold,
            true
        );

        bindAsync(
            "finishOnboardingButton",
            "click",
            finishOnboarding,
            true
        );

        [
            "languageButton",
            "onboardingLanguageButton"
        ].forEach(id => {

            bindAsync(id, "click", toggleLanguage);

        });

        [
            "themeButton",
            "onboardingThemeButton"
        ].forEach(id => {

            bindAsync(id, "click", toggleTheme);

        });

        [
            "sidebarSignOutButton",
            "onboardingSignOutButton"
        ].forEach(id => {

            bindAsync(id, "click", signOut);

        });

        $("collapseSidebarButton")
            .addEventListener("click", toggleSidebar);

        $("mobileMenuButton")
            .addEventListener("click", toggleMobileMenu);

        $("mobileOverlay")
            .addEventListener("click", closeMobileMenu);

        $("profileButton")
            .addEventListener("click", () => {

                navigate("settings");

            });

        $("dismissGlobalError")
            .addEventListener("click", () => {

                $("globalErrorBanner").hidden = true;

            });

        $("householdSelect")
            .addEventListener("change", async event => {

                const id = event.target.value;

                try {

                    if (id === "__manage__") {

                        event.target.value =
                            state.household?.id;

                        openHouseholdManager();

                    } else {

                        await switchHousehold(id);

                    }

                } catch (error) {

                    renderHouseholdSwitcher();

                    toast(safeError(error), "error");

                }

            });

        $("newHouseholdButton")
            .addEventListener("click", newHouseholdForm);

        $("joinAnotherHouseholdButton")
            .addEventListener("click", joinHouseholdForm);

        $("quickAddButton")
            .addEventListener("click", () => {

                if (canWrite()) {

                    $("quickAddDialog").showModal();

                }

            });

        $("notificationsButton")
            .addEventListener("click", async () => {

                $("notificationsDrawer").showModal();

                $("notificationsButton").setAttribute(
                    "aria-expanded",
                    "true"
                );

                await loadNotifications();

            });

        $("notificationsDrawer")
            .addEventListener("close", () => {

                $("notificationsButton").setAttribute(
                    "aria-expanded",
                    "false"
                );

            });

        document.addEventListener(
            "click",
            async event => {

                const householdOption =
                    event.target.closest(
                        "[data-household-option]"
                    );

                if (householdOption) {

                    selectHouseholdOption(
                        householdOption.dataset.householdOption
                    );

                    return;

                }

                const back =
                    event.target.closest(
                        "[data-onboarding-back]"
                    );

                if (back) {

                    onboardingStep(
                        Number(back.dataset.onboardingBack)
                    );

                    return;

                }

                const quick =
                    event.target.closest(
                        "[data-quick-action]"
                    );

                if (quick) {

                    try {

                        await handleQuickAction(
                            quick.dataset.quickAction
                        );

                    } catch (error) {

                        toast(safeError(error), "error");

                    }

                    return;

                }

                const navigation =
                    event.target.closest("[data-page]");

                if (navigation) {

                    event.preventDefault();

                    await navigate(
                        navigation.dataset.page
                    );

                }

            }
        );

        window.addEventListener("hashchange", () => {

            const page =
                window.location.hash.slice(1);

            if (state.initialized && page) {

                navigate(page, { skipHistory: true });

            }

        });

        window.matchMedia("(prefers-color-scheme: dark)")
            .addEventListener("change", () => {

                if (state.theme === "system") {
                    applyTheme();
                }

            });

    }

    // ========================================================
    // 17. PUBLIC APPLICATION API
    // ========================================================

    window.FamiliaApp = Object.freeze({

        get state() {
            return state;
        },

        get db() {
            return db;
        },

        get household() {
            return state.household;
        },

        get user() {
            return state.user;
        },

        t,
        localize,
        el,
        clear,
        setText,
        money,
        number,
        date,
        pretty,

        currentHouseholdId,
        canWrite,
        canViewFinances,
        requireWrite,

        listRecords,
        getRecord,
        createRecord,
        updateRecord,
        deleteRecord,
        rpc,

        toast,
        globalError,
        safeError,

        button,
        panel,
        emptyState,
        badge,
        metric,
        progress,
        table,

        openForm,
        openDetails,
        confirmAction,

        setPreference,
        applyTranslations,
        applyPermissions,

        registerPage,
        registerQuickAction,
        navigate,

        renderChart,
        destroyCharts,
        monthStart,
        nextMonthStart,

        refreshHouseholds,
        switchHousehold,
        openHouseholdManager,
        loadNotifications,

        refresh() {

            return navigate(state.page);

        }

    });

    // ========================================================
    // 18. MODULE REGISTRATION
    // ========================================================

    async function initializeModules() {

        const modules = [

            window.FamiliaFinance,

            window.FamiliaPlanning,

            window.FamiliaResources,

            window.FamiliaSettings

        ];

        for (const module of modules) {

            if (typeof module?.register === "function") {

                await module.register(window.FamiliaApp);

            }

        }

    }

    // ========================================================
    // 19. START MAIN WORKSPACE
    // ========================================================

    async function startWorkspace() {

        if (!state.household) {

            showOnboarding();

            return;

        }

        $("startupScreen").hidden = true;
        $("onboardingScreen").hidden = true;
        $("appShell").hidden = false;

        state.dashboard = null;

        $("emergencyBanner").hidden = true;

        renderHouseholdSwitcher();

        const name =
            state.profile?.full_name ||
            state.user?.email ||
            "User";

        const initial =
            name.charAt(0).toUpperCase();

        setText("sidebarUserName", name);

        setText(
            "sidebarUserEmail",
            state.user?.email || ""
        );

        setText("sidebarUserAvatar", initial);
        setText("profileButton", initial);

        const collapsed = utils.getPreference(
            config.storage.sidebarCollapsed,
            "false"
        ) === "true";

        $("appShell").classList.toggle(
            "sidebar-collapsed",
            collapsed
        );

        $("collapseSidebarButton").textContent =
            collapsed ? "›" : "‹";

        applyTheme();
        applyTranslations();
        applyPermissions();

        const requestedPage =
            window.location.hash.slice(1)
            || utils.getPreference(
                config.storage.activePage,
                "dashboard"
            );

        state.initialized = true;

        window.FAMILIA_APP_READY = true;

        await navigate(requestedPage);

        await loadNotifications();

    }

    // ========================================================
    // 20. APPLICATION INITIALIZATION
    // ========================================================

    async function initialize() {

        try {

            if (!db || !config || !utils || !auth) {

                throw new Error(
                    "Familia configuration is incomplete."
                );

            }

            state.language = utils.getLanguage();

            state.theme = utils.getPreference(
                config.storage.theme,
                "system"
            );

            state.interfaceMode = utils.getPreference(
                config.storage.interfaceMode,
                "simple"
            );

            applyTheme();

            bindEvents();

            state.user = await auth.requireUser();

            if (!state.user) return;

            state.profile = await auth.getProfile();

            state.language =
                state.profile.language || state.language;

            state.theme =
                state.profile.theme || state.theme;

            state.interfaceMode =
                state.profile.interface_mode ||
                state.interfaceMode;

            utils.setPreference(
                config.storage.language,
                state.language
            );

            utils.setPreference(
                config.storage.interfaceMode,
                state.interfaceMode
            );

            applyTheme();
            applyTranslations();

            await refreshHouseholds();

            await initializeModules();

            db.auth.onAuthStateChange(event => {

                if (event === "SIGNED_OUT") {

                    state.navigationId++;

                    destroyCharts();

                    $("appShell").hidden = true;

                    clear($("pageContent"));

                    auth.goToLogin();

                }

            });

            if (
                !state.profile.onboarding_completed ||
                !state.households.length
            ) {

                showOnboarding();

                window.FAMILIA_APP_READY = true;

            } else {

                await startWorkspace();

            }

        } catch (error) {

            console.error(
                "Familia initialization failed:",
                error
            );

            setText(
                "startupMessage",
                localize(
                    "Familia could not finish loading. Please try again.",
                    "Familia no pudo terminar de cargar. Inténtalo nuevamente."
                )
            );

            $("startupSpinner").hidden = true;

            $("retryStartupButton").hidden = false;

            $("startupLoginLink").hidden = false;

            window.FAMILIA_APP_READY = true;

        }

    }

    // ========================================================
    // 21. START APPLICATION
    // ========================================================

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );

    } else {

        initialize();

    }

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE APPLICATION ENGINE
// ============================================================
