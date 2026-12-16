
// ============================================================
// FAMILIA BY SCOLA SOFTWARE
// Version 1.0 Ultimate
// File: translations.js
// English and Spanish translation system
// ============================================================

(function () {
    "use strict";

    // Format:
    // translationKey: ["English", "Spanish"]

    const dictionary = {

        // ====================================================
        // 1. BRANDING
        // ====================================================

        appName: [
            "Familia",
            "Familia"
        ],

        companyName: [
            "Scola Software",
            "Scola Software"
        ],

        slogan: [
            "Financial stability for every family.",
            "Estabilidad financiera para cada familia."
        ],

        yourFinancialJourney: [
            "Your Financial Journey",
            "Tu camino financiero"
        ],

        welcome: [
            "Welcome",
            "Bienvenido"
        ],

        welcomeToFamilia: [
            "Welcome to Familia",
            "Bienvenido a Familia"
        ],

        // ====================================================
        // 2. COMMON ACTIONS
        // ====================================================

        add: ["Add", "Agregar"],
        edit: ["Edit", "Editar"],
        delete: ["Delete", "Eliminar"],
        remove: ["Remove", "Quitar"],
        save: ["Save", "Guardar"],
        cancel: ["Cancel", "Cancelar"],
        confirm: ["Confirm", "Confirmar"],
        continue: ["Continue", "Continuar"],
        back: ["Back", "Atrás"],
        next: ["Next", "Siguiente"],
        previous: ["Previous", "Anterior"],
        close: ["Close", "Cerrar"],
        open: ["Open", "Abrir"],
        view: ["View", "Ver"],
        viewAll: ["View All", "Ver todo"],
        search: ["Search", "Buscar"],
        filter: ["Filter", "Filtrar"],
        reset: ["Reset", "Restablecer"],
        refresh: ["Refresh", "Actualizar"],
        update: ["Update", "Actualizar"],
        create: ["Create", "Crear"],
        select: ["Select", "Seleccionar"],
        manage: ["Manage", "Administrar"],
        approve: ["Approve", "Aprobar"],
        reject: ["Reject", "Rechazar"],
        dismiss: ["Dismiss", "Descartar"],
        apply: ["Apply", "Aplicar"],
        complete: ["Complete", "Completar"],
        download: ["Download", "Descargar"],
        export: ["Export", "Exportar"],
        print: ["Print", "Imprimir"],
        import: ["Import", "Importar"],
        copy: ["Copy", "Copiar"],
        retry: ["Try Again", "Intentar nuevamente"],
        signIn: ["Sign In", "Ingresar"],
        signOut: ["Sign Out", "Cerrar sesión"],
        signUp: ["Create Account", "Crear cuenta"],
        quickAdd: ["Quick Add", "Agregar rápido"],
        markAsRead: ["Mark as read", "Marcar como leído"],

        // ====================================================
        // 3. COMMON LABELS
        // ====================================================

        name: ["Name", "Nombre"],
        fullName: ["Full Name", "Nombre completo"],
        email: ["Email", "Correo electrónico"],
        password: ["Password", "Contraseña"],
        description: ["Description", "Descripción"],
        notes: ["Notes", "Notas"],
        amount: ["Amount", "Monto"],
        total: ["Total", "Total"],
        date: ["Date", "Fecha"],
        startDate: ["Start Date", "Fecha inicial"],
        endDate: ["End Date", "Fecha final"],
        dueDate: ["Due Date", "Fecha límite"],
        targetDate: ["Target Date", "Fecha objetivo"],
        status: ["Status", "Estado"],
        type: ["Type", "Tipo"],
        category: ["Category", "Categoría"],
        categories: ["Categories", "Categorías"],
        priority: ["Priority", "Prioridad"],
        frequency: ["Frequency", "Frecuencia"],
        actions: ["Actions", "Acciones"],
        details: ["Details", "Detalles"],
        settings: ["Settings", "Configuración"],
        preferences: ["Preferences", "Preferencias"],
        language: ["Language", "Idioma"],
        appearance: ["Appearance", "Apariencia"],
        currency: ["Currency", "Moneda"],
        country: ["Country", "País"],
        location: ["Location", "Ubicación"],
        organization: ["Organization", "Organización"],
        color: ["Color", "Color"],
        progress: ["Progress", "Progreso"],
        balance: ["Balance", "Saldo"],
        remaining: ["Remaining", "Restante"],
        available: ["Available", "Disponible"],
        estimated: ["Estimated", "Estimado"],
        actual: ["Actual", "Real"],
        planned: ["Planned", "Planificado"],
        other: ["Other", "Otro"],
        all: ["All", "Todos"],
        none: ["None", "Ninguno"],
        yes: ["Yes", "Sí"],
        no: ["No", "No"],
        months: ["Months", "Meses"],
        years: ["Years", "Años"],
        days: ["Days", "Días"],
        hours: ["Hours", "Horas"],

        // ====================================================
        // 4. ONBOARDING
        // ====================================================

        gettingStarted: [
            "Getting Started",
            "Primeros pasos"
        ],

        onboardingIntro: [
            "Let's create a financial workspace that fits your household.",
            "Creemos un espacio financiero que se adapte a tu hogar."
        ],

        interfaceMode: [
            "Interface Mode",
            "Modo de interfaz"
        ],

        simpleMode: [
            "Simple Mode",
            "Modo simple"
        ],

        advancedMode: [
            "Advanced Mode",
            "Modo avanzado"
        ],

        interfaceModeHelp: [
            "Simple Mode focuses on everyday finances. Advanced Mode displays more detailed financial tools. You can change this later.",
            "El modo simple se enfoca en las finanzas diarias. El modo avanzado muestra herramientas financieras más detalladas. Puedes cambiarlo después."
        ],

        setupHousehold: [
            "Set Up Your Household",
            "Configura tu hogar"
        ],

        householdSetupIntro: [
            "Create a household, join an existing one, or explore Familia using example data.",
            "Crea un hogar, únete a uno existente o explora Familia con datos de ejemplo."
        ],

        createHousehold: [
            "Create Household",
            "Crear hogar"
        ],

        createHouseholdHelp: [
            "Start your own financial workspace.",
            "Crea tu propio espacio financiero."
        ],

        joinHousehold: [
            "Join Household",
            "Unirse a un hogar"
        ],

        joinHouseholdHelp: [
            "Use an invitation from a family member.",
            "Utiliza una invitación de un familiar."
        ],

        demoHousehold: [
            "Demo Household",
            "Hogar de demostración"
        ],

        demoHouseholdHelp: [
            "Explore using fictional financial records.",
            "Explora con registros financieros ficticios."
        ],

        demoExplanation: [
            "A separate demonstration household lets you explore Familia without entering your real financial information.",
            "Un hogar de demostración te permite explorar Familia sin ingresar información financiera real."
        ],

        createDemo: [
            "Create Demo Household",
            "Crear hogar de demostración"
        ],

        householdName: [
            "Household Name",
            "Nombre del hogar"
        ],

        householdType: [
            "Household Type",
            "Tipo de hogar"
        ],

        currencyHelp: [
            "Records use your selected household currency. Automatic currency conversion is not enabled.",
            "Los registros utilizan la moneda seleccionada. La conversión automática de monedas no está habilitada."
        ],

        invitationCode: [
            "Invitation Code",
            "Código de invitación"
        ],

        invitationHelp: [
            "Enter the invitation code shared by your household owner.",
            "Ingresa el código de invitación compartido por el propietario del hogar."
        ],

        householdReady: [
            "Your Household Is Ready",
            "Tu hogar está listo"
        ],

        onboardingCompleteIntro: [
            "Start with your income, expenses and financial goals. You can add more details whenever you're ready.",
            "Comienza con tus ingresos, gastos y metas financieras. Puedes agregar más detalles cuando quieras."
        ],

        openDashboard: [
            "Open My Dashboard",
            "Abrir mi panel"
        ],

        // ====================================================
        // 5. NAVIGATION
        // ====================================================

        overview: [
            "Overview",
            "Resumen"
        ],

        dashboard: [
            "Dashboard",
            "Panel principal"
        ],

        smartAssistant: [
            "Smart Assistant",
            "Asistente inteligente"
        ],

        financialRoadmap: [
            "Financial Roadmap",
            "Ruta financiera"
        ],

        moneyManagement: [
            "Money Management",
            "Gestión del dinero"
        ],

        transactions: [
            "Transactions",
            "Transacciones"
        ],

        income: [
            "Income",
            "Ingresos"
        ],

        expenses: [
            "Expenses",
            "Gastos"
        ],

        budgets: [
            "Budgets",
            "Presupuestos"
        ],

        accounts: [
            "Accounts",
            "Cuentas"
        ],

        subscriptions: [
            "Subscriptions",
            "Suscripciones"
        ],

        paycheckPlanner: [
            "Paycheck Planner",
            "Planificador de pagos"
        ],

        envelopes: [
            "Envelopes",
            "Sobres"
        ],

        familyLife: [
            "Family & Life",
            "Familia y vida"
        ],

        familyMembers: [
            "Family Members",
            "Miembros de familia"
        ],

        activities: [
            "Activities",
            "Actividades"
        ],

        events: [
            "Events & Vacations",
            "Eventos y vacaciones"
        ],

        allowances: [
            "Allowances & Chores",
            "Mesadas y tareas"
        ],

        calendar: [
            "Calendar",
            "Calendario"
        ],

        shoppingPlanner: [
            "Shopping Planner",
            "Planificador de compras"
        ],

        financialFuture: [
            "Financial Future",
            "Futuro financiero"
        ],

        debtManagement: [
            "Debt Management",
            "Gestión de deudas"
        ],

        savingsGoals: [
            "Savings Goals",
            "Metas de ahorro"
        ],

        netWorth: [
            "Net Worth",
            "Patrimonio neto"
        ],

        wealthPlanning: [
            "Wealth & Retirement",
            "Patrimonio y jubilación"
        ],

        simulations: [
            "Financial Simulators",
            "Simuladores financieros"
        ],

        purchasePlanner: [
            "Purchase Planner",
            "Planificador de adquisiciones"
        ],

        careerPlanning: [
            "Career Planning",
            "Planificación profesional"
        ],

        sideHustles: [
            "Side Hustles",
            "Ingresos adicionales"
        ],

        supportAndLearning: [
            "Support & Learning",
            "Apoyo y aprendizaje"
        ],

        emergencyMode: [
            "Emergency Mode",
            "Modo de emergencia"
        ],

        financialAcademy: [
            "Financial Academy",
            "Academia financiera"
        ],

        communityResources: [
            "Community Resources",
            "Recursos comunitarios"
        ],

        assistanceTracker: [
            "Assistance Tracker",
            "Seguimiento de asistencia"
        ],

        milestones: [
            "Milestones",
            "Logros financieros"
        ],

        reports: [
            "Reports",
            "Informes"
        ],

        notifications: [
            "Notifications",
            "Notificaciones"
        ],

        // ====================================================
        // 6. DASHBOARD
        // ====================================================

        dashboardSubtitle: [
            "Your household financial overview.",
            "Resumen financiero de tu hogar."
        ],

        monthlyIncome: [
            "Monthly Income",
            "Ingresos mensuales"
        ],

        monthlyExpenses: [
            "Monthly Expenses",
            "Gastos mensuales"
        ],

        monthlyCashflow: [
            "Income Less Expenses",
            "Ingresos menos gastos"
        ],

        liquidBalance: [
            "Liquid Account Balance",
            "Saldo de cuentas líquidas"
        ],

        totalSavings: [
            "Designated Savings",
            "Ahorros asignados"
        ],

        totalDebt: [
            "Total Debt",
            "Deuda total"
        ],

        emergencyCoverage: [
            "Emergency Fund Coverage",
            "Cobertura del fondo de emergencia"
        ],

        recordedThisMonth: [
            "Recorded this month",
            "Registrado este mes"
        ],

        recordedFinancialActivity: [
            "Recorded financial activity",
            "Actividad financiera registrada"
        ],

        cashCheckingSavings: [
            "Recorded cash, checking and savings",
            "Efectivo y saldos de cuentas registrados"
        ],

        outstandingDebt: [
            "Recorded outstanding balances",
            "Saldos pendientes registrados"
        ],

        assetsMinusLiabilities: [
            "Assets minus liabilities",
            "Activos menos pasivos"
        ],

        monthsOfObligations: [
            "Months of required obligations",
            "Meses de obligaciones requeridas"
        ],

        incomeAndExpenses: [
            "Income & Expenses",
            "Ingresos y gastos"
        ],

        monthlyFinancialActivity: [
            "Monthly recorded financial activity.",
            "Actividad financiera mensual registrada."
        ],

        spendingBreakdown: [
            "Spending Breakdown",
            "Distribución de gastos"
        ],

        spendingByCategory: [
            "Current month by category.",
            "Mes actual por categoría."
        ],

        budgetOverview: [
            "Budget Overview",
            "Resumen del presupuesto"
        ],

        upcomingPayments: [
            "Upcoming Payments",
            "Próximos pagos"
        ],

        savingsProgress: [
            "Savings Progress",
            "Progreso de ahorro"
        ],

        recentTransactions: [
            "Recent Transactions",
            "Transacciones recientes"
        ],

        viewRoadmap: [
            "View Roadmap",
            "Ver ruta financiera"
        ],

        viewCalendar: [
            "View Calendar",
            "Ver calendario"
        ],

        limitedDashboardIntro: [
            "View your assigned activities, allowances and family responsibilities.",
            "Consulta tus actividades, mesadas y responsabilidades familiares."
        ],

        myActivities: [
            "My Activities",
            "Mis actividades"
        ],

        myAllowances: [
            "My Allowances",
            "Mis mesadas"
        ],

        myTasks: [
            "My Tasks",
            "Mis tareas"
        ],

        myCalendar: [
            "My Calendar",
            "Mi calendario"
        ],

        // ====================================================
        // 7. QUICK ACTIONS
        // ====================================================

        addIncome: [
            "Add Income",
            "Agregar ingreso"
        ],

        addExpense: [
            "Add Expense",
            "Agregar gasto"
        ],

        transferMoney: [
            "Record Transfer",
            "Registrar transferencia"
        ],

        createBudget: [
            "Create Budget",
            "Crear presupuesto"
        ],

        addSavingsGoal: [
            "Add Savings Goal",
            "Agregar meta de ahorro"
        ],

        addDebt: [
            "Add Debt",
            "Agregar deuda"
        ],

        addEvent: [
            "Add Event",
            "Agregar evento"
        ],

        addFamilyMember: [
            "Add Family Member",
            "Agregar miembro de familia"
        ],

        // ====================================================
        // 8. HOUSEHOLD MANAGEMENT
        // ====================================================

        selectHousehold: [
            "Select Household",
            "Seleccionar hogar"
        ],

        manageHouseholds: [
            "Manage Households",
            "Administrar hogares"
        ],

        individual: ["Individual", "Individual"],
        family: ["Family", "Familia"],
        couple: ["Couple", "Pareja"],
        shared: ["Shared Household", "Hogar compartido"],

        sharedHousehold: [
            "Shared Household",
            "Hogar compartido"
        ],

        owner: ["Owner", "Propietario"],
        adult: ["Adult", "Adulto"],
        viewer: ["Viewer", "Observador"],
        limited: ["Limited Member", "Miembro limitado"],

        readonlyAccess: [
            "You have read-only or limited access to this household.",
            "Tienes acceso de solo lectura o acceso limitado a este hogar."
        ],

        demoBanner: [
            "Demo Household — Example data only.",
            "Hogar de demostración — Solo datos de ejemplo."
        ],

        emergencyActive: [
            "Your recovery workspace is active.",
            "Tu espacio de recuperación está activo."
        ],

        viewRecoveryPlan: [
            "View Recovery Plan",
            "Ver plan de recuperación"
        ],

        // ====================================================
        // 9. ACCOUNT TYPES
        // ====================================================

        checking: [
            "Checking Account",
            "Cuenta corriente"
        ],

        savings: [
            "Savings",
            "Ahorros"
        ],

        cash: [
            "Cash",
            "Efectivo"
        ],

        investment: [
            "Investment",
            "Inversión"
        ],

        credit_card: [
            "Credit Card",
            "Tarjeta de crédito"
        ],

        retirement_account: [
            "Retirement Account",
            "Cuenta de jubilación"
        ],

        // ====================================================
        // 10. TRANSACTION TYPES
        // ====================================================

        expense: ["Expense", "Gasto"],
        transfer: ["Transfer", "Transferencia"],
        deposit: ["Deposit", "Depósito"],
        withdrawal: ["Withdrawal", "Retiro"],
        allocation: ["Allocation", "Asignación"],
        spending: ["Spending", "Gasto"],

        debit_card: [
            "Debit Card",
            "Tarjeta de débito"
        ],

        bank_transfer: [
            "Bank Transfer",
            "Transferencia bancaria"
        ],

        check: [
            "Check",
            "Cheque"
        ],

        digital_wallet: [
            "Digital Wallet",
            "Billetera digital"
        ],

        need: ["Need", "Necesidad"],
        want: ["Want", "Deseo"],
        needs: ["Needs", "Necesidades"],
        wants: ["Wants", "Deseos"],
        debt: ["Debt", "Deuda"],
        giving: ["Giving", "Donaciones"],

        // ====================================================
        // 11. FREQUENCIES
        // ====================================================

        daily: ["Daily", "Diario"],
        weekly: ["Weekly", "Semanal"],
        biweekly: ["Every Two Weeks", "Cada dos semanas"],
        semimonthly: ["Twice a Month", "Dos veces al mes"],
        monthly: ["Monthly", "Mensual"],
        quarterly: ["Quarterly", "Trimestral"],
        annual: ["Annual", "Anual"],
        yearly: ["Yearly", "Anual"],
        irregular: ["Irregular", "Irregular"],
        one_time: ["One-Time", "Una sola vez"],
        custom: ["Custom", "Personalizado"],

        // ====================================================
        // 12. INCOME TYPES
        // ====================================================

        salary: ["Salary", "Salario"],
        hourly: ["Hourly Pay", "Pago por hora"],
        commission: ["Commission", "Comisión"],
        bonus: ["Bonus", "Bonificación"],
        side_hustle: ["Side Hustle", "Ingreso adicional"],
        business: ["Business", "Negocio"],
        benefits: ["Benefits", "Beneficios"],
        retirement: ["Retirement", "Jubilación"],
        rental: ["Rental Income", "Ingresos de alquiler"],

        // ====================================================
        // 13. DEBT TYPES AND STRATEGIES
        // ====================================================

        mortgage: [
            "Mortgage",
            "Hipoteca"
        ],

        auto_loan: [
            "Auto Loan",
            "Préstamo de vehículo"
        ],

        student_loan: [
            "Student Loan",
            "Préstamo estudiantil"
        ],

        personal_loan: [
            "Personal Loan",
            "Préstamo personal"
        ],

        medical: [
            "Medical",
            "Médico"
        ],

        business_loan: [
            "Business Loan",
            "Préstamo comercial"
        ],

        tax_debt: [
            "Tax Debt",
            "Deuda tributaria"
        ],

        family_loan: [
            "Family Loan",
            "Préstamo familiar"
        ],

        buy_now_pay_later: [
            "Buy Now, Pay Later",
            "Compra ahora, paga después"
        ],

        avalanche: [
            "Debt Avalanche",
            "Avalancha de deudas"
        ],

        snowball: [
            "Debt Snowball",
            "Bola de nieve de deudas"
        ],

        regular: ["Regular", "Regular"],
        extra: ["Extra", "Adicional"],
        settlement: ["Settlement", "Liquidación"],
        final: ["Final", "Final"],
        interest: ["Interest", "Interés"],

        adjustment_increase: [
            "Balance Increase",
            "Aumento de saldo"
        ],

        adjustment_decrease: [
            "Balance Decrease",
            "Reducción de saldo"
        ],

        // ====================================================
        // 14. SAVINGS AND WEALTH
        // ====================================================

        emergency_fund: [
            "Emergency Fund",
            "Fondo de emergencia"
        ],

        college: [
            "College",
            "Universidad"
        ],

        home_purchase: [
            "Home Purchase",
            "Compra de vivienda"
        ],

        vehicle: [
            "Vehicle",
            "Vehículo"
        ],

        vacation: [
            "Vacation",
            "Vacaciones"
        ],

        wedding: [
            "Wedding",
            "Boda"
        ],

        generational_wealth: [
            "Generational Wealth",
            "Patrimonio generacional"
        ],

        real_estate: [
            "Real Estate",
            "Bienes raíces"
        ],

        collectible: [
            "Collectible",
            "Artículo de colección"
        ],

        equipment: [
            "Equipment",
            "Equipo"
        ],

        personal_property: [
            "Personal Property",
            "Bienes personales"
        ],

        unpaid_bill: [
            "Unpaid Bill",
            "Factura pendiente"
        ],

        tax_obligation: [
            "Tax Obligation",
            "Obligación tributaria"
        ],

        legal_obligation: [
            "Legal Obligation",
            "Obligación legal"
        ],

        personal_obligation: [
            "Personal Obligation",
            "Obligación personal"
        ],

        // ====================================================
        // 15. FAMILY RELATIONSHIPS
        // ====================================================

        self: ["Self", "Yo"],
        spouse: ["Spouse", "Cónyuge"],
        partner: ["Partner", "Pareja"],
        parent: ["Parent", "Padre o madre"],
        child: ["Child", "Hijo o hija"],
        grandparent: ["Grandparent", "Abuelo o abuela"],
        dependent: ["Dependent", "Dependiente"],
        teen: ["Teenager", "Adolescente"],
        senior: ["Senior Adult", "Adulto mayor"],

        // ====================================================
        // 16. ACTIVITIES
        // ====================================================

        sports: ["Sports", "Deportes"],
        school: ["School", "Escuela"],
        club: ["Club", "Club"],
        music: ["Music", "Música"],
        dance: ["Dance", "Danza"],
        arts: ["Arts", "Artes"],
        religious: ["Religious", "Religioso"],
        fitness: ["Fitness", "Ejercicio"],
        membership: ["Membership", "Membresía"],
        education: ["Education", "Educación"],
        volunteering: ["Volunteering", "Voluntariado"],

        // ====================================================
        // 17. EVENTS AND CALENDAR
        // ====================================================

        birthday: ["Birthday", "Cumpleaños"],
        holiday: ["Holiday", "Día festivo"],
        theme_park: ["Theme Park", "Parque temático"],
        anniversary: ["Anniversary", "Aniversario"],
        graduation: ["Graduation", "Graduación"],
        family_outing: ["Family Outing", "Salida familiar"],
        school_event: ["School Event", "Evento escolar"],
        religious_event: ["Religious Event", "Evento religioso"],
        celebration: ["Celebration", "Celebración"],
        personal: ["Personal", "Personal"],
        activity: ["Activity", "Actividad"],
        event: ["Event", "Evento"],
        bill: ["Bill", "Factura"],
        payday: ["Payday", "Día de pago"],
        appointment: ["Appointment", "Cita"],
        reminder: ["Reminder", "Recordatorio"],

        // ====================================================
        // 18. SHOPPING AND PURCHASES
        // ====================================================

        general: ["General", "General"],
        groceries: ["Groceries", "Supermercado"],
        clothing: ["Clothing", "Ropa"],
        home: ["Home", "Hogar"],
        appliance: ["Appliance", "Electrodoméstico"],
        electronics: ["Electronics", "Electrónica"],
        furniture: ["Furniture", "Muebles"],
        frequent: ["Frequent", "Frecuente"],
        occasional: ["Occasional", "Ocasional"],
        rare: ["Rare", "Poco frecuente"],
        unused: ["Unused", "Sin uso"],
        unknown: ["Unknown", "Desconocido"],

        // ====================================================
        // 19. FINANCIAL SIMULATIONS
        // ====================================================

        job_loss: [
            "Job Loss",
            "Pérdida de empleo"
        ],

        salary_increase: [
            "Salary Increase",
            "Aumento salarial"
        ],

        salary_decrease: [
            "Salary Decrease",
            "Reducción salarial"
        ],

        new_job: [
            "New Job",
            "Nuevo empleo"
        ],

        vehicle_purchase: [
            "Vehicle Purchase",
            "Compra de vehículo"
        ],

        rent_change: [
            "Rent Change",
            "Cambio de alquiler"
        ],

        moving: [
            "Moving",
            "Mudanza"
        ],

        new_child: [
            "New Child",
            "Nuevo hijo"
        ],

        emergency: [
            "Emergency",
            "Emergencia"
        ],

        inflation: [
            "Inflation",
            "Inflación"
        ],

        essentials: [
            "Essential Expenses",
            "Gastos esenciales"
        ],

        one_time_cash: [
            "One-Time Cash Change",
            "Cambio único de efectivo"
        ],

        // ====================================================
        // 20. EMERGENCY AND RECOVERY
        // ====================================================

        income_reduction: [
            "Income Reduction",
            "Reducción de ingresos"
        ],

        housing: [
            "Housing",
            "Vivienda"
        ],

        family_emergency: [
            "Family Emergency",
            "Emergencia familiar"
        ],

        unexpected_expense: [
            "Unexpected Expense",
            "Gasto inesperado"
        ],

        natural_disaster: [
            "Natural Disaster",
            "Desastre natural"
        ],

        reduce_wants: [
            "Reduce Discretionary Spending",
            "Reducir gastos discrecionales"
        ],

        reduce_essentials: [
            "Reduce Essential Costs",
            "Reducir costos esenciales"
        ],

        reduce_savings: [
            "Adjust Savings Contributions",
            "Ajustar aportes de ahorro"
        ],

        increase_income: [
            "Increase Income",
            "Aumentar ingresos"
        ],

        hardship_arrangement: [
            "Hardship Arrangement",
            "Acuerdo por dificultades económicas"
        ],

        apply_for_assistance: [
            "Apply for Assistance",
            "Solicitar asistencia"
        ],

        contact_creditor: [
            "Contact Creditor",
            "Contactar al acreedor"
        ],

        budget: ["Budget", "Presupuesto"],
        assistance: ["Assistance", "Asistencia"],
        career: ["Career", "Carrera profesional"],

        // ====================================================
        // 21. COMMUNITY RESOURCES
        // ====================================================

        food: ["Food Assistance", "Asistencia alimentaria"],
        utilities: ["Utilities", "Servicios básicos"],
        healthcare: ["Healthcare", "Atención médica"],
        employment: ["Employment", "Empleo"],
        childcare: ["Childcare", "Cuidado infantil"],
        transportation: ["Transportation", "Transporte"],
        legal: ["Legal Assistance", "Asistencia legal"],

        financial_counseling: [
            "Financial Counseling",
            "Orientación financiera"
        ],

        government: [
            "Government Assistance",
            "Asistencia gubernamental"
        ],

        nonprofit: [
            "Nonprofit Organization",
            "Organización sin fines de lucro"
        ],

        // ====================================================
        // 22. FINANCIAL ACADEMY
        // ====================================================

        beginner: [
            "Beginner",
            "Principiante"
        ],

        intermediate: [
            "Intermediate",
            "Intermedio"
        ],

        advanced: [
            "Advanced",
            "Avanzado"
        ],

        not_started: [
            "Not Started",
            "Sin comenzar"
        ],

        lesson: ["Lesson", "Lección"],
        lessons: ["Lessons", "Lecciones"],
        module: ["Module", "Módulo"],
        modules: ["Modules", "Módulos"],

        // ====================================================
        // 23. RECORD STATUS
        // ====================================================

        active: ["Active", "Activo"],
        inactive: ["Inactive", "Inactivo"],
        pending: ["Pending", "Pendiente"],
        completed: ["Completed", "Completado"],
        cancelled: ["Cancelled", "Cancelado"],
        draft: ["Draft", "Borrador"],
        archived: ["Archived", "Archivado"],
        paused: ["Paused", "En pausa"],
        approved: ["Approved", "Aprobado"],
        denied: ["Denied", "Denegado"],
        declined: ["Declined", "Rechazado"],
        submitted: ["Submitted", "Enviado"],
        received: ["Received", "Recibido"],
        expected: ["Expected", "Previsto"],
        allocated: ["Allocated", "Asignado"],
        expired: ["Expired", "Vencido"],
        withdrawn: ["Withdrawn", "Retirado"],
        revoked: ["Revoked", "Revocado"],
        accepted: ["Accepted", "Aceptado"],
        verified: ["Verified", "Verificado"],
        trial: ["Trial", "Periodo de prueba"],
        paid: ["Paid", "Pagado"],
        skipped: ["Skipped", "Omitido"],
        scheduled: ["Scheduled", "Programado"],
        idea: ["Idea", "Idea"],
        saving: ["Saving", "Ahorrando"],
        booked: ["Booked", "Reservado"],
        confirmed: ["Confirmed", "Confirmado"],
        attended: ["Attended", "Asistió"],
        purchased: ["Purchased", "Comprado"],
        postponed: ["Postponed", "Pospuesto"],
        considering: ["Considering", "En consideración"],
        achieved: ["Achieved", "Alcanzado"],
        planning: ["Planning", "En planificación"],
        closed: ["Closed", "Cerrado"],
        saved: ["Saved successfully.", "Guardado correctamente."],
        proposed: ["Proposed", "Propuesto"],
        dismissed: ["Dismissed", "Descartado"],
        applied: ["Applied", "Aplicado"],
        resolved: ["Resolved", "Resuelto"],
        researching: ["Researching", "Investigando"],
        preparing: ["Preparing", "Preparando"],
        deferred: ["Deferred", "Diferido"],
        collections: ["In Collections", "En cobranza"],
        overdue: ["Overdue", "Atrasado"],
        new: ["New", "Nuevo"],

        in_progress: [
            "In Progress",
            "En progreso"
        ],

        not_attending: [
            "Not Attending",
            "No asistirá"
        ],

        paid_off: [
            "Paid Off",
            "Liquidado"
        ],

        over_budget: [
            "Over Budget",
            "Presupuesto excedido"
        ],

        on_track: [
            "On Track",
            "Según lo previsto"
        ],

        // ====================================================
        // 24. PRIORITY LEVELS
        // ====================================================

        low: ["Low", "Baja"],
        medium: ["Medium", "Media"],
        high: ["High", "Alta"],
        critical: ["Critical", "Crítica"],

        // ====================================================
        // 25. REPORT TYPES
        // ====================================================

        cashflow: [
            "Cash Flow",
            "Flujo de efectivo"
        ],

        net_worth: [
            "Net Worth",
            "Patrimonio neto"
        ],

        pdf: ["PDF", "PDF"],
        csv: ["CSV", "CSV"],

        // ====================================================
        // 26. APPLICATION MESSAGES
        // ====================================================

        loading: [
            "Loading...",
            "Cargando..."
        ],

        noRecords: [
            "Nothing here yet",
            "Todavía no hay registros"
        ],

        noRecordsDescription: [
            "Your records will appear here.",
            "Tus registros aparecerán aquí."
        ],

        noNotifications: [
            "You have no notifications.",
            "No tienes notificaciones."
        ],

        noFinancialData: [
            "Add financial records to see your progress.",
            "Agrega registros financieros para ver tu progreso."
        ],

        deleted: [
            "Record deleted.",
            "Registro eliminado."
        ],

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

        signOutConfirm: [
            "Are you sure you want to sign out?",
            "¿Seguro que quieres cerrar sesión?"
        ],

        connectionError: [
            "Unable to connect. Check your internet connection.",
            "No se pudo conectar. Revisa tu conexión a internet."
        ],

        financialDisclaimer: [
            "Financial planning estimates are not guarantees.",
            "Las estimaciones financieras no son garantías."
        ],

        privacyDisclaimer: [
            "Familia does not connect to your bank or initiate financial payments.",
            "Familia no se conecta a tu banco ni realiza pagos financieros."
        ],

        // ====================================================
        // 27. FINANCIAL TERMINOLOGY
        // ====================================================

        grossIncome: [
            "Gross Income",
            "Ingreso bruto"
        ],

        netIncome: [
            "Net Income",
            "Ingreso neto"
        ],

        essentialExpenses: [
            "Essential Expenses",
            "Gastos esenciales"
        ],

        discretionaryExpenses: [
            "Discretionary Expenses",
            "Gastos discrecionales"
        ],

        availableCash: [
            "Available Cash",
            "Efectivo disponible"
        ],

        monthlyPayment: [
            "Monthly Payment",
            "Pago mensual"
        ],

        minimumPayment: [
            "Minimum Payment",
            "Pago mínimo"
        ],

        interestRate: [
            "Interest Rate",
            "Tasa de interés"
        ],

        creditLimit: [
            "Credit Limit",
            "Límite de crédito"
        ],

        creditUtilization: [
            "Credit Utilization",
            "Utilización de crédito"
        ],

        emergencyFund: [
            "Emergency Fund",
            "Fondo de emergencia"
        ],

        assets: [
            "Assets",
            "Activos"
        ],

        liabilities: [
            "Liabilities",
            "Pasivos"
        ],

        financialAssessment: [
            "Financial Assessment",
            "Evaluación financiera"
        ],

        financialHealth: [
            "Financial Health",
            "Salud financiera"
        ],

        financialStability: [
            "Financial Stability",
            "Estabilidad financiera"
        ],

        // ====================================================
        // 28. THEME PREFERENCES
        // ====================================================

        light: [
            "Light",
            "Claro"
        ],

        dark: [
            "Dark",
            "Oscuro"
        ],

        system: [
            "System",
            "Sistema"
        ],

        simple: [
            "Simple",
            "Simple"
        ]

    };

    // ========================================================
    // 29. BUILD LANGUAGE DICTIONARIES
    // ========================================================

    const en = {};
    const es = {};

    Object.entries(dictionary).forEach(
        ([key, values]) => {

            en[key] = values[0];

            es[key] = values[1] || values[0];

        }
    );

    Object.freeze(en);
    Object.freeze(es);

    const languages = Object.freeze({

        en,
        es

    });

    // ========================================================
    // 30. LANGUAGE DETECTION
    // ========================================================

    function normalizeLanguage(language) {

        const normalized = String(language || "")
            .toLowerCase()
            .split("-")[0];

        return Object.hasOwn(languages, normalized)

            ? normalized

            : "en";

    }

    function getLanguage() {

        try {

            if (window.FamiliaUtils) {

                return normalizeLanguage(
                    window.FamiliaUtils.getLanguage()
                );

            }

            return normalizeLanguage(
                localStorage.getItem("familia-language")
                || "en"
            );

        } catch {

            return "en";

        }

    }

    // ========================================================
    // 31. TRANSLATION FUNCTION
    // ========================================================

    function translate(key, language = getLanguage(), variables = {}) {

        const selected =
            normalizeLanguage(language);

        let result =

            languages[selected][key]

            ?? languages.en[key]

            ?? String(key);

        Object.entries(variables).forEach(
            ([name, value]) => {

                result = result
                    .split("{" + name + "}")
                    .join(String(value ?? ""));

            }
        );

        return result;

    }

    // ========================================================
    // 32. TRANSLATE DOCUMENT ELEMENTS
    // ========================================================

    function applyTranslations(
        root = document,
        language = getLanguage()
    ) {

        const selected =
            normalizeLanguage(language);

        root.querySelectorAll("[data-i18n]")
            .forEach(element => {

                const key = element.dataset.i18n;

                if (
                    !Object.hasOwn(languages.en, key)
                ) return;

                element.textContent =
                    translate(key, selected);

            });

        root.querySelectorAll("[data-i18n-placeholder]")
            .forEach(element => {

                const key =
                    element.dataset.i18nPlaceholder;

                if (
                    !Object.hasOwn(languages.en, key)
                ) return;

                element.placeholder =
                    translate(key, selected);

            });

        root.querySelectorAll("[data-i18n-title]")
            .forEach(element => {

                const key =
                    element.dataset.i18nTitle;

                if (
                    !Object.hasOwn(languages.en, key)
                ) return;

                element.title =
                    translate(key, selected);

            });

        document.documentElement.lang =
            selected;

    }

    // ========================================================
    // 33. PUBLIC TRANSLATION INTERFACE
    // ========================================================

    window.FamiliaTranslations = Object.freeze({

        en,

        es,

        languages,

        t: translate,

        translate,

        getLanguage,

        normalizeLanguage,

        applyTranslations,

        has(key) {

            return Object.hasOwn(en, key);

        },

        getSupportedLanguages() {

            return [

                {
                    code: "en",
                    name: "English"
                },

                {
                    code: "es",
                    name: "Español"
                }

            ];

        }

    });

    console.info(
        "Familia translation dictionary initialized."
    );

})();

// ============================================================
// END OF FAMILIA V1.0 ULTIMATE TRANSLATIONS
// ============================================================
