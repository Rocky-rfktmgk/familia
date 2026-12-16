
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: resources.js
// Financial education, guidance and support
// ============================================================

(function () {
    "use strict";

    let A;

    const $ = id => document.getElementById(id);
    const L = (en, es) => A.localize(en, es);
    const M = value => A.money(value);
    const today = () => window.FamiliaUtils.today();

    // ========================================================
    // 1. SHARED UTILITIES
    // ========================================================

    function localized(row, key) {

        return (
            A.state.language === "es"
                ? row[key + "_es"]
                : row[key]
        ) || row[key] || "";

    }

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

    function number(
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

    function date(name, en, es, value = null, required = false) {

        return {
            name,
            label: L(en, es),
            type: "date",
            value,
            required
        };

    }

    function select(name, en, es, options, value, required = true) {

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

    function check(name, en, es, value = false) {

        return {
            name,
            label: L(en, es),
            type: "checkbox",
            value
        };

    }

    function textarea(name = "notes", en = "Notes", es = "Notas") {

        return {
            name,
            label: L(en, es),
            type: "textarea",
            fullWidth: true
        };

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

        return col(
            en, es, key,
            row => A.date(row[key])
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

            grid.append(
                A.metric(label, value, caption)
            );

        });

        return grid;

    }

    function notice(en, es, type = "info") {

        return A.el(
            "p",
            "message " + type,
            L(en, es)
        );

    }

    function paragraphText(value) {

        const container = A.el("div", "lesson-content");

        String(value || "")
            .split(/\n\s*\n/)
            .forEach(paragraph => {

                if (paragraph.trim()) {

                    const item = A.el(
                        "p", "", paragraph.trim()
                    );

                    item.style.whiteSpace = "pre-line";

                    container.append(item);

                }

            });

        return container;

    }

    function safeLink(url, label) {

        try {

            const parsed = new URL(url);

            if (!["https:", "http:"].includes(parsed.protocol)) {
                return null;
            }

            const link = A.el(
                "a",
                "button button-secondary",
                label
            );

            link.href = parsed.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            return link;

        } catch {

            return null;

        }

    }

    function assertHousehold(id) {

        if (id !== A.currentHouseholdId()) {

            throw new Error(
                L(
                    "The active household has changed.",
                    "El hogar activo ha cambiado."
                )
            );

        }

    }

    // ========================================================
    // 2. SMART ASSISTANT
    // ========================================================

    async function refreshRecommendations() {

        A.requireWrite();

        await A.rpc(
            "refresh_smart_recommendations",
            {
                p_household_id: A.currentHouseholdId()
            }
        );

        A.toast(
            L(
                "Recommendations refreshed.",
                "Recomendaciones actualizadas."
            )
        );

        await A.refresh();

    }

    async function reviewRecommendation(row, decision) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const confirmed = await A.confirmAction({

            title: decision === "approved"

                ? L("Approve Recommendation", "Aprobar recomendación")

                : L("Dismiss Recommendation", "Descartar recomendación"),

            message: decision === "approved"

                ? L(
                    "Approve this suggestion for further action? Approval alone does not apply changes.",
                    "¿Aprobar esta sugerencia? La aprobación por sí sola no aplica cambios."
                )

                : L(
                    "Dismiss this recommendation?",
                    "¿Descartar esta recomendación?"
                )

        });

        if (!confirmed) return;

        assertHousehold(householdId);

        await A.rpc(
            "review_smart_recommendation",
            {
                p_recommendation_id:
                    row.recommendation_id || row.id,

                p_decision: decision
            }
        );

        A.toast(A.t("saved"));

        await A.refresh();

    }

    async function applyRecommendation(row) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const confirmed = await A.confirmAction({

            title: L(
                "Apply Recommendation",
                "Aplicar recomendación"
            ),

            message: L(
                "Apply this approved recommendation to your Familia planning records? Review the suggestion carefully before continuing. No external payments will be made.",
                "¿Aplicar esta recomendación aprobada a tus registros de planificación? Revisa la sugerencia antes de continuar. No se realizarán pagos externos."
            )

        });

        if (!confirmed) return;

        assertHousehold(householdId);

        await A.rpc(
            "apply_smart_recommendation",
            {
                p_recommendation_id:
                    row.recommendation_id || row.id
            }
        );

        A.toast(A.t("saved"));

        await A.refresh();

    }

    function recommendationCard(row) {

        const priority = [
            "low", "medium", "high"
        ].includes(row.priority)
            ? row.priority
            : "medium";

        const card = A.el(
            "article",
            "recommendation-card priority-" + priority
        );

        const header = A.el(
            "div",
            "panel-header"
        );

        header.append(

            A.el(
                "h3",
                "",
                localized(row, "title")
            ),

            A.badge(row.status || "new")

        );

        card.append(

            header,

            A.el(
                "p",
                "",
                localized(row, "explanation")
            )

        );

        if (row.estimated_monthly_impact != null) {

            card.append(

                A.el(
                    "span",
                    "helper-text",
                    L(
                        "Estimated Monthly Impact",
                        "Impacto mensual estimado"
                    )
                ),

                A.el(
                    "strong",
                    "recommendation-impact",
                    M(row.estimated_monthly_impact)
                )

            );

        }

        if (A.canWrite()) {

            const actions = A.el("div", "button-row");

            if (row.status === "new" || !row.status) {

                actions.append(

                    A.button(
                        L("Approve", "Aprobar"),
                        () => reviewRecommendation(
                            row, "approved"
                        )
                    ),

                    A.button(
                        L("Dismiss", "Descartar"),
                        () => reviewRecommendation(
                            row, "dismissed"
                        ),
                        { variant: "secondary" }
                    )

                );

            }

            if (row.status === "approved") {

                actions.append(

                    A.button(
                        L("Apply", "Aplicar"),
                        () => applyRecommendation(row)
                    ),

                    A.button(
                        L("Dismiss", "Descartar"),
                        () => reviewRecommendation(
                            row, "dismissed"
                        ),
                        { variant: "secondary" }
                    )

                );

            }

            card.append(actions);

        }

        return card;

    }

    function registerAssistant() {

        A.registerPage("assistant", {

            title: () =>
                L("Smart Assistant", "Asistente inteligente"),

            subtitle: () => L(
                "Practical suggestions based on your recorded household finances.",
                "Sugerencias prácticas basadas en las finanzas registradas de tu hogar."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const [suggestions, overview] =
                    await Promise.all([

                        A.listRecords(
                            "v_smart_suggestions",
                            { limit: 100 }
                        ),

                        A.listRecords(
                            "v_dashboard_overview",
                            { limit: 1 }
                        )

                    ]);

                if (!context.isCurrent()) return;

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            L(
                                "Refresh Suggestions",
                                "Actualizar sugerencias"
                            ),
                            refreshRecommendations
                        )

                    );

                }

                const intro = A.panel(
                    L(
                        "Your Financial Companion",
                        "Tu compañero financiero"
                    )
                );

                intro.append(

                    A.el(
                        "p",
                        "",
                        L(
                            "Familia identifies opportunities using your recorded income, expenses, debts, savings and financial assessment.",
                            "Familia identifica oportunidades utilizando tus ingresos, gastos, deudas, ahorros y evaluación financiera."
                        )
                    ),

                    notice(
                        "This assistant uses financial rules, not an external AI model. Suggestions are educational and depend on the accuracy of your records.",
                        "Este asistente utiliza reglas financieras, no un modelo externo de inteligencia artificial. Las sugerencias dependen de la precisión de tus registros."
                    )

                );

                context.content.append(intro);

                if (overview[0]?.smart_assistant_enabled === false) {

                    context.content.append(

                        notice(
                            "Smart Assistant is disabled. Review your household settings.",
                            "El asistente inteligente está desactivado. Revisa la configuración de tu hogar.",
                            "warning"
                        ),

                        A.button(
                            L("Open Settings", "Abrir configuración"),
                            () => A.navigate("settings"),
                            { variant: "secondary" }
                        )

                    );

                    return;

                }

                const active = suggestions.filter(row =>

                    !row.status ||
                    ["new", "approved"].includes(row.status)

                );

                const list = A.el("div", "mt-4");

                list.append(

                    A.el(
                        "h2",
                        "",
                        L(
                            "Personalized Suggestions",
                            "Sugerencias personalizadas"
                        )
                    )

                );

                if (!active.length) {

                    list.append(

                        A.emptyState(
                            L(
                                "No active suggestions",
                                "No hay sugerencias activas"
                            ),
                            L(
                                "Complete your financial assessment and add financial records to receive more useful suggestions.",
                                "Completa tu evaluación financiera y agrega registros para recibir sugerencias más útiles."
                            )
                        )

                    );

                }

                active.forEach(row => {

                    list.append(recommendationCard(row));

                });

                context.content.append(list);

            }

        });

    }

    // ========================================================
    // 3. FINANCIAL ASSESSMENT
    // ========================================================

    function assessmentFields(record = {}) {

        const fields = [

            date(
                "assessment_date",
                "Assessment Date",
                "Fecha de evaluación",
                today(),
                true
            ),

            number(
                "monthly_net_income",
                "Monthly Take-home Income",
                "Ingreso neto mensual"
            ),

            number(
                "monthly_essential_expenses",
                "Essential Monthly Expenses",
                "Gastos esenciales mensuales"
            ),

            number(
                "monthly_discretionary_expenses",
                "Discretionary Monthly Expenses",
                "Gastos discrecionales mensuales"
            ),

            number(
                "monthly_required_debt_payments",
                "Required Monthly Debt Payments",
                "Pagos mensuales obligatorios de deuda"
            ),

            number(
                "monthly_savings_contributions",
                "Monthly Savings Contributions",
                "Aportes mensuales de ahorro"
            ),

            number(
                "available_cash",
                "Available Cash",
                "Efectivo disponible"
            ),

            number(
                "emergency_savings",
                "Emergency Savings",
                "Ahorros de emergencia"
            ),

            number(
                "overdue_obligations",
                "Overdue Obligations",
                "Obligaciones atrasadas"
            ),

            check(
                "income_is_stable",
                "My income is reasonably stable",
                "Mis ingresos son razonablemente estables"
            ),

            check(
                "essential_needs_covered",
                "My essential needs are covered",
                "Mis necesidades esenciales están cubiertas"
            ),

            check(
                "retirement_plan_exists",
                "I have a retirement plan",
                "Tengo un plan de jubilación"
            ),

            check(
                "long_term_plan_exists",
                "I have a long-term financial plan",
                "Tengo un plan financiero a largo plazo"
            ),

            check(
                "is_confirmed",
                "I confirm these figures are accurate to the best of my knowledge",
                "Confirmo que estos datos son correctos según mi conocimiento",
                false
            ),

            textarea()

        ];

        return fields.map(field => ({

            ...field,

            value: field.name === "assessment_date"

                ? today()

                : field.name === "is_confirmed"

                    ? false

                    : record[field.name] ?? field.value

        }));

    }

    function openAssessment(record = {}) {

        A.requireWrite();

        A.openForm({

            title: L(
                "Financial Assessment",
                "Evaluación financiera"
            ),

            description: L(
                "Enter your current monthly financial situation. Avoid counting debt payments or savings contributions again as ordinary expenses.",
                "Ingresa tu situación financiera mensual. Evita contar nuevamente los pagos de deuda o los aportes de ahorro como gastos ordinarios."
            ),

            fields: assessmentFields(record),

            async onSubmit(values) {

                if (!values.is_confirmed) {

                    throw new Error(
                        L(
                            "Confirm your financial figures before saving.",
                            "Confirma tus datos financieros antes de guardar."
                        )
                    );

                }

                await A.createRecord(
                    "financial_assessments",
                    values
                );

            }

        });

    }

    // ========================================================
    // 4. FINANCIAL ROADMAP
    // ========================================================

    function roadmapStageCard(row, currentStage) {

        const stage =
            row.stage ??
            row.stage_number ??
            row.stage_id;

        const card = A.el(
            "article",
            "stage-card"
        );

        if (String(stage) === String(currentStage)) {

            card.classList.add("active");

        }

        card.append(

            A.el(
                "span",
                "stage-number",
                stage ?? "—"
            ),

            A.el(
                "h3",
                "",
                localized(row, "title") ||
                localized(row, "name") ||
                L("Stage", "Etapa") + " " + stage
            ),

            A.el(
                "p",
                "",
                localized(row, "description")
            )

        );

        return card;

    }

    function openRoadmapAction(roadmap, record = null) {

        A.requireWrite();

        const fields = [

            text(
                "title",
                "Action Title",
                "Título de la acción",
                true
            ),

            number(
                "stage",
                "Financial Stage",
                "Etapa financiera",
                Number(roadmap.current_stage || 1),
                1, 6, 1
            ),

            select(
                "action_type",
                "Action Type",
                "Tipo de acción",
                [
                    "budget", "income", "expense",
                    "debt", "savings", "education",
                    "assistance", "career", "custom"
                ],
                "custom"
            ),

            number(
                "target_amount",
                "Target Amount",
                "Monto objetivo"
            ),

            date(
                "due_date",
                "Due Date",
                "Fecha límite"
            ),

            select(
                "priority",
                "Priority",
                "Prioridad",
                ["low", "medium", "high"],
                "medium"
            ),

            select(
                "status",
                "Status",
                "Estado",
                [
                    "pending", "in_progress",
                    "completed", "skipped"
                ],
                "pending"
            ),

            textarea(
                "description",
                "Description",
                "Descripción"
            )

        ];

        A.openForm({

            title: L(
                "Financial Action",
                "Acción financiera"
            ),

            fields: fields.map(field => ({

                ...field,

                value:
                    record?.[field.name] ??
                    field.value

            })),

            async onSubmit(values) {

                const updates = {

                    ...values,

                    completed_at:
                        values.status === "completed"
                            ? new Date().toISOString()
                            : null

                };

                if (record) {

                    await A.updateRecord(
                        "roadmap_actions",
                        record.id,
                        updates
                    );

                } else {

                    await A.createRecord(
                        "roadmap_actions",
                        {
                            ...updates,
                            roadmap_id: roadmap.id
                        }
                    );

                }

            }

        });

    }

    function registerRoadmap() {

        A.registerPage("roadmap", {

            title: () => L(
                "Financial Roadmap",
                "Ruta financiera"
            ),

            subtitle: () => L(
                "Build financial stability one stage at a time.",
                "Construye estabilidad financiera una etapa a la vez."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const [
                    assessments,
                    roadmapRows,
                    stages,
                    actions
                ] = await Promise.all([

                    A.listRecords(
                        "v_latest_financial_assessment",
                        { limit: 1 }
                    ),

                    A.listRecords(
                        "roadmap_progress",
                        { limit: 1 }
                    ),

                    A.listRecords(
                        "v_roadmap_stages",
                        {
                            household: false,
                            limit: 30
                        }
                    ),

                    A.listRecords(
                        "roadmap_actions",
                        { limit: 1000 }
                    )

                ]);

                if (!context.isCurrent()) return;

                const assessment = assessments[0];
                const roadmap = roadmapRows[0];

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            L(
                                "Financial Assessment",
                                "Evaluación financiera"
                            ),
                            () => openAssessment(
                                assessment || {}
                            )
                        )

                    );

                }

                if (!assessment) {

                    context.content.append(

                        notice(
                            "Complete your financial assessment to help Familia understand your current financial situation.",
                            "Completa tu evaluación para que Familia comprenda tu situación financiera.",
                            "warning"
                        )

                    );

                } else {

                    const income =
                        Number(assessment.monthly_net_income || 0);

                    const obligations =

                        Number(
                            assessment.monthly_essential_expenses || 0
                        ) +

                        Number(
                            assessment.monthly_required_debt_payments || 0
                        );

                    const remaining =

                        income -

                        obligations -

                        Number(
                            assessment.monthly_discretionary_expenses || 0
                        ) -

                        Number(
                            assessment.monthly_savings_contributions || 0
                        );

                    context.content.append(

                        metrics([

                            [
                                L(
                                    "Assessed Monthly Income",
                                    "Ingreso mensual evaluado"
                                ),
                                M(income)
                            ],

                            [
                                L(
                                    "Required Obligations",
                                    "Obligaciones requeridas"
                                ),
                                M(obligations)
                            ],

                            [
                                L(
                                    "Remaining Monthly Cash",
                                    "Efectivo mensual restante"
                                ),
                                M(remaining)
                            ],

                            [
                                L(
                                    "Emergency Savings",
                                    "Ahorros de emergencia"
                                ),
                                M(assessment.emergency_savings)
                            ]

                        ])

                    );

                }

                const stagePanel = A.panel(
                    L(
                        "Your Financial Journey",
                        "Tu camino financiero"
                    )
                );

                const grid = A.el("div", "roadmap-grid");

                stages.forEach(row => {

                    grid.append(
                        roadmapStageCard(
                            row,
                            roadmap?.current_stage
                        )
                    );

                });

                stagePanel.append(

                    stages.length
                        ? grid
                        : A.emptyState()

                );

                if (roadmap?.personal_objective) {

                    stagePanel.append(

                        A.el(
                            "h3",
                            "mt-4",
                            L(
                                "Personal Objective",
                                "Objetivo personal"
                            )
                        ),

                        A.el(
                            "p",
                            "",
                            roadmap.personal_objective
                        )

                    );

                }

                if (roadmap?.next_action) {

                    stagePanel.append(

                        A.el(
                            "h3",
                            "",
                            L("Next Action", "Próxima acción")
                        ),

                        A.el(
                            "p",
                            "",
                            roadmap.next_action
                        )

                    );

                }

                context.content.append(stagePanel);

                const actionPanel = A.panel(
                    L("Action Plan", "Plan de acción")
                );

                actionPanel.classList.add("mt-4");

                const matching = roadmap
                    ? actions.filter(
                        row => row.roadmap_id === roadmap.id
                    )
                    : [];

                const completed = matching.filter(
                    row => row.status === "completed"
                ).length;

                actionPanel.append(

                    A.progress(
                        completed,
                        matching.length,
                        L(
                            "Completed Actions",
                            "Acciones completadas"
                        )
                    )

                );

                if (A.canWrite() && roadmap) {

                    actionPanel.append(

                        A.button(
                            L("Add Action", "Agregar acción"),
                            () => openRoadmapAction(roadmap)
                        )

                    );

                }

                actionPanel.append(

                    A.table([

                        col("Action", "Acción", "title"),

                        col("Stage", "Etapa", "stage"),

                        dateCol(
                            "Due Date",
                            "Fecha límite",
                            "due_date"
                        ),

                        statusCol()

                    ], matching, row => A.canWrite() ? [

                        A.button(
                            A.t("edit"),
                            () => openRoadmapAction(
                                roadmap,
                                row
                            ),
                            {
                                variant: "secondary",
                                small: true
                            }
                        ),

                        ...(row.status !== "completed" ? [

                            A.button(
                                L("Complete", "Completar"),
                                async () => {

                                    await A.updateRecord(
                                        "roadmap_actions",
                                        row.id,
                                        {
                                            status: "completed",
                                            completed_at:
                                                new Date().toISOString()
                                        }
                                    );

                                    A.toast(A.t("saved"));

                                    await A.refresh();

                                },
                                {
                                    variant: "secondary",
                                    small: true
                                }
                            )

                        ] : [])

                    ] : [])

                );

                context.content.append(actionPanel);

            }

        });

    }

    // ========================================================
    // 5. EMERGENCY MODE
    // ========================================================

    async function setEmergencyMode(enabled) {

        A.requireWrite();

        const householdId = A.currentHouseholdId();

        const accepted = await A.confirmAction({

            title: enabled

                ? L(
                    "Activate Emergency Mode",
                    "Activar modo de emergencia"
                )

                : L(
                    "Deactivate Emergency Mode",
                    "Desactivar modo de emergencia"
                ),

            message: enabled

                ? L(
                    "Focus your workspace on essential expenses, recovery actions and financial assistance? This will not automatically cancel payments.",
                    "¿Enfocar tu espacio en gastos esenciales, recuperación y asistencia? Esto no cancelará pagos automáticamente."
                )

                : L(
                    "Return to the normal financial planning workspace?",
                    "¿Regresar al espacio normal de planificación financiera?"
                )

        });

        if (!accepted) return;

        assertHousehold(householdId);

        await A.rpc(
            "set_emergency_mode",
            {
                p_household_id: householdId,
                p_enabled: enabled
            }
        );

        $("emergencyBanner").hidden = !enabled;

        A.toast(A.t("saved"));

        await A.refresh();

    }

    function createEmergencyPlan(assessment = {}) {

        A.requireWrite();

        A.openForm({

            title: L(
                "Create Recovery Plan",
                "Crear plan de recuperación"
            ),

            fields: [

                select(
                    "emergency_type",
                    "Emergency Type",
                    "Tipo de emergencia",
                    [
                        "job_loss", "income_reduction",
                        "medical", "housing", "vehicle",
                        "family_emergency",
                        "unexpected_expense",
                        "natural_disaster", "other"
                    ],
                    "income_reduction"
                ),

                number(
                    "revised_monthly_income",
                    "New Monthly Take-home Income",
                    "Nuevo ingreso neto mensual",
                    Number(
                        assessment.monthly_net_income || 0
                    )
                ),

                number(
                    "one_time_cost",
                    "Immediate Emergency Cost",
                    "Costo inmediato de emergencia"
                )

            ],

            async onSubmit(values) {

                await A.rpc(
                    "create_emergency_plan",
                    {
                        p_household_id:
                            A.currentHouseholdId(),

                        p_emergency_type:
                            values.emergency_type,

                        p_revised_monthly_income:
                            values.revised_monthly_income,

                        p_one_time_cost:
                            values.one_time_cost
                    }
                );

            }

        });

    }

    function openEmergencyAction(plan, record = null) {

        A.requireWrite();

        const fields = [

            text(
                "title",
                "Recovery Action",
                "Acción de recuperación",
                true
            ),

            select(
                "action_type",
                "Action Type",
                "Tipo de acción",
                [
                    "reduce_wants", "reduce_essentials",
                    "reduce_savings", "increase_income",
                    "hardship_arrangement",
                    "apply_for_assistance",
                    "contact_creditor", "other"
                ],
                "reduce_wants"
            ),

            number(
                "estimated_monthly_impact",
                "Estimated Monthly Improvement",
                "Mejora mensual estimada"
            ),

            {
                ...number(
                    "confirmed_monthly_impact",
                    "Confirmed Monthly Improvement",
                    "Mejora mensual confirmada"
                ),
                required: false,
                value: null
            },

            check(
                "is_essential",
                "Involves Essential Needs",
                "Involucra necesidades esenciales"
            ),

            check(
                "requires_external_confirmation",
                "Requires External Confirmation",
                "Requiere confirmación externa",
                true
            ),

            select(
                "priority",
                "Priority",
                "Prioridad",
                ["low", "medium", "high"],
                "high"
            ),

            date(
                "due_date",
                "Due Date",
                "Fecha límite"
            ),

            select(
                "status",
                "Status",
                "Estado",
                [
                    "proposed", "approved",
                    "completed", "declined",
                    "cancelled"
                ],
                "proposed"
            ),

            textarea(
                "description",
                "Description",
                "Descripción"
            ),

            textarea()

        ];

        A.openForm({

            title: L(
                "Recovery Action",
                "Acción de recuperación"
            ),

            description: L(
                "Do not treat expected assistance, payment reductions or creditor arrangements as confirmed until they have actually been approved.",
                "No consideres confirmada la asistencia o reducción de pagos hasta recibir la aprobación correspondiente."
            ),

            fields: fields.map(field => ({

                ...field,

                value:
                    record?.[field.name] ??
                    field.value

            })),

            async onSubmit(values) {

                if (
                    values.requires_external_confirmation &&
                    values.status === "completed" &&
                    values.confirmed_monthly_impact === null
                ) {

                    throw new Error(
                        L(
                            "Enter the confirmed impact before completing this action.",
                            "Ingresa el impacto confirmado antes de completar la acción."
                        )
                    );

                }

                if (record) {

                    await A.updateRecord(
                        "emergency_actions",
                        record.id,
                        values
                    );

                } else {

                    await A.createRecord(
                        "emergency_actions",
                        {
                            ...values,
                            emergency_plan_id: plan.id
                        }
                    );

                }

            }

        });

    }

    function registerEmergency() {

        A.registerPage("emergency", {

            title: () => L(
                "Emergency Mode",
                "Modo de emergencia"
            ),

            subtitle: () => L(
                "Prioritize essentials and organize a financial recovery plan.",
                "Prioriza lo esencial y organiza un plan de recuperación."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const [
                    overview,
                    assessments,
                    plans,
                    actions
                ] = await Promise.all([

                    A.listRecords(
                        "v_dashboard_overview",
                        { limit: 1 }
                    ),

                    A.listRecords(
                        "v_latest_financial_assessment",
                        { limit: 1 }
                    ),

                    A.listRecords(
                        "emergency_plans",
                        {
                            order: "created_at",
                            ascending: false
                        }
                    ),

                    A.listRecords(
                        "emergency_actions",
                        { limit: 1000 }
                    )

                ]);

                if (!context.isCurrent()) return;

                const enabled =
                    Boolean(overview[0]?.emergency_mode);

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            enabled

                                ? L(
                                    "Deactivate Mode",
                                    "Desactivar modo"
                                )

                                : L(
                                    "Activate Mode",
                                    "Activar modo"
                                ),

                            () => setEmergencyMode(!enabled),

                            {
                                variant: enabled
                                    ? "secondary"
                                    : "primary"
                            }
                        ),

                        A.button(
                            L(
                                "Create Recovery Plan",
                                "Crear plan de recuperación"
                            ),
                            () => createEmergencyPlan(
                                assessments[0] || {}
                            ),
                            { variant: "secondary" }
                        )

                    );

                }

                const hero = A.el("section", "emergency-hero");

                hero.append(

                    A.badge(
                        enabled ? "active" : "inactive"
                    ),

                    A.el(
                        "h2",
                        "mt-4",
                        L(
                            "Focus on What Matters Most",
                            "Enfócate en lo más importante"
                        )
                    ),

                    A.el(
                        "p",
                        "",
                        L(
                            "Protect housing, food, utilities, healthcare and essential transportation. Contact creditors before missing required payments and investigate available assistance.",
                            "Protege la vivienda, alimentación, servicios básicos, salud y transporte esencial. Comunícate con los acreedores antes de incumplir pagos e investiga la asistencia disponible."
                        )
                    ),

                    A.button(
                        L(
                            "Find Community Resources",
                            "Buscar recursos comunitarios"
                        ),
                        () => A.navigate("resources"),
                        { variant: "secondary" }
                    )

                );

                context.content.append(hero);

                if (!plans.length) {

                    context.content.append(

                        A.emptyState(
                            L(
                                "No recovery plan yet",
                                "Todavía no hay plan de recuperación"
                            ),
                            L(
                                "Create a recovery plan using your current financial circumstances.",
                                "Crea un plan de recuperación según tu situación financiera."
                            )
                        )

                    );

                    return;

                }

                plans.forEach(plan => {

                    const income =
                        Number(plan.revised_monthly_income || 0);

                    const required =

                        Number(plan.monthly_essentials || 0) +

                        Number(
                            plan.monthly_debt_obligations || 0
                        );

                    const cash =
                        Number(plan.available_emergency_cash || 0) -

                        Number(plan.one_time_emergency_cost || 0);

                    const monthlyRemaining = income - required;

                    const panel = A.panel(plan.name);

                    panel.classList.add("mt-4");

                    panel.append(

                        A.badge(plan.status),

                        metrics([

                            [
                                L(
                                    "Revised Monthly Income",
                                    "Ingreso mensual revisado"
                                ),
                                M(income)
                            ],

                            [
                                L(
                                    "Required Monthly Obligations",
                                    "Obligaciones mensuales"
                                ),
                                M(required)
                            ],

                            [
                                L(
                                    "Remaining After Essentials and Debt",
                                    "Restante después de esenciales y deuda"
                                ),
                                M(monthlyRemaining)
                            ],

                            [
                                L(
                                    "Emergency Cash After Immediate Cost",
                                    "Efectivo después del costo inmediato"
                                ),
                                M(cash)
                            ]

                        ])

                    );

                    if (monthlyRemaining < 0) {

                        panel.append(

                            A.el(
                                "p",
                                "emergency-shortfall",
                                L(
                                    "Estimated Monthly Shortfall: ",
                                    "Déficit mensual estimado: "
                                ) + M(Math.abs(monthlyRemaining))
                            )

                        );

                    }

                    if (A.canWrite()) {

                        panel.append(

                            A.button(
                                L(
                                    "Add Recovery Action",
                                    "Agregar acción"
                                ),
                                () => openEmergencyAction(plan)
                            )

                        );

                    }

                    const planActions = actions.filter(
                        row =>
                            row.emergency_plan_id === plan.id
                    );

                    panel.append(

                        A.table([

                            col(
                                "Action",
                                "Acción",
                                "title"
                            ),

                            moneyCol(
                                "Estimated Impact",
                                "Impacto estimado",
                                "estimated_monthly_impact"
                            ),

                            moneyCol(
                                "Confirmed Impact",
                                "Impacto confirmado",
                                "confirmed_monthly_impact"
                            ),

                            statusCol()

                        ], planActions, row => A.canWrite() ? [

                            A.button(
                                A.t("edit"),
                                () => openEmergencyAction(
                                    plan, row
                                ),
                                {
                                    variant: "secondary",
                                    small: true
                                }
                            )

                        ] : [])

                    );

                    context.content.append(panel);

                });

            }

        });

    }

    // ========================================================
    // 6. FINANCIAL ACADEMY
    // ========================================================

    async function saveLessonProgress(
        lessonId,
        status,
        percentage,
        extra = {}
    ) {

        const existing = await A.listRecords(
            "academy_progress",
            {
                household: false,

                filters: {
                    user_id: A.user.id,
                    lesson_id: lessonId
                },

                limit: 1
            }
        );

        const values = {

            user_id: A.user.id,

            lesson_id: lessonId,

            status,

            progress_percentage: percentage,

            started_at:
                existing[0]?.started_at ||
                new Date().toISOString(),

            completed_at:
                status === "completed"
                    ? existing[0]?.completed_at ||
                        new Date().toISOString()
                    : null,

            ...extra

        };

        const { error } = await A.db

            .from("academy_progress")

            .upsert(values, {

                onConflict: "user_id,lesson_id"

            });

        if (error) throw error;

    }

    async function openLesson(lesson) {

        const lessonId =
            lesson.lesson_id || lesson.id;

        const existing = await A.listRecords(
            "academy_progress",
            {
                household: false,

                filters: {
                    user_id: A.user.id,
                    lesson_id: lessonId
                },

                limit: 1
            }
        );

        let progress = existing[0] || null;

        if (!progress || progress.status === "not_started") {

            await saveLessonProgress(
                lessonId,
                "in_progress",
                0
            );

        }

        const content = A.el("div", "lesson-content");

        content.append(

            A.el(
                "p",
                "muted",
                String(lesson.estimated_minutes || 5) +
                    L(" min read", " min de lectura")
            ),

            paragraphText(
                localized(lesson, "summary")
            ),

            paragraphText(
                localized(lesson, "content")
            )

        );

        const practicalAction =
            localized(lesson, "practical_action");

        if (practicalAction) {

            const action = A.el("div", "lesson-action");

            action.append(

                A.el(
                    "h3",
                    "",
                    L(
                        "Put It Into Practice",
                        "Ponlo en práctica"
                    )
                ),

                paragraphText(practicalAction)

            );

            content.append(action);

        }

        if (lesson.source_url) {

            const link = safeLink(
                lesson.source_url,
                L(
                    "Additional Reading",
                    "Lectura adicional"
                )
            );

            if (link) {

                content.append(link);

            }

        }

        A.openDetails(

            localized(lesson, "title"),

            content,

            [

                A.button(
                    progress?.bookmarked

                        ? L(
                            "Remove Bookmark",
                            "Quitar marcador"
                        )

                        : L(
                            "Bookmark Lesson",
                            "Guardar lección"
                        ),

                    async () => {

                        await saveLessonProgress(

                            lessonId,

                            progress?.status === "completed"
                                ? "completed"
                                : "in_progress",

                            progress?.progress_percentage || 0,

                            {
                                bookmarked:
                                    !progress?.bookmarked
                            }

                        );

                        $("detailDialog").close();

                        A.toast(A.t("saved"));

                        await A.refresh();

                    },

                    { variant: "secondary" }
                ),

                A.button(
                    L(
                        "Mark Complete",
                        "Marcar como completada"
                    ),

                    async () => {

                        await saveLessonProgress(
                            lessonId,
                            "completed",
                            100
                        );

                        $("detailDialog").close();

                        A.toast(
                            L(
                                "Lesson completed!",
                                "¡Lección completada!"
                            )
                        );

                        await A.refresh();

                    }

                )

            ]

        );

    }

    function showModule(module, lessons, progressRows) {

        const content = A.el("div");

        const moduleLessons = lessons.filter(

            lesson => lesson.module_id === module.id

        );

        content.append(

            A.el(
                "p",
                "muted",
                localized(module, "description")
            )

        );

        moduleLessons.forEach(lesson => {

            const progress = progressRows.find(
                row => row.lesson_id === lesson.id
            );

            const card = A.el(
                "article",
                "lesson-card mb-4"
            );

            card.append(

                A.el(
                    "h3",
                    "",
                    localized(lesson, "title")
                ),

                A.el(
                    "p",
                    "",
                    localized(lesson, "summary")
                ),

                A.badge(
                    progress?.status || "not_started"
                ),

                A.progress(
                    progress?.progress_percentage || 0,
                    100,
                    L("Progress", "Progreso")
                ),

                A.button(
                    progress?.status === "completed"

                        ? L("Review Lesson", "Repasar lección")

                        : L("Open Lesson", "Abrir lección"),

                    async () => {

                        $("detailDialog").close();

                        await openLesson(lesson);

                    }

                )

            );

            content.append(card);

        });

        if (!moduleLessons.length) {

            content.append(A.emptyState());

        }

        A.openDetails(
            localized(module, "title"),
            content
        );

    }

    async function openGlossary() {

        const rows = await A.listRecords(
            "financial_glossary",
            {
                household: false,

                filters: {
                    is_published: true
                },

                order: "term",

                limit: 1000
            }
        );

        const content = A.el("div");

        const search = A.el("input");

        search.type = "search";

        search.placeholder = L(
            "Search financial terms...",
            "Buscar términos financieros..."
        );

        search.setAttribute(
            "aria-label",
            search.placeholder
        );

        const list = A.el("div");

        function render() {

            const term =
                search.value.toLowerCase().trim();

            A.clear(list);

            const filtered = rows.filter(row =>

                [
                    localized(row, "term"),
                    localized(row, "definition"),
                    localized(row, "example")
                ].join(" ")
                    .toLowerCase()
                    .includes(term)

            );

            filtered.forEach(row => {

                const card = A.el(
                    "article",
                    "glossary-term"
                );

                card.append(

                    A.el(
                        "h3",
                        "",
                        localized(row, "term")
                    ),

                    A.el(
                        "p",
                        "",
                        localized(row, "definition")
                    )

                );

                if (localized(row, "example")) {

                    card.append(

                        A.el(
                            "p",
                            "helper-text",
                            L("Example: ", "Ejemplo: ") +
                                localized(row, "example")
                        )

                    );

                }

                list.append(card);

            });

            if (!filtered.length) {

                list.append(A.emptyState());

            }

        }

        search.addEventListener("input", render);

        content.append(search, list);

        render();

        A.openDetails(

            L(
                "Financial Glossary",
                "Glosario financiero"
            ),

            content

        );

    }

    function registerAcademy() {

        A.registerPage("academy", {

            title: () => L(
                "Financial Academy",
                "Academia financiera"
            ),

            subtitle: () => L(
                "Develop practical financial knowledge at your own pace.",
                "Desarrolla conocimientos financieros prácticos a tu propio ritmo."
            ),

            async render(context) {

                const [modules, lessons, progressRows] =
                    await Promise.all([

                        A.listRecords(
                            "academy_modules",
                            {
                                household: false,
                                filters: {
                                    is_published: true
                                },
                                order: "sort_order",
                                limit: 100
                            }
                        ),

                        A.listRecords(
                            "academy_lessons",
                            {
                                household: false,
                                filters: {
                                    is_published: true
                                },
                                order: "sort_order",
                                limit: 1000
                            }
                        ),

                        A.listRecords(
                            "academy_progress",
                            {
                                household: false,
                                filters: {
                                    user_id: A.user.id
                                },
                                limit: 1000
                            }
                        )

                    ]);

                if (!context.isCurrent()) return;

                context.actions.append(

                    A.button(
                        L(
                            "Financial Glossary",
                            "Glosario financiero"
                        ),
                        openGlossary,
                        { variant: "secondary" }
                    )

                );

                const lessonIds = new Set(
                    lessons.map(lesson => lesson.id)
                );

                const completed = progressRows.filter(
                    row =>
                        row.status === "completed" &&
                        lessonIds.has(row.lesson_id)
                ).length;

                context.content.append(

                    metrics([

                        [
                            L(
                                "Available Lessons",
                                "Lecciones disponibles"
                            ),
                            lessons.length
                        ],

                        [
                            L(
                                "Completed Lessons",
                                "Lecciones completadas"
                            ),
                            completed
                        ],

                        [
                            L(
                                "Overall Progress",
                                "Progreso general"
                            ),
                            A.number(
                                lessons.length
                                    ? completed /
                                        lessons.length * 100
                                    : 0,
                                1
                            ) + "%"
                        ]

                    ])

                );

                const grid = A.el("div", "academy-grid");

                modules.forEach(module => {

                    const moduleLessons = lessons.filter(
                        row => row.module_id === module.id
                    );

                    const completedCount =
                        moduleLessons.filter(lesson =>

                            progressRows.some(
                                row =>
                                    row.lesson_id === lesson.id &&
                                    row.status === "completed"
                            )

                        ).length;

                    const card = A.el(
                        "article",
                        "academy-card"
                    );

                    card.append(

                        A.el(
                            "span",
                            "academy-icon",
                            "▥"
                        ),

                        A.el(
                            "h3",
                            "",
                            localized(module, "title")
                        ),

                        A.el(
                            "p",
                            "",
                            localized(module, "description")
                        ),

                        A.badge(
                            module.difficulty || "beginner"
                        ),

                        A.progress(
                            completedCount,
                            moduleLessons.length,

                            completedCount + "/" +
                                moduleLessons.length + " " +
                                L("Lessons", "Lecciones")
                        ),

                        A.button(
                            L(
                                "Open Module",
                                "Abrir módulo"
                            ),
                            () => showModule(
                                module,
                                lessons,
                                progressRows
                            )
                        )

                    );

                    grid.append(card);

                });

                context.content.append(

                    modules.length

                        ? grid

                        : A.emptyState(
                            L(
                                "No lessons available",
                                "No hay lecciones disponibles"
                            )
                        )

                );

            }

        });

    }

    // ========================================================
    // 7. COMMUNITY RESOURCES
    // ========================================================

    function openResource(resource) {

        const content = A.el("div");

        content.append(

            A.el(
                "p",
                "muted",
                resource.organization || ""
            ),

            paragraphText(
                localized(resource, "description")
            ),

            A.el(
                "h3",
                "",
                L(
                    "Eligibility Information",
                    "Información de elegibilidad"
                )
            ),

            paragraphText(
                localized(resource, "eligibility_notes") ||
                L(
                    "Contact the organization for eligibility requirements.",
                    "Comunícate con la organización para conocer los requisitos."
                )
            ),

            A.el(
                "h3",
                "",
                L(
                    "How to Apply",
                    "Cómo solicitar"
                )
            ),

            paragraphText(
                localized(
                    resource,
                    "application_instructions"
                )
            ),

            notice(
                "Program availability, requirements and benefit amounts may change. Confirm details directly with the provider before applying.",
                "La disponibilidad, requisitos y beneficios pueden cambiar. Confirma los detalles directamente con el proveedor."
            )

        );

        if (resource.phone) {

            content.append(

                A.el(
                    "p",
                    "",
                    L("Phone: ", "Teléfono: ") +
                        resource.phone
                )

            );

        }

        if (resource.last_verified_date) {

            content.append(

                A.el(
                    "p",
                    "helper-text",
                    L(
                        "Recorded verification date: ",
                        "Fecha de verificación registrada: "
                    ) + A.date(
                        resource.last_verified_date
                    )
                )

            );

        } else {

            content.append(

                A.el(
                    "p",
                    "helper-text",
                    L(
                        "Current program details have not been independently verified by Familia.",
                        "Familia no ha verificado independientemente los detalles actuales del programa."
                    )
                )

            );

        }

        const actions = [];

        const website = safeLink(
            resource.website_url,
            L("Official Website", "Sitio web oficial")
        );

        if (website) actions.push(website);

        if (A.canWrite()) {

            actions.push(

                A.button(
                    L(
                        "Track Application",
                        "Registrar solicitud"
                    ),
                    () => {

                        $("detailDialog").close();

                        openAssistanceApplication(
                            null,
                            resource
                        );

                    }
                )

            );

        }

        A.openDetails(
            localized(resource, "name"),
            content,
            actions
        );

    }

    async function toggleSavedResource(resource, saved) {

        A.requireWrite();

        if (saved) {

            await A.deleteRecord(
                "saved_resources",
                saved.id
            );

        } else {

            await A.createRecord(
                "saved_resources",
                {
                    resource_id: resource.id,
                    is_favorite: true
                }
            );

        }

        A.toast(A.t("saved"));

        await A.refresh();

    }

    function registerResources() {

        A.registerPage("resources", {

            title: () => L(
                "Community Resources",
                "Recursos comunitarios"
            ),

            subtitle: () => L(
                "Explore assistance programs and financial support organizations.",
                "Explora programas de asistencia y organizaciones de apoyo financiero."
            ),

            async render(context) {

                const resources = await A.listRecords(
                    "community_resources",
                    {
                        household: false,
                        filters: {
                            is_active: true
                        },
                        order: "name",
                        limit: 1000
                    }
                );

                const saved = A.canViewFinances()

                    ? await A.listRecords(
                        "saved_resources",
                        { limit: 1000 }
                    )

                    : [];

                if (!context.isCurrent()) return;

                context.content.append(

                    notice(
                        "This directory is an educational starting point. Familia does not determine eligibility or submit applications on your behalf.",
                        "Este directorio es un punto de partida educativo. Familia no determina elegibilidad ni presenta solicitudes en tu nombre."
                    )

                );

                const toolbar = A.el("div", "toolbar");

                const search = A.el("input");

                search.type = "search";

                search.placeholder = L(
                    "Search programs, organizations or locations...",
                    "Buscar programas, organizaciones o lugares..."
                );

                const type = A.el("select");

                const all = A.el(
                    "option",
                    "",
                    L("All Categories", "Todas las categorías")
                );

                all.value = "";

                type.append(all);

                const types = [
                    ...new Set(
                        resources.map(row => row.resource_type)
                            .filter(Boolean)
                    )
                ];

                types.forEach(value => {

                    const option = A.el(
                        "option",
                        "",
                        A.t(value, A.pretty(value))
                    );

                    option.value = value;

                    type.append(option);

                });

                const favorites = A.el("select");

                [

                    ["all", L("All Resources", "Todos")],

                    ["saved", L("Saved Resources", "Guardados")]

                ].forEach(([value, label]) => {

                    const option = A.el(
                        "option", "", label
                    );

                    option.value = value;

                    favorites.append(option);

                });

                toolbar.append(search, type);

                if (A.canViewFinances()) {

                    toolbar.append(favorites);

                }

                const grid = A.el("div", "resource-grid");

                function renderList() {

                    A.clear(grid);

                    const term =
                        search.value.trim().toLowerCase();

                    const filtered = resources.filter(row => {

                        if (
                            type.value &&
                            row.resource_type !== type.value
                        ) return false;

                        if (
                            favorites.value === "saved" &&
                            !saved.some(
                                item =>
                                    item.resource_id === row.id
                            )
                        ) return false;

                        return [

                            localized(row, "name"),

                            localized(row, "description"),

                            row.organization,

                            row.state,

                            row.city,

                            row.postal_code,

                            row.country

                        ].join(" ")
                            .toLowerCase()
                            .includes(term);

                    });

                    filtered.forEach(resource => {

                        const card = A.el(
                            "article",
                            "resource-card"
                        );

                        card.append(

                            A.badge(
                                resource.resource_type ||
                                "other"
                            ),

                            A.el(
                                "h3",
                                "mt-3",
                                localized(resource, "name")
                            ),

                            A.el(
                                "span",
                                "resource-organization",
                                resource.organization || ""
                            ),

                            A.el(
                                "p",
                                "",
                                localized(
                                    resource,
                                    "description"
                                )
                            ),

                            A.el(
                                "p",
                                "helper-text",
                                resource.is_national

                                    ? L(
                                        "National Program",
                                        "Programa nacional"
                                    )

                                    : [
                                        resource.city,
                                        resource.state,
                                        resource.country
                                    ].filter(Boolean).join(", ")
                            )

                        );

                        const controls =
                            A.el("div", "button-row");

                        controls.append(

                            A.button(
                                L(
                                    "View Resource",
                                    "Ver recurso"
                                ),
                                () => openResource(resource)
                            )

                        );

                        if (A.canWrite()) {

                            const savedRecord = saved.find(
                                row =>
                                    row.resource_id === resource.id
                            );

                            controls.append(

                                A.button(
                                    savedRecord

                                        ? L(
                                            "Unsave",
                                            "Quitar"
                                        )

                                        : L(
                                            "Save",
                                            "Guardar"
                                        ),

                                    () => toggleSavedResource(
                                        resource,
                                        savedRecord
                                    ),

                                    { variant: "secondary" }
                                )

                            );

                        }

                        card.append(controls);

                        grid.append(card);

                    });

                    if (!filtered.length) {

                        grid.append(

                            A.emptyState(
                                L(
                                    "No matching resources",
                                    "No hay recursos coincidentes"
                                )
                            )

                        );

                    }

                }

                search.addEventListener("input", renderList);

                type.addEventListener("change", renderList);

                favorites.addEventListener("change", renderList);

                context.content.append(toolbar, grid);

                renderList();

            }

        });

    }

    // ========================================================
    // 8. ASSISTANCE APPLICATION TRACKER
    // ========================================================

    function openAssistanceApplication(
        record = null,
        resource = null
    ) {

        A.requireWrite();

        const fields = [

            text(
                "program_name",
                "Program Name",
                "Nombre del programa",
                true,
                resource?.name || ""
            ),

            text(
                "organization",
                "Organization",
                "Organización",
                false,
                resource?.organization || ""
            ),

            date(
                "application_date",
                "Application Date",
                "Fecha de solicitud"
            ),

            date(
                "follow_up_date",
                "Follow-up Date",
                "Fecha de seguimiento"
            ),

            date(
                "decision_date",
                "Decision Date",
                "Fecha de decisión"
            ),

            date(
                "benefit_end_date",
                "Benefit End Date",
                "Fecha final del beneficio"
            ),

            number(
                "requested_monthly_amount",
                "Requested Monthly Benefit",
                "Beneficio mensual solicitado"
            ),

            {
                ...number(
                    "confirmed_monthly_amount",
                    "Confirmed Monthly Benefit",
                    "Beneficio mensual confirmado"
                ),
                required: false,
                value: null
            },

            select(
                "status",
                "Application Status",
                "Estado de solicitud",
                [
                    "researching", "preparing",
                    "submitted", "pending",
                    "approved", "denied",
                    "expired", "withdrawn"
                ],
                "researching"
            ),

            textarea(
                "contact_information",
                "Contact Information",
                "Información de contacto"
            ),

            textarea(
                "next_action",
                "Next Action",
                "Próxima acción"
            ),

            textarea()

        ];

        A.openForm({

            title: L(
                "Assistance Application",
                "Solicitud de asistencia"
            ),

            description: L(
                "Track applications manually. Do not enter Social Security numbers, government identification numbers or benefit account passwords.",
                "Registra solicitudes manualmente. No ingreses números de Seguro Social, documentos de identidad ni contraseñas."
            ),

            fields: fields.map(field => ({

                ...field,

                value:
                    record?.[field.name] ??
                    field.value

            })),

            async onSubmit(values) {

                if (values.status !== "approved") {

                    values.confirmed_monthly_amount = null;

                }

                if (record) {

                    await A.updateRecord(
                        "assistance_applications",
                        record.id,
                        values
                    );

                } else {

                    await A.createRecord(
                        "assistance_applications",
                        {
                            ...values,
                            resource_id:
                                resource?.id || null
                        }
                    );

                }

            }

        });

    }

    function registerAssistance() {

        A.registerPage("assistance", {

            title: () => L(
                "Assistance Tracker",
                "Seguimiento de asistencia"
            ),

            subtitle: () => L(
                "Organize applications, follow-ups and confirmed benefits.",
                "Organiza solicitudes, seguimientos y beneficios confirmados."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const rows = await A.listRecords(
                    "assistance_applications",
                    {
                        order: "created_at",
                        ascending: false,
                        limit: 1000
                    }
                );

                if (!context.isCurrent()) return;

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            L(
                                "Add Application",
                                "Agregar solicitud"
                            ),
                            () => openAssistanceApplication()
                        )

                    );

                }

                const pending = rows.filter(row =>

                    ["submitted", "pending"]
                        .includes(row.status)

                );

                const approved = rows.filter(row =>

                    row.status === "approved" &&

                    (
                        !row.benefit_end_date ||
                        row.benefit_end_date >= today()
                    )

                );

                const confirmed = approved.reduce(
                    (sum, row) =>
                        sum +
                        Number(
                            row.confirmed_monthly_amount || 0
                        ),
                    0
                );

                context.content.append(

                    metrics([

                        [
                            L(
                                "Pending Applications",
                                "Solicitudes pendientes"
                            ),
                            pending.length
                        ],

                        [
                            L(
                                "Approved Programs",
                                "Programas aprobados"
                            ),
                            approved.length
                        ],

                        [
                            L(
                                "Confirmed Monthly Benefits",
                                "Beneficios mensuales confirmados"
                            ),
                            M(confirmed)
                        ]

                    ]),

                    notice(
                        "Requested benefits are not confirmed income. Record received benefits separately as income transactions when appropriate.",
                        "Los beneficios solicitados no son ingresos confirmados. Registra los beneficios recibidos como ingresos cuando corresponda."
                    )

                );

                const panel = A.panel(
                    L("Applications", "Solicitudes")
                );

                panel.append(

                    A.table([

                        col(
                            "Program",
                            "Programa",
                            "program_name"
                        ),

                        col(
                            "Organization",
                            "Organización",
                            "organization"
                        ),

                        dateCol(
                            "Follow-up",
                            "Seguimiento",
                            "follow_up_date"
                        ),

                        moneyCol(
                            "Requested Benefit",
                            "Beneficio solicitado",
                            "requested_monthly_amount"
                        ),

                        moneyCol(
                            "Confirmed Benefit",
                            "Beneficio confirmado",
                            "confirmed_monthly_amount"
                        ),

                        statusCol()

                    ], rows, row => A.canWrite() ? [

                        A.button(
                            A.t("edit"),
                            () => openAssistanceApplication(row),
                            {
                                variant: "secondary",
                                small: true
                            }
                        )

                    ] : [])

                );

                context.content.append(panel);

            }

        });

    }

    // ========================================================
    // 9. FINANCIAL MILESTONES
    // ========================================================

    function registerMilestones() {

        A.registerPage("milestones", {

            title: () => L(
                "Milestones",
                "Logros financieros"
            ),

            subtitle: () => L(
                "Recognize meaningful progress toward financial stability.",
                "Reconoce tu progreso hacia la estabilidad financiera."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const rows = await A.listRecords(
                    "v_available_milestones",
                    { limit: 1000 }
                );

                if (!context.isCurrent()) return;

                if (A.canWrite()) {

                    context.actions.append(

                        A.button(
                            L(
                                "Refresh Milestones",
                                "Actualizar logros"
                            ),

                            async () => {

                                await A.rpc(
                                    "refresh_financial_milestones",
                                    {
                                        p_household_id:
                                            A.currentHouseholdId()
                                    }
                                );

                                A.toast(A.t("saved"));

                                await A.refresh();

                            }

                        )

                    );

                }

                const grid = A.el(
                    "div",
                    "milestone-grid"
                );

                rows.forEach(row => {

                    const achieved =

                        row.is_achieved === true ||

                        row.achieved === true ||

                        row.status === "achieved" ||

                        Boolean(row.achieved_at);

                    const card = A.el(
                        "article",
                        "milestone-card"
                    );

                    card.append(

                        A.el(
                            "div",
                            "milestone-icon",
                            achieved ? "★" : "☆"
                        ),

                        A.el(
                            "h3",
                            "",
                            localized(row, "title") ||
                            localized(row, "name")
                        ),

                        A.el(
                            "p",
                            "",
                            localized(row, "description")
                        ),

                        A.badge(
                            achieved
                                ? "achieved"
                                : "pending"
                        )

                    );

                    if (row.achieved_at) {

                        card.append(

                            A.el(
                                "p",
                                "helper-text mt-2",
                                A.date(row.achieved_at)
                            )

                        );

                    }

                    grid.append(card);

                });

                context.content.append(

                    rows.length
                        ? grid
                        : A.emptyState(
                            L(
                                "No milestones yet",
                                "Todavía no hay logros"
                            )
                        )

                );

            }

        });

    }

    // ========================================================
    // 10. CSV EXPORT
    // ========================================================

    function csvCell(value) {

        let result;

        if (value === null || value === undefined) {

            result = "";

        } else if (typeof value === "object") {

            result = JSON.stringify(value);

        } else {

            result = String(value);

        }

        // Protect spreadsheet users against
        // formula injection in exported text.

        if (
            typeof value !== "number" &&
            /^[\s]*[=+\-@\t\r\n]/.test(result)
        ) {

            result = "'" + result;

        }

        return '"' +
            result.replace(/"/g, '""') +
            '"';

    }

    function downloadCSV(filename, rows) {

        if (!rows.length) {

            A.toast(
                L(
                    "There are no records to export.",
                    "No hay registros para exportar."
                ),
                "warning"
            );

            return;

        }

        const blocked = new Set([

            "id",
            "household_id",
            "user_id",
            "created_by",
            "updated_at",
            "created_at",
            "email",
            "password",
            "token",
            "invitation_code"

        ]);

        const keys = [

            ...new Set(
                rows.flatMap(row =>
                    Object.keys(row)
                )
            )

        ].filter(key =>
            !blocked.has(key) &&
            !key.endsWith("_id")
        );

        const csv = [

            keys.map(csvCell).join(","),

            ...rows.map(row =>

                keys.map(
                    key => csvCell(row[key])
                ).join(",")

            )

        ].join("\r\n");

        const blob = new Blob(
            ["\uFEFF", csv],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url =
            URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        document.body.append(link);

        link.click();

        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );

    }

    async function exportTransactions(startDate, endDate) {

        if (!A.canViewFinances()) {

            throw new Error(A.t("accessDenied"));

        }

        const householdId = A.currentHouseholdId();

        const rows = [];

        const pageSize = 500;

        let offset = 0;

        // Retrieve additional pages instead of relying
        // on the default Supabase record limit.

        while (true) {

            assertHousehold(householdId);

            const batch = await A.listRecords(
                "v_transaction_export",
                {
                    conditions: [

                        [
                            "transaction_date",
                            "gte",
                            startDate
                        ],

                        [
                            "transaction_date",
                            "lte",
                            endDate
                        ]

                    ],

                    order: "transaction_date",

                    offset,

                    limit: pageSize

                }
            );

            assertHousehold(householdId);

            rows.push(...batch);

            if (batch.length < pageSize) break;

            offset += pageSize;

            if (rows.length >= 50000) {

                throw new Error(
                    L(
                        "Please select a smaller date range for export.",
                        "Selecciona un periodo más pequeño para exportar."
                    )
                );

            }

        }

        downloadCSV(
            "Familia-Transactions-" +
                startDate + "-to-" +
                endDate + ".csv",
            rows
        );

    }

    // ========================================================
    // 11. FINANCIAL REPORTS
    // ========================================================

    function reportValue(key, value) {

        if (value === null || value === undefined) {

            return "—";

        }

        if (typeof value === "boolean") {

            return value
                ? L("Yes", "Sí")
                : L("No", "No");

        }

        if (typeof value === "number") {

            if (
                /percentage|rate|percent/i.test(key)
            ) {

                return A.number(value, 2) + "%";

            }

            if (
                /count|months|years|stage|days|hours/i
                    .test(key)
            ) {

                return A.number(value, 2);

            }

            if (
                /amount|balance|income|expense|debt|saving|cash|cost|asset|liabilit|profit|worth|revenue|payment|interest|total/i
                    .test(key)
            ) {

                return M(value);

            }

            return A.number(value, 2);

        }

        return String(value);

    }

    function renderReportObject(target, data, depth = 0) {

        if (depth > 5) return;

        Object.entries(data || {}).forEach(([key, value]) => {

            if (
                ["household_id", "user_id", "id"]
                    .includes(key) ||
                key.endsWith("_id")
            ) return;

            if (Array.isArray(value)) {

                if (!value.length) return;

                target.append(

                    A.el(
                        "h3",
                        "mt-4",
                        A.pretty(key)
                    )

                );

                if (
                    value[0] &&
                    typeof value[0] === "object"
                ) {

                    const columns = [

                        ...new Set(
                            value.flatMap(row =>
                                Object.keys(row)
                            )
                        )

                    ].filter(column =>

                        !column.endsWith("_id") &&

                        column !== "id" &&

                        value.every(row =>
                            row[column] === null ||
                            typeof row[column] !== "object"
                        )

                    ).map(column => ({

                        label: A.pretty(column),

                        key: column,

                        render: row => reportValue(
                            column,
                            row[column]
                        )

                    }));

                    target.append(

                        A.table(
                            columns,
                            value.slice(0, 1000)
                        )

                    );

                    if (value.length > 1000) {

                        target.append(

                            A.el(
                                "p",
                                "helper-text",
                                L(
                                    "Report preview limited to 1,000 rows.",
                                    "Vista previa limitada a 1,000 filas."
                                )
                            )

                        );

                    }

                } else {

                    target.append(

                        paragraphText(
                            value.map(String).join("\n")
                        )

                    );

                }

            } else if (
                value !== null &&
                typeof value === "object"
            ) {

                const section = A.el(
                    "section",
                    "report-section"
                );

                section.append(

                    A.el(
                        "h3",
                        "",
                        A.pretty(key)
                    )

                );

                renderReportObject(
                    section,
                    value,
                    depth + 1
                );

                target.append(section);

            } else {

                const row = A.el(
                    "div",
                    "detail-row"
                );

                row.append(

                    A.el(
                        "span",
                        "muted",
                        A.pretty(key)
                    ),

                    A.el(
                        "strong",
                        "",
                        reportValue(key, value)
                    )

                );

                target.append(row);

            }

        });

    }

    function validateReportDates(startDate, endDate) {

        if (
            !startDate ||
            !endDate ||
            endDate < startDate
        ) {

            throw new Error(
                L(
                    "Enter a valid report date range.",
                    "Ingresa un periodo válido."
                )
            );

        }

        const days =

            (
                new Date(endDate) -
                new Date(startDate)
            ) / 86400000;

        if (days > 3660) {

            throw new Error(
                L(
                    "Select a date range of ten years or less.",
                    "Selecciona un periodo de diez años o menos."
                )
            );

        }

    }

    function reportDateFields() {

        return [

            date(
                "start_date",
                "Start Date",
                "Fecha inicial",
                A.monthStart(),
                true
            ),

            date(
                "end_date",
                "End Date",
                "Fecha final",
                today(),
                true
            )

        ];

    }

    function openReportGenerator() {

        A.openForm({

            title: L(
                "Generate Financial Report",
                "Generar informe financiero"
            ),

            writeOnly: false,

            refresh: false,

            fields: reportDateFields(),

            async onSubmit(values) {

                validateReportDates(
                    values.start_date,
                    values.end_date
                );

                const householdId =
                    A.currentHouseholdId();

                const navigationId =
                    A.state.navigationId;

                const result = await A.rpc(
                    "generate_financial_report",
                    {
                        p_household_id: householdId,
                        p_start_date: values.start_date,
                        p_end_date: values.end_date
                    }
                );

                assertHousehold(householdId);

                if (
                    navigationId !==
                    A.state.navigationId
                ) return;

                const target = $("reportPreview");

                if (!target) return;

                A.clear(target);

                const header = A.el(
                    "div",
                    "report-header"
                );

                header.append(

                    A.el(
                        "span",
                        "eyebrow",
                        "Familia · Scola Software"
                    ),

                    A.el(
                        "h2",
                        "",
                        L(
                            "Household Financial Report",
                            "Informe financiero del hogar"
                        )
                    ),

                    A.el(
                        "p",
                        "",
                        A.household.name
                    ),

                    A.el(
                        "p",
                        "muted",
                        A.date(values.start_date) +
                        " — " +
                        A.date(values.end_date)
                    )

                );

                target.append(header);

                renderReportObject(target, result);

                target.append(

                    notice(
                        "This report reflects manually recorded financial information. It is not an audited financial statement or tax return.",
                        "Este informe refleja información financiera registrada manualmente. No es un estado financiero auditado ni una declaración de impuestos."
                    )

                );

                const controls = A.el(
                    "div",
                    "button-row no-print mt-4"
                );

                controls.append(

                    A.button(
                        L(
                            "Print / Save as PDF",
                            "Imprimir / Guardar PDF"
                        ),
                        () => window.print()
                    ),

                    A.button(
                        L(
                            "Export Transactions CSV",
                            "Exportar transacciones CSV"
                        ),
                        () => exportTransactions(
                            values.start_date,
                            values.end_date
                        ),
                        { variant: "secondary" }
                    )

                );

                target.append(controls);

            }

        });

    }

    function openCSVExport() {

        A.openForm({

            title: L(
                "Export Transactions",
                "Exportar transacciones"
            ),

            writeOnly: false,

            refresh: false,

            fields: reportDateFields(),

            async onSubmit(values) {

                validateReportDates(
                    values.start_date,
                    values.end_date
                );

                await exportTransactions(
                    values.start_date,
                    values.end_date
                );

            }

        });

    }

    function openForecast() {

        A.openForm({

            title: L(
                "Cashflow Forecast",
                "Proyección de flujo de efectivo"
            ),

            writeOnly: false,

            refresh: false,

            fields: [

                number(
                    "months",
                    "Forecast Months",
                    "Meses de proyección",
                    12, 1, 120, 1
                )

            ],

            async onSubmit(values) {

                const householdId =
                    A.currentHouseholdId();

                const result = await A.rpc(
                    "forecast_household_cashflow",
                    {
                        p_household_id: householdId,
                        p_months: values.months
                    }
                );

                assertHousehold(householdId);

                window.FamiliaFinance.showCalculation(

                    L(
                        "Cashflow Forecast",
                        "Proyección de flujo de efectivo"
                    ),

                    result

                );

            }

        });

    }

    // ========================================================
    // 12. SAVED REPORT PRESETS
    // ========================================================

    function openReportPreset(record = null) {

        A.requireWrite();

        const fields = [

            text(
                "name",
                "Report Name",
                "Nombre del informe",
                true
            ),

            select(
                "report_type",
                "Report Type",
                "Tipo de informe",
                [
                    "monthly", "annual",
                    "cashflow", "expenses",
                    "budget", "debt", "savings",
                    "net_worth", "family",
                    "side_hustle", "custom"
                ],
                "monthly"
            ),

            ...reportDateFields(),

            check(
                "include_charts",
                "Prefer Charts",
                "Preferir gráficos",
                true
            ),

            check(
                "include_transactions",
                "Prefer Transactions",
                "Preferir transacciones",
                true
            ),

            select(
                "preferred_format",
                "Preferred Format",
                "Formato preferido",
                ["pdf", "csv"],
                "pdf"
            )

        ];

        A.openForm({

            title: L(
                "Report Preset",
                "Plantilla de informe"
            ),

            description: L(
                "Save your preferred report settings. The general report generator uses the selected date range; specialized formatting is not yet available.",
                "Guarda tus preferencias. El generador general utiliza el periodo seleccionado; los formatos especializados todavía no están disponibles."
            ),

            fields: fields.map(field => ({

                ...field,

                value:
                    record?.[field.name] ??
                    field.value

            })),

            async onSubmit(values) {

                validateReportDates(
                    values.start_date,
                    values.end_date
                );

                if (record) {

                    await A.updateRecord(
                        "report_presets",
                        record.id,
                        values
                    );

                } else {

                    await A.createRecord(
                        "report_presets",
                        values
                    );

                }

            }

        });

    }

    function registerReports() {

        A.registerPage("reports", {

            title: () =>
                L("Reports", "Informes"),

            subtitle: () => L(
                "Review, export and print your household's financial information.",
                "Revisa, exporta e imprime la información financiera de tu hogar."
            ),

            async render(context) {

                if (!A.canViewFinances()) return;

                const [monthly, annual, presets] =
                    await Promise.all([

                        A.listRecords(
                            "v_monthly_financial_report",
                            { limit: 12 }
                        ),

                        A.listRecords(
                            "v_annual_financial_report",
                            { limit: 10 }
                        ),

                        A.listRecords(
                            "report_presets",
                            { limit: 100 }
                        )

                    ]);

                if (!context.isCurrent()) return;

                context.actions.append(

                    A.button(
                        L(
                            "Generate Report",
                            "Generar informe"
                        ),
                        openReportGenerator
                    ),

                    A.button(
                        L(
                            "Export CSV",
                            "Exportar CSV"
                        ),
                        openCSVExport,
                        { variant: "secondary" }
                    ),

                    A.button(
                        L(
                            "Cashflow Forecast",
                            "Proyección de efectivo"
                        ),
                        openForecast,
                        { variant: "secondary" }
                    )

                );

                const preview = A.panel(
                    L(
                        "Report Preview",
                        "Vista previa del informe"
                    )
                );

                const target = A.el("div");

                target.id = "reportPreview";

                target.append(

                    A.emptyState(
                        L(
                            "Generate a financial report",
                            "Genera un informe financiero"
                        ),
                        L(
                            "Select a date range to review your financial activity and save a printable report.",
                            "Selecciona un periodo para revisar tu actividad financiera y guardar un informe."
                        )
                    )

                );

                preview.append(target);

                context.content.append(preview);

                const monthlyPanel = A.panel(
                    L(
                        "Monthly Financial Summary",
                        "Resumen financiero mensual"
                    )
                );

                monthlyPanel.classList.add("mt-4", "no-print");

                renderReportObject(
                    monthlyPanel,
                    { monthly_summary: monthly }
                );

                if (!monthly.length) {

                    monthlyPanel.append(A.emptyState());

                }

                const annualPanel = A.panel(
                    L(
                        "Annual Financial Summary",
                        "Resumen financiero anual"
                    )
                );

                annualPanel.classList.add("mt-4", "no-print");

                renderReportObject(
                    annualPanel,
                    { annual_summary: annual }
                );

                if (!annual.length) {

                    annualPanel.append(A.emptyState());

                }

                const presetPanel = A.panel(
                    L(
                        "Saved Report Presets",
                        "Plantillas guardadas"
                    )
                );

                presetPanel.classList.add("mt-4", "no-print");

                if (A.canWrite()) {

                    presetPanel.append(

                        A.button(
                            L(
                                "Add Preset",
                                "Agregar plantilla"
                            ),
                            () => openReportPreset()
                        )

                    );

                }

                presetPanel.append(

                    A.table([

                        col(
                            "Name",
                            "Nombre",
                            "name"
                        ),

                        col(
                            "Report Type",
                            "Tipo de informe",
                            "report_type",
                            row =>
                                A.t(
                                    row.report_type,
                                    A.pretty(row.report_type)
                                )
                        ),

                        dateCol(
                            "Start Date",
                            "Fecha inicial",
                            "start_date"
                        ),

                        dateCol(
                            "End Date",
                            "Fecha final",
                            "end_date"
                        ),

                        col(
                            "Format",
                            "Formato",
                            "preferred_format",
                            row =>
                                String(
                                    row.preferred_format || ""
                                ).toUpperCase()
                        )

                    ], presets, row => A.canWrite() ? [

                        A.button(
                            A.t("edit"),
                            () => openReportPreset(row),
                            {
                                variant: "secondary",
                                small: true
                            }
                        ),

                        A.button(
                            A.t("delete"),
                            async () => {

                                const householdId =
                                    A.currentHouseholdId();

                                const accepted =
                                    await A.confirmAction({

                                        message: L(
                                            "Delete this saved report preset?",
                                            "¿Eliminar esta plantilla?"
                                        )

                                    });

                                if (!accepted) return;

                                assertHousehold(householdId);

                                await A.deleteRecord(
                                    "report_presets",
                                    row.id
                                );

                                A.toast(A.t("deleted"));

                                await A.refresh();

                            },
                            {
                                variant: "danger",
                                small: true
                            }
                        )

                    ] : [])

                );

                context.content.append(

                    monthlyPanel,

                    annualPanel,

                    presetPanel

                );

            }

        });

    }

    // ========================================================
    // 13. MODULE REGISTRATION
    // ========================================================

    function register(app) {

        A = app;

        registerAssistant();

        registerRoadmap();

        registerEmergency();

        registerAcademy();

        registerResources();

        registerAssistance();

        registerMilestones();

        registerReports();

    }

    // ========================================================
    // 14. PUBLIC RESOURCE INTERFACE
    // ========================================================

    window.FamiliaResources = Object.freeze({

        register,

        openAssessment,

        refreshRecommendations,

        createEmergencyPlan,

        setEmergencyMode,

        openGlossary,

        openLesson,

        openResource,

        openAssistanceApplication,

        openReportGenerator,

        exportTransactions,

        downloadCSV

    });

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE RESOURCES MODULE
// ============================================================
