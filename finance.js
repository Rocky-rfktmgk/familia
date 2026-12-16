
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: finance.js
// Core financial management module
// ============================================================

(function () {
    "use strict";

    let A;

    const $ = id => document.getElementById(id);
    const L = (en, es) => A.localize(en, es);
    const today = () => window.FamiliaUtils.today();
    const money = value => A.money(value);

    const frequencies = [
        "weekly", "biweekly", "semimonthly",
        "monthly", "quarterly", "annual",
        "irregular", "one_time"
    ];

    const priorities = ["low", "medium", "high"];

    // ========================================================
    // 1. FIELD DEFINITIONS
    // ========================================================

    function text(name, en, es, required = false) {
        return {
            name,
            label: L(en, es),
            type: "text",
            required,
            maxLength: 200
        };
    }

    function amount(name, en, es, value = 0) {
        return {
            name,
            label: L(en, es),
            type: "number",
            min: 0,
            step: 0.01,
            required: true,
            value
        };
    }

    function numeric(name, en, es, value, min, max, step = 1) {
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

    function select(name, en, es, options, value, required = true) {
        return {
            name,
            label: L(en, es),
            type: "select",
            options,
            value,
            required
        };
    }

    function dateField(name, en, es, value = null, required = false) {
        return {
            name,
            label: L(en, es),
            type: "date",
            value,
            required
        };
    }

    function checkbox(name, en, es, value = false) {
        return {
            name,
            label: L(en, es),
            type: "checkbox",
            value
        };
    }

    function notes() {
        return {
            name: "notes",
            label: L("Notes", "Notas"),
            type: "textarea",
            fullWidth: true
        };
    }

    function col(en, es, key, render = null, numeric = false) {
        return {
            label: L(en, es),
            key,
            render,
            numeric
        };
    }

    function moneyCol(en, es, key) {
        return col(en, es, key, row => money(row[key]), true);
    }

    function dateCol(en, es, key) {
        return col(en, es, key, row => A.date(row[key]));
    }

    function statusCol() {
        return col(
            "Status", "Estado", "status",
            row => A.badge(row.status)
        );
    }

    function enumCol(en, es, key) {
        return col(
            en, es, key,
            row => A.t(row[key], A.pretty(row[key]))
        );
    }

    // ========================================================
    // 2. DATABASE LOOKUPS
    // ========================================================

    async function accountOptions() {

        const rows = await A.listRecords("accounts", {
            filters: { is_active: true },
            order: "name"
        });

        return rows.map(row => ({
            value: row.id,
            label: row.name
        }));

    }

    async function categoryOptions(type = null) {

        const filters = { is_active: true };

        if (type) {
            filters.category_type = type;
        }

        const rows = await A.listRecords("categories", {
            filters,
            order: "name"
        });

        return rows.map(row => ({
            value: row.id,
            label: (
                A.state.language === "es"
                    ? row.name_es
                    : row.name
            ) || row.name
        }));

    }

    async function familyOptions() {

        const rows = await A.listRecords("family_members", {
            filters: { is_active: true },
            order: "full_name"
        });

        return rows.map(row => ({
            value: row.id,
            label: row.full_name
        }));

    }

    async function referenceOptions(table, label = "name") {

        const rows = await A.listRecords(table, {
            order: label
        });

        return rows.map(row => ({
            value: row.id,
            label: row[label]
        }));

    }

    function lookupLabel(options, value) {
        return options.find(option => option.value === value)
            ?.label || "—";
    }

    // ========================================================
    // 3. SHARED RECORD MANAGEMENT
    // ========================================================

    async function editRecord(spec, record = null) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const fields = await spec.fields(record);

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        const prepared = fields.map(field => ({

            ...field,

            value: record &&
                Object.hasOwn(record, field.name)
                    ? record[field.name]
                    : field.value

        }));

        A.openForm({

            title: record
                ? L("Edit ", "Editar ") + spec.singular()
                : L("Add ", "Agregar ") + spec.singular(),

            fields: prepared,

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
                        values
                    );

                }

            }

        });

    }

    async function removeRecord(spec, record) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const accepted = await A.confirmAction({

            title: L("Delete Record", "Eliminar registro"),

            message: L(
                "This record will be permanently deleted. Related records may be affected.",
                "Este registro se eliminará permanentemente. Los registros relacionados podrían verse afectados."
            )

        });

        if (!accepted ||
            householdId !== A.currentHouseholdId()) {
            return;
        }

        await A.deleteRecord(spec.table, record.id);

        A.toast(A.t("deleted"));

        await A.refresh();

    }

    function recordActions(spec, record) {

        if (!A.canWrite()) return [];

        const actions = [

            A.button(
                A.t("edit"),
                () => editRecord(spec, record),
                {
                    variant: "secondary",
                    small: true
                }
            )

        ];

        if (spec.extraActions) {

            actions.push(
                ...spec.extraActions(record)
            );

        }

        if (spec.allowDelete !== false) {

            actions.push(

                A.button(
                    A.t("delete"),
                    () => removeRecord(spec, record),
                    {
                        variant: "danger",
                        small: true
                    }
                )

            );

        }

        return actions;

    }

    function details(record) {

        const wrapper = A.el("div");

        Object.entries(record).forEach(([key, value]) => {

            if (
                value === null ||
                typeof value === "object" ||
                [
                    "id", "household_id",
                    "created_by", "updated_at",
                    "created_at"
                ].includes(key) ||
                key.endsWith("_id")
            ) return;

            const row = A.el("div", "detail-row");

            row.append(
                A.el("span", "muted", A.pretty(key)),
                A.el("strong", "", String(value))
            );

            wrapper.append(row);

        });

        return wrapper;

    }

    function registerRecords(page, spec) {

        A.registerPage(page, {

            title: spec.title,

            subtitle: spec.subtitle,

            async render(context) {

                if (!A.canViewFinances()) return;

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
                            L("Add ", "Agregar ") + spec.singular(),
                            () => editRecord(spec),
                            { writeOnly: true }
                        )

                    );

                }

                if (spec.summary) {

                    const summary = await spec.summary(rows);

                    if (!context.isCurrent()) return;

                    if (summary) {
                        context.content.append(summary);
                    }

                }

                const wrapper = A.el("article", "panel");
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
                const count = A.el("p", "helper-text");

                const columns =
                    typeof spec.columns === "function"
                        ? await spec.columns()
                        : spec.columns;

                let pageIndex = 0;
                const pageSize = 50;

                function renderList() {

                    const term =
                        search.value.toLowerCase().trim();

                    const filtered = rows.filter(row =>

                        Object.values(row).some(value =>

                            typeof value !== "object" &&
                            String(value ?? "")
                                .toLowerCase()
                                .includes(term)

                        )

                    );

                    const start = pageIndex * pageSize;

                    const visible = filtered.slice(
                        start,
                        start + pageSize
                    );

                    A.clear(list);

                    list.append(

                        A.table(

                            columns,

                            visible,

                            record => [

                                A.button(
                                    A.t("view"),
                                    () => A.openDetails(
                                        record.name ||
                                        record.description ||
                                        spec.singular(),
                                        details(record)
                                    ),
                                    {
                                        variant: "text",
                                        small: true
                                    }
                                ),

                                ...recordActions(spec, record)

                            ]

                        )

                    );

                    const pagination =
                        A.el("div", "pagination");

                    pagination.append(

                        A.el(
                            "span",
                            "",
                            `${filtered.length} ` +
                            L("records", "registros")
                        ),

                        A.button(
                            L("Previous", "Anterior"),
                            () => {

                                if (pageIndex > 0) {
                                    pageIndex--;
                                    renderList();
                                }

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
                                    (pageIndex + 1) * pageSize <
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

                if (rows.length === 1000) {

                    count.textContent = L(
                        "Showing up to 1,000 records. Older records may not appear.",
                        "Se muestran hasta 1,000 registros. Algunos registros anteriores podrían no aparecer."
                    );

                }

                wrapper.append(toolbar, list, count);

                context.content.append(wrapper);

                renderList();

                if (spec.additional) {

                    await spec.additional(context);

                }

            }

        });

    }

    function summaryMetrics(items) {

        const grid = A.el("div", "metrics-grid");

        items.forEach(item => {

            grid.append(
                A.metric(
                    item.label,
                    item.value,
                    item.caption || ""
                )
            );

        });

        return grid;

    }

    // ========================================================
    // 4. TRANSACTIONS
    // ========================================================

    async function transactionFields(record, type) {

        const accounts = await accountOptions();

        const categories =
            type === "transfer"
                ? []
                : await categoryOptions(type || null);

        const family = await familyOptions();

        const fields = [

            text(
                "description",
                "Description",
                "Descripción",
                true
            ),

            select(
                "transaction_type",
                "Transaction Type",
                "Tipo de transacción",
                ["income", "expense", "transfer"],
                type || "expense"
            ),

            amount("amount", "Amount", "Monto"),

            dateField(
                "transaction_date",
                "Transaction Date",
                "Fecha de transacción",
                today(),
                true
            ),

            select(
                "account_id",
                "Account",
                "Cuenta",
                accounts,
                accounts[0]?.value
            ),

            select(
                "destination_account_id",
                "Transfer Destination",
                "Cuenta de destino",
                accounts,
                null,
                false
            ),

            select(
                "category_id",
                "Category",
                "Categoría",
                categories,
                null,
                false
            ),

            select(
                "family_member_id",
                "Family Member",
                "Miembro de familia",
                family,
                null,
                false
            ),

            select(
                "status",
                "Status",
                "Estado",
                ["completed", "pending", "cancelled"],
                "completed"
            ),

            select(
                "payment_method",
                "Payment Method",
                "Método de pago",
                [
                    "cash", "debit_card",
                    "credit_card", "bank_transfer",
                    "check", "digital_wallet", "other"
                ],
                "cash"
            ),

            dateField(
                "scheduled_date",
                "Scheduled Date",
                "Fecha programada"
            ),

            text(
                "reference_number",
                "Reference Number",
                "Número de referencia"
            ),

            notes()

        ];

        return fields;

    }

    async function validateTransaction(values) {

        if (!(values.amount > 0)) {

            throw new Error(
                L(
                    "Amount must be greater than zero.",
                    "El monto debe ser mayor que cero."
                )
            );

        }

        if (values.transaction_type === "transfer") {

            if (
                !values.destination_account_id ||
                values.destination_account_id === values.account_id
            ) {

                throw new Error(
                    L(
                        "Select two different accounts for a transfer.",
                        "Selecciona dos cuentas diferentes para la transferencia."
                    )
                );

            }

            values.category_id = null;

        } else {

            values.destination_account_id = null;

            if (values.category_id) {

                const category = await A.getRecord(
                    "categories",
                    values.category_id
                );

                if (
                    category.category_type !==
                    values.transaction_type
                ) {

                    throw new Error(
                        L(
                            "The category must match the transaction type.",
                            "La categoría debe coincidir con el tipo de transacción."
                        )
                    );

                }

            }

        }

    }

    function transactionSpec(type = null) {

        return {

            table: "transactions",

            title: () => type === "income"
                ? L("Income", "Ingresos")
                : type === "expense"
                    ? L("Expenses", "Gastos")
                    : L("Transactions", "Transacciones"),

            singular: () =>
                L("Transaction", "Transacción"),

            subtitle: () => L(
                "Track your household's recorded financial activity.",
                "Registra la actividad financiera de tu hogar."
            ),

            order: "transaction_date",

            filters: type
                ? { transaction_type: type }
                : {},

            fields: record =>
                transactionFields(
                    record,
                    record?.transaction_type || type
                ),

            validate: validateTransaction,

            async columns() {

                const accounts = await accountOptions();

                const categories = await categoryOptions();

                return [

                    col(
                        "Description", "Descripción",
                        "description"
                    ),

                    dateCol(
                        "Date", "Fecha",
                        "transaction_date"
                    ),

                    enumCol(
                        "Type", "Tipo",
                        "transaction_type"
                    ),

                    col(
                        "Account", "Cuenta",
                        "account_id",
                        row => lookupLabel(
                            accounts,
                            row.account_id
                        )
                    ),

                    col(
                        "Category", "Categoría",
                        "category_id",
                        row => lookupLabel(
                            categories,
                            row.category_id
                        )
                    ),

                    statusCol(),

                    col(
                        "Amount", "Monto",
                        "amount",
                        row => A.el(
                            "strong",
                            row.transaction_type === "income"
                                ? "positive"
                                : row.transaction_type === "expense"
                                    ? "negative"
                                    : "",
                            (
                                row.transaction_type === "income"
                                    ? "+"
                                    : row.transaction_type === "expense"
                                        ? "−"
                                        : ""
                            ) + money(row.amount)
                        ),
                        true
                    )

                ];

            },

            async summary() {

                const rows = await A.listRecords(
                    "v_dashboard_overview",
                    { limit: 1 }
                );

                const summary = rows[0];

                return summaryMetrics([

                    {
                        label: L(
                            "Monthly Income",
                            "Ingresos mensuales"
                        ),
                        value: money(
                            summary?.recorded_monthly_income
                        )
                    },

                    {
                        label: L(
                            "Monthly Expenses",
                            "Gastos mensuales"
                        ),
                        value: money(
                            summary?.recorded_monthly_expenses
                        )
                    },

                    {
                        label: L(
                            "Income Less Expenses",
                            "Ingresos menos gastos"
                        ),
                        value: money(
                            summary?.recorded_monthly_income_less_expenses
                        )
                    }

                ]);

            }

        };

    }

    // ========================================================
    // 5. INCOME SOURCES
    // ========================================================

    function incomeSourceSpec() {

        return {

            table: "income_sources",

            singular: () =>
                L("Income Source", "Fuente de ingresos"),

            async fields() {

                return [

                    text("name", "Source Name", "Nombre", true),

                    text("employer", "Employer", "Empleador"),

                    text("job_title", "Job Title", "Puesto"),

                    select(
                        "family_member_id",
                        "Family Member",
                        "Miembro de familia",
                        await familyOptions(),
                        null,
                        false
                    ),

                    select(
                        "income_type",
                        "Income Type",
                        "Tipo de ingreso",
                        [
                            "salary", "hourly", "commission",
                            "bonus", "side_hustle", "business",
                            "benefits", "retirement", "rental",
                            "investment", "other"
                        ],
                        "salary"
                    ),

                    select(
                        "pay_frequency",
                        "Pay Frequency",
                        "Frecuencia de pago",
                        frequencies,
                        "biweekly"
                    ),

                    amount(
                        "gross_amount",
                        "Gross Pay",
                        "Pago bruto"
                    ),

                    amount(
                        "net_amount",
                        "Take-home Pay",
                        "Pago neto"
                    ),

                    dateField(
                        "next_pay_date",
                        "Next Payday",
                        "Próximo pago"
                    ),

                    dateField(
                        "start_date",
                        "Start Date",
                        "Fecha de inicio",
                        today()
                    ),

                    checkbox(
                        "is_active",
                        "Active Income Source",
                        "Fuente activa",
                        true
                    ),

                    notes()

                ];

            }

        };

    }

    async function renderIncomeSources(context) {

        const spec = incomeSourceSpec();

        const rows = await A.listRecords(
            "income_sources",
            { order: "name" }
        );

        if (!context.isCurrent()) return;

        const panel = A.panel(
            L("Income Sources", "Fuentes de ingresos")
        );

        if (A.canWrite()) {

            panel.append(

                A.button(
                    L("Add Income Source", "Agregar fuente"),
                    () => editRecord(spec),
                    { writeOnly: true }
                )

            );

        }

        panel.append(

            A.table([

                col("Source", "Fuente", "name"),

                col("Employer", "Empleador", "employer"),

                enumCol(
                    "Frequency", "Frecuencia",
                    "pay_frequency"
                ),

                moneyCol(
                    "Net Pay", "Pago neto",
                    "net_amount"
                ),

                dateCol(
                    "Next Pay", "Próximo pago",
                    "next_pay_date"
                )

            ], rows, row => recordActions(spec, row))

        );

        panel.classList.add("mt-4");

        context.content.append(panel);

    }

    // ========================================================
    // 6. FINANCIAL ACCOUNTS
    // ========================================================

    function accountsSpec() {

        return {

            table: "accounts",

            title: () => L("Accounts", "Cuentas"),

            singular: () => L("Account", "Cuenta"),

            subtitle: () => L(
                "Manage manually recorded accounts and balances.",
                "Administra cuentas y saldos registrados manualmente."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Account Name",
                        "Nombre de cuenta",
                        true
                    ),

                    select(
                        "account_type",
                        "Account Type",
                        "Tipo de cuenta",
                        [
                            "checking", "savings", "cash",
                            "investment", "credit_card",
                            "other"
                        ],
                        "checking"
                    ),

                    text(
                        "institution",
                        "Financial Institution",
                        "Institución financiera"
                    ),

                    {
                        name: "opening_balance",
                        label: L(
                            "Opening Balance",
                            "Saldo inicial"
                        ),
                        type: "number",
                        step: 0.01,
                        required: true,
                        value: 0
                    },

                    dateField(
                        "opening_date",
                        "Opening Balance Date",
                        "Fecha del saldo inicial",
                        today(),
                        true
                    ),

                    {
                        name: "color",
                        label: L("Color", "Color"),
                        type: "color",
                        value: "#56816C"
                    },

                    checkbox(
                        "include_in_net_worth",
                        "Include in Net Worth",
                        "Incluir en patrimonio neto",
                        true
                    ),

                    checkbox(
                        "is_active",
                        "Active Account",
                        "Cuenta activa",
                        true
                    ),

                    notes()

                ];

            },

            async columns() {

                const balances = await A.listRecords(
                    "v_account_balances"
                );

                return [

                    col("Account", "Cuenta", "name"),

                    enumCol(
                        "Type", "Tipo",
                        "account_type"
                    ),

                    col(
                        "Institution", "Institución",
                        "institution"
                    ),

                    moneyCol(
                        "Opening Balance", "Saldo inicial",
                        "opening_balance"
                    ),

                    col(
                        "Current Balance",
                        "Saldo actual",
                        "current_balance",
                        row => {

                            const balance = balances.find(
                                item =>
                                    item.account_id === row.id ||
                                    item.id === row.id
                            );

                            return money(
                                balance?.current_balance
                            );

                        },
                        true
                    )

                ];

            },

            allowDelete: false

        };

    }

    // ========================================================
    // 7. BUDGETS
    // ========================================================

    function budgetSpec() {

        return {

            table: "budgets",

            title: () => L("Budgets", "Presupuestos"),

            singular: () => L("Budget", "Presupuesto"),

            subtitle: () => L(
                "Plan spending before the money is spent.",
                "Planifica los gastos antes de gastar el dinero."
            ),

            async fields() {

                const end = new Date();

                end.setMonth(end.getMonth() + 1, 0);

                const endDate =
                    end.getFullYear() + "-" +
                    String(end.getMonth() + 1)
                        .padStart(2, "0") + "-" +
                    String(end.getDate())
                        .padStart(2, "0");

                return [

                    text(
                        "name", "Budget Name",
                        "Nombre del presupuesto",
                        true
                    ),

                    select(
                        "budget_type",
                        "Budget Period",
                        "Periodo",
                        [
                            "weekly", "biweekly",
                            "monthly", "annual", "custom"
                        ],
                        "monthly"
                    ),

                    dateField(
                        "start_date",
                        "Start Date",
                        "Fecha de inicio",
                        A.monthStart(),
                        true
                    ),

                    dateField(
                        "end_date",
                        "End Date",
                        "Fecha final",
                        endDate,
                        true
                    ),

                    amount(
                        "planned_income",
                        "Planned Income",
                        "Ingresos previstos"
                    ),

                    amount(
                        "planned_savings",
                        "Planned Savings",
                        "Ahorros previstos"
                    ),

                    amount(
                        "planned_debt_payment",
                        "Planned Debt Payments",
                        "Pagos de deuda previstos"
                    ),

                    select(
                        "status",
                        "Status", "Estado",
                        [
                            "draft", "active",
                            "completed", "archived"
                        ],
                        "active"
                    ),

                    notes()

                ];

            },

            validate(values) {

                if (values.end_date < values.start_date) {

                    throw new Error(
                        L(
                            "End date must follow the start date.",
                            "La fecha final debe ser posterior a la inicial."
                        )
                    );

                }

            },

            columns() {

                return [

                    col("Budget", "Presupuesto", "name"),

                    dateCol(
                        "Start Date", "Inicio",
                        "start_date"
                    ),

                    dateCol(
                        "End Date", "Final",
                        "end_date"
                    ),

                    moneyCol(
                        "Planned Income", "Ingresos",
                        "planned_income"
                    ),

                    moneyCol(
                        "Savings", "Ahorros",
                        "planned_savings"
                    ),

                    statusCol()

                ];

            },

            extraActions(record) {

                return [

                    A.button(
                        L("Categories", "Categorías"),
                        () => openBudgetItems(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            async additional(context) {

                const rows = await A.listRecords(
                    "v_budget_performance",
                    { limit: 1000 }
                );

                if (!context.isCurrent()) return;

                const panel = A.panel(
                    L(
                        "Budget Performance",
                        "Rendimiento del presupuesto"
                    )
                );

                panel.classList.add("mt-4");

                if (!rows.length) {

                    panel.append(A.emptyState());

                } else {

                    rows.forEach(row => {

                        panel.append(

                            A.progress(
                                row.actual_amount ??
                                    row.actual_spent ??
                                    row.total_spent ??
                                    0,

                                row.planned_amount ?? 0,

                                row.category_name ||
                                    row.name ||
                                    L("Category", "Categoría")
                            )

                        );

                    });

                }

                context.content.append(panel);

            }

        };

    }

    async function openBudgetItems(budget) {

        const householdId = A.currentHouseholdId();

        const rows = await A.listRecords(
            "budget_items",
            { filters: { budget_id: budget.id } }
        );

        const categories =
            await categoryOptions("expense");

        if (householdId !== A.currentHouseholdId()) {
            return;
        }

        const content = A.el("div");

        const total = rows.reduce(
            (sum, row) =>
                sum + Number(row.planned_amount || 0),
            0
        );

        content.append(

            summaryMetrics([

                {
                    label: L(
                        "Planned Income",
                        "Ingresos previstos"
                    ),
                    value: money(budget.planned_income)
                },

                {
                    label: L(
                        "Planned Expenses",
                        "Gastos previstos"
                    ),
                    value: money(total)
                },

                {
                    label: L(
                        "Unallocated Amount",
                        "Monto sin asignar"
                    ),
                    value: money(
                        Number(budget.planned_income || 0) -
                        total -
                        Number(budget.planned_savings || 0) -
                        Number(budget.planned_debt_payment || 0)
                    )
                }

            ])

        );

        content.append(

            A.table([

                col(
                    "Category", "Categoría", "category_id",
                    row => lookupLabel(
                        categories,
                        row.category_id
                    )
                ),

                moneyCol(
                    "Planned Amount",
                    "Monto previsto",
                    "planned_amount"
                )

            ], rows, row => A.canWrite() ? [

                A.button(
                    A.t("delete"),
                    async () => {

                        const confirmed =
                            await A.confirmAction({

                                message: L(
                                    "Delete this budget allocation?",
                                    "¿Eliminar esta asignación?"
                                )

                            });

                        if (!confirmed ||
                            householdId !==
                            A.currentHouseholdId()) {
                            return;
                        }

                        await A.deleteRecord(
                            "budget_items",
                            row.id
                        );

                        $("detailDialog").close();

                        await A.refresh();

                    },
                    {
                        variant: "danger",
                        small: true
                    }
                )

            ] : [])

        );

        const actions = [];

        if (A.canWrite()) {

            actions.push(

                A.button(
                    L(
                        "Add Budget Category",
                        "Agregar categoría"
                    ),
                    () => {

                        $("detailDialog").close();

                        A.openForm({

                            title: L(
                                "Budget Allocation",
                                "Asignación de presupuesto"
                            ),

                            fields: [

                                select(
                                    "category_id",
                                    "Category",
                                    "Categoría",
                                    categories,
                                    null
                                ),

                                amount(
                                    "planned_amount",
                                    "Planned Amount",
                                    "Monto previsto"
                                ),

                                notes()

                            ],

                            async onSubmit(values) {

                                await A.createRecord(
                                    "budget_items",
                                    {
                                        ...values,
                                        budget_id: budget.id
                                    }
                                );

                            }

                        });

                    }

                )

            );

        }

        A.openDetails(
            budget.name,
            content,
            actions
        );

    }

    // ========================================================
    // 8. SUBSCRIPTIONS
    // ========================================================

    function subscriptionsSpec() {

        return {

            table: "subscriptions",

            title: () =>
                L("Subscriptions", "Suscripciones"),

            singular: () =>
                L("Subscription", "Suscripción"),

            subtitle: () => L(
                "Understand the cost of recurring services.",
                "Comprende el costo de los servicios recurrentes."
            ),

            async fields() {

                return [

                    text("name", "Service Name", "Servicio", true),

                    text("provider", "Provider", "Proveedor"),

                    amount("amount", "Billing Amount", "Monto"),

                    select(
                        "billing_frequency",
                        "Billing Frequency",
                        "Frecuencia de facturación",
                        [
                            "weekly", "biweekly",
                            "monthly", "quarterly", "annual"
                        ],
                        "monthly"
                    ),

                    dateField(
                        "next_billing_date",
                        "Next Billing Date",
                        "Próxima facturación"
                    ),

                    select(
                        "account_id",
                        "Payment Account",
                        "Cuenta de pago",
                        await accountOptions(),
                        null,
                        false
                    ),

                    select(
                        "category_id",
                        "Category",
                        "Categoría",
                        await categoryOptions("expense"),
                        null,
                        false
                    ),

                    select(
                        "usage_level",
                        "Usage",
                        "Uso",
                        [
                            "frequent", "occasional",
                            "rare", "unused", "unknown"
                        ],
                        "unknown"
                    ),

                    checkbox(
                        "is_essential",
                        "Essential Service",
                        "Servicio esencial"
                    ),

                    select(
                        "status",
                        "Status",
                        "Estado",
                        ["active", "paused", "cancelled", "trial"],
                        "active"
                    ),

                    text(
                        "website_url",
                        "Service Website",
                        "Sitio web"
                    ),

                    notes()

                ];

            },

            columns() {

                return [

                    col("Service", "Servicio", "name"),

                    moneyCol("Cost", "Costo", "amount"),

                    enumCol(
                        "Frequency", "Frecuencia",
                        "billing_frequency"
                    ),

                    dateCol(
                        "Next Billing", "Próximo pago",
                        "next_billing_date"
                    ),

                    enumCol(
                        "Usage", "Uso",
                        "usage_level"
                    ),

                    statusCol()

                ];

            },

            summary(rows) {

                const factors = {

                    weekly: 52 / 12,
                    biweekly: 26 / 12,
                    monthly: 1,
                    quarterly: 1 / 3,
                    annual: 1 / 12

                };

                const active = rows.filter(
                    row => row.status === "active"
                );

                const monthly = active.reduce(
                    (sum, row) =>
                        sum +
                        Number(row.amount || 0) *
                        (factors[row.billing_frequency] || 0),
                    0
                );

                return summaryMetrics([

                    {
                        label: L(
                            "Active Subscriptions",
                            "Suscripciones activas"
                        ),
                        value: active.length
                    },

                    {
                        label: L(
                            "Estimated Monthly Cost",
                            "Costo mensual estimado"
                        ),
                        value: money(monthly)
                    },

                    {
                        label: L(
                            "Estimated Annual Cost",
                            "Costo anual estimado"
                        ),
                        value: money(monthly * 12)
                    }

                ]);

            }

        };

    }

    // ========================================================
    // 9. PAYCHECK PLANNER
    // ========================================================

    function paychecksSpec() {

        return {

            table: "paychecks",

            title: () =>
                L("Paycheck Planner", "Planificador de pagos"),

            singular: () =>
                L("Paycheck", "Pago salarial"),

            subtitle: () => L(
                "Give your next paycheck a purpose.",
                "Asigna un propósito a tu próximo pago."
            ),

            order: "expected_date",

            async fields() {

                return [

                    text(
                        "name",
                        "Paycheck Name",
                        "Nombre del pago",
                        true
                    ),

                    select(
                        "income_source_id",
                        "Income Source",
                        "Fuente de ingreso",
                        await referenceOptions("income_sources"),
                        null,
                        false
                    ),

                    select(
                        "family_member_id",
                        "Family Member",
                        "Miembro de familia",
                        await familyOptions(),
                        null,
                        false
                    ),

                    dateField(
                        "expected_date",
                        "Expected Payday",
                        "Fecha prevista",
                        today(),
                        true
                    ),

                    dateField(
                        "received_date",
                        "Received Date",
                        "Fecha recibida"
                    ),

                    amount(
                        "gross_amount",
                        "Gross Pay",
                        "Pago bruto"
                    ),

                    amount(
                        "expected_net_amount",
                        "Expected Net Pay",
                        "Pago neto previsto"
                    ),

                    amount(
                        "actual_net_amount",
                        "Actual Net Pay",
                        "Pago neto real"
                    ),

                    select(
                        "status",
                        "Status", "Estado",
                        [
                            "expected", "received",
                            "allocated", "cancelled"
                        ],
                        "expected"
                    ),

                    notes()

                ];

            },

            columns() {

                return [

                    col("Paycheck", "Pago", "name"),

                    dateCol(
                        "Expected Date",
                        "Fecha prevista",
                        "expected_date"
                    ),

                    moneyCol(
                        "Expected Pay",
                        "Pago previsto",
                        "expected_net_amount"
                    ),

                    moneyCol(
                        "Actual Pay",
                        "Pago real",
                        "actual_net_amount"
                    ),

                    statusCol()

                ];

            },

            extraActions(record) {

                return [

                    A.button(
                        L("Allocate", "Asignar"),
                        () => openPaycheckAllocations(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    async function openPaycheckAllocations(paycheck) {

        const rows = await A.listRecords(
            "paycheck_allocations",
            {
                filters: {
                    paycheck_id: paycheck.id
                }
            }
        );

        const expected = Number(
            paycheck.status === "expected"
                ? paycheck.expected_net_amount
                : paycheck.actual_net_amount
        ) || 0;

        const allocated = rows.reduce(
            (sum, row) => sum + Number(row.amount || 0),
            0
        );

        const content = A.el("div");

        content.append(

            summaryMetrics([

                {
                    label: L("Paycheck", "Pago"),
                    value: money(expected)
                },

                {
                    label: L("Allocated", "Asignado"),
                    value: money(allocated)
                },

                {
                    label: L("Remaining", "Restante"),
                    value: money(expected - allocated)
                }

            ]),

            A.table([

                col("Name", "Nombre", "name"),

                enumCol(
                    "Type", "Tipo",
                    "allocation_type"
                ),

                moneyCol("Amount", "Monto", "amount")

            ], rows)

        );

        const actions = [];

        if (A.canWrite()) {

            actions.push(

                A.button(
                    L("Add Allocation", "Agregar asignación"),
                    () => {

                        $("detailDialog").close();

                        A.openForm({

                            title: L(
                                "Paycheck Allocation",
                                "Asignación de pago"
                            ),

                            fields: [

                                text(
                                    "name",
                                    "Purpose",
                                    "Propósito",
                                    true
                                ),

                                select(
                                    "allocation_type",
                                    "Allocation Type",
                                    "Tipo de asignación",
                                    [
                                        "needs", "wants",
                                        "savings", "debt",
                                        "giving", "other"
                                    ],
                                    "needs"
                                ),

                                amount(
                                    "amount",
                                    "Amount",
                                    "Monto"
                                )

                            ],

                            async onSubmit(values) {

                                await A.createRecord(
                                    "paycheck_allocations",
                                    {
                                        ...values,
                                        paycheck_id: paycheck.id
                                    }
                                );

                            }

                        });

                    }

                )

            );

        }

        A.openDetails(
            paycheck.name,
            content,
            actions
        );

    }

    // ========================================================
    // 10. DIGITAL ENVELOPES
    // ========================================================

    function envelopesSpec() {

        return {

            table: "envelopes",

            title: () =>
                L("Envelopes", "Sobres"),

            singular: () =>
                L("Envelope", "Sobre"),

            subtitle: () => L(
                "Designate money for specific spending purposes.",
                "Asigna dinero a propósitos específicos."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Envelope Name",
                        "Nombre del sobre",
                        true
                    ),

                    select(
                        "category_id",
                        "Category",
                        "Categoría",
                        await categoryOptions("expense"),
                        null,
                        false
                    ),

                    amount(
                        "target_amount",
                        "Target Amount",
                        "Monto objetivo"
                    ),

                    amount(
                        "opening_allocation",
                        "Opening Allocation",
                        "Asignación inicial"
                    ),

                    checkbox(
                        "is_active",
                        "Active Envelope",
                        "Sobre activo",
                        true
                    ),

                    notes()

                ];

            },

            async columns() {

                const balances = await A.listRecords(
                    "v_envelope_balances"
                );

                return [

                    col("Envelope", "Sobre", "name"),

                    moneyCol(
                        "Target", "Objetivo",
                        "target_amount"
                    ),

                    moneyCol(
                        "Opening Allocation",
                        "Asignación inicial",
                        "opening_allocation"
                    ),

                    col(
                        "Balance", "Saldo", "balance",
                        row => {

                            const balance = balances.find(
                                item =>
                                    item.envelope_id === row.id ||
                                    item.id === row.id
                            );

                            return money(
                                balance?.current_balance ??
                                balance?.available_balance
                            );

                        },
                        true
                    )

                ];

            },

            extraActions(record) {

                return [

                    A.button(
                        L("Record Entry", "Registrar movimiento"),
                        () => A.openForm({

                            title: record.name,

                            fields: [

                                select(
                                    "entry_type",
                                    "Entry Type",
                                    "Tipo",
                                    [
                                        "allocation",
                                        "withdrawal",
                                        "spending"
                                    ],
                                    "allocation"
                                ),

                                amount(
                                    "amount", "Amount", "Monto"
                                ),

                                dateField(
                                    "entry_date",
                                    "Date", "Fecha",
                                    today(),
                                    true
                                ),

                                notes()

                            ],

                            async onSubmit(values) {

                                await A.createRecord(
                                    "envelope_entries",
                                    {
                                        ...values,
                                        envelope_id: record.id
                                    }
                                );

                            }

                        }),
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
    // 11. DEBT MANAGEMENT
    // ========================================================

    function debtsSpec() {

        return {

            table: "debts",

            title: () =>
                L("Debt Management", "Gestión de deudas"),

            singular: () => L("Debt", "Deuda"),

            subtitle: () => L(
                "Track balances, required payments and repayment progress.",
                "Registra saldos, pagos requeridos y progreso."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Debt Name",
                        "Nombre de deuda",
                        true
                    ),

                    text("lender", "Lender", "Acreedor"),

                    select(
                        "debt_type",
                        "Debt Type",
                        "Tipo de deuda",
                        [
                            "credit_card", "mortgage",
                            "auto_loan", "student_loan",
                            "personal_loan", "medical",
                            "business_loan", "tax_debt",
                            "family_loan",
                            "buy_now_pay_later", "other"
                        ],
                        "credit_card"
                    ),

                    select(
                        "account_id",
                        "Linked Credit Account",
                        "Cuenta de crédito vinculada",
                        await accountOptions(),
                        null,
                        false
                    ),

                    amount(
                        "original_balance",
                        "Original Balance",
                        "Saldo original"
                    ),

                    amount(
                        "opening_balance",
                        "Current Starting Balance",
                        "Saldo inicial actual"
                    ),

                    dateField(
                        "opening_date",
                        "Balance Date",
                        "Fecha de saldo",
                        today(),
                        true
                    ),

                    numeric(
                        "interest_rate",
                        "Annual Interest Rate (%)",
                        "Tasa anual de interés (%)",
                        0, 0, 100, 0.01
                    ),

                    amount(
                        "minimum_payment",
                        "Minimum Monthly Payment",
                        "Pago mensual mínimo"
                    ),

                    amount(
                        "planned_extra_payment",
                        "Planned Extra Payment",
                        "Pago adicional previsto"
                    ),

                    {
                        ...amount(
                            "credit_limit",
                            "Credit Limit",
                            "Límite de crédito"
                        ),
                        required: false,
                        value: null
                    },

                    dateField(
                        "next_payment_date",
                        "Next Payment",
                        "Próximo pago"
                    ),

                    checkbox(
                        "is_overdue",
                        "Payment Is Overdue",
                        "Pago atrasado"
                    ),

                    amount(
                        "overdue_amount",
                        "Overdue Amount",
                        "Monto atrasado"
                    ),

                    select(
                        "status",
                        "Status", "Estado",
                        [
                            "active", "paid_off",
                            "deferred", "collections",
                            "closed"
                        ],
                        "active"
                    ),

                    notes()

                ];

            },

            async validate(values) {

                if (values.account_id) {

                    const account = await A.getRecord(
                        "accounts",
                        values.account_id
                    );

                    if (
                        account.account_type !== "credit_card"
                    ) {

                        throw new Error(
                            L(
                                "Only credit card accounts can be linked here.",
                                "Solo se pueden vincular cuentas de tarjetas de crédito."
                            )
                        );

                    }

                }

            },

            async columns() {

                const balances = await A.listRecords(
                    "v_debt_balances"
                );

                return [

                    col("Debt", "Deuda", "name"),

                    col("Lender", "Acreedor", "lender"),

                    col(
                        "Current Balance",
                        "Saldo actual",
                        "current_balance",
                        row => {

                            const balance = balances.find(
                                item =>
                                    item.debt_id === row.id ||
                                    item.id === row.id
                            );

                            return money(
                                balance?.current_balance
                            );

                        },
                        true
                    ),

                    col(
                        "Interest Rate", "Tasa de interés",
                        "interest_rate",
                        row =>
                            A.number(row.interest_rate, 2) + "%"
                    ),

                    moneyCol(
                        "Minimum Payment",
                        "Pago mínimo",
                        "minimum_payment"
                    ),

                    dateCol(
                        "Next Payment",
                        "Próximo pago",
                        "next_payment_date"
                    ),

                    statusCol()

                ];

            },

            async summary() {

                const rows = await A.listRecords(
                    "v_dashboard_overview",
                    { limit: 1 }
                );

                return summaryMetrics([

                    {
                        label: L(
                            "Total Outstanding Debt",
                            "Deuda pendiente total"
                        ),
                        value: money(rows[0]?.total_debt)
                    }

                ]);

            },

            extraActions(record) {

                return [

                    A.button(
                        L("Record Payment", "Registrar pago"),
                        () => recordDebtPayment(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    ),

                    A.button(
                        L("Payoff Estimate", "Estimación de pago"),
                        () => debtPayoffEstimate(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            },

            allowDelete: false

        };

    }

    async function recordDebtPayment(debt) {

        const transactions = await A.listRecords(
            "transactions",
            {
                filters: {
                    status: "completed",
                    transaction_type:
                        debt.account_id
                            ? "transfer"
                            : "expense"
                },
                order: "transaction_date",
                ascending: false,
                limit: 100
            }
        );

        const eligible = transactions.filter(row =>

            !debt.account_id ||
            row.destination_account_id === debt.account_id

        );

        A.openForm({

            title: L(
                "Record Debt Payment",
                "Registrar pago de deuda"
            ),

            description: L(
                "Link an existing payment transaction when available. Recording a debt payment alone does not move money between accounts.",
                "Vincula una transacción existente cuando esté disponible. Registrar un pago de deuda por sí solo no mueve dinero entre cuentas."
            ),

            fields: [

                amount(
                    "amount",
                    "Total Payment",
                    "Pago total"
                ),

                amount(
                    "principal_amount",
                    "Principal",
                    "Capital"
                ),

                amount(
                    "interest_amount",
                    "Interest",
                    "Interés"
                ),

                amount(
                    "fee_amount",
                    "Fees",
                    "Cargos"
                ),

                dateField(
                    "payment_date",
                    "Payment Date",
                    "Fecha del pago",
                    today(),
                    true
                ),

                select(
                    "payment_type",
                    "Payment Type",
                    "Tipo de pago",
                    [
                        "regular", "extra",
                        "settlement", "final"
                    ],
                    "regular"
                ),

                select(
                    "transaction_id",
                    "Existing Transaction",
                    "Transacción existente",
                    eligible.map(row => ({
                        value: row.id,
                        label:
                            row.description +
                            " — " + money(row.amount)
                    })),
                    null,
                    false
                ),

                notes()

            ],

            async onSubmit(values) {

                const sum =
                    values.principal_amount +
                    values.interest_amount +
                    values.fee_amount;

                if (
                    values.amount <= 0 ||
                    Math.abs(sum - values.amount) > 0.005
                ) {

                    throw new Error(
                        L(
                            "Principal, interest and fees must equal the total payment.",
                            "El capital, interés y cargos deben sumar el pago total."
                        )
                    );

                }

                if (values.transaction_id) {

                    const transaction = eligible.find(
                        row => row.id === values.transaction_id
                    );

                    if (
                        !transaction ||
                        Math.abs(
                            Number(transaction.amount) -
                            values.amount
                        ) > 0.005
                    ) {

                        throw new Error(
                            L(
                                "The linked transaction must match the payment amount.",
                                "La transacción vinculada debe coincidir con el monto del pago."
                            )
                        );

                    }

                }

                await A.createRecord(
                    "debt_payments",
                    {
                        ...values,
                        debt_id: debt.id
                    }
                );

            }

        });

    }

    function showCalculation(title, result) {

        const content = A.el("div");

        const disclaimer = A.el(
            "p",
            "message info",
            L(
                "This calculation is an estimate, not a guarantee. Actual results depend on future payments, rates and fees.",
                "Este cálculo es una estimación, no una garantía. Los resultados dependen de los pagos, tasas y cargos futuros."
            )
        );

        content.append(disclaimer);

        if (result && typeof result === "object") {

            Object.entries(result).forEach(([key, value]) => {

                if (Array.isArray(value)) {

                    if (!value.length) return;

                    if (
                        value[0] &&
                        typeof value[0] === "object"
                    ) {

                        const columns =
                            Object.keys(value[0])
                                .filter(column =>
                                    typeof value[0][column] !== "object"
                                )
                                .map(column => ({

                                    key: column,

                                    label: A.pretty(column),

                                    render: row => {

                                        const v = row[column];

                                        if (typeof v === "number") {

                                            return /month|year|rate|period|count/i
                                                .test(column)
                                                    ? A.number(v, 2)
                                                    : money(v);

                                        }

                                        return v ?? "—";

                                    }

                                }));

                        content.append(
                            A.el("h3", "", A.pretty(key)),
                            A.table(columns, value.slice(0, 600))
                        );

                    }

                } else if (value !== null &&
                    typeof value !== "object") {

                    const row = A.el("div", "detail-row");

                    row.append(

                        A.el(
                            "span",
                            "muted",
                            A.pretty(key)
                        ),

                        A.el(
                            "strong",
                            "",
                            typeof value === "number"
                                ? /month|year|rate|count/i.test(key)
                                    ? A.number(value, 2)
                                    : money(value)
                                : String(value)
                        )

                    );

                    content.append(row);

                }

            });

        } else {

            content.append(
                A.el("strong", "", String(result ?? "—"))
            );

        }

        A.openDetails(title, content);

    }

    async function debtPayoffEstimate(debt) {

        const rows = await A.listRecords(
            "v_debt_balances"
        );

        const current = rows.find(
            row =>
                row.debt_id === debt.id ||
                row.id === debt.id
        );

        if (current?.current_balance == null) {

            A.toast(
                L(
                    "Current debt balance is unavailable.",
                    "El saldo actual no está disponible."
                ),
                "error"
            );

            return;

        }

        A.openForm({

            title: L(
                "Debt Payoff Estimate",
                "Estimación de liquidación"
            ),

            writeOnly: false,

            refresh: false,

            fields: [

                amount(
                    "balance",
                    "Balance",
                    "Saldo",
                    Number(current.current_balance)
                ),

                numeric(
                    "annual_rate",
                    "Annual Interest Rate (%)",
                    "Tasa anual (%)",
                    Number(
                        current.effective_interest_rate ??
                        debt.interest_rate ??
                        0
                    ),
                    0, 100, 0.01
                ),

                amount(
                    "monthly_payment",
                    "Monthly Payment",
                    "Pago mensual",
                    Number(debt.minimum_payment || 0) +
                    Number(debt.planned_extra_payment || 0)
                )

            ],

            async onSubmit(values) {

                const result = await A.rpc(
                    "calculate_debt_payoff",
                    {
                        p_balance: values.balance,
                        p_annual_rate: values.annual_rate,
                        p_monthly_payment: values.monthly_payment,
                        p_max_months: 600
                    }
                );

                showCalculation(
                    L("Payoff Estimate", "Estimación de pago"),
                    result
                );

            }

        });

    }

    function debtSimulator() {

        A.openForm({

            title: L(
                "Debt Repayment Simulator",
                "Simulador de pago de deudas"
            ),

            writeOnly: false,

            refresh: false,

            fields: [

                select(
                    "strategy",
                    "Repayment Strategy",
                    "Estrategia de pago",
                    ["avalanche", "snowball", "custom"],
                    "avalanche"
                ),

                amount(
                    "monthly_extra",
                    "Extra Monthly Payment",
                    "Pago adicional mensual"
                )

            ],

            async onSubmit(values) {

                const result = await A.rpc(
                    "simulate_debt_plan",
                    {
                        p_household_id: A.currentHouseholdId(),
                        p_strategy: values.strategy,
                        p_monthly_extra: values.monthly_extra,
                        p_max_months: 600
                    }
                );

                showCalculation(
                    L(
                        "Debt Simulation",
                        "Simulación de deudas"
                    ),
                    result
                );

            }

        });

    }

    async function renderCreditUtilization(context) {

        const rows = await A.listRecords(
            "v_credit_utilization"
        );

        if (!context.isCurrent()) return;

        const panel = A.panel(
            L(
                "Credit Utilization",
                "Utilización de crédito"
            )
        );

        panel.classList.add("mt-4");

        if (!rows.length) {

            panel.append(A.emptyState());

        } else {

            rows.forEach(row => {

                const name =
                    row.name ||
                    row.debt_name ||
                    L("Credit Account", "Cuenta de crédito");

                const balance =
                    row.current_balance ?? row.balance;

                const limit = row.credit_limit;

                panel.append(

                    A.progress(balance, limit, name),

                    A.el(
                        "p",
                        "helper-text",
                        money(balance) + " / " + money(limit)
                    )

                );

            });

        }

        context.content.append(panel);

    }

    // ========================================================
    // 12. SAVINGS GOALS
    // ========================================================

    function savingsSpec() {

        return {

            table: "savings_goals",

            title: () =>
                L("Savings Goals", "Metas de ahorro"),

            singular: () =>
                L("Savings Goal", "Meta de ahorro"),

            subtitle: () => L(
                "Save intentionally for your family's future.",
                "Ahorra intencionalmente para el futuro de tu familia."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Goal Name",
                        "Nombre de la meta",
                        true
                    ),

                    select(
                        "goal_type",
                        "Goal Type",
                        "Tipo de meta",
                        [
                            "emergency_fund", "college",
                            "retirement", "vacation",
                            "home_purchase", "vehicle",
                            "medical", "wedding", "business",
                            "investment",
                            "generational_wealth", "custom"
                        ],
                        "custom"
                    ),

                    select(
                        "account_id",
                        "Associated Account",
                        "Cuenta asociada",
                        await accountOptions(),
                        null,
                        false
                    ),

                    select(
                        "family_member_id",
                        "Family Member",
                        "Miembro de familia",
                        await familyOptions(),
                        null,
                        false
                    ),

                    amount(
                        "target_amount",
                        "Savings Target",
                        "Meta de ahorro"
                    ),

                    amount(
                        "opening_saved_amount",
                        "Already Saved",
                        "Ahorro inicial"
                    ),

                    dateField(
                        "opening_date",
                        "Opening Date",
                        "Fecha inicial",
                        today(),
                        true
                    ),

                    amount(
                        "monthly_contribution",
                        "Monthly Contribution",
                        "Aporte mensual"
                    ),

                    dateField(
                        "target_date",
                        "Target Date",
                        "Fecha objetivo"
                    ),

                    select(
                        "status",
                        "Status", "Estado",
                        [
                            "planned", "active",
                            "completed", "paused",
                            "cancelled"
                        ],
                        "active"
                    ),

                    notes()

                ];

            },

            validate(values) {

                if (values.target_amount <= 0) {

                    throw new Error(
                        L(
                            "Set a positive savings target.",
                            "Establece una meta mayor que cero."
                        )
                    );

                }

            },

            async columns() {

                const progress = await A.listRecords(
                    "v_savings_progress"
                );

                function match(row) {

                    return progress.find(item =>

                        item.savings_goal_id === row.id ||
                        item.goal_id === row.id ||
                        item.id === row.id

                    );

                }

                return [

                    col("Goal", "Meta", "name"),

                    moneyCol(
                        "Target", "Objetivo",
                        "target_amount"
                    ),

                    col(
                        "Saved", "Ahorrado", "current_saved",
                        row => money(match(row)?.current_saved),
                        true
                    ),

                    col(
                        "Progress", "Progreso", "progress",
                        row => {

                            const saved = match(row)?.current_saved;

                            return saved == null
                                ? "—"
                                : A.progress(
                                    saved,
                                    row.target_amount,
                                    ""
                                );

                        }
                    ),

                    dateCol(
                        "Target Date",
                        "Fecha objetivo",
                        "target_date"
                    ),

                    statusCol()

                ];

            },

            extraActions(record) {

                return [

                    A.button(
                        L(
                            "Record Contribution",
                            "Registrar aporte"
                        ),
                        () => recordSavingsContribution(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    function recordSavingsContribution(goal) {

        A.openForm({

            title: goal.name,

            description: L(
                "Record money designated for this goal. This does not automatically create an account transaction.",
                "Registra dinero destinado a esta meta. Esto no crea automáticamente una transacción."
            ),

            fields: [

                select(
                    "contribution_type",
                    "Contribution Type",
                    "Tipo de aporte",
                    [
                        "deposit", "withdrawal", "interest",
                        "adjustment_increase",
                        "adjustment_decrease"
                    ],
                    "deposit"
                ),

                amount(
                    "amount",
                    "Amount",
                    "Monto"
                ),

                dateField(
                    "contribution_date",
                    "Date",
                    "Fecha",
                    today(),
                    true
                ),

                notes()

            ],

            async onSubmit(values) {

                if (!(values.amount > 0)) {

                    throw new Error(
                        L(
                            "Enter a positive amount.",
                            "Ingresa un monto positivo."
                        )
                    );

                }

                await A.createRecord(
                    "savings_contributions",
                    {
                        ...values,
                        savings_goal_id: goal.id
                    }
                );

            }

        });

    }

    async function renderEmergencyFund(context) {

        const rows = await A.listRecords(
            "v_dashboard_overview",
            { limit: 1 }
        );

        if (!context.isCurrent()) return;

        const overview = rows[0];

        const panel = A.panel(
            L("Emergency Fund", "Fondo de emergencia")
        );

        panel.classList.add("mt-4");

        panel.append(

            A.el(
                "p",
                "muted",
                L(
                    "Emergency coverage is based on the financial information you have recorded.",
                    "La cobertura de emergencia se basa en la información financiera registrada."
                )
            ),

            A.metric(
                L(
                    "Months of Required Obligations Covered",
                    "Meses de obligaciones cubiertos"
                ),
                overview?.emergency_months_covered == null
                    ? "—"
                    : A.number(
                        overview.emergency_months_covered,
                        1
                    )
            )

        );

        context.content.append(panel);

    }

    // ========================================================
    // 13. NET WORTH
    // ========================================================

    function assetSpec() {

        return {

            table: "assets",

            singular: () => L("Asset", "Activo"),

            async fields() {

                return [

                    text(
                        "name",
                        "Asset Name",
                        "Nombre del activo",
                        true
                    ),

                    select(
                        "asset_type",
                        "Asset Type",
                        "Tipo de activo",
                        [
                            "real_estate", "vehicle",
                            "business", "investment",
                            "retirement_account", "cash",
                            "collectible", "equipment",
                            "personal_property", "other"
                        ],
                        "other"
                    ),

                    amount(
                        "purchase_price",
                        "Purchase Price",
                        "Precio de compra"
                    ),

                    dateField(
                        "purchase_date",
                        "Purchase Date",
                        "Fecha de compra"
                    ),

                    amount(
                        "current_value",
                        "Current Estimated Value",
                        "Valor actual estimado"
                    ),

                    dateField(
                        "valuation_date",
                        "Valuation Date",
                        "Fecha de valoración",
                        today(),
                        true
                    ),

                    checkbox(
                        "include_in_net_worth",
                        "Include in Net Worth",
                        "Incluir en patrimonio neto",
                        true
                    ),

                    checkbox(
                        "is_active",
                        "Active Asset",
                        "Activo vigente",
                        true
                    ),

                    notes()

                ];

            }

        };

    }

    function liabilitySpec() {

        return {

            table: "liabilities",

            singular: () =>
                L("Other Liability", "Otro pasivo"),

            async fields() {

                return [

                    text(
                        "name",
                        "Liability Name",
                        "Nombre del pasivo",
                        true
                    ),

                    select(
                        "liability_type",
                        "Liability Type",
                        "Tipo de pasivo",
                        [
                            "unpaid_bill", "tax_obligation",
                            "legal_obligation",
                            "personal_obligation", "other"
                        ],
                        "other"
                    ),

                    amount("amount", "Amount", "Monto"),

                    dateField(
                        "due_date",
                        "Due Date",
                        "Vencimiento"
                    ),

                    checkbox(
                        "is_active",
                        "Active Liability",
                        "Pasivo vigente",
                        true
                    ),

                    notes()

                ];

            }

        };

    }

    function registerNetWorth() {

        A.registerPage("net-worth", {

            title: () =>
                L("Net Worth", "Patrimonio neto"),

            subtitle: () => L(
                "Understand the difference between what you own and what you owe.",
                "Comprende la diferencia entre tus activos y tus deudas."
            ),

            async render(context) {

                const [overview, assets, liabilities, snapshots] =
                    await Promise.all([

                        A.listRecords(
                            "v_net_worth",
                            { limit: 1 }
                        ),

                        A.listRecords(
                            "assets",
                            { order: "name" }
                        ),

                        A.listRecords(
                            "liabilities",
                            { order: "name" }
                        ),

                        A.listRecords(
                            "net_worth_snapshots",
                            {
                                order: "snapshot_date",
                                ascending: false,
                                limit: 100
                            }
                        )

                    ]);

                if (!context.isCurrent()) return;

                const summary = overview[0];

                context.content.append(

                    summaryMetrics([

                        {
                            label: L(
                                "Total Assets",
                                "Activos totales"
                            ),
                            value: money(summary?.total_assets)
                        },

                        {
                            label: L(
                                "Total Liabilities",
                                "Pasivos totales"
                            ),
                            value: money(
                                summary?.total_liabilities
                            )
                        },

                        {
                            label: L(
                                "Net Worth",
                                "Patrimonio neto"
                            ),
                            value: money(summary?.net_worth)
                        }

                    ]),

                    A.el(
                        "p",
                        "message info",
                        L(
                            "Avoid counting the same asset or debt twice. Do not add an account balance again as a separate asset.",
                            "Evita contabilizar el mismo activo o deuda dos veces. No agregues nuevamente el saldo de una cuenta como activo separado."
                        )
                    )

                );

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            L("Add Asset", "Agregar activo"),
                            () => editRecord(assetSpec())
                        ),

                        A.button(
                            L("Add Liability", "Agregar pasivo"),
                            () => editRecord(liabilitySpec()),
                            { variant: "secondary" }
                        ),

                        A.button(
                            L("Save Snapshot", "Guardar historial"),
                            async () => {

                                await A.rpc(
                                    "save_net_worth_snapshot",
                                    {
                                        p_household_id:
                                            A.currentHouseholdId()
                                    }
                                );

                                A.toast(A.t("saved"));

                                await A.refresh();

                            },
                            { variant: "secondary" }
                        )

                    );

                }

                const assetPanel = A.panel(
                    L("Additional Assets", "Activos adicionales")
                );

                assetPanel.append(

                    A.table([

                        col("Asset", "Activo", "name"),

                        enumCol(
                            "Type", "Tipo",
                            "asset_type"
                        ),

                        moneyCol(
                            "Estimated Value",
                            "Valor estimado",
                            "current_value"
                        ),

                        dateCol(
                            "Valuation Date",
                            "Fecha de valoración",
                            "valuation_date"
                        )

                    ], assets, row => recordActions(
                        assetSpec(),
                        row
                    ))

                );

                const liabilityPanel = A.panel(
                    L("Other Liabilities", "Otros pasivos")
                );

                liabilityPanel.append(

                    A.table([

                        col("Liability", "Pasivo", "name"),

                        enumCol(
                            "Type", "Tipo",
                            "liability_type"
                        ),

                        moneyCol(
                            "Amount", "Monto",
                            "amount"
                        ),

                        dateCol(
                            "Due Date", "Vencimiento",
                            "due_date"
                        )

                    ], liabilities, row => recordActions(
                        liabilitySpec(),
                        row
                    ))

                );

                const historyPanel = A.panel(
                    L("Net Worth History", "Historial patrimonial")
                );

                historyPanel.append(

                    A.table([

                        dateCol(
                            "Date", "Fecha",
                            "snapshot_date"
                        ),

                        moneyCol(
                            "Assets", "Activos",
                            "total_assets"
                        ),

                        moneyCol(
                            "Liabilities", "Pasivos",
                            "total_liabilities"
                        ),

                        moneyCol(
                            "Net Worth",
                            "Patrimonio neto",
                            "net_worth"
                        )

                    ], snapshots)

                );

                const grid = A.el("div", "grid");

                grid.append(
                    assetPanel,
                    liabilityPanel,
                    historyPanel
                );

                context.content.append(grid);

            }

        });

    }

    // ========================================================
    // 14. WEALTH AND RETIREMENT PLANNING
    // ========================================================

    function wealthSpec() {

        return {

            table: "wealth_plans",

            title: () => L(
                "Wealth & Retirement",
                "Patrimonio y jubilación"
            ),

            singular: () => L(
                "Wealth Plan",
                "Plan patrimonial"
            ),

            subtitle: () => L(
                "Explore hypothetical long-term savings and investment growth.",
                "Explora el crecimiento hipotético de ahorros e inversiones a largo plazo."
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Plan Name",
                        "Nombre del plan",
                        true
                    ),

                    select(
                        "plan_type",
                        "Plan Type",
                        "Tipo de plan",
                        [
                            "retirement", "college",
                            "investment",
                            "generational_wealth",
                            "custom"
                        ],
                        "retirement"
                    ),

                    amount(
                        "initial_amount",
                        "Initial Amount",
                        "Monto inicial"
                    ),

                    amount(
                        "monthly_contribution",
                        "Monthly Contribution",
                        "Aporte mensual"
                    ),

                    numeric(
                        "expected_annual_return",
                        "Assumed Annual Return (%)",
                        "Rendimiento anual supuesto (%)",
                        5, 0, 100, 0.1
                    ),

                    numeric(
                        "expected_inflation",
                        "Assumed Inflation (%)",
                        "Inflación supuesta (%)",
                        3, 0, 100, 0.1
                    ),

                    numeric(
                        "years",
                        "Years",
                        "Años",
                        20, 1, 100
                    ),

                    amount(
                        "target_amount",
                        "Target Amount",
                        "Monto objetivo"
                    ),

                    notes()

                ];

            },

            columns() {

                return [

                    col("Plan", "Plan", "name"),

                    enumCol(
                        "Type", "Tipo",
                        "plan_type"
                    ),

                    moneyCol(
                        "Initial Amount",
                        "Monto inicial",
                        "initial_amount"
                    ),

                    moneyCol(
                        "Monthly Contribution",
                        "Aporte mensual",
                        "monthly_contribution"
                    ),

                    col("Years", "Años", "years"),

                    col(
                        "Assumed Return",
                        "Rendimiento supuesto",
                        "expected_annual_return",
                        row =>
                            A.number(
                                row.expected_annual_return,
                                1
                            ) + "%"
                    )

                ];

            },

            extraActions(record) {

                return [

                    A.button(
                        L("View Projection", "Ver proyección"),
                        async () => {

                            const result = await A.rpc(
                                "calculate_wealth_growth",
                                {
                                    p_initial_amount:
                                        record.initial_amount,

                                    p_monthly_contribution:
                                        record.monthly_contribution,

                                    p_annual_return:
                                        record.expected_annual_return,

                                    p_years:
                                        record.years,

                                    p_inflation:
                                        record.expected_inflation
                                }
                            );

                            showCalculation(
                                record.name,
                                result
                            );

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

    function wealthCalculator() {

        A.openForm({

            title: L(
                "Compound Growth Calculator",
                "Calculadora de crecimiento compuesto"
            ),

            writeOnly: false,

            refresh: false,

            fields: [

                amount(
                    "initial_amount",
                    "Initial Amount",
                    "Monto inicial"
                ),

                amount(
                    "monthly_contribution",
                    "Monthly Contribution",
                    "Aporte mensual",
                    100
                ),

                numeric(
                    "annual_return",
                    "Assumed Annual Return (%)",
                    "Rendimiento anual supuesto (%)",
                    5, 0, 100, 0.1
                ),

                numeric(
                    "inflation",
                    "Assumed Inflation (%)",
                    "Inflación supuesta (%)",
                    3, 0, 100, 0.1
                ),

                numeric(
                    "years",
                    "Years",
                    "Años",
                    20, 1, 100
                )

            ],

            async onSubmit(values) {

                const result = await A.rpc(
                    "calculate_wealth_growth",
                    {
                        p_initial_amount:
                            values.initial_amount,

                        p_monthly_contribution:
                            values.monthly_contribution,

                        p_annual_return:
                            values.annual_return,

                        p_years:
                            values.years,

                        p_inflation:
                            values.inflation
                    }
                );

                showCalculation(
                    L(
                        "Hypothetical Growth",
                        "Crecimiento hipotético"
                    ),
                    result
                );

            }

        });

    }

    // ========================================================
    // 15. RECURRING TRANSACTIONS
    // ========================================================

    function recurringSpec() {

        return {

            table: "recurring_rules",

            singular: () => L(
                "Recurring Transaction",
                "Transacción recurrente"
            ),

            async fields() {

                return [

                    text(
                        "name",
                        "Name",
                        "Nombre",
                        true
                    ),

                    select(
                        "transaction_type",
                        "Type", "Tipo",
                        ["income", "expense"],
                        "expense"
                    ),

                    amount(
                        "amount",
                        "Amount",
                        "Monto"
                    ),

                    select(
                        "frequency",
                        "Frequency",
                        "Frecuencia",
                        [
                            "weekly", "biweekly",
                            "semimonthly", "monthly",
                            "quarterly", "annual"
                        ],
                        "monthly"
                    ),

                    select(
                        "account_id",
                        "Account",
                        "Cuenta",
                        await accountOptions(),
                        null,
                        false
                    ),

                    dateField(
                        "start_date",
                        "Start Date",
                        "Fecha inicial",
                        today(),
                        true
                    ),

                    dateField(
                        "next_due_date",
                        "Next Due Date",
                        "Próximo vencimiento",
                        today(),
                        true
                    ),

                    dateField(
                        "end_date",
                        "End Date",
                        "Fecha final"
                    ),

                    numeric(
                        "reminder_days",
                        "Reminder Days",
                        "Días de recordatorio",
                        3, 0, 30
                    ),

                    checkbox(
                        "is_active",
                        "Active",
                        "Activo",
                        true
                    ),

                    notes()

                ];

            },

            extraActions(record) {

                if (!record.is_active) return [];

                return [

                    A.button(
                        L("Record Now", "Registrar ahora"),
                        () => recordRecurring(record),
                        {
                            variant: "secondary",
                            small: true
                        }
                    )

                ];

            }

        };

    }

    async function recordRecurring(record) {

        const accounts = await accountOptions();

        A.openForm({

            title: record.name,

            description: L(
                "Confirm the payment or income has actually occurred before recording it.",
                "Confirma que el pago o ingreso haya ocurrido antes de registrarlo."
            ),

            fields: [

                select(
                    "account_id",
                    "Account",
                    "Cuenta",
                    accounts,
                    record.account_id
                ),

                dateField(
                    "transaction_date",
                    "Transaction Date",
                    "Fecha de transacción",
                    today(),
                    true
                ),

                dateField(
                    "next_due_date",
                    "Next Recurrence",
                    "Próxima recurrencia",
                    null,
                    true
                )

            ],

            async onSubmit(values) {

                if (
                    values.next_due_date <=
                    values.transaction_date
                ) {

                    throw new Error(
                        L(
                            "The next date must be after the transaction date.",
                            "La próxima fecha debe ser posterior a la transacción."
                        )
                    );

                }

                await A.rpc(
                    "record_recurring_transaction",
                    {
                        p_rule_id: record.id,

                        p_account_id:
                            values.account_id,

                        p_transaction_date:
                            values.transaction_date,

                        p_next_due_date:
                            values.next_due_date
                    }
                );

            }

        });

    }

    async function renderRecurring(context) {

        const rows = await A.listRecords(
            "recurring_rules",
            { order: "next_due_date" }
        );

        if (!context.isCurrent()) return;

        const spec = recurringSpec();

        const panel = A.panel(
            L(
                "Recurring Transactions",
                "Transacciones recurrentes"
            )
        );

        panel.classList.add("mt-4");

        if (A.canWrite()) {

            panel.append(

                A.button(
                    L(
                        "Add Recurring Transaction",
                        "Agregar transacción recurrente"
                    ),
                    () => editRecord(spec),
                    { writeOnly: true }
                )

            );

        }

        panel.append(

            A.el(
                "p",
                "helper-text mt-2",
                L(
                    "Recurring records are reminders until you manually confirm the transaction.",
                    "Los registros recurrentes son recordatorios hasta que confirmes manualmente la transacción."
                )
            ),

            A.table([

                col("Name", "Nombre", "name"),

                enumCol(
                    "Type", "Tipo",
                    "transaction_type"
                ),

                moneyCol(
                    "Amount", "Monto",
                    "amount"
                ),

                enumCol(
                    "Frequency", "Frecuencia",
                    "frequency"
                ),

                dateCol(
                    "Next Due Date",
                    "Vencimiento",
                    "next_due_date"
                )

            ], rows, row => recordActions(spec, row))

        );

        context.content.append(panel);

    }

    // ========================================================
    // 16. REGISTER FINANCIAL MODULES
    // ========================================================

    function register(app) {

        A = app;

        const transactions = transactionSpec();

        transactions.additional = renderRecurring;

        registerRecords(
            "transactions",
            transactions
        );

        const income = transactionSpec("income");

        income.additional = renderIncomeSources;

        registerRecords("income", income);

        registerRecords(
            "expenses",
            transactionSpec("expense")
        );

        registerRecords(
            "accounts",
            accountsSpec()
        );

        registerRecords(
            "budgets",
            budgetSpec()
        );

        registerRecords(
            "subscriptions",
            subscriptionsSpec()
        );

        registerRecords(
            "paychecks",
            paychecksSpec()
        );

        registerRecords(
            "envelopes",
            envelopesSpec()
        );

        const debts = debtsSpec();

        debts.additional = async context => {

            context.actions.append(

                A.button(
                    L(
                        "Debt Simulator",
                        "Simulador de deudas"
                    ),
                    debtSimulator,
                    { variant: "secondary" }
                )

            );

            await renderCreditUtilization(context);

        };

        registerRecords("debts", debts);

        const savings = savingsSpec();

        savings.additional = renderEmergencyFund;

        registerRecords("savings", savings);

        registerNetWorth();

        const wealth = wealthSpec();

        wealth.additional = async context => {

            context.actions.append(

                A.button(
                    L(
                        "Growth Calculator",
                        "Calculadora de crecimiento"
                    ),
                    wealthCalculator,
                    { variant: "secondary" }
                )

            );

        };

        registerRecords("wealth", wealth);

        // ====================================================
        // QUICK ADD ACTIONS
        // ====================================================

        A.registerQuickAction(
            "income",
            () => editRecord(
                transactionSpec("income")
            )
        );

        A.registerQuickAction(
            "expense",
            () => editRecord(
                transactionSpec("expense")
            )
        );

        A.registerQuickAction(
            "transfer",
            () => editRecord(
                transactionSpec("transfer")
            )
        );

        A.registerQuickAction(
            "budget",
            () => editRecord(budgetSpec())
        );

        A.registerQuickAction(
            "debt",
            () => editRecord(debtsSpec())
        );

        A.registerQuickAction(
            "savings",
            () => editRecord(savingsSpec())
        );

    }

    // ========================================================
    // 17. PUBLIC FINANCE INTERFACE
    // ========================================================

    window.FamiliaFinance = Object.freeze({

        register,

        accountOptions,

        categoryOptions,

        familyOptions,

        referenceOptions,

        transactionFields,

        validateTransaction,

        showCalculation,

        openTransaction(type = "expense") {

            return editRecord(
                transactionSpec(type)
            );

        }

    });

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE FINANCE MODULE
// ============================================================
