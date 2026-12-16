
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: planning.js
// Family organization and future planning
// ============================================================

(function () {
    "use strict";

    let A;

    const $ = id => document.getElementById(id);
    const L = (en, es) => A.localize(en, es);
    const M = value => A.money(value);
    const today = () => window.FamiliaUtils.today();

    const F = () => window.FamiliaFinance;

    const frequencies = [
        "weekly", "biweekly", "semimonthly",
        "monthly", "quarterly", "annual"
    ];

    // ========================================================
    // 1. SHARED FORM COMPONENTS
    // ========================================================

    function text(name, en, es, required = false, value = "") {
        return {
            name,
            label: L(en, es),
            type: "text",
            required,
            value,
            maxLength: 200
        };
    }

    function num(
        name, en, es, value = 0,
        min = 0, max = 1000000000, step = 0.01
    ) {
        return {
            name,
            label: L(en, es),
            type: "number",
            required: true,
            value,
            min,
            max,
            step
        };
    }

    function select(
        name, en, es, options,
        value = null, required = true
    ) {
        return {
            name,
            label: L(en, es),
            type: "select",
            options: options.map(option =>
                typeof option === "string"
                    ? {
                        value: option,
                        label: A.t(option, A.pretty(option))
                    }
                    : option
            ),
            value,
            required
        };
    }

    function date(
        name, en, es,
        value = null, required = false
    ) {
        return {
            name,
            label: L(en, es),
            type: "date",
            value,
            required
        };
    }

    function check(name, en, es, value = false) {
        return {
            name,
            label: L(en, es),
            type: "checkbox",
            value
        };
    }

    function textarea(
        name = "notes",
        en = "Notes",
        es = "Notas"
    ) {
        return {
            name,
            label: L(en, es),
            type: "textarea",
            fullWidth: true
        };
    }

    function color() {
        return {
            name: "color",
            label: L("Color", "Color"),
            type: "color",
            value: "#56816C"
        };
    }

    function status(options, value) {
        return select(
            "status", "Status", "Estado",
            options, value
        );
    }

    function priority() {
        return select(
            "priority", "Priority", "Prioridad",
            ["low", "medium", "high"], "medium"
        );
    }

    async function memberField(required = false) {

        return select(
            "family_member_id",
            "Family Member",
            "Miembro de familia",
            await F().familyOptions(),
            null,
            required
        );

    }

    function col(en, es, key, render = null) {
        return {
            label: L(en, es),
            key,
            render
        };
    }

    function moneyCol(en, es, key) {
        return {
            ...col(en, es, key, row => M(row[key])),
            numeric: true
        };
    }

    function dateCol(en, es, key) {
        return col(en, es, key, row => A.date(row[key]));
    }

    function enumCol(en, es, key) {
        return col(
            en, es, key,
            row => A.t(row[key], A.pretty(row[key]))
        );
    }

    function statusCol() {
        return col(
            "Status", "Estado", "status",
            row => A.badge(row.status)
        );
    }

    function metrics(items) {

        const grid = A.el("div", "metrics-grid");

        items.forEach(([label, value, caption]) => {
            grid.append(A.metric(label, value, caption));
        });

        return grid;

    }

    function validateDates(values, start, end) {

        if (
            values[start] &&
            values[end] &&
            values[end] < values[start]
        ) {
            throw new Error(
                L(
                    "The end date must follow the start date.",
                    "La fecha final debe ser posterior a la inicial."
                )
            );
        }

    }

    // ========================================================
    // 2. SAFE RECORD EDITING
    // ========================================================

    async function edit(spec, record = null, extra = {}) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const fields = await spec.fields(record);

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        A.openForm({

            title: (
                record
                    ? L("Edit ", "Editar ")
                    : L("Add ", "Agregar ")
            ) + spec.singular(),

            fields: fields.map(field => ({
                ...field,
                value: record &&
                    Object.hasOwn(record, field.name)
                        ? record[field.name]
                        : field.value
            })),

            async onSubmit(values) {

                if (spec.validate) {
                    await spec.validate(values, record);
                }

                if (record) {

                    await A.updateRecord(
                        spec.table,
                        record.id,
                        values
                    );

                } else {

                    await A.createRecord(
                        spec.table,
                        { ...values, ...extra }
                    );

                }

            }

        });

    }

    async function remove(spec, record) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const accepted = await A.confirmAction({

            title: L("Delete Record", "Eliminar registro"),

            message: L(
                "Permanently delete this record? Related records may also be affected.",
                "¿Eliminar este registro permanentemente? Otros registros relacionados podrían verse afectados."
            )

        });

        if (
            !accepted ||
            householdId !== A.currentHouseholdId()
        ) return;

        await A.deleteRecord(spec.table, record.id);

        A.toast(A.t("deleted"));

        await A.refresh();

    }

    function actions(spec, row) {

        const result = [];

        if (spec.readActions) {
            result.push(...spec.readActions(row));
        }

        if (A.canWrite()) {

            result.push(
                A.button(
                    A.t("edit"),
                    () => edit(spec, row),
                    { variant: "secondary", small: true }
                )
            );

            if (spec.writeActions) {
                result.push(...spec.writeActions(row));
            }

            if (spec.allowDelete !== false) {

                result.push(
                    A.button(
                        A.t("delete"),
                        () => remove(spec, row),
                        { variant: "danger", small: true }
                    )
                );

            }

        }

        return result;

    }

    // ========================================================
    // 3. REUSABLE RECORD PAGES
    // ========================================================

    function registerRecords(page, spec) {

        A.registerPage(page, {

            title: spec.title,

            subtitle: spec.subtitle,

            async render(context) {

                if (
                    !A.canViewFinances() &&
                    !spec.allowLimited
                ) return;

                const rows = await A.listRecords(
                    spec.table,
                    {
                        order: spec.order || "created_at",
                        ascending: spec.ascending ?? false,
                        filters: spec.filters || {},
                        limit: 1000
                    }
                );

                if (!context.isCurrent()) return;

                if (A.canWrite()) {

                    context.actions.append(
                        A.button(
                            L("Add ", "Agregar ") +
                                spec.singular(),
                            () => edit(spec),
                            { writeOnly: true }
                        )
                    );

                }

                if (spec.summary) {

                    const summary = await spec.summary(rows);

                    if (!context.isCurrent()) return;

                    context.content.append(summary);

                }

                const panel = A.panel(spec.title());

                const toolbar = A.el("div", "toolbar");

                const search = A.el("input");

                search.type = "search";

                search.placeholder = L(
                    "Search records...",
                    "Buscar registros..."
                );

                search.setAttribute(
                    "aria-label",
                    search.placeholder
                );

                toolbar.append(search);

                const list = A.el("div");

                const columns =
                    typeof spec.columns === "function"
                        ? await spec.columns()
                        : spec.columns;

                let pageIndex = 0;

                function renderList() {

                    const term =
                        search.value.trim().toLowerCase();

                    const filtered = rows.filter(row =>
                        Object.values(row).some(value =>
                            typeof value !== "object" &&
                            String(value ?? "")
                                .toLowerCase()
                                .includes(term)
                        )
                    );

                    const visible = filtered.slice(
                        pageIndex * 50,
                        pageIndex * 50 + 50
                    );

                    A.clear(list);

                    list.append(
                        A.table(
                            columns,
                            visible,
                            row => actions(spec, row)
                        )
                    );

                    const pagination =
                        A.el("div", "pagination");

                    pagination.append(

                        A.el(
                            "span",
                            "",
                            filtered.length + " " +
                            L("records", "registros")
                        ),

                        A.button(
                            L("Previous", "Anterior"),
                            () => {
                                pageIndex =
                                    Math.max(0, pageIndex - 1);
                                renderList();
                            },
                            {
                                variant: "secondary",
                                small: true
                            }
                        ),

                        A.button(
                            L("Next", "Siguiente"),
                            () => {
                                if (
                                    (pageIndex + 1) * 50 <
                                    filtered.length
                                ) {
                                    pageIndex++;
                                    renderList();
                                }
                            },
                            {
                                variant: "secondary",
                                small: true
                            }
                        )

                    );

                    list.append(pagination);

                }

                search.addEventListener("input", () => {
                    pageIndex = 0;
                    renderList();
                });

                panel.append(toolbar, list);

                if (rows.length === 1000) {

                    panel.append(
                        A.el(
                            "p",
                            "helper-text",
                            L(
                                "Showing up to 1,000 records.",
                                "Se muestran hasta 1,000 registros."
                            )
                        )
                    );

                }

                context.content.append(panel);

                renderList();

                if (spec.additional) {
                    await spec.additional(context);
                }

            }

        });

    }

    // ========================================================
    // 4. CHILD RECORD MANAGEMENT
    // ========================================================

    async function childRecords(parent, spec, foreignKey) {

        const householdId = A.currentHouseholdId();

        const rows = await A.listRecords(
            spec.table,
            {
                filters: {
                    [foreignKey]: parent.id
                },
                limit: 1000
            }
        );

        const columns =
            typeof spec.columns === "function"
                ? await spec.columns()
                : spec.columns;

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        const content = A.el("div");

        content.append(

            A.table(columns, rows, row => {

                const result = [];

                if (spec.readActions) {
                    result.push(...spec.readActions(row));
                }

                if (A.canWrite()) {

                    result.push(

                        A.button(
                            A.t("edit"),
                            () => {
                                $("detailDialog").close();
                                return edit(spec, row);
                            },
                            {
                                variant: "secondary",
                                small: true
                            }
                        ),

                        A.button(
                            A.t("delete"),
                            async () => {
                                $("detailDialog").close();
                                await remove(spec, row);
                            },
                            {
                                variant: "danger",
                                small: true
                            }
                        )

                    );

                }

                return result;

            })

        );

        const controls = [];

        if (A.canWrite()) {

            controls.push(

                A.button(
                    L("Add ", "Agregar ") + spec.singular(),
                    () => {

                        $("detailDialog").close();

                        return edit(
                            spec,
                            null,
                            { [foreignKey]: parent.id }
                        );

                    }
                )

            );

        }

        A.openDetails(
            parent.name || spec.singular(),
            content,
            controls
        );

    }

    // ========================================================
    // 5. FAMILY MEMBERS
    // ========================================================

    function familySpec() {

        return {

            table: "family_members",

            title: () =>
                L("Family Members", "Miembros de familia"),

            singular: () =>
                L("Family Member", "Miembro de familia"),

            subtitle: () => L(
                "Organize your household and its responsibilities.",
                "Organiza tu hogar y sus responsabilidades."
            ),

            allowLimited: true,

            allowDelete: false,

            order: "full_name",

            ascending: true,

            async fields() {

                return [

                    text(
                        "full_name",
                        "Full Name",
                        "Nombre completo",
                        true
                    ),

                    select(
                        "relationship",
                        "Relationship",
                        "Parentesco",
                        [
                            "self", "spouse", "partner",
                            "parent", "child", "grandparent",
                            "dependent", "other"
                        ],
                        "child"
                    ),

                    select(
                        "age_group",
                        "Age Group",
                        "Grupo de edad",
                        [
                            "child", "teen", "adult", "senior"
                        ],
                        "adult"
                    ),

                    {
                        name: "avatar_color",
                        label: L("Profile Color", "Color de perfil"),
                        type: "color",
                        value: "#56816C"
                    },

                    check(
                        "is_dependent",
                        "Dependent",
                        "Dependiente"
                    ),

                    check(
                        "is_active",
                        "Active Family Member",
                        "Miembro activo",
                        true
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col(
                        "Name",
                        "Nombre",
                        "full_name"
                    ),

                    enumCol(
                        "Relationship",
                        "Parentesco",
                        "relationship"
                    ),

                    enumCol(
                        "Age Group",
                        "Edad",
                        "age_group"
                    ),

                    col(
                        "Active",
                        "Activo",
                        "is_active",
                        row => A.badge(
                            row.is_active
                                ? "active"
                                : "inactive"
                        )
                    )

                ];

            }

        };

    }

    // ========================================================
    // 6. FAMILY ACTIVITIES
    // ========================================================

    function activitySpec() {

        return {

            table: "activities",

            title: () =>
                L("Activities", "Actividades"),

            singular: () =>
                L("Activity", "Actividad"),

            subtitle: () => L(
                "Track school, sports, memberships and family activity costs.",
                "Registra actividades escolares, deportivas y sus costos."
            ),

            allowLimited: true,

            async fields() {

                return [

                    text(
                        "name",
                        "Activity Name",
                        "Nombre de actividad",
                        true
                    ),

                    await memberField(),

                    select(
                        "activity_type",
                        "Activity Type",
                        "Tipo de actividad",
                        [
                            "sports", "school", "club",
                            "music", "dance", "arts",
                            "religious", "fitness",
                            "membership", "education",
                            "volunteering", "other"
                        ],
                        "sports"
                    ),

                    text(
                        "organization",
                        "Organization",
                        "Organización"
                    ),

                    text("location", "Location", "Ubicación"),

                    text(
                        "contact_name",
                        "Contact Name",
                        "Persona de contacto"
                    ),

                    {
                        name: "contact_email",
                        label: L("Contact Email", "Correo"),
                        type: "email"
                    },

                    text(
                        "contact_phone",
                        "Contact Phone",
                        "Teléfono"
                    ),

                    num(
                        "registration_cost",
                        "Registration Cost",
                        "Costo de inscripción"
                    ),

                    num(
                        "recurring_cost",
                        "Recurring Cost",
                        "Costo recurrente"
                    ),

                    select(
                        "billing_frequency",
                        "Billing Frequency",
                        "Frecuencia de pago",
                        frequencies,
                        "monthly"
                    ),

                    num(
                        "equipment_budget",
                        "Equipment Budget",
                        "Presupuesto de equipo"
                    ),

                    num(
                        "transportation_budget",
                        "Transportation Budget",
                        "Presupuesto de transporte"
                    ),

                    num(
                        "additional_budget",
                        "Additional Budget",
                        "Presupuesto adicional"
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today()
                    ),

                    date(
                        "end_date",
                        "End Date",
                        "Fecha final"
                    ),

                    date(
                        "next_payment_date",
                        "Next Payment",
                        "Próximo pago"
                    ),

                    textarea(
                        "schedule_details",
                        "Schedule",
                        "Horario"
                    ),

                    check(
                        "is_essential",
                        "Essential Activity",
                        "Actividad esencial"
                    ),

                    status(
                        [
                            "planned", "active", "paused",
                            "completed", "cancelled"
                        ],
                        "active"
                    ),

                    color(),

                    textarea()

                ];

            },

            validate(values) {
                validateDates(values, "start_date", "end_date");
            },

            columns() {

                const columns = [

                    col("Activity", "Actividad", "name"),

                    enumCol(
                        "Type",
                        "Tipo",
                        "activity_type"
                    ),

                    col(
                        "Organization",
                        "Organización",
                        "organization"
                    ),

                    statusCol()

                ];

                if (A.canViewFinances()) {

                    columns.splice(
                        3, 0,

                        moneyCol(
                            "Recurring Cost",
                            "Costo recurrente",
                            "recurring_cost"
                        ),

                        dateCol(
                            "Next Payment",
                            "Próximo pago",
                            "next_payment_date"
                        )
                    );

                }

                return columns;

            },

            async additional(context) {

                if (!A.canViewFinances()) return;

                const rows = await A.listRecords(
                    "v_activity_costs",
                    { limit: 1000 }
                );

                if (!context.isCurrent()) return;

                const panel = A.panel(
                    L("Activity Cost Overview", "Resumen de costos")
                );

                panel.classList.add("mt-4");

                panel.append(

                    A.table([

                        col(
                            "Activity",
                            "Actividad",
                            "name",
                            row =>
                                row.name ||
                                row.activity_name ||
                                "—"
                        ),

                        col(
                            "Estimated Monthly Cost",
                            "Costo mensual estimado",
                            "monthly_cost",
                            row => M(
                                row.monthly_cost ??
                                row.estimated_monthly_cost ??
                                row.monthly_recurring_cost
                            )
                        )

                    ], rows)

                );

                context.content.append(panel);

            }

        };

    }

    // ========================================================
    // 7. EVENTS AND VACATIONS
    // ========================================================

    function eventBudgetSpec() {

        return {

            table: "event_budget_items",

            singular: () =>
                L("Budget Item", "Partida del presupuesto"),

            async fields() {

                return [

                    text(
                        "name",
                        "Item Name",
                        "Nombre",
                        true
                    ),

                    text(
                        "item_type",
                        "Item Type",
                        "Tipo",
                        true,
                        "other"
                    ),

                    select(
                        "category_id",
                        "Expense Category",
                        "Categoría de gasto",
                        await F().categoryOptions("expense"),
                        null,
                        false
                    ),

                    num(
                        "estimated_amount",
                        "Estimated Cost",
                        "Costo estimado"
                    ),

                    date(
                        "due_date",
                        "Due Date",
                        "Fecha de vencimiento"
                    ),

                    priority(),

                    status(
                        ["planned", "confirmed", "cancelled"],
                        "planned"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Item", "Artículo", "name"),

                    moneyCol(
                        "Estimated Cost",
                        "Costo estimado",
                        "estimated_amount"
                    ),

                    dateCol(
                        "Due Date",
                        "Vencimiento",
                        "due_date"
                    ),

                    statusCol()

                ];

            }

        };

    }

    function eventParticipantSpec() {

        return {

            table: "event_participants",

            singular: () =>
                L("Participant", "Participante"),

            async fields() {

                return [

                    await memberField(true),

                    num(
                        "estimated_cost",
                        "Estimated Cost",
                        "Costo estimado"
                    ),

                    select(
                        "attendance_status",
                        "Attendance",
                        "Asistencia",
                        [
                            "planned", "confirmed",
                            "attended", "not_attending"
                        ],
                        "planned"
                    ),

                    textarea()

                ];

            },

            async columns() {

                const members = await F().familyOptions();

                return [

                    col(
                        "Family Member",
                        "Miembro de familia",
                        "family_member_id",
                        row => members.find(
                            item =>
                                item.value === row.family_member_id
                        )?.label || "—"
                    ),

                    moneyCol(
                        "Estimated Cost",
                        "Costo estimado",
                        "estimated_cost"
                    ),

                    enumCol(
                        "Attendance",
                        "Asistencia",
                        "attendance_status"
                    )

                ];

            }

        };

    }

    function eventSpec() {

        return {

            table: "events",

            title: () =>
                L("Events & Vacations", "Eventos y vacaciones"),

            singular: () =>
                L("Event", "Evento"),

            subtitle: () => L(
                "Plan memorable family experiences within your budget.",
                "Planifica experiencias familiares dentro de tu presupuesto."
            ),

            order: "start_date",

            ascending: true,

            async fields() {

                return [

                    text(
                        "name",
                        "Event Name",
                        "Nombre del evento",
                        true
                    ),

                    select(
                        "event_type",
                        "Event Type",
                        "Tipo de evento",
                        [
                            "vacation", "birthday", "holiday",
                            "theme_park", "anniversary",
                            "graduation", "wedding",
                            "family_outing", "school_event",
                            "religious_event", "celebration",
                            "other"
                        ],
                        "vacation"
                    ),

                    text(
                        "location",
                        "Destination",
                        "Destino"
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial"
                    ),

                    date(
                        "end_date",
                        "End Date",
                        "Fecha final"
                    ),

                    date(
                        "savings_deadline",
                        "Savings Deadline",
                        "Fecha límite de ahorro"
                    ),

                    num(
                        "estimated_budget",
                        "Estimated Budget",
                        "Presupuesto estimado"
                    ),

                    num(
                        "opening_saved_amount",
                        "Already Saved",
                        "Ahorro inicial"
                    ),

                    priority(),

                    status(
                        [
                            "idea", "planned", "saving",
                            "booked", "in_progress",
                            "completed", "cancelled"
                        ],
                        "planned"
                    ),

                    color(),

                    textarea(
                        "description",
                        "Description",
                        "Descripción"
                    ),

                    textarea()

                ];

            },

            validate(values) {
                validateDates(values, "start_date", "end_date");
            },

            columns() {

                return [

                    col("Event", "Evento", "name"),

                    col("Location", "Ubicación", "location"),

                    dateCol(
                        "Start Date",
                        "Fecha inicial",
                        "start_date"
                    ),

                    moneyCol(
                        "Budget",
                        "Presupuesto",
                        "estimated_budget"
                    ),

                    moneyCol(
                        "Opening Savings",
                        "Ahorro inicial",
                        "opening_saved_amount"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Budget", "Presupuesto"),
                        () => childRecords(
                            row,
                            eventBudgetSpec(),
                            "event_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Participants", "Participantes"),
                        () => childRecords(
                            row,
                            eventParticipantSpec(),
                            "event_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    // ========================================================
    // 8. ALLOWANCES
    // ========================================================

    function allowancePaymentSpec() {

        return {

            table: "allowance_payments",

            singular: () =>
                L("Allowance Payment", "Pago de mesada"),

            async fields() {

                return [

                    date(
                        "scheduled_date",
                        "Scheduled Date",
                        "Fecha programada",
                        today(),
                        true
                    ),

                    date(
                        "payment_date",
                        "Payment Date",
                        "Fecha de pago"
                    ),

                    num(
                        "amount",
                        "Total Amount",
                        "Monto total"
                    ),

                    num(
                        "savings_amount",
                        "Savings",
                        "Ahorro"
                    ),

                    num(
                        "giving_amount",
                        "Giving",
                        "Donaciones"
                    ),

                    status(
                        ["pending", "paid", "skipped", "cancelled"],
                        "pending"
                    ),

                    textarea()

                ];

            },

            validate(values) {

                if (
                    values.savings_amount +
                    values.giving_amount >
                    values.amount
                ) {

                    throw new Error(
                        L(
                            "Savings and giving cannot exceed the allowance.",
                            "El ahorro y las donaciones no pueden superar la mesada."
                        )
                    );

                }

            },

            columns() {

                return [

                    dateCol(
                        "Scheduled",
                        "Programado",
                        "scheduled_date"
                    ),

                    moneyCol("Amount", "Monto", "amount"),

                    moneyCol(
                        "Savings",
                        "Ahorro",
                        "savings_amount"
                    ),

                    moneyCol(
                        "Giving",
                        "Donaciones",
                        "giving_amount"
                    ),

                    statusCol()

                ];

            }

        };

    }

    function allowanceSpec() {

        return {

            table: "allowances",

            title: () =>
                L("Allowances & Chores", "Mesadas y tareas"),

            singular: () =>
                L("Allowance", "Mesada"),

            subtitle: () => L(
                "Teach financial responsibility through allowances, savings and chores.",
                "Enseña responsabilidad financiera mediante mesadas, ahorro y tareas."
            ),

            allowLimited: true,

            async fields() {

                return [

                    text(
                        "name",
                        "Allowance Name",
                        "Nombre de mesada",
                        true
                    ),

                    await memberField(true),

                    num(
                        "amount",
                        "Allowance Amount",
                        "Monto"
                    ),

                    select(
                        "frequency",
                        "Frequency",
                        "Frecuencia",
                        frequencies,
                        "weekly"
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today()
                    ),

                    date(
                        "end_date",
                        "End Date",
                        "Fecha final"
                    ),

                    date(
                        "next_payment_date",
                        "Next Payment",
                        "Próximo pago"
                    ),

                    num(
                        "savings_percentage",
                        "Savings (%)",
                        "Ahorro (%)",
                        10, 0, 100
                    ),

                    num(
                        "giving_percentage",
                        "Giving (%)",
                        "Donaciones (%)",
                        10, 0, 100
                    ),

                    check(
                        "requires_tasks",
                        "Requires Completed Chores",
                        "Requiere tareas completadas"
                    ),

                    status(
                        [
                            "active", "paused",
                            "completed", "cancelled"
                        ],
                        "active"
                    ),

                    textarea()

                ];

            },

            validate(values) {

                validateDates(values, "start_date", "end_date");

                if (
                    values.savings_percentage +
                    values.giving_percentage > 100
                ) {

                    throw new Error(
                        L(
                            "Savings and giving cannot exceed 100%.",
                            "El ahorro y las donaciones no pueden superar el 100%."
                        )
                    );

                }

            },

            columns() {

                return [

                    col("Allowance", "Mesada", "name"),

                    moneyCol("Amount", "Monto", "amount"),

                    enumCol(
                        "Frequency",
                        "Frecuencia",
                        "frequency"
                    ),

                    dateCol(
                        "Next Payment",
                        "Próximo pago",
                        "next_payment_date"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Payments", "Pagos"),
                        () => childRecords(
                            row,
                            allowancePaymentSpec(),
                            "allowance_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            additional: renderFamilyTasks

        };

    }

    // ========================================================
    // 9. FAMILY CHORES AND TASKS
    // ========================================================

    function taskSpec() {

        return {

            table: "family_tasks",

            singular: () =>
                L("Family Task", "Tarea familiar"),

            async fields() {

                return [

                    text(
                        "title",
                        "Task Title",
                        "Título de tarea",
                        true
                    ),

                    await memberField(true),

                    select(
                        "allowance_id",
                        "Linked Allowance",
                        "Mesada vinculada",
                        await F().referenceOptions("allowances"),
                        null,
                        false
                    ),

                    num(
                        "reward_amount",
                        "Optional Reward",
                        "Recompensa opcional"
                    ),

                    date(
                        "due_date",
                        "Due Date",
                        "Fecha límite"
                    ),

                    status(
                        [
                            "pending", "in_progress",
                            "completed", "approved",
                            "cancelled"
                        ],
                        "pending"
                    ),

                    textarea(
                        "description",
                        "Task Description",
                        "Descripción de tarea"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Task", "Tarea", "title"),

                    dateCol(
                        "Due Date",
                        "Fecha límite",
                        "due_date"
                    ),

                    moneyCol(
                        "Reward",
                        "Recompensa",
                        "reward_amount"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                if (
                    A.state.household.role !== "limited" ||
                    !["pending", "in_progress"].includes(row.status)
                ) return [];

                return [

                    A.button(
                        L("Complete", "Completar"),
                        async () => {

                            await A.rpc(
                                "complete_family_task",
                                { p_task_id: row.id }
                            );

                            A.toast(A.t("saved"));

                            await A.refresh();

                        },
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            writeActions(row) {

                if (row.status !== "completed") return [];

                return [

                    A.button(
                        L("Approve", "Aprobar"),
                        async () => {

                            await A.updateRecord(
                                "family_tasks",
                                row.id,
                                { status: "approved" }
                            );

                            A.toast(A.t("saved"));

                            await A.refresh();

                        },
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    async function renderFamilyTasks(context) {

        const spec = taskSpec();

        const rows = await A.listRecords(
            "family_tasks",
            {
                order: "due_date",
                limit: 1000
            }
        );

        if (!context.isCurrent()) return;

        const panel = A.panel(
            L("Family Chores & Tasks", "Tareas familiares")
        );

        panel.classList.add("mt-4");

        if (A.canWrite()) {

            panel.append(
                A.button(
                    L("Add Task", "Agregar tarea"),
                    () => edit(spec)
                )
            );

        }

        panel.append(

            A.el(
                "p",
                "helper-text mt-2",
                L(
                    "Task rewards and allowance payments must be recorded separately.",
                    "Las recompensas y los pagos de mesadas se registran por separado."
                )
            ),

            A.table(
                spec.columns(),
                rows,
                row => actions(spec, row)
            )

        );

        context.content.append(panel);

    }

    // ========================================================
    // 10. FAMILY CALENDAR
    // ========================================================

    function calendarSpec() {

        return {

            table: "calendar_events",

            singular: () =>
                L("Calendar Event", "Evento de calendario"),

            async fields() {

                return [

                    text(
                        "title",
                        "Event Title",
                        "Título del evento",
                        true
                    ),

                    await memberField(),

                    select(
                        "event_type",
                        "Event Type",
                        "Tipo de evento",
                        [
                            "personal", "activity", "event",
                            "bill", "payday", "appointment",
                            "school", "reminder", "savings",
                            "debt", "other"
                        ],
                        "personal"
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today(),
                        true
                    ),

                    date(
                        "end_date",
                        "End Date",
                        "Fecha final"
                    ),

                    {
                        name: "start_time",
                        label: L("Start Time", "Hora inicial"),
                        type: "time"
                    },

                    {
                        name: "end_time",
                        label: L("End Time", "Hora final"),
                        type: "time"
                    },

                    check("all_day", "All Day", "Todo el día", true),

                    text("location", "Location", "Ubicación"),

                    num(
                        "estimated_cost",
                        "Estimated Cost",
                        "Costo estimado"
                    ),

                    check(
                        "reminder_enabled",
                        "Enable Reminder",
                        "Activar recordatorio"
                    ),

                    num(
                        "reminder_days",
                        "Reminder Days",
                        "Días de recordatorio",
                        1, 0, 365, 1
                    ),

                    color(),

                    status(
                        ["scheduled", "completed", "cancelled"],
                        "scheduled"
                    ),

                    textarea(
                        "description",
                        "Description",
                        "Descripción"
                    )

                ];

            },

            validate(values) {

                validateDates(values, "start_date", "end_date");

                if (values.all_day) {
                    values.start_time = null;
                    values.end_time = null;
                }

            }

        };

    }

    function dateKey(value) {

        return value.getFullYear() + "-" +
            String(value.getMonth() + 1).padStart(2, "0") +
            "-" +
            String(value.getDate()).padStart(2, "0");

    }

    function registerCalendar() {

        A.registerPage("calendar", {

            title: () => L("Calendar", "Calendario"),

            subtitle: () => L(
                "See family activities, payments and important dates.",
                "Consulta actividades, pagos y fechas importantes."
            ),

            async render(context) {

                if (A.canWrite()) {

                    context.actions.append(
                        A.button(
                            L("Add Event", "Agregar evento"),
                            () => edit(calendarSpec())
                        )
                    );

                }

                const limited =
                    context.household.role === "limited";

                const rows = limited

                    ? await A.listRecords(
                        "calendar_events",
                        { limit: 1000 }
                    )

                    : await A.listRecords(
                        "v_family_calendar",
                        {
                            order: "event_date",
                            limit: 1000
                        }
                    );

                if (!context.isCurrent()) return;

                const records = rows.map(row => ({
                    ...row,
                    event_date:
                        row.event_date || row.start_date
                }));

                const panel = A.el("article", "panel");

                let month = new Date();

                month.setDate(1);

                function renderMonth() {

                    A.clear(panel);

                    const header = A.el(
                        "div",
                        "calendar-header"
                    );

                    const title = new Intl.DateTimeFormat(
                        A.state.language === "es"
                            ? "es-US"
                            : "en-US",
                        {
                            month: "long",
                            year: "numeric"
                        }
                    ).format(month);

                    header.append(

                        A.button(
                            "‹",
                            () => {

                                month = new Date(
                                    month.getFullYear(),
                                    month.getMonth() - 1,
                                    1
                                );

                                renderMonth();

                            },
                            { variant: "secondary" }
                        ),

                        A.el("h2", "", title),

                        A.button(
                            "›",
                            () => {

                                month = new Date(
                                    month.getFullYear(),
                                    month.getMonth() + 1,
                                    1
                                );

                                renderMonth();

                            },
                            { variant: "secondary" }
                        )

                    );

                    const grid = A.el(
                        "div",
                        "calendar-grid"
                    );

                    const days = A.state.language === "es"

                        ? [
                            "Dom", "Lun", "Mar", "Mié",
                            "Jue", "Vie", "Sáb"
                        ]

                        : [
                            "Sun", "Mon", "Tue", "Wed",
                            "Thu", "Fri", "Sat"
                        ];

                    days.forEach(day => {

                        grid.append(
                            A.el(
                                "div",
                                "calendar-weekday",
                                day
                            )
                        );

                    });

                    const firstDay = new Date(
                        month.getFullYear(),
                        month.getMonth(),
                        1 - month.getDay()
                    );

                    for (let i = 0; i < 42; i++) {

                        const current = new Date(
                            firstDay.getFullYear(),
                            firstDay.getMonth(),
                            firstDay.getDate() + i
                        );

                        const key = dateKey(current);

                        const cell = A.el(
                            "div",
                            "calendar-day"
                        );

                        if (
                            current.getMonth() !==
                            month.getMonth()
                        ) {
                            cell.classList.add("outside-month");
                        }

                        if (key === today()) {
                            cell.classList.add("today");
                        }

                        cell.append(

                            A.el(
                                "div",
                                "calendar-day-number",
                                current.getDate()
                            )

                        );

                        records.filter(row => {

                            const start = row.event_date;

                            const end =
                                row.end_date || start;

                            return start &&
                                start <= key &&
                                end >= key &&
                                row.status !== "cancelled";

                        }).forEach(row => {

                            const item = A.el(
                                "button",
                                "calendar-event",
                                row.title
                            );

                            item.type = "button";

                            item.addEventListener(
                                "click",
                                () => {

                                    const content = A.el("div");

                                    content.append(

                                        A.el(
                                            "p",
                                            "",
                                            A.date(row.event_date)
                                        ),

                                        A.el(
                                            "p",
                                            "muted",
                                            A.pretty(
                                                row.calendar_type ||
                                                row.event_type ||
                                                row.source_type
                                            )
                                        )

                                    );

                                    if (row.location) {

                                        content.append(
                                            A.el(
                                                "p",
                                                "",
                                                row.location
                                            )
                                        );

                                    }

                                    if (
                                        !limited &&
                                        row.amount != null
                                    ) {

                                        content.append(
                                            A.el(
                                                "strong",
                                                "",
                                                M(row.amount)
                                            )
                                        );

                                    }

                                    A.openDetails(
                                        row.title,
                                        content
                                    );

                                }
                            );

                            cell.append(item);

                        });

                        grid.append(cell);

                    }

                    panel.append(header, grid);

                }

                renderMonth();

                context.content.append(panel);

                const manualEvents = await A.listRecords(
                    "calendar_events",
                    {
                        order: "start_date",
                        limit: 1000
                    }
                );

                if (!context.isCurrent()) return;

                const list = A.panel(
                    L("Recorded Events", "Eventos registrados")
                );

                list.classList.add("mt-4");

                list.append(

                    A.table([

                        col("Event", "Evento", "title"),

                        dateCol(
                            "Date",
                            "Fecha",
                            "start_date"
                        ),

                        statusCol()

                    ], manualEvents, row =>
                        actions(calendarSpec(), row)
                    )

                );

                context.content.append(list);

            }

        });

    }

    // ========================================================
    // 11. SHOPPING PLANNER
    // ========================================================

    function shoppingItemSpec() {

        return {

            table: "shopping_items",

            singular: () =>
                L("Shopping Item", "Artículo de compra"),

            async fields() {

                return [

                    text(
                        "name",
                        "Item Name",
                        "Nombre del artículo",
                        true
                    ),

                    text("store", "Store", "Tienda"),

                    num(
                        "quantity",
                        "Quantity",
                        "Cantidad",
                        1, 0.01, 1000000
                    ),

                    num(
                        "estimated_unit_price",
                        "Estimated Unit Price",
                        "Precio unitario estimado"
                    ),

                    {
                        ...num(
                            "actual_amount",
                            "Actual Total Cost",
                            "Costo total real"
                        ),
                        required: false,
                        value: null
                    },

                    num(
                        "estimated_tax_rate",
                        "Estimated Tax (%)",
                        "Impuesto estimado (%)",
                        0, 0, 100
                    ),

                    select(
                        "classification",
                        "Need or Want",
                        "Necesidad o deseo",
                        ["need", "want"],
                        "need"
                    ),

                    priority(),

                    text(
                        "product_url",
                        "Product URL",
                        "Enlace del producto"
                    ),

                    date(
                        "target_date",
                        "Purchase Date",
                        "Fecha de compra"
                    ),

                    status(
                        [
                            "planned", "purchased",
                            "postponed", "cancelled"
                        ],
                        "planned"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Item", "Artículo", "name"),

                    col("Store", "Tienda", "store"),

                    col("Quantity", "Cantidad", "quantity"),

                    col(
                        "Estimated Total",
                        "Total estimado",
                        "estimated_total",
                        row => M(
                            Number(row.quantity || 0) *
                            Number(row.estimated_unit_price || 0) *
                            (
                                1 +
                                Number(row.estimated_tax_rate || 0) /
                                100
                            )
                        )
                    ),

                    moneyCol(
                        "Actual Cost",
                        "Costo real",
                        "actual_amount"
                    ),

                    statusCol()

                ];

            }

        };

    }

    function shoppingSpec() {

        return {

            table: "shopping_lists",

            title: () =>
                L("Shopping Planner", "Planificador de compras"),

            singular: () =>
                L("Shopping List", "Lista de compras"),

            subtitle: () => L(
                "Compare planned purchases with the money available.",
                "Compara las compras previstas con el dinero disponible."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "List Name",
                        "Nombre de lista",
                        true
                    ),

                    select(
                        "list_type",
                        "List Type",
                        "Tipo de lista",
                        [
                            "general", "groceries",
                            "clothing", "school",
                            "holiday", "vacation",
                            "home", "vehicle", "other"
                        ],
                        "groceries"
                    ),

                    await memberField(),

                    select(
                        "event_id",
                        "Associated Event",
                        "Evento asociado",
                        await F().referenceOptions("events"),
                        null,
                        false
                    ),

                    num(
                        "spending_limit",
                        "Spending Limit",
                        "Límite de gasto"
                    ),

                    num(
                        "available_funds",
                        "Available Funds",
                        "Fondos disponibles"
                    ),

                    date(
                        "target_date",
                        "Target Date",
                        "Fecha objetivo"
                    ),

                    status(
                        [
                            "draft", "active",
                            "completed", "cancelled"
                        ],
                        "active"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("List", "Lista", "name"),

                    enumCol("Type", "Tipo", "list_type"),

                    moneyCol(
                        "Spending Limit",
                        "Límite de gasto",
                        "spending_limit"
                    ),

                    moneyCol(
                        "Available Funds",
                        "Fondos disponibles",
                        "available_funds"
                    ),

                    dateCol(
                        "Target Date",
                        "Fecha objetivo",
                        "target_date"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Shopping Items", "Artículos"),
                        () => childRecords(
                            row,
                            shoppingItemSpec(),
                            "shopping_list_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    // ========================================================
    // 12. FINANCIAL SIMULATIONS
    // ========================================================

    function simulationChangeSpec() {

        return {

            table: "simulation_changes",

            singular: () =>
                L("Scenario Change", "Cambio de escenario"),

            async fields() {

                return [

                    text(
                        "name",
                        "Change Name",
                        "Nombre del cambio",
                        true
                    ),

                    select(
                        "change_type",
                        "Change Type",
                        "Tipo de cambio",
                        [
                            "income", "essentials",
                            "wants", "debt",
                            "savings", "one_time_cash"
                        ],
                        "income"
                    ),

                    {
                        ...num(
                            "amount",
                            "Monthly Change (+ or −)",
                            "Cambio mensual (+ o −)",
                            0, -1000000000
                        ),
                        help: L(
                            "Use a negative amount to reduce the selected value.",
                            "Utiliza un monto negativo para reducir el valor seleccionado."
                        )
                    },

                    num(
                        "start_month",
                        "Start Month",
                        "Mes inicial",
                        1, 1, 120, 1
                    ),

                    num(
                        "end_month",
                        "End Month",
                        "Mes final",
                        12, 1, 120, 1
                    ),

                    check(
                        "is_active",
                        "Active Change",
                        "Cambio activo",
                        true
                    ),

                    textarea()

                ];

            },

            validate(values) {

                if (values.end_month < values.start_month) {

                    throw new Error(
                        L(
                            "End month must follow start month.",
                            "El mes final debe ser posterior al inicial."
                        )
                    );

                }

            },

            columns() {

                return [

                    col("Change", "Cambio", "name"),

                    enumCol(
                        "Type", "Tipo", "change_type"
                    ),

                    moneyCol("Amount", "Monto", "amount"),

                    col(
                        "Start Month",
                        "Mes inicial",
                        "start_month"
                    ),

                    col(
                        "End Month",
                        "Mes final",
                        "end_month"
                    )

                ];

            }

        };

    }

    function simulationSpec() {

        return {

            table: "simulations",

            title: () =>
                L("Financial Simulators", "Simuladores financieros"),

            singular: () =>
                L("Simulation", "Simulación"),

            subtitle: () => L(
                "Explore what-if scenarios without changing your real financial records.",
                "Explora escenarios hipotéticos sin modificar tus registros financieros."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Scenario Name",
                        "Nombre del escenario",
                        true
                    ),

                    select(
                        "simulation_type",
                        "Scenario Type",
                        "Tipo de escenario",
                        [
                            "job_loss", "salary_increase",
                            "salary_decrease", "new_job",
                            "vehicle_purchase", "home_purchase",
                            "rent_change", "moving", "vacation",
                            "new_child", "emergency",
                            "retirement", "inflation", "custom"
                        ],
                        "custom"
                    ),

                    num(
                        "starting_cash",
                        "Starting Cash",
                        "Efectivo inicial"
                    ),

                    num(
                        "monthly_income",
                        "Monthly Net Income",
                        "Ingreso neto mensual"
                    ),

                    num(
                        "monthly_essentials",
                        "Essential Expenses",
                        "Gastos esenciales"
                    ),

                    num(
                        "monthly_wants",
                        "Discretionary Expenses",
                        "Gastos discrecionales"
                    ),

                    num(
                        "monthly_debt_payments",
                        "Monthly Debt Payments",
                        "Pagos mensuales de deuda"
                    ),

                    num(
                        "monthly_savings",
                        "Monthly Savings",
                        "Ahorro mensual"
                    ),

                    num(
                        "projection_months",
                        "Projection Months",
                        "Meses de proyección",
                        12, 1, 120, 1
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today(),
                        true
                    ),

                    status(
                        ["draft", "saved", "archived"],
                        "saved"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Scenario", "Escenario", "name"),

                    enumCol(
                        "Type",
                        "Tipo",
                        "simulation_type"
                    ),

                    moneyCol(
                        "Income",
                        "Ingresos",
                        "monthly_income"
                    ),

                    col(
                        "Monthly Remaining",
                        "Restante mensual",
                        "remaining",
                        row => M(
                            Number(row.monthly_income || 0) -
                            Number(row.monthly_essentials || 0) -
                            Number(row.monthly_wants || 0) -
                            Number(row.monthly_debt_payments || 0) -
                            Number(row.monthly_savings || 0)
                        )
                    ),

                    col(
                        "Months",
                        "Meses",
                        "projection_months"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Run Simulation", "Ejecutar simulación"),
                        async () => {

                            const result = await A.rpc(
                                "run_financial_simulation",
                                { p_simulation_id: row.id }
                            );

                            F().showCalculation(
                                row.name,
                                result
                            );

                        },
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Scenario Changes", "Cambios"),
                        () => childRecords(
                            row,
                            simulationChangeSpec(),
                            "simulation_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            additional: async context => {

                context.actions.append(
                    A.button(
                        L(
                            "Compare Housing Costs",
                            "Comparar costos de vivienda"
                        ),
                        housingCalculator,
                        { variant: "secondary" }
                    )
                );

            }

        };

    }

    function housingCalculator() {

        A.openForm({

            title: L(
                "Housing Cost Comparison",
                "Comparación de costos de vivienda"
            ),

            writeOnly: false,

            refresh: false,

            fields: [

                num(
                    "current_monthly_cost",
                    "Current Monthly Housing Cost",
                    "Costo mensual actual"
                ),

                num(
                    "new_monthly_cost",
                    "New Monthly Housing Cost",
                    "Nuevo costo mensual"
                ),

                num(
                    "moving_cost",
                    "One-Time Moving Cost",
                    "Costo de mudanza"
                ),

                num(
                    "monthly_net_income",
                    "Monthly Net Income",
                    "Ingreso neto mensual"
                ),

                num(
                    "other_monthly_obligations",
                    "Other Monthly Obligations",
                    "Otras obligaciones mensuales"
                ),

                num(
                    "projection_months",
                    "Projection Months",
                    "Meses de proyección",
                    12, 1, 120, 1
                )

            ],

            async onSubmit(values) {

                const result = await A.rpc(
                    "compare_housing_costs",
                    {
                        p_current_monthly_cost:
                            values.current_monthly_cost,

                        p_new_monthly_cost:
                            values.new_monthly_cost,

                        p_moving_cost:
                            values.moving_cost,

                        p_monthly_net_income:
                            values.monthly_net_income,

                        p_other_monthly_obligations:
                            values.other_monthly_obligations,

                        p_projection_months:
                            values.projection_months
                    }
                );

                F().showCalculation(
                    L("Housing Comparison", "Comparación de vivienda"),
                    result
                );

            }

        });

    }

    // ========================================================
    // 13. PURCHASE PLANNER
    // ========================================================

    function purchaseSpec() {

        return {

            table: "purchase_plans",

            title: () =>
                L("Purchase Planner", "Planificador de adquisiciones"),

            singular: () =>
                L("Purchase Plan", "Plan de compra"),

            subtitle: () => L(
                "Evaluate the upfront and ongoing cost of a major purchase.",
                "Evalúa el costo inicial y continuo de una compra importante."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Purchase Name",
                        "Nombre de compra",
                        true
                    ),

                    select(
                        "purchase_type",
                        "Purchase Type",
                        "Tipo de compra",
                        [
                            "vehicle", "home", "appliance",
                            "electronics", "education",
                            "vacation", "furniture", "other"
                        ],
                        "vehicle"
                    ),

                    num(
                        "purchase_price",
                        "Purchase Price",
                        "Precio de compra"
                    ),

                    num(
                        "down_payment",
                        "Down Payment",
                        "Pago inicial"
                    ),

                    num(
                        "trade_in_credit",
                        "Trade-In Credit",
                        "Crédito por intercambio"
                    ),

                    num(
                        "taxes_and_fees",
                        "Financed Taxes and Fees",
                        "Impuestos y cargos financiados"
                    ),

                    num(
                        "upfront_costs",
                        "Other Upfront Costs",
                        "Otros costos iniciales"
                    ),

                    num(
                        "annual_interest_rate",
                        "Annual Interest Rate (%)",
                        "Tasa anual (%)",
                        0, 0, 100
                    ),

                    num(
                        "term_months",
                        "Financing Term in Months",
                        "Plazo en meses",
                        60, 1, 600, 1
                    ),

                    num(
                        "monthly_insurance",
                        "Monthly Insurance",
                        "Seguro mensual"
                    ),

                    num(
                        "monthly_maintenance",
                        "Monthly Maintenance",
                        "Mantenimiento mensual"
                    ),

                    num(
                        "other_monthly_cost",
                        "Other Monthly Cost",
                        "Otro costo mensual"
                    ),

                    num(
                        "replaced_monthly_cost",
                        "Existing Cost Being Replaced",
                        "Costo mensual reemplazado"
                    ),

                    num(
                        "available_monthly_cash",
                        "Available Monthly Cash",
                        "Efectivo mensual disponible"
                    ),

                    num(
                        "available_upfront_cash",
                        "Available Upfront Cash",
                        "Efectivo inicial disponible"
                    ),

                    date(
                        "target_date",
                        "Target Purchase Date",
                        "Fecha objetivo"
                    ),

                    status(
                        [
                            "considering", "saving",
                            "approved", "purchased",
                            "cancelled"
                        ],
                        "considering"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Purchase", "Compra", "name"),

                    enumCol(
                        "Type", "Tipo", "purchase_type"
                    ),

                    moneyCol(
                        "Price",
                        "Precio",
                        "purchase_price"
                    ),

                    moneyCol(
                        "Down Payment",
                        "Pago inicial",
                        "down_payment"
                    ),

                    dateCol(
                        "Target Date",
                        "Fecha objetivo",
                        "target_date"
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Analyze Cost", "Analizar costo"),
                        () => analyzePurchase(row),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    async function analyzePurchase(row) {

        const principal = Math.max(
            0,
            Number(row.purchase_price || 0) +
            Number(row.taxes_and_fees || 0) -
            Number(row.down_payment || 0) -
            Number(row.trade_in_credit || 0)
        );

        const months = Number(row.term_months);

        const annualRate =
            Number(row.annual_interest_rate || 0);

        if (!(months > 0)) {

            throw new Error(
                L(
                    "Enter a valid financing term.",
                    "Ingresa un plazo válido."
                )
            );

        }

        const rate = annualRate / 1200;

        const loanPayment = rate === 0

            ? principal / months

            : principal * rate /
                (1 - Math.pow(1 + rate, -months));

        const monthlyCost =
            loanPayment +
            Number(row.monthly_insurance || 0) +
            Number(row.monthly_maintenance || 0) +
            Number(row.other_monthly_cost || 0);

        const additionalCost =
            monthlyCost -
            Number(row.replaced_monthly_cost || 0);

        const upfront =
            Number(row.down_payment || 0) +
            Number(row.upfront_costs || 0);

        const remainingMonthly =
            Number(row.available_monthly_cash || 0) -
            additionalCost;

        const remainingUpfront =
            Number(row.available_upfront_cash || 0) -
            upfront;

        const content = A.el("div");

        content.append(

            A.el(
                "p",
                "message info",
                L(
                    "Estimates assume a fixed-rate amortizing loan. Taxes, fees and future expenses may differ.",
                    "Las estimaciones suponen un préstamo amortizado con tasa fija. Los costos reales pueden variar."
                )
            ),

            metrics([

                [
                    L("Loan Amount", "Monto financiado"),
                    M(principal)
                ],

                [
                    L("Loan Payment", "Pago del préstamo"),
                    M(loanPayment)
                ],

                [
                    L("Total Monthly Cost", "Costo mensual total"),
                    M(monthlyCost)
                ],

                [
                    L("Additional Monthly Cost", "Costo adicional"),
                    M(additionalCost)
                ],

                [
                    L("Upfront Cash Needed", "Efectivo inicial"),
                    M(upfront)
                ],

                [
                    L("Total Estimated Interest", "Interés estimado"),
                    M(Math.max(0, loanPayment * months - principal))
                ]

            ]),

            A.el(
                "h3",
                "",
                L("Affordability Check", "Análisis de capacidad")
            ),

            A.metric(
                L(
                    "Remaining Monthly Cash",
                    "Efectivo mensual restante"
                ),
                M(remainingMonthly)
            ),

            A.metric(
                L(
                    "Remaining Upfront Cash",
                    "Efectivo inicial restante"
                ),
                M(remainingUpfront)
            )

        );

        const enough =
            remainingMonthly >= 0 &&
            remainingUpfront >= 0;

        content.append(

            A.el(
                "p",
                enough
                    ? "message success mt-4"
                    : "message warning mt-4",
                enough
                    ? L(
                        "The purchase fits the entered amounts. Review emergency savings and unexpected expenses before deciding.",
                        "La compra cabe dentro de los montos ingresados. Revisa los ahorros de emergencia y los gastos inesperados."
                    )
                    : L(
                        "The purchase exceeds the available monthly or upfront cash entered.",
                        "La compra supera el efectivo mensual o inicial ingresado."
                    )
            )

        );

        A.openDetails(row.name, content);

    }

    // ========================================================
    // 14. CAREER PLANNING
    // ========================================================

    function careerStepSpec() {

        return {

            table: "career_steps",

            singular: () =>
                L("Career Step", "Paso profesional"),

            async fields() {

                return [

                    text(
                        "title",
                        "Step Title",
                        "Título del paso",
                        true
                    ),

                    num(
                        "estimated_cost",
                        "Estimated Cost",
                        "Costo estimado"
                    ),

                    date(
                        "due_date",
                        "Due Date",
                        "Fecha límite"
                    ),

                    status(
                        [
                            "pending", "in_progress",
                            "completed", "cancelled"
                        ],
                        "pending"
                    ),

                    textarea(
                        "description",
                        "Description",
                        "Descripción"
                    )

                ];

            },

            columns() {

                return [

                    col("Step", "Paso", "title"),

                    moneyCol(
                        "Cost",
                        "Costo",
                        "estimated_cost"
                    ),

                    dateCol(
                        "Due Date",
                        "Fecha límite",
                        "due_date"
                    ),

                    statusCol()

                ];

            }

        };

    }

    function careerSpec() {

        return {

            table: "career_goals",

            title: () =>
                L("Career Planning", "Planificación profesional"),

            singular: () =>
                L("Career Goal", "Meta profesional"),

            subtitle: () => L(
                "Plan education, career advancement and potential income growth.",
                "Planifica educación, desarrollo profesional y crecimiento de ingresos."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Goal Name",
                        "Nombre de meta",
                        true
                    ),

                    await memberField(),

                    text(
                        "current_job_title",
                        "Current Position",
                        "Puesto actual"
                    ),

                    text(
                        "target_job_title",
                        "Target Position",
                        "Puesto objetivo"
                    ),

                    num(
                        "current_annual_gross",
                        "Current Annual Gross Income",
                        "Ingreso bruto anual actual"
                    ),

                    num(
                        "target_annual_gross",
                        "Target Annual Gross Income",
                        "Ingreso bruto anual objetivo"
                    ),

                    num(
                        "current_monthly_net",
                        "Current Monthly Net Income",
                        "Ingreso neto mensual actual"
                    ),

                    num(
                        "target_monthly_net",
                        "Target Monthly Net Income",
                        "Ingreso neto mensual objetivo"
                    ),

                    num(
                        "education_cost",
                        "Education Cost",
                        "Costo educativo"
                    ),

                    num(
                        "certification_cost",
                        "Certification Cost",
                        "Costo de certificación"
                    ),

                    date(
                        "target_date",
                        "Target Date",
                        "Fecha objetivo"
                    ),

                    status(
                        [
                            "planned", "in_progress",
                            "achieved", "paused", "cancelled"
                        ],
                        "planned"
                    ),

                    textarea(
                        "required_skills",
                        "Required Skills",
                        "Habilidades necesarias"
                    ),

                    textarea(
                        "action_plan",
                        "Action Plan",
                        "Plan de acción"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Goal", "Meta", "name"),

                    col(
                        "Target Position",
                        "Puesto objetivo",
                        "target_job_title"
                    ),

                    moneyCol(
                        "Current Annual Income",
                        "Ingreso anual actual",
                        "current_annual_gross"
                    ),

                    moneyCol(
                        "Target Annual Income",
                        "Ingreso anual objetivo",
                        "target_annual_gross"
                    ),

                    col(
                        "Potential Annual Increase",
                        "Aumento anual potencial",
                        "increase",
                        row => M(
                            Number(row.target_annual_gross || 0) -
                            Number(row.current_annual_gross || 0)
                        )
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Action Steps", "Pasos de acción"),
                        () => childRecords(
                            row,
                            careerStepSpec(),
                            "career_goal_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Income Analysis", "Análisis de ingresos"),
                        () => careerAnalysis(row),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    function careerAnalysis(row) {

        const investment =
            Number(row.education_cost || 0) +
            Number(row.certification_cost || 0);

        const monthlyIncrease =
            Number(row.target_monthly_net || 0) -
            Number(row.current_monthly_net || 0);

        const recoveryMonths = monthlyIncrease > 0
            ? investment / monthlyIncrease
            : null;

        const content = A.el("div");

        content.append(

            metrics([

                [
                    L("Training Investment", "Inversión educativa"),
                    M(investment)
                ],

                [
                    L("Potential Monthly Increase", "Aumento potencial"),
                    M(monthlyIncrease)
                ],

                [
                    L("Estimated Recovery Period", "Periodo de recuperación"),
                    recoveryMonths === null
                        ? L("Not available", "No disponible")
                        : A.number(recoveryMonths, 1) +
                            L(" months", " meses")
                ]

            ]),

            A.el(
                "p",
                "message info",
                L(
                    "Future salary increases are not guaranteed. This estimate excludes the time needed to complete training or obtain a new position.",
                    "Los aumentos salariales no están garantizados. Esta estimación excluye el tiempo de capacitación y búsqueda de empleo."
                )
            )

        );

        A.openDetails(row.name, content);

    }

    // ========================================================
    // 15. SIDE HUSTLES
    // ========================================================

    function hoursSpec() {

        return {

            table: "side_hustle_hours",

            singular: () =>
                L("Work Session", "Sesión de trabajo"),

            async fields() {

                return [

                    date(
                        "work_date",
                        "Work Date",
                        "Fecha de trabajo",
                        today(),
                        true
                    ),

                    num(
                        "hours_worked",
                        "Hours Worked",
                        "Horas trabajadas",
                        1, 0.01, 24
                    ),

                    textarea(
                        "description",
                        "Description",
                        "Descripción"
                    )

                ];

            },

            columns() {

                return [

                    dateCol(
                        "Date",
                        "Fecha",
                        "work_date"
                    ),

                    col(
                        "Hours Worked",
                        "Horas trabajadas",
                        "hours_worked"
                    ),

                    col(
                        "Description",
                        "Descripción",
                        "description"
                    )

                ];

            }

        };

    }

    function hustleSpec() {

        return {

            table: "side_hustles",

            title: () =>
                L("Side Hustles", "Ingresos adicionales"),

            singular: () =>
                L("Side Hustle", "Actividad adicional"),

            subtitle: () => L(
                "Track small businesses, extra income and operating expenses.",
                "Registra pequeños negocios, ingresos adicionales y gastos operativos."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Business Name",
                        "Nombre del negocio",
                        true
                    ),

                    await memberField(),

                    text(
                        "business_type",
                        "Business Type",
                        "Tipo de negocio"
                    ),

                    num(
                        "startup_budget",
                        "Startup Budget",
                        "Presupuesto inicial"
                    ),

                    num(
                        "target_monthly_revenue",
                        "Target Monthly Revenue",
                        "Ingresos mensuales objetivo"
                    ),

                    num(
                        "expected_monthly_expenses",
                        "Expected Monthly Expenses",
                        "Gastos mensuales previstos"
                    ),

                    num(
                        "estimated_tax_reserve_rate",
                        "Estimated Tax Reserve (%)",
                        "Reserva estimada de impuestos (%)",
                        20, 0, 100
                    ),

                    date(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today()
                    ),

                    status(
                        [
                            "idea", "planning", "active",
                            "paused", "closed"
                        ],
                        "active"
                    ),

                    textarea(
                        "description",
                        "Business Description",
                        "Descripción del negocio"
                    ),

                    textarea()

                ];

            },

            columns() {

                return [

                    col("Business", "Negocio", "name"),

                    moneyCol(
                        "Revenue Target",
                        "Meta de ingresos",
                        "target_monthly_revenue"
                    ),

                    moneyCol(
                        "Expected Expenses",
                        "Gastos previstos",
                        "expected_monthly_expenses"
                    ),

                    col(
                        "Projected Monthly Profit",
                        "Beneficio mensual previsto",
                        "projected_profit",
                        row => M(
                            Number(row.target_monthly_revenue || 0) -
                            Number(row.expected_monthly_expenses || 0)
                        )
                    ),

                    statusCol()

                ];

            },

            readActions(row) {

                return [

                    A.button(
                        L("Work Hours", "Horas de trabajo"),
                        () => childRecords(
                            row,
                            hoursSpec(),
                            "side_hustle_id"
                        ),
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Profit Analysis", "Análisis de beneficios"),
                        () => analyzeHustle(row),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            writeActions(row) {

                return [

                    A.button(
                        L("Record Income", "Registrar ingreso"),
                        () => hustleTransaction(row, "income"),
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Record Expense", "Registrar gasto"),
                        () => hustleTransaction(row, "expense"),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    async function hustleTransaction(hustle, type) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const fields = await F().transactionFields(
            null,
            type
        );

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        A.openForm({

            title:
                hustle.name + " — " +
                L(
                    type === "income" ? "Income" : "Expense",
                    type === "income" ? "Ingreso" : "Gasto"
                ),

            fields: fields.filter(
                field =>
                    field.name !== "transaction_type" &&
                    field.name !== "destination_account_id"
            ),

            async onSubmit(values) {

                const transaction = {

                    ...values,

                    transaction_type: type,

                    destination_account_id: null,

                    side_hustle_id: hustle.id

                };

                await F().validateTransaction(transaction);

                await A.createRecord(
                    "transactions",
                    transaction
                );

            }

        });

    }

    async function analyzeHustle(row) {

        const householdId = A.currentHouseholdId();

        const [profits, hours] = await Promise.all([

            A.listRecords(
                "v_side_hustle_profit",
                { limit: 1000 }
            ),

            A.listRecords(
                "side_hustle_hours",
                {
                    filters: {
                        side_hustle_id: row.id
                    },
                    limit: 1000
                }
            )

        ]);

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        const actual = profits.find(item =>
            item.side_hustle_id === row.id ||
            item.id === row.id
        );

        const projectedRevenue =
            Number(row.target_monthly_revenue || 0);

        const projectedExpenses =
            Number(row.expected_monthly_expenses || 0);

        const projectedProfit =
            projectedRevenue - projectedExpenses;

        const reserve =
            Math.max(0, projectedProfit) *
            Number(row.estimated_tax_reserve_rate || 0) /
            100;

        const totalHours = hours.reduce(
            (sum, item) =>
                sum + Number(item.hours_worked || 0),
            0
        );

        const content = A.el("div");

        content.append(

            A.el(
                "h3",
                "",
                L("Monthly Projection", "Proyección mensual")
            ),

            metrics([

                [
                    L("Target Revenue", "Meta de ingresos"),
                    M(projectedRevenue)
                ],

                [
                    L("Expected Expenses", "Gastos previstos"),
                    M(projectedExpenses)
                ],

                [
                    L("Estimated Profit", "Beneficio estimado"),
                    M(projectedProfit)
                ],

                [
                    L("Estimated Tax Reserve", "Reserva de impuestos"),
                    M(reserve)
                ],

                [
                    L("After Reserve", "Después de reserva"),
                    M(projectedProfit - reserve)
                ],

                [
                    L("Total Recorded Hours", "Horas registradas"),
                    A.number(totalHours, 2)
                ]

            ]),

            A.el(
                "h3",
                "",
                L("Recorded Results", "Resultados registrados")
            ),

            metrics([

                [
                    L("Recorded Revenue", "Ingresos registrados"),
                    M(
                        actual?.total_revenue ??
                        actual?.revenue
                    )
                ],

                [
                    L("Recorded Expenses", "Gastos registrados"),
                    M(
                        actual?.total_expenses ??
                        actual?.expenses
                    )
                ],

                [
                    L("Recorded Profit", "Beneficio registrado"),
                    M(
                        actual?.net_profit ??
                        actual?.profit
                    )
                ]

            ]),

            A.el(
                "p",
                "message info",
                L(
                    "A tax reserve is only a planning estimate. It does not calculate your actual tax liability.",
                    "La reserva de impuestos es solo una estimación. No calcula tu obligación tributaria real."
                )
            )

        );

        A.openDetails(row.name, content);

    }

    // ========================================================
    // 16. MODULE REGISTRATION
    // ========================================================

    function register(app) {

        A = app;

        registerRecords(
            "family",
            familySpec()
        );

        registerRecords(
            "activities",
            activitySpec()
        );

        registerRecords(
            "events",
            eventSpec()
        );

        registerRecords(
            "allowances",
            allowanceSpec()
        );

        registerCalendar();

        registerRecords(
            "shopping",
            shoppingSpec()
        );

        registerRecords(
            "simulations",
            simulationSpec()
        );

        registerRecords(
            "purchases",
            purchaseSpec()
        );

        registerRecords(
            "careers",
            careerSpec()
        );

        registerRecords(
            "side-hustles",
            hustleSpec()
        );

        A.registerQuickAction(
            "family",
            () => edit(familySpec())
        );

        A.registerQuickAction(
            "event",
            () => edit(eventSpec())
        );

    }

    // ========================================================
    // 17. PUBLIC PLANNING INTERFACE
    // ========================================================

    window.FamiliaPlanning = Object.freeze({

        register,

        openFamilyMember() {
            return edit(familySpec());
        },

        openEvent() {
            return edit(eventSpec());
        },

        openActivity() {
            return edit(activitySpec());
        },

        openShoppingList() {
            return edit(shoppingSpec());
        },

        openSimulation() {
            return edit(simulationSpec());
        },

        openCareerGoal() {
            return edit(careerSpec());
        },

        openSideHustle() {
            return edit(hustleSpec());
        }

    });

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE PLANNING MODULE
// ============================================================
