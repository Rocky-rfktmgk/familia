
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: settings.js
// Profile, preferences and household administration
// ============================================================

(function () {
    "use strict";

    let A;

    const Auth = () => window.FamiliaAuth;
    const Config = () => window.FAMILIA_CONFIG;
    const Utils = () => window.FamiliaUtils;

    const $ = id => document.getElementById(id);
    const L = (en, es) => A.localize(en, es);

    let activeTab = "profile";

    // ========================================================
    // 1. GENERAL UTILITIES
    // ========================================================

    function isOwner() {

        return A.household?.role === "owner";

    }

    function requireOwner() {

        if (!isOwner()) {

            throw new Error(
                L(
                    "Only the household owner can perform this action.",
                    "Solo el propietario del hogar puede realizar esta acción."
                )
            );

        }

    }

    function assertHousehold(id) {

        if (A.currentHouseholdId() !== id) {

            throw new Error(
                L(
                    "The active household has changed.",
                    "El hogar activo ha cambiado."
                )
            );

        }

    }

    function text(
        name, en, es,
        value = "", required = false
    ) {

        return {
            name,
            label: L(en, es),
            type: "text",
            value,
            required,
            maxLength: 120
        };

    }

    function select(
        name, en, es,
        options, value,
        required = true
    ) {

        return {
            name,
            label: L(en, es),
            type: "select",
            options,
            value,
            required
        };

    }

    function roleLabel(role) {

        const definition =
            Config().roles[role];

        if (!definition) {
            return A.pretty(role);
        }

        return A.state.language === "es"
            ? definition.labelEs
            : definition.label;

    }

    function roleOptions(includeOwner = false) {

        return Object.keys(Config().roles)

            .filter(role =>
                includeOwner || role !== "owner"
            )

            .map(role => ({
                value: role,
                label: roleLabel(role)
            }));

    }

    function column(en, es, key, render = null) {

        return {
            label: L(en, es),
            key,
            render
        };

    }

    function notice(en, es, type = "info") {

        return A.el(
            "p",
            "message " + type,
            L(en, es)
        );

    }

    function section(title, description = "") {

        const wrapper =
            A.el("section", "settings-section");

        wrapper.append(
            A.el("h3", "", title)
        );

        if (description) {

            wrapper.append(
                A.el("p", "muted", description)
            );

        }

        return wrapper;

    }

    function settingRow(title, description, control) {

        const row = A.el("div", "setting-row");
        const details = A.el("div");

        details.append(
            A.el("h4", "", title),
            A.el("p", "", description)
        );

        row.append(details);

        if (control) {
            row.append(control);
        }

        return row;

    }

    function preferenceSelect(options, value, callback) {

        const input = A.el("select");

        options.forEach(option => {

            const item = A.el(
                "option", "", option.label
            );

            item.value = option.value;

            input.append(item);

        });

        input.value = value;

        input.addEventListener("change", async () => {

            input.disabled = true;

            try {

                await callback(input.value);

            } catch (error) {

                A.toast(A.safeError(error), "error");

            } finally {

                input.disabled = false;

            }

        });

        return input;

    }

    function switchControl(value, callback, label) {

        const wrapper = A.el("label", "switch");

        const input = A.el("input");

        input.type = "checkbox";
        input.checked = Boolean(value);

        input.setAttribute("aria-label", label);

        const track = A.el("span", "switch-track");

        wrapper.append(input, track);

        input.addEventListener("change", async () => {

            const previous = !input.checked;

            input.disabled = true;

            try {

                await callback(input.checked);

            } catch (error) {

                input.checked = previous;

                A.toast(A.safeError(error), "error");

            } finally {

                input.disabled = false;

            }

        });

        return wrapper;

    }

    async function copyText(value) {

        try {

            if (!navigator.clipboard) {
                throw new Error("Clipboard unavailable.");
            }

            await navigator.clipboard.writeText(value);

            A.toast(
                L(
                    "Copied to clipboard.",
                    "Copiado al portapapeles."
                )
            );

        } catch {

            const input = A.el("input");

            input.value = value;
            input.readOnly = true;

            A.openDetails(

                L("Copy Invitation Code", "Copiar código"),

                input

            );

            input.select();

        }

    }

    // ========================================================
    // 2. PERSONAL PROFILE
    // ========================================================

    function openProfileEditor() {

        A.openForm({

            title: L(
                "Edit Personal Profile",
                "Editar perfil personal"
            ),

            writeOnly: false,

            fields: [

                text(
                    "full_name",
                    "Full Name",
                    "Nombre completo",
                    A.state.profile?.full_name || "",
                    true
                ),

                select(
                    "timezone",
                    "Time Zone",
                    "Zona horaria",
                    [

                        "America/New_York",
                        "America/Chicago",
                        "America/Denver",
                        "America/Phoenix",
                        "America/Los_Angeles",
                        "America/Anchorage",
                        "Pacific/Honolulu",
                        "America/Mexico_City",
                        "America/Bogota",
                        "America/Lima",
                        "America/Guayaquil",
                        "America/Santo_Domingo",
                        "Europe/Madrid",
                        "Europe/London",
                        "UTC"

                    ],
                    A.state.profile?.timezone ||
                        "America/New_York"
                )

            ],

            async onSubmit(values) {

                A.state.profile =
                    await Auth().updateProfile(values);

                const name =
                    A.state.profile.full_name;

                const initial =
                    name.charAt(0).toUpperCase();

                A.setText("sidebarUserName", name);
                A.setText("sidebarUserAvatar", initial);
                A.setText("profileButton", initial);

            }

        });

    }

    async function renderProfile(container) {

        const profile =
            await Auth().getProfile();

        A.state.profile = profile;

        const panel = section(

            L("Personal Profile", "Perfil personal"),

            L(
                "Manage your personal account information.",
                "Administra la información de tu cuenta."
            )

        );

        panel.append(

            settingRow(

                L("Full Name", "Nombre completo"),

                profile.full_name || "—",

                A.button(
                    A.t("edit"),
                    openProfileEditor,
                    { variant: "secondary" }
                )

            ),

            settingRow(

                L("Email Address", "Correo electrónico"),

                A.user?.email || "—",

                A.badge(
                    A.user?.email_confirmed_at
                        ? "verified"
                        : "pending"
                )

            ),

            settingRow(

                L("Time Zone", "Zona horaria"),

                profile.timezone || "America/New_York"

            ),

            settingRow(

                L("Account Created", "Cuenta creada"),

                A.date(A.user?.created_at)

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 3. APPLICATION PREFERENCES
    // ========================================================

    async function renderPreferences(container) {

        const panel = section(

            L(
                "Application Preferences",
                "Preferencias de la aplicación"
            ),

            L(
                "Customize Familia to match your needs.",
                "Personaliza Familia según tus necesidades."
            )

        );

        panel.append(

            settingRow(

                L("Language", "Idioma"),

                L(
                    "Choose your preferred display language.",
                    "Selecciona tu idioma preferido."
                ),

                preferenceSelect(

                    [

                        { value: "en", label: "English" },

                        { value: "es", label: "Español" }

                    ],

                    A.state.language,

                    value => A.setPreference(
                        "language",
                        value
                    )

                )

            ),

            settingRow(

                L("Appearance", "Apariencia"),

                L(
                    "Use light mode, dark mode or your device settings.",
                    "Utiliza el modo claro, oscuro o la configuración del dispositivo."
                ),

                preferenceSelect(

                    [

                        {
                            value: "system",
                            label: L("System", "Sistema")
                        },

                        {
                            value: "light",
                            label: L("Light", "Claro")
                        },

                        {
                            value: "dark",
                            label: L("Dark", "Oscuro")
                        }

                    ],

                    A.state.theme,

                    value => A.setPreference(
                        "theme",
                        value
                    )

                )

            ),

            settingRow(

                L("Interface Mode", "Modo de interfaz"),

                L(
                    "Simple mode focuses on everyday finances. Advanced mode displays additional planning tools.",
                    "El modo simple se enfoca en las finanzas diarias. El avanzado muestra herramientas adicionales."
                ),

                preferenceSelect(

                    [

                        {
                            value: "simple",
                            label: L("Simple", "Simple")
                        },

                        {
                            value: "advanced",
                            label: L("Advanced", "Avanzado")
                        }

                    ],

                    A.state.interfaceMode,

                    value => A.setPreference(
                        "interfaceMode",
                        value
                    )

                )

            )

        );

        container.append(panel);

        const privacy = section(

            L("Financial Privacy", "Privacidad financiera")

        );

        privacy.append(

            notice(

                "Familia does not connect to your bank accounts, request banking passwords or initiate financial payments.",

                "Familia no se conecta a tus cuentas bancarias, solicita contraseñas bancarias ni inicia pagos financieros."

            )

        );

        container.append(privacy);

    }

    // ========================================================
    // 4. HOUSEHOLD INFORMATION
    // ========================================================

    function openHouseholdEditor() {

        requireOwner();

        const household = A.household;

        const householdId = household.id;

        A.openForm({

            title: L(
                "Edit Household",
                "Editar hogar"
            ),

            fields: [

                text(
                    "name",
                    "Household Name",
                    "Nombre del hogar",
                    household.name,
                    true
                ),

                select(
                    "household_type",
                    "Household Type",
                    "Tipo de hogar",
                    [
                        "individual",
                        "couple",
                        "family",
                        "shared",
                        "other"
                    ],
                    household.household_type
                )

            ],

            async onSubmit(values) {

                requireOwner();

                assertHousehold(householdId);

                const { error } = await A.db

                    .from("households")

                    .update(values)

                    .eq("id", householdId)

                    .select("id")

                    .single();

                if (error) throw error;

                await A.refreshHouseholds();

                const current = A.household;

                A.setText(
                    "breadcrumbHousehold",
                    current.name
                );

                A.setText(
                    "householdAvatar",
                    current.name.charAt(0).toUpperCase()
                );

                const option = Array.from(
                    $("householdSelect").options
                ).find(item =>
                    item.value === householdId
                );

                if (option) {

                    option.textContent = current.name;

                }

            }

        });

    }

    async function renderHousehold(container) {

        const household = A.household;

        const panel = section(

            L(
                "Household Information",
                "Información del hogar"
            ),

            L(
                "Manage your active Familia workspace.",
                "Administra tu espacio activo de Familia."
            )

        );

        panel.append(

            settingRow(

                L("Household Name", "Nombre del hogar"),

                household.name,

                isOwner()

                    ? A.button(
                        A.t("edit"),
                        openHouseholdEditor,
                        { variant: "secondary" }
                    )

                    : null

            ),

            settingRow(

                L("Household Type", "Tipo de hogar"),

                A.t(
                    household.household_type,
                    A.pretty(household.household_type)
                )

            ),

            settingRow(

                L("Currency", "Moneda"),

                household.currency

            ),

            settingRow(

                L("Your Role", "Tu rol"),

                roleLabel(household.role),

                A.badge(household.role)

            ),

            settingRow(

                L("Workspace Type", "Tipo de espacio"),

                household.is_demo

                    ? L("Demo Household", "Hogar de demostración")

                    : L("Personal Household", "Hogar personal")

            ),

            settingRow(

                L("Manage Households", "Administrar hogares"),

                L(
                    "Create, join or switch between households.",
                    "Crea, únete o cambia de hogar."
                ),

                A.button(
                    L("Manage", "Administrar"),
                    () => A.openHouseholdManager(),
                    { variant: "secondary" }
                )

            )

        );

        container.append(panel);

        container.append(

            notice(

                "The household currency cannot be changed here because existing financial amounts would not automatically convert.",

                "La moneda del hogar no puede cambiarse aquí porque los montos existentes no se convertirían automáticamente."

            )

        );

    }

    // ========================================================
    // 5. HOUSEHOLD SETTINGS
    // ========================================================

    async function getHouseholdSettings() {

        const householdId =
            A.currentHouseholdId();

        const { data, error } = await A.db

            .from("household_settings")

            .select("*")

            .eq("household_id", householdId)

            .maybeSingle();

        if (error) throw error;

        return data;

    }

    async function updateHouseholdSetting(key, value) {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        const allowed = [

            "budget_frequency",

            "smart_assistant_enabled",

            "notifications_enabled",

            "payment_reminders_enabled",

            "budget_alerts_enabled",

            "savings_reminders_enabled"

        ];

        if (!allowed.includes(key)) {

            throw new Error(A.t("accessDenied"));

        }

        const { error } = await A.db

            .from("household_settings")

            .update({
                [key]: value
            })

            .eq("household_id", householdId)

            .select("household_id")

            .single();

        if (error) throw error;

        assertHousehold(householdId);

        A.toast(A.t("saved"));

    }

    async function renderFinancialSettings(container) {

        if (!A.canViewFinances()) return;

        const settings =
            await getHouseholdSettings();

        const panel = section(

            L(
                "Financial Preferences",
                "Preferencias financieras"
            ),

            L(
                "Configure household-level financial tools.",
                "Configura las herramientas financieras del hogar."
            )

        );

        if (!settings) {

            panel.append(

                notice(

                    "Household settings are unavailable.",

                    "La configuración del hogar no está disponible.",

                    "warning"

                )

            );

            container.append(panel);

            return;

        }

        if (
            Object.hasOwn(settings, "budget_frequency")
        ) {

            const control = preferenceSelect(

                [

                    {
                        value: "weekly",
                        label: L("Weekly", "Semanal")
                    },

                    {
                        value: "biweekly",
                        label: L("Biweekly", "Quincenal")
                    },

                    {
                        value: "monthly",
                        label: L("Monthly", "Mensual")
                    },

                    {
                        value: "annual",
                        label: L("Annual", "Anual")
                    }

                ],

                settings.budget_frequency,

                value => updateHouseholdSetting(
                    "budget_frequency",
                    value
                )

            );

            control.disabled = !isOwner();

            panel.append(

                settingRow(

                    L(
                        "Default Budget Frequency",
                        "Frecuencia de presupuesto"
                    ),

                    L(
                        "Your preferred household budgeting period.",
                        "Tu periodo de presupuesto preferido."
                    ),

                    control

                )

            );

        }

        if (
            Object.hasOwn(
                settings,
                "smart_assistant_enabled"
            )
        ) {

            const label = L(
                "Smart Assistant",
                "Asistente inteligente"
            );

            const control = switchControl(

                settings.smart_assistant_enabled,

                value => updateHouseholdSetting(
                    "smart_assistant_enabled",
                    value
                ),

                label

            );

            control.querySelector("input").disabled =
                !isOwner();

            panel.append(

                settingRow(

                    label,

                    L(
                        "Enable rule-based financial suggestions.",
                        "Activa sugerencias basadas en reglas financieras."
                    ),

                    control

                )

            );

        }

        panel.append(

            settingRow(

                L(
                    "Emergency Mode",
                    "Modo de emergencia"
                ),

                settings.emergency_mode

                    ? L("Currently active", "Actualmente activo")

                    : L("Currently inactive", "Actualmente inactivo"),

                A.button(

                    L(
                        "Open Emergency Mode",
                        "Abrir modo de emergencia"
                    ),

                    () => A.navigate("emergency"),

                    { variant: "secondary" }

                )

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 6. NOTIFICATION PREFERENCES
    // ========================================================

    async function renderNotificationSettings(container) {

        const panel = section(

            L(
                "Notifications",
                "Notificaciones"
            ),

            L(
                "Manage available household reminders and alerts.",
                "Administra recordatorios y alertas disponibles."
            )

        );

        if (!A.canViewFinances()) {

            panel.append(

                notice(

                    "Your household owner manages shared notification settings.",

                    "El propietario administra la configuración compartida de notificaciones."

                )

            );

            container.append(panel);

            return;

        }

        const settings =
            await getHouseholdSettings();

        const definitions = [

            {

                key: "notifications_enabled",

                title: L(
                    "Household Notifications",
                    "Notificaciones del hogar"
                ),

                description: L(
                    "Enable supported in-app notifications.",
                    "Activa las notificaciones disponibles."
                )

            },

            {

                key: "payment_reminders_enabled",

                title: L(
                    "Payment Reminders",
                    "Recordatorios de pagos"
                ),

                description: L(
                    "Show reminders for upcoming obligations.",
                    "Muestra recordatorios de obligaciones próximas."
                )

            },

            {

                key: "budget_alerts_enabled",

                title: L(
                    "Budget Alerts",
                    "Alertas de presupuesto"
                ),

                description: L(
                    "Show supported budget-related alerts.",
                    "Muestra alertas relacionadas con presupuestos."
                )

            },

            {

                key: "savings_reminders_enabled",

                title: L(
                    "Savings Reminders",
                    "Recordatorios de ahorro"
                ),

                description: L(
                    "Show supported savings goal reminders.",
                    "Muestra recordatorios de metas de ahorro."
                )

            }

        ];

        let available = 0;

        definitions.forEach(definition => {

            if (
                !settings ||
                !Object.hasOwn(
                    settings,
                    definition.key
                )
            ) return;

            available++;

            const control = switchControl(

                settings[definition.key],

                value => updateHouseholdSetting(
                    definition.key,
                    value
                ),

                definition.title

            );

            control.querySelector("input").disabled =
                !isOwner();

            panel.append(

                settingRow(

                    definition.title,

                    definition.description,

                    control

                )

            );

        });

        if (!available) {

            panel.append(

                notice(

                    "No configurable notification preferences are currently available.",

                    "Actualmente no hay preferencias de notificación configurables."

                )

            );

        }

        panel.append(

            notice(

                "Notification preferences apply to supported in-app features. Familia does not currently guarantee email, SMS or background push delivery.",

                "Las preferencias se aplican a las funciones disponibles. Familia no garantiza notificaciones por correo, SMS o en segundo plano."

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 7. ROLE AND PERMISSION GUIDE
    // ========================================================

    function renderRoleGuide() {

        const panel = section(

            L(
                "Household Roles",
                "Roles del hogar"
            ),

            L(
                "Choose the appropriate access level for each household member.",
                "Selecciona el nivel de acceso apropiado para cada miembro."
            )

        );

        const roles = [

            {

                role: "owner",

                description: L(

                    "Full household administration, financial records, invitations, member management and ownership controls.",

                    "Administración completa, registros financieros, invitaciones, miembros y propiedad."

                )

            },

            {

                role: "adult",

                description: L(

                    "View and manage household financial records without owner-level administrative permissions.",

                    "Consulta y administra registros financieros sin permisos administrativos de propietario."

                )

            },

            {

                role: "viewer",

                description: L(

                    "View household financial records without editing financial information.",

                    "Consulta registros financieros sin modificar la información."

                )

            },

            {

                role: "limited",

                description: L(

                    "Access supported personal activities, allowances, chores and learning resources without access to general household financial records.",

                    "Accede a actividades personales, mesadas, tareas y recursos educativos sin acceso a las finanzas generales del hogar."

                )

            }

        ];

        roles.forEach(item => {

            panel.append(

                settingRow(

                    roleLabel(item.role),

                    item.description,

                    A.badge(item.role)

                )

            );

        });

        return panel;

    }

    // ========================================================
    // 8. HOUSEHOLD MEMBERS
    // ========================================================

    async function getMembers() {

        requireOwner();

        return A.listRecords(

            "household_members",

            {
                order: "joined_at",
                limit: 1000
            }

        );

    }

    function memberName(member, familyMembers) {

        if (member.user_id === A.user.id) {

            return A.state.profile?.full_name ||
                A.user.email ||
                L("You", "Tú");

        }

        const familyMember = familyMembers.find(

            item =>
                item.linked_user_id === member.user_id

        );

        return familyMember?.full_name ||

            L(
                "Household Member",
                "Miembro del hogar"
            ) +

            " · " +

            String(member.user_id || "")
                .slice(0, 8);

    }

    function openMemberRoleEditor(member, name) {

        requireOwner();

        if (member.role === "owner") {

            throw new Error(

                L(

                    "Use the ownership transfer feature to change the owner.",

                    "Utiliza la transferencia de propiedad para cambiar al propietario."

                )

            );

        }

        const householdId =
            A.currentHouseholdId();

        A.openForm({

            title: L(
                "Change Member Role",
                "Cambiar rol del miembro"
            ),

            description: name,

            fields: [

                select(

                    "role",

                    "New Role",

                    "Nuevo rol",

                    roleOptions(),

                    member.role

                )

            ],

            async onSubmit(values) {

                requireOwner();

                assertHousehold(householdId);

                await A.rpc(

                    "update_household_member_role",

                    {

                        p_household_id: householdId,

                        p_user_id: member.user_id,

                        p_role: values.role

                    }

                );

            }

        });

    }

    async function removeMember(member, name) {

        requireOwner();

        if (

            member.role === "owner" ||

            member.user_id === A.user.id

        ) {

            throw new Error(A.t("accessDenied"));

        }

        const householdId =
            A.currentHouseholdId();

        const confirmed = await A.confirmAction({

            title: L(
                "Remove Household Member",
                "Eliminar miembro"
            ),

            message:

                L(

                    "Remove access to this household for ",

                    "¿Eliminar el acceso al hogar para "

                ) + name + "?"

        });

        if (!confirmed) return;

        requireOwner();

        assertHousehold(householdId);

        await A.rpc(

            "remove_household_member",

            {

                p_household_id: householdId,

                p_user_id: member.user_id

            }

        );

        A.toast(

            L(
                "Member access removed.",
                "Acceso del miembro eliminado."
            )

        );

        await A.refresh();

    }

    async function linkFamilyMember(member) {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        const familyMembers = await A.listRecords(

            "family_members",

            {

                filters: {
                    is_active: true
                },

                order: "full_name"

            }

        );

        assertHousehold(householdId);

        const eligible = familyMembers.filter(

            row =>
                !row.linked_user_id ||
                row.linked_user_id === member.user_id

        );

        if (!eligible.length) {

            A.toast(

                L(

                    "Create an available family profile first.",

                    "Primero crea un perfil familiar disponible."

                ),

                "warning"

            );

            return;

        }

        A.openForm({

            title: L(
                "Link Family Profile",
                "Vincular perfil familiar"
            ),

            description: L(

                "Connect this account with a family profile so supported personal activities, allowances and tasks can be assigned correctly.",

                "Conecta esta cuenta con un perfil familiar para asignar actividades, mesadas y tareas correctamente."

            ),

            fields: [

                select(

                    "family_member_id",

                    "Family Profile",

                    "Perfil familiar",

                    eligible.map(row => ({

                        value: row.id,

                        label: row.full_name

                    })),

                    eligible.find(row =>

                        row.linked_user_id === member.user_id

                    )?.id || eligible[0].id

                )

            ],

            async onSubmit(values) {

                requireOwner();

                assertHousehold(householdId);

                await A.rpc(

                    "link_family_member",

                    {

                        p_household_id: householdId,

                        p_family_member_id:
                            values.family_member_id,

                        p_user_id:
                            member.user_id

                    }

                );

            }

        });

    }

    async function renderMembers(container) {

        container.append(renderRoleGuide());

        if (!isOwner()) {

            container.append(

                notice(

                    "Only the household owner can administer member access and roles.",

                    "Solo el propietario puede administrar los accesos y roles."

                )

            );

            return;

        }

        const [members, familyMembers] =
            await Promise.all([

                getMembers(),

                A.listRecords(
                    "family_members",
                    { limit: 1000 }
                )

            ]);

        const panel = section(

            L(
                "Household Members",
                "Miembros del hogar"
            ),

            L(

                "Manage accounts that have access to this household.",

                "Administra las cuentas con acceso a este hogar."

            )

        );

        panel.append(

            A.table(

                [

                    column(

                        "Member",
                        "Miembro",
                        "user_id",

                        row =>
                            memberName(
                                row,
                                familyMembers
                            )

                    ),

                    column(

                        "Role",
                        "Rol",
                        "role",

                        row => roleLabel(row.role)

                    ),

                    column(

                        "Status",
                        "Estado",
                        "status",

                        row => A.badge(row.status)

                    ),

                    column(

                        "Joined",
                        "Fecha de ingreso",
                        "joined_at",

                        row => A.date(row.joined_at)

                    )

                ],

                members,

                row => {

                    if (row.status !== "active") {
                        return [];
                    }

                    const controls = [];

                    if (row.role !== "owner") {

                        controls.push(

                            A.button(

                                L(
                                    "Change Role",
                                    "Cambiar rol"
                                ),

                                () => openMemberRoleEditor(

                                    row,

                                    memberName(
                                        row,
                                        familyMembers
                                    )

                                ),

                                {
                                    variant: "secondary",
                                    small: true
                                }

                            )

                        );

                    }

                    controls.push(

                        A.button(

                            L(
                                "Link Profile",
                                "Vincular perfil"
                            ),

                            () => linkFamilyMember(row),

                            {
                                variant: "secondary",
                                small: true
                            }

                        )

                    );

                    if (

                        row.role !== "owner" &&

                        row.user_id !== A.user.id

                    ) {

                        controls.push(

                            A.button(

                                L("Remove", "Eliminar"),

                                () => removeMember(

                                    row,

                                    memberName(
                                        row,
                                        familyMembers
                                    )

                                ),

                                {
                                    variant: "danger",
                                    small: true
                                }

                            )

                        );

                    }

                    return controls;

                }

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 9. HOUSEHOLD INVITATIONS
    // ========================================================

    async function createInvitation() {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        A.openForm({

            title: L(
                "Invite Household Member",
                "Invitar miembro"
            ),

            description: L(

                "Choose a role and optionally restrict the invitation to an email address. Share the invitation code privately with the intended person.",

                "Selecciona un rol y opcionalmente restringe la invitación a un correo electrónico. Comparte el código de forma privada."

            ),

            fields: [

                {

                    name: "email",

                    label: L(
                        "Invitee Email",
                        "Correo del invitado"
                    ),

                    type: "email",

                    required: false

                },

                select(

                    "role",

                    "Access Role",

                    "Rol de acceso",

                    roleOptions(),

                    "viewer"

                )

            ],

            async onSubmit(values) {

                requireOwner();

                assertHousehold(householdId);

                const result = await A.rpc(

                    "create_household_invitation",

                    {

                        p_household_id: householdId,

                        p_role: values.role,

                        p_email: values.email || null

                    }

                );

                A.toast(

                    L(

                        "Invitation created. You can copy the code from the invitation list.",

                        "Invitación creada. Puedes copiar el código de la lista."

                    )

                );

                return result;

            }

        });

    }

    async function revokeInvitation(invitation) {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        const confirmed = await A.confirmAction({

            title: L(

                "Revoke Invitation",

                "Revocar invitación"

            ),

            message: L(

                "This invitation code will no longer grant household access.",

                "Este código ya no permitirá acceder al hogar."

            )

        });

        if (!confirmed) return;

        assertHousehold(householdId);

        requireOwner();

        await A.rpc(

            "revoke_household_invitation",

            {

                p_invitation_id: invitation.id

            }

        );

        A.toast(

            L(

                "Invitation revoked.",

                "Invitación revocada."

            )

        );

        await A.refresh();

    }

    function invitationStatus(invitation) {

        if (

            invitation.status === "pending" &&

            invitation.expires_at &&

            new Date(invitation.expires_at) <= new Date()

        ) {

            return "expired";

        }

        return invitation.status;

    }

    function showInvitation(invitation) {

        requireOwner();

        if (

            invitationStatus(invitation) !== "pending" ||

            !invitation.invitation_code

        ) return;

        const content = A.el("div");

        content.append(

            notice(

                "Keep this invitation code private. Anyone eligible who obtains an unrestricted invitation may be able to join your household.",

                "Mantén este código privado. Una persona elegible que obtenga una invitación sin restricciones podría unirse a tu hogar."

            ),

            A.el(

                "p",

                "",

                L("Role: ", "Rol: ") +

                    roleLabel(invitation.role)

            ),

            A.el(

                "p",

                "",

                L("Expires: ", "Expira: ") +

                    new Date(invitation.expires_at)
                        .toLocaleString()

            )

        );

        const input = A.el("input");

        input.value = invitation.invitation_code;

        input.readOnly = true;

        input.setAttribute(

            "aria-label",

            L("Invitation Code", "Código de invitación")

        );

        content.append(input);

        A.openDetails(

            L(

                "Household Invitation",

                "Invitación al hogar"

            ),

            content,

            [

                A.button(

                    L("Copy Code", "Copiar código"),

                    () => copyText(
                        invitation.invitation_code
                    )

                )

            ]

        );

    }

    async function renderInvitations(container) {

        const panel = section(

            L(

                "Household Invitations",

                "Invitaciones al hogar"

            ),

            L(

                "Invite trusted people to your household using secure invitation codes.",

                "Invita a personas de confianza mediante códigos de invitación."

            )

        );

        if (!isOwner()) {

            panel.append(

                notice(

                    "Only the household owner can create and revoke invitations.",

                    "Solo el propietario puede crear y revocar invitaciones."

                )

            );

            container.append(panel);

            return;

        }

        const invitations = await A.listRecords(

            "household_invitations",

            {

                order: "created_at",

                ascending: false,

                limit: 1000

            }

        );

        panel.append(

            A.button(

                L(

                    "Create Invitation",

                    "Crear invitación"

                ),

                createInvitation

            ),

            A.el(

                "p",

                "helper-text mt-2",

                L(

                    "Invitation expiration is enforced by the database. Familia does not automatically email invitation codes.",

                    "La base de datos controla el vencimiento. Familia no envía automáticamente los códigos por correo."

                )

            ),

            A.table(

                [

                    column(

                        "Email",

                        "Correo",

                        "invited_email",

                        row => row.invited_email ||

                            L("Unrestricted", "Sin restricción")

                    ),

                    column(

                        "Role",

                        "Rol",

                        "role",

                        row => roleLabel(row.role)

                    ),

                    column(

                        "Expiration",

                        "Vencimiento",

                        "expires_at",

                        row => A.date(row.expires_at)

                    ),

                    column(

                        "Status",

                        "Estado",

                        "status",

                        row => A.badge(

                            invitationStatus(row)

                        )

                    )

                ],

                invitations,

                row => invitationStatus(row) === "pending"

                    ? [

                        A.button(

                            L(

                                "View Code",

                                "Ver código"

                            ),

                            () => showInvitation(row),

                            {

                                variant: "secondary",

                                small: true

                            }

                        ),

                        A.button(

                            L(

                                "Revoke",

                                "Revocar"

                            ),

                            () => revokeInvitation(row),

                            {

                                variant: "danger",

                                small: true

                            }

                        )

                    ]

                    : []

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 10. CATEGORY MANAGEMENT
    // ========================================================

    function openCategoryEditor(record = null) {

        A.requireWrite();

        A.openForm({

            title: record

                ? L("Edit Category", "Editar categoría")

                : L("Add Category", "Agregar categoría"),

            fields: [

                text(

                    "name",

                    "English Name",

                    "Nombre en inglés",

                    record?.name || "",

                    true

                ),

                text(

                    "name_es",

                    "Spanish Name",

                    "Nombre en español",

                    record?.name_es || ""

                ),

                select(

                    "category_type",

                    "Category Type",

                    "Tipo de categoría",

                    [

                        {

                            value: "income",

                            label: L("Income", "Ingreso")

                        },

                        {

                            value: "expense",

                            label: L("Expense", "Gasto")

                        }

                    ],

                    record?.category_type || "expense"

                ),

                select(

                    "classification",

                    "Classification",

                    "Clasificación",

                    [

                        {

                            value: "need",

                            label: L("Need", "Necesidad")

                        },

                        {

                            value: "want",

                            label: L("Want", "Deseo")

                        },

                        {

                            value: "income",

                            label: L("Income", "Ingreso")

                        }

                    ],

                    record?.classification || "need"

                ),

                {

                    name: "color",

                    label: L("Color", "Color"),

                    type: "color",

                    value: record?.color || "#56816C"

                },

                {

                    name: "is_active",

                    label: L("Active Category", "Categoría activa"),

                    type: "checkbox",

                    value: record?.is_active ?? true

                }

            ],

            async onSubmit(values) {

                if (values.category_type === "income") {

                    values.classification = "income";

                } else if (

                    values.classification === "income"

                ) {

                    throw new Error(

                        L(

                            "Expense categories must be classified as needs or wants.",

                            "Las categorías de gastos deben clasificarse como necesidades o deseos."

                        )

                    );

                }

                if (record) {

                    if (

                        values.category_type !==

                        record.category_type

                    ) {

                        throw new Error(

                            L(

                                "Create a new category instead of changing an existing category's transaction type.",

                                "Crea una nueva categoría en lugar de cambiar su tipo de transacción."

                            )

                        );

                    }

                    await A.updateRecord(

                        "categories",

                        record.id,

                        values

                    );

                } else {

                    await A.createRecord(

                        "categories",

                        {

                            ...values,

                            is_default: false

                        }

                    );

                }

            }

        });

    }

    async function renderCategories(container) {

        if (!A.canViewFinances()) return;

        const categories = await A.listRecords(

            "categories",

            {

                order: "name",

                limit: 1000

            }

        );

        const panel = section(

            L(

                "Financial Categories",

                "Categorías financieras"

            ),

            L(

                "Organize income and expenses using default or custom categories.",

                "Organiza ingresos y gastos con categorías predeterminadas o personalizadas."

            )

        );

        if (A.canWrite()) {

            panel.append(

                A.button(

                    L(

                        "Add Category",

                        "Agregar categoría"

                    ),

                    () => openCategoryEditor()

                )

            );

        }

        panel.append(

            A.table(

                [

                    column(

                        "Category",

                        "Categoría",

                        "name",

                        row => A.state.language === "es"

                            ? row.name_es || row.name

                            : row.name

                    ),

                    column(

                        "Type",

                        "Tipo",

                        "category_type",

                        row => A.t(

                            row.category_type,

                            A.pretty(row.category_type)

                        )

                    ),

                    column(

                        "Classification",

                        "Clasificación",

                        "classification",

                        row => A.t(

                            row.classification,

                            A.pretty(row.classification)

                        )

                    ),

                    column(

                        "Status",

                        "Estado",

                        "is_active",

                        row => A.badge(

                            row.is_active

                                ? "active"

                                : "inactive"

                        )

                    )

                ],

                categories,

                row => A.canWrite()

                    ? [

                        A.button(

                            A.t("edit"),

                            () => openCategoryEditor(row),

                            {

                                variant: "secondary",

                                small: true

                            }

                        )

                    ]

                    : []

            )

        );

        panel.append(

            notice(

                "Deactivate categories you no longer need instead of deleting them. This helps preserve historical transaction classifications.",

                "Desactiva las categorías que ya no necesitas en lugar de eliminarlas. Esto ayuda a conservar los registros históricos."

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 11. ACCOUNT SECURITY
    // ========================================================

    async function requestPasswordChange() {

        const confirmed = await A.confirmAction({

            title: L(

                "Reset Password",

                "Restablecer contraseña"

            ),

            message: L(

                "Send a password recovery link to your registered email address?",

                "¿Enviar un enlace de recuperación a tu correo registrado?"

            )

        });

        if (!confirmed) return;

        const user = await Auth().getCurrentUser();

        if (!user?.email) {

            throw new Error(

                L(

                    "Your email address is unavailable.",

                    "Tu correo electrónico no está disponible."

                )

            );

        }

        await Auth().requestPasswordReset(user.email);

        A.toast(

            L(

                "Check your email for the password recovery link.",

                "Revisa tu correo para encontrar el enlace de recuperación."

            )

        );

    }

    async function signOutAllSessions() {

        const confirmed = await A.confirmAction({

            title: L(

                "Sign Out All Devices",

                "Cerrar sesión en todos los dispositivos"

            ),

            message: L(

                "Revoke your refresh sessions and sign out of this device? Existing access tokens on other devices may remain valid until they expire.",

                "¿Revocar tus sesiones y cerrar sesión en este dispositivo? Los tokens existentes podrían seguir siendo válidos hasta su vencimiento."

            )

        });

        if (!confirmed) return;

        const { error } = await A.db.auth.signOut({

            scope: "global"

        });

        if (error) throw error;

        Utils().setActiveHousehold(null);

        Utils().removePreference(

            Config().storage.activePage

        );

        Auth().goToLogin();

    }

    async function renderSecurity(container) {

        const panel = section(

            L(

                "Account Security",

                "Seguridad de la cuenta"

            ),

            L(

                "Manage your authentication and account sessions.",

                "Administra la autenticación y sesiones de tu cuenta."

            )

        );

        panel.append(

            settingRow(

                L("Password", "Contraseña"),

                L(

                    "Request a secure password recovery email.",

                    "Solicita un correo seguro de recuperación."

                ),

                A.button(

                    L(

                        "Reset Password",

                        "Restablecer contraseña"

                    ),

                    requestPasswordChange,

                    { variant: "secondary" }

                )

            ),

            settingRow(

                L(

                    "Current Session",

                    "Sesión actual"

                ),

                L(

                    "Sign out of this device.",

                    "Cierra sesión en este dispositivo."

                ),

                A.button(

                    A.t("signOut"),

                    async () => {

                        const confirmed =
                            await A.confirmAction({

                                message: L(

                                    "Sign out of Familia?",

                                    "¿Cerrar sesión de Familia?"

                                )

                            });

                        if (confirmed) {

                            await Auth().signOut();

                        }

                    },

                    { variant: "secondary" }

                )

            ),

            settingRow(

                L(

                    "All Devices",

                    "Todos los dispositivos"

                ),

                L(

                    "Revoke refresh sessions associated with your account.",

                    "Revoca las sesiones asociadas con tu cuenta."

                ),

                A.button(

                    L(

                        "Sign Out All Devices",

                        "Cerrar todas las sesiones"

                    ),

                    signOutAllSessions,

                    { variant: "danger" }

                )

            )

        );

        container.append(panel);

        container.append(

            notice(

                "Never share your password, recovery links, invitation codes or authentication tokens with people you do not trust.",

                "Nunca compartas tu contraseña, enlaces de recuperación, códigos de invitación ni tokens de autenticación con personas que no sean de confianza."

            )

        );

    }

    // ========================================================
    // 12. OWNERSHIP TRANSFER
    // ========================================================

    async function transferOwnership() {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        const [members, familyMembers] =
            await Promise.all([

                getMembers(),

                A.listRecords(

                    "family_members",

                    { limit: 1000 }

                )

            ]);

        assertHousehold(householdId);

        const eligible = members.filter(

            member =>

                member.status === "active" &&

                member.role === "adult" &&

                member.user_id !== A.user.id

        );

        if (!eligible.length) {

            A.toast(

                L(

                    "An active adult member is required before transferring ownership.",

                    "Se requiere un miembro adulto activo antes de transferir la propiedad."

                ),

                "warning"

            );

            return;

        }

        A.openForm({

            title: L(

                "Transfer Household Ownership",

                "Transferir propiedad del hogar"

            ),

            description: L(

                "The selected adult will become the household owner. You will lose owner-level administrative permissions. Only transfer ownership to someone you trust.",

                "El adulto seleccionado será el nuevo propietario. Perderás los permisos administrativos de propietario."

            ),

            fields: [

                select(

                    "new_owner",

                    "New Owner",

                    "Nuevo propietario",

                    eligible.map(member => ({

                        value: member.user_id,

                        label: memberName(

                            member,

                            familyMembers

                        )

                    })),

                    eligible[0].user_id

                ),

                text(

                    "confirmation",

                    "Type TRANSFER OWNERSHIP",

                    "Escribe TRANSFER OWNERSHIP",

                    "",

                    true

                )

            ],

            refresh: false,

            async onSubmit(values) {

                requireOwner();

                assertHousehold(householdId);

                if (

                    values.confirmation !==

                    "TRANSFER OWNERSHIP"

                ) {

                    throw new Error(

                        L(

                            "Enter the exact confirmation phrase.",

                            "Ingresa la frase de confirmación exacta."

                        )

                    );

                }

                await A.rpc(

                    "transfer_household_ownership",

                    {

                        p_household_id: householdId,

                        p_new_owner: values.new_owner

                    }

                );

                await A.refreshHouseholds();

                window.location.reload();

            }

        });

    }

    // ========================================================
    // 13. LEAVE HOUSEHOLD
    // ========================================================

    async function leaveHousehold() {

        if (isOwner()) {

            throw new Error(

                L(

                    "Transfer ownership before leaving this household.",

                    "Transfiere la propiedad antes de abandonar este hogar."

                )

            );

        }

        const householdId =
            A.currentHouseholdId();

        const confirmed = await A.confirmAction({

            title: L(

                "Leave Household",

                "Abandonar hogar"

            ),

            message: L(

                "You will lose access to this household and its shared records. The household itself will not be deleted.",

                "Perderás acceso a este hogar y sus registros compartidos. El hogar no será eliminado."

            ),

            requiredText: "LEAVE HOUSEHOLD"

        });

        if (!confirmed) return;

        assertHousehold(householdId);

        await A.rpc(

            "leave_household",

            {

                p_household_id: householdId

            }

        );

        Utils().setActiveHousehold(null);

        Utils().removePreference(

            Config().storage.activePage

        );

        window.location.replace(

            Utils().pageURL("app.html")

        );

    }

    // ========================================================
    // 14. DELETE HOUSEHOLD
    // ========================================================

    async function deleteHousehold() {

        requireOwner();

        const householdId =
            A.currentHouseholdId();

        const householdName =
            A.household.name;

        const confirmed = await A.confirmAction({

            title: L(

                "Permanently Delete Household",

                "Eliminar hogar permanentemente"

            ),

            message: householdName + " — " +

                L(

                    "This permanently deletes the household and its associated financial records. All members will lose access. Export important records before continuing. This action cannot be undone.",

                    "Esto elimina permanentemente el hogar y sus registros financieros. Todos los miembros perderán acceso. Exporta los registros importantes antes de continuar. Esta acción no se puede deshacer."

                ),

            requiredText: "DELETE HOUSEHOLD"

        });

        if (!confirmed) return;

        requireOwner();

        assertHousehold(householdId);

        await A.rpc(

            "delete_household",

            {

                p_household_id: householdId,

                p_confirmation: "DELETE HOUSEHOLD"

            }

        );

        Utils().setActiveHousehold(null);

        Utils().removePreference(

            Config().storage.activePage

        );

        window.location.replace(

            Utils().pageURL("app.html")

        );

    }

    // ========================================================
    // 15. DATA MANAGEMENT
    // ========================================================

    async function renderDataManagement(container) {

        if (A.canViewFinances()) {

            const exports = section(

                L(

                    "Financial Data",

                    "Datos financieros"

                ),

                L(

                    "Keep copies of important financial information.",

                    "Conserva copias de tu información financiera importante."

                )

            );

            exports.append(

                settingRow(

                    L(

                        "Export Transactions",

                        "Exportar transacciones"

                    ),

                    L(

                        "Export recorded transactions in CSV format.",

                        "Exporta transacciones registradas en formato CSV."

                    ),

                    A.button(

                        L("Open Reports", "Abrir informes"),

                        () => A.navigate("reports"),

                        { variant: "secondary" }

                    )

                ),

                settingRow(

                    L(

                        "Printable Financial Reports",

                        "Informes financieros imprimibles"

                    ),

                    L(

                        "Generate reports and save them as PDF using your browser.",

                        "Genera informes y guárdalos como PDF desde tu navegador."

                    ),

                    A.button(

                        L("Reports", "Informes"),

                        () => A.navigate("reports"),

                        { variant: "secondary" }

                    )

                )

            );

            container.append(exports);

        }

        const danger = section(

            L("Danger Zone", "Zona de peligro"),

            L(

                "Review these actions carefully before continuing.",

                "Revisa estas acciones cuidadosamente antes de continuar."

            )

        );

        danger.classList.add("danger-zone");

        if (isOwner()) {

            danger.append(

                settingRow(

                    L(

                        "Transfer Ownership",

                        "Transferir propiedad"

                    ),

                    L(

                        "Assign household ownership to another active adult member.",

                        "Asigna la propiedad a otro miembro adulto activo."

                    ),

                    A.button(

                        L("Transfer", "Transferir"),

                        transferOwnership,

                        { variant: "danger" }

                    )

                ),

                settingRow(

                    L(

                        "Delete Household",

                        "Eliminar hogar"

                    ),

                    L(

                        "Permanently delete this household and its related data.",

                        "Elimina permanentemente este hogar y sus datos relacionados."

                    ),

                    A.button(

                        L("Delete Household", "Eliminar hogar"),

                        deleteHousehold,

                        { variant: "danger" }

                    )

                )

            );

        } else {

            danger.append(

                settingRow(

                    L(

                        "Leave Household",

                        "Abandonar hogar"

                    ),

                    L(

                        "Remove your access without deleting the shared household.",

                        "Elimina tu acceso sin borrar el hogar compartido."

                    ),

                    A.button(

                        L("Leave", "Abandonar"),

                        leaveHousehold,

                        { variant: "danger" }

                    )

                )

            );

        }

        container.append(danger);

        container.append(

            notice(

                "Deleting a household is different from deleting your personal authentication account. Personal account deletion requires a separately secured administrative process and is not available through this frontend.",

                "Eliminar un hogar es diferente de eliminar tu cuenta personal. La eliminación de cuentas requiere un proceso administrativo seguro que no está disponible en esta interfaz."

            )

        );

    }

    // ========================================================
    // 16. AUDIT HISTORY
    // ========================================================

    async function renderAuditHistory(container) {

        requireOwner();

        const rows = await A.listRecords(

            "audit_logs",

            {

                order: "created_at",

                ascending: false,

                limit: 100

            }

        );

        const panel = section(

            L(

                "Recent Audit History",

                "Historial reciente de auditoría"

            ),

            L(

                "Review up to 100 recent recorded administrative and data events.",

                "Consulta hasta 100 eventos administrativos y de datos recientes."

            )

        );

        panel.append(

            A.table([

                column(

                    "Action",

                    "Acción",

                    "action",

                    row => A.pretty(row.action)

                ),

                column(

                    "Record Type",

                    "Tipo de registro",

                    "table_name",

                    row => A.pretty(row.table_name)

                ),

                column(

                    "Date",

                    "Fecha",

                    "created_at",

                    row => row.created_at

                        ? new Date(row.created_at)
                            .toLocaleString(

                                A.state.language === "es"

                                    ? "es-US"

                                    : "en-US"

                            )

                        : "—"

                )

            ], rows)

        );

        panel.append(

            notice(

                "This view displays events recorded by Familia's database audit system. It is not a complete account-security or external access log.",

                "Esta vista muestra eventos registrados por el sistema de auditoría de Familia. No es un registro completo de seguridad o accesos externos."

            )

        );

        container.append(panel);

    }

    // ========================================================
    // 17. ABOUT FAMILIA
    // ========================================================

    async function renderAbout(container) {

        const panel = section(

            "Familia",

            "BY SCOLA SOFTWARE"

        );

        panel.append(

            A.el(

                "h2",

                "text-primary",

                L(

                    "Financial stability for every family.",

                    "Estabilidad financiera para cada familia."

                )

            ),

            A.el(

                "p",

                "",

                L(

                    "Familia helps households organize their finances, plan for the future, develop financial knowledge and navigate financial challenges.",

                    "Familia ayuda a los hogares a organizar sus finanzas, planificar el futuro, desarrollar conocimientos financieros y superar desafíos."

                )

            ),

            settingRow(

                L("Version", "Versión"),

                Config().version

            ),

            settingRow(

                L("Developer", "Desarrollador"),

                "Scola Software"

            ),

            settingRow(

                L("Pricing", "Precio"),

                L(

                    "Free application",

                    "Aplicación gratuita"

                )

            ),

            settingRow(

                L("Bank Connections", "Conexiones bancarias"),

                L("Not enabled", "No habilitadas")

            ),

            settingRow(

                L("External AI", "IA externa"),

                L(

                    "Not required",

                    "No requerida"

                )

            )

        );

        container.append(panel);

        const disclaimer = section(

            L(

                "Important Information",

                "Información importante"

            )

        );

        disclaimer.append(

            A.el(

                "p",

                "",

                L(

                    "Familia is an educational and financial organization tool. It does not provide banking, investment management, tax preparation, legal representation or personalized professional financial services.",

                    "Familia es una herramienta educativa y de organización financiera. No ofrece servicios bancarios, gestión de inversiones, preparación de impuestos, representación legal ni asesoría financiera profesional personalizada."

                )

            ),

            A.el(

                "p",

                "",

                L(

                    "Calculations, forecasts and recommendations are estimates based on recorded information. Verify important financial decisions independently.",

                    "Los cálculos, proyecciones y recomendaciones son estimaciones basadas en la información registrada. Verifica independientemente las decisiones financieras importantes."

                )

            ),

            A.el(

                "p",

                "muted",

                "© " +

                new Date().getFullYear() +

                " Scola Software"

            )

        );

        container.append(disclaimer);

    }

    // ========================================================
    // 18. SETTINGS NAVIGATION
    // ========================================================

    function getTabs() {

        const tabs = [

            {

                id: "profile",

                label: L("My Profile", "Mi perfil"),

                render: renderProfile

            },

            {

                id: "preferences",

                label: L("Appearance & Language", "Apariencia e idioma"),

                render: renderPreferences

            },

            {

                id: "household",

                label: L("Household", "Hogar"),

                render: renderHousehold

            },

            {

                id: "members",

                label: L("Members & Roles", "Miembros y roles"),

                render: renderMembers

            },

            {

                id: "invitations",

                label: L("Invitations", "Invitaciones"),

                render: renderInvitations

            },

            {

                id: "notifications",

                label: L("Notifications", "Notificaciones"),

                render: renderNotificationSettings

            },

            {

                id: "security",

                label: L("Account Security", "Seguridad"),

                render: renderSecurity

            },

            {

                id: "data",

                label: L("Data Management", "Gestión de datos"),

                render: renderDataManagement

            },

            {

                id: "about",

                label: L("About Familia", "Acerca de Familia"),

                render: renderAbout

            }

        ];

        if (A.canViewFinances()) {

            tabs.splice(

                3,

                0,

                {

                    id: "financial",

                    label: L(

                        "Financial Preferences",

                        "Preferencias financieras"

                    ),

                    render: renderFinancialSettings

                },

                {

                    id: "categories",

                    label: L(

                        "Categories",

                        "Categorías"

                    ),

                    render: renderCategories

                }

            );

        }

        if (isOwner()) {

            tabs.splice(

                tabs.length - 1,

                0,

                {

                    id: "audit",

                    label: L(

                        "Audit History",

                        "Historial de auditoría"

                    ),

                    render: renderAuditHistory

                }

            );

        }

        return tabs;

    }

    function registerSettings() {

        A.registerPage("settings", {

            title: () => L(

                "Settings",

                "Configuración"

            ),

            subtitle: () => L(

                "Manage your account, household and application preferences.",

                "Administra tu cuenta, hogar y preferencias."

            ),

            async render(context) {

                const tabs = getTabs();

                if (

                    !tabs.some(

                        tab => tab.id === activeTab

                    )

                ) {

                    activeTab = "profile";

                }

                const layout = A.el(

                    "div",

                    "settings-layout"

                );

                const navigation = A.el(

                    "nav",

                    "settings-navigation"

                );

                navigation.setAttribute(

                    "aria-label",

                    L(

                        "Settings navigation",

                        "Navegación de configuración"

                    )

                );

                const content = A.el(

                    "div",

                    "settings-content"

                );

                let renderId = 0;

                async function renderTab(tab) {

                    activeTab = tab.id;

                    const currentRender = ++renderId;

                    Array.from(

                        navigation.querySelectorAll("button")

                    ).forEach(control => {

                        const active =

                            control.dataset.settingsTab ===

                            tab.id;

                        control.classList.toggle(

                            "active",

                            active

                        );

                        control.setAttribute(

                            "aria-pressed",

                            String(active)

                        );

                    });

                    A.clear(content);

                    const loading = A.el(

                        "div",

                        "page-loading"

                    );

                    loading.append(

                        A.el(

                            "div",

                            "loading-spinner"

                        ),

                        A.el(

                            "span",

                            "",

                            A.t("loading")

                        )

                    );

                    content.append(loading);

                    const temporary = A.el("div");

                    try {

                        await tab.render(temporary);

                        if (

                            currentRender !== renderId ||

                            !context.isCurrent()

                        ) return;

                        content.replaceChildren(

                            ...temporary.childNodes

                        );

                    } catch (error) {

                        if (

                            currentRender !== renderId ||

                            !context.isCurrent()

                        ) return;

                        A.clear(content);

                        content.append(

                            A.el(

                                "p",

                                "message error",

                                A.safeError(error)

                            )

                        );

                        console.error(

                            "Familia settings error:",

                            tab.id,

                            error

                        );

                    }

                }

                tabs.forEach(tab => {

                    const control = A.el(

                        "button",

                        "",

                        tab.label

                    );

                    control.type = "button";

                    control.dataset.settingsTab = tab.id;

                    control.addEventListener(

                        "click",

                        () => renderTab(tab)

                    );

                    navigation.append(control);

                });

                layout.append(

                    navigation,

                    content

                );

                context.content.append(layout);

                await renderTab(

                    tabs.find(

                        tab => tab.id === activeTab

                    ) || tabs[0]

                );

            }

        });

    }

    // ========================================================
    // 19. MODULE REGISTRATION
    // ========================================================

    function register(app) {

        A = app;

        registerSettings();

    }

    // ========================================================
    // 20. PUBLIC SETTINGS INTERFACE
    // ========================================================

    window.FamiliaSettings = Object.freeze({

        register,

        openProfileEditor,

        openHouseholdEditor,

        createInvitation,

        openCategoryEditor,

        requestPasswordChange,

        transferOwnership,

        leaveHousehold,

        deleteHousehold

    });

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE SETTINGS MODULE
// ============================================================
