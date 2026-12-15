/**
 * بنك الاتحاد - قاعدة البيانات المحلية (JSON inside JS)
 * يتم تخزين التعديلات في localStorage لمحاكاة حفظ البيانات بدون Backend.
 */

const STORAGE_KEY = "union_jo_bank_db_v3";
const SESSION_KEY = "union_jo_bank_session_v3";

const INITIAL_BANK_DATA = {
  bankInfo: {
    name: "بنك الاتحاد",
    englishName: "Union Bank Jordan",
    branch: "المركز الرئيسي - العبدلي، عمّان",
    swiftCode: "UBSIJOAM",
    ibanBankCode: "UBSI",
    supportPhone: "06-500-9000",
    defaultTransferPin: "1234"
  },
  // قيمة كل عملة مقابل الدينار الأردني (JOD)
  fxRates: {
    JOD: 1,
    USD: 0.709,
    EUR: 0.77
  },
  currencySymbols: {
    JOD: "د.أ",
    USD: "$",
    EUR: "€"
  },
  currencyNames: {
    JOD: "دينار أردني (JOD)",
    USD: "دولار أمريكي (USD)",
    EUR: "يورو (EUR)"
  },
  users: [
    {
      id: "usr_1",
      username: "mohammad",
      email: "mohammad@gmail.com",
      password: "123456",
      transferPin: "1234",
      fullName: "محمد شريف العواملة",
      phone: "+962 79 584 2190",
      nationalId: "9941038271",
      tier: "العميل المميز • Prime",
      avatarInitials: "مح",
      joinedDate: "2023-03-14"
    },
    {
      id: "usr_2",
      username: "sara",
      email: "sara@gmail.com",
      password: "123456",
      transferPin: "1234",
      fullName: "سارة عبدالله الرواشدة",
      phone: "+962 78 220 5514",
      nationalId: "9752014488",
      tier: "العميل المميز • Prime",
      avatarInitials: "سر",
      joinedDate: "2024-01-22"
    },
    {
      id: "usr_3",
      username: "omar",
      email: "omar@gmail.com",
      password: "123456",
      transferPin: "1234",
      fullName: "عمر محمود الطراونة",
      phone: "+962 77 903 6612",
      nationalId: "9628147735",
      tier: "العميل الذهبي • Gold",
      avatarInitials: "عم",
      joinedDate: "2023-09-05"
    },
    {
      id: "usr_4",
      username: "khalid",
      email: "khalid@gmail.com",
      password: "123456",
      transferPin: "1234",
      fullName: "خالد سمير الحوراني",
      phone: "+962 79 611 2048",
      nationalId: "9833720164",
      tier: "العميل الفضي • Silver",
      avatarInitials: "خل",
      joinedDate: "2025-02-17"
    }
  ],
  accounts: [
    {
      id: "acc_101",
      userId: "usr_1",
      name: "الحساب الجاري الرئيسي",
      type: "checking",
      typeLabel: "حساب جاري بالدينار الأردني",
      accountNumber: "0101400188291",
      iban: "JO94UBSI0001000000004001882910",
      currency: "JOD",
      balance: 18450.75,
      status: "active",
      openedAt: "2023-03-14"
    },
    {
      id: "acc_201",
      userId: "usr_2",
      name: "حساب التوفير الرئيسي",
      type: "savings",
      typeLabel: "حساب توفير (عائد 4.5%)",
      accountNumber: "0101400177442",
      iban: "JO18UBSI1000000000014829103312",
      currency: "JOD",
      balance: 6320.40,
      status: "active",
      openedAt: "2024-01-22"
    },
    {
      id: "acc_301",
      userId: "usr_3",
      name: "الحساب الجاري الرئيسي",
      type: "checking",
      typeLabel: "حساب جاري بالدينار الأردني",
      accountNumber: "0101400166553",
      iban: "JO72UBSI0001000000003381920411",
      currency: "JOD",
      balance: 12780.15,
      status: "active",
      openedAt: "2023-09-05"
    },
    {
      id: "acc_401",
      userId: "usr_4",
      name: "حساب التوفير",
      type: "savings",
      typeLabel: "حساب توفير (عائد 4.5%)",
      accountNumber: "0101400155218",
      iban: "JO46UBSI0001000000009920417733",
      currency: "JOD",
      balance: 4260.00,
      status: "active",
      openedAt: "2025-02-17"
    }
  ],
  cards: [
    {
      id: "crd_1",
      userId: "usr_1",
      accountId: "acc_101",
      label: "فيزا بلاتينيوم - دينار",
      network: "VISA",
      tier: "Platinum Debit",
      number: "4532891044217748",
      expiry: "09/29",
      cvv: "842",
      holder: "mohammad Awamleh",
      frozen: false,
      onlinePayments: true,
      internationalUse: true,
      monthlyLimit: 10000,
      spentThisMonth: 1840,
      theme: "dark-navy"
    },
    {
      id: "crd_2",
      userId: "usr_2",
      accountId: "acc_201",
      label: "فيزا ذهبية - توفير",
      network: "VISA",
      tier: "Gold Debit",
      number: "4532891077551209",
      expiry: "06/28",
      cvv: "317",
      holder: "SARA ALRAWASHDEH",
      frozen: false,
      onlinePayments: true,
      internationalUse: false,
      monthlyLimit: 6000,
      spentThisMonth: 940,
      theme: "emerald-gold"
    },
    {
      id: "crd_3",
      userId: "usr_3",
      accountId: "acc_301",
      label: "ماستركارد بلاتينيوم - دينار",
      network: "MASTERCARD",
      tier: "Platinum Debit",
      number: "4532891033908842",
      expiry: "11/27",
      cvv: "506",
      holder: "OMAR TARAWNEH",
      frozen: false,
      onlinePayments: true,
      internationalUse: true,
      monthlyLimit: 8000,
      spentThisMonth: 2150,
      theme: "purple-slate"
    },
    {
      id: "crd_4",
      userId: "usr_4",
      accountId: "acc_401",
      label: "فيزا عادية - توفير",
      network: "VISA",
      tier: "Classic Debit",
      number: "4532891066120477",
      expiry: "02/29",
      cvv: "284",
      holder: "KHALID ALHORANI",
      frozen: false,
      onlinePayments: true,
      internationalUse: false,
      monthlyLimit: 5000,
      spentThisMonth: 610,
      theme: "dark-navy"
    }
  ],
  beneficiaries: [
    // ---- مستفيدو أحمد (usr_1) ----
    {
      id: "ben_1",
      userId: "usr_1",
      name: "سارة عبدالله الرواشدة",
      alias: "سارة - كليك",
      bankName: "بنك الاتحاد",
      iban: "JO18UBSI1000000000014829103312",
      isInternalBank: true
    },
    {
      id: "ben_2",
      userId: "usr_1",
      name: "شركة النخبة العقارية",
      alias: "إيجار الشقة - عمّان",
      bankName: "بنك الإسكان للتجارة والتمويل",
      iban: "JO55HBHO0001000000009021847100",
      isInternalBank: false
    },
    {
      id: "ben_3",
      userId: "usr_1",
      name: "عمر محمود الطراونة",
      alias: "عمر",
      bankName: "بنك الاتحاد",
      iban: "JO72UBSI0001000000003381920411",
      isInternalBank: true
    },
    {
      id: "ben_4",
      userId: "usr_1",
      name: "خالد سمير الحوراني",
      alias: "خالد - العمل",
      bankName: "بنك الاتحاد",
      iban: "JO46UBSI0001000000009920417733",
      isInternalBank: true
    },
    // ---- مستفيدو سارة (usr_2) ----
    {
      id: "ben_5",
      userId: "usr_2",
      name: "محمد شريف العواملة",
      alias: "محمد",
      bankName: "بنك الاتحاد",
      iban: "JO94UBSI0001000000004001882910",
      isInternalBank: true
    },
    {
      id: "ben_6",
      userId: "usr_2",
      name: "عمر محمود الطراونة",
      alias: "عمر - كليك",
      bankName: "بنك الاتحاد",
      iban: "JO72UBSI0001000000003381920411",
      isInternalBank: true
    },
    {
      id: "ben_7",
      userId: "usr_2",
      name: "خالد سمير الحوراني",
      alias: "خالد",
      bankName: "بنك الاتحاد",
      iban: "JO46UBSI0001000000009920417733",
      isInternalBank: true
    },
    // ---- مستفيدو عمر (usr_3) ----
    {
      id: "ben_8",
      userId: "usr_3",
      name: "محمد شريف العواملة",
      alias: "محمد - كليك",
      bankName: "بنك الاتحاد",
      iban: "JO94UBSI0001000000004001882910",
      isInternalBank: true
    },
    {
      id: "ben_9",
      userId: "usr_3",
      name: "سارة عبدالله الرواشدة",
      alias: "سارة",
      bankName: "بنك الاتحاد",
      iban: "JO18UBSI1000000000014829103312",
      isInternalBank: true
    },
    {
      id: "ben_10",
      userId: "usr_3",
      name: "خالد سمير الحوراني",
      alias: "خالد - العمل",
      bankName: "بنك الاتحاد",
      iban: "JO46UBSI0001000000009920417733",
      isInternalBank: true
    },
    // ---- مستفيدو خالد (usr_4) ----
    {
      id: "ben_11",
      userId: "usr_4",
      name: "محمد شريف العواملة",
      alias: "محمد",
      bankName: "بنك الاتحاد",
      iban: "JO94UBSI0001000000004001882910",
      isInternalBank: true
    },
    {
      id: "ben_12",
      userId: "usr_4",
      name: "سارة عبدالله الرواشدة",
      alias: "سارة - كليك",
      bankName: "بنك الاتحاد",
      iban: "JO18UBSI1000000000014829103312",
      isInternalBank: true
    },
    {
      id: "ben_13",
      userId: "usr_4",
      name: "عمر محمود الطراونة",
      alias: "عمر",
      bankName: "بنك الاتحاد",
      iban: "JO72UBSI0001000000003381920411",
      isInternalBank: true
    }
  ],
  transactions: [
    // ---- عمليات أحمد (usr_1) ----
    {
      id: "TXN-984120",
      userId: "usr_1",
      accountId: "acc_101",
      type: "credit",
      category: "راتب",
      title: "إيداع راتب شهري - شركة التقنية الأردنية",
      counterparty: "شركة التقنية الأردنية",
      counterpartyBank: "البنك العربي",
      counterpartyIban: "JO18ARAB1000000000099120441100",
      amount: 2450.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-12T09:15:00",
      status: "completed",
      reference: "REF-SAL-202612",
      note: "راتب شهر ديسمبر 2026"
    },
    {
      id: "TXN-984118",
      userId: "usr_1",
      accountId: "acc_101",
      type: "debit",
      category: "تحويل",
      title: "حوالة كليك إلى شركة النخبة العقارية",
      counterparty: "شركة النخبة العقارية",
      counterpartyBank: "بنك الإسكان للتجارة والتمويل",
      counterpartyIban: "JO55HBHO0001000000009021847100",
      amount: 550.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-10T14:22:00",
      status: "completed",
      reference: "CLIQ-881204",
      note: "إيجار شهر ديسمبر - عبدون"
    },
    {
      id: "TXN-984112",
      userId: "usr_1",
      accountId: "acc_101",
      type: "debit",
      category: "مشتريات",
      title: "كوزمو سنتر - الدوار السابع",
      counterparty: "Cozmo Jordan",
      counterpartyBank: "نقطة بيع POS",
      counterpartyIban: "-",
      amount: 124.50,
      fee: 0,
      currency: "JOD",
      date: "2026-12-08T19:40:00",
      status: "completed",
      reference: "POS-441902",
      note: "شراء ببطاقة فيزا بلاتينيوم"
    },
    {
      id: "TXN-984099",
      userId: "usr_1",
      accountId: "acc_101",
      type: "debit",
      category: "فواتير",
      title: "إي فواتيركم - شركة الكهرباء الأردنية",
      counterparty: "شركة الكهرباء الأردنية (JEPCO)",
      counterpartyBank: "نظام إي فواتيركم",
      counterpartyIban: "-",
      amount: 68.75,
      fee: 0,
      currency: "JOD",
      date: "2026-12-03T11:10:00",
      status: "completed",
      reference: "EFAW-771204",
      note: "سداد فاتورة الكهرباء الشهرية"
    },
    {
      id: "TXN-984080",
      userId: "usr_1",
      accountId: "acc_101",
      type: "credit",
      category: "تحويل",
      title: "حوالة كليك واردة من عمر الطراونة",
      counterparty: "عمر محمود الطراونة",
      counterpartyBank: "بنك الاتحاد",
      counterpartyIban: "JO72UBSI0001000000003381920411",
      amount: 320.00,
      fee: 0,
      currency: "JOD",
      date: "2026-11-28T13:05:00",
      status: "completed",
      reference: "CLIQ-559201",
      note: "تسوية مستحقات"
    },
    // ---- عمليات سارة (usr_2) ----
    {
      id: "TXN-983770",
      userId: "usr_2",
      accountId: "acc_201",
      type: "credit",
      category: "راتب",
      title: "إيداع راتب شهري - شركة الأردنية للاتصالات",
      counterparty: "شركة الأردنية للاتصالات",
      counterpartyBank: "البنك العربي",
      counterpartyIban: "JO18ARAB1000000000099120441100",
      amount: 1850.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-05T08:45:00",
      status: "completed",
      reference: "REF-SAL-202612",
      note: "راتب شهر ديسمبر 2026"
    },
    {
      id: "TXN-983765",
      userId: "usr_2",
      accountId: "acc_201",
      type: "debit",
      category: "مشتريات",
      title: "متجر قنديل - شارع الرينبو",
      counterparty: "Condeil Store",
      counterpartyBank: "نقطة بيع POS",
      counterpartyIban: "-",
      amount: 246.75,
      fee: 0,
      currency: "JOD",
      date: "2026-12-11T17:20:00",
      status: "completed",
      reference: "POS-771204",
      note: "شراء ببطاقة فيزا ذهبية"
    },
    // ---- عمليات عمر (usr_3) ----
    {
      id: "TXN-983650",
      userId: "usr_3",
      accountId: "acc_301",
      type: "credit",
      category: "راتب",
      title: "إيداع راتب شهري - مكتب الهندسة الأردني",
      counterparty: "مكتب الهندسة الأردني",
      counterpartyBank: "بنك القاهرة عمان",
      counterpartyIban: "-",
      amount: 3200.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-01T09:00:00",
      status: "completed",
      reference: "REF-SAL-202612",
      note: "راتب شهر ديسمبر 2026"
    },
    {
      id: "TXN-983644",
      userId: "usr_3",
      accountId: "acc_301",
      type: "debit",
      category: "تحويل",
      title: "حوالة صادرة إلى شركة النخبة العقارية",
      counterparty: "شركة النخبة العقارية",
      counterpartyBank: "بنك الإسكان للتجارة والتمويل",
      counterpartyIban: "JO55HBHO0001000000009021847100",
      amount: 400.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-09T13:15:00",
      status: "completed",
      reference: "CLIQ-440192",
      note: "دفعة إيجار"
    },
    // ---- عمليات خالد (usr_4) ----
    {
      id: "TXN-983540",
      userId: "usr_4",
      accountId: "acc_401",
      type: "credit",
      category: "تحويل",
      title: "حوالة كليك واردة من عمر الطراونة",
      counterparty: "عمر محمود الطراونة",
      counterpartyBank: "بنك الاتحاد",
      counterpartyIban: "JO72UBSI0001000000003381920411",
      amount: 750.00,
      fee: 0,
      currency: "JOD",
      date: "2026-12-07T10:30:00",
      status: "completed",
      reference: "CLIQ-330118",
      note: "تسوية مستحقات"
    },
    {
      id: "TXN-983535",
      userId: "usr_4",
      accountId: "acc_401",
      type: "debit",
      category: "فواتير",
      title: "إي فواتيركم - شركة الكهرباء الأردنية",
      counterparty: "شركة الكهرباء الأردنية (JEPCO)",
      counterpartyBank: "نظام إي فواتيركم",
      counterpartyIban: "-",
      amount: 82.40,
      fee: 0,
      currency: "JOD",
      date: "2026-12-02T12:05:00",
      status: "completed",
      reference: "EFAW-992310",
      note: "سداد فاتورة الكهرباء الشهرية"
    }
  ],
  notifications: [
    {
      id: "not_1",
      userId: "usr_1",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 2,450.00 د.أ إلى حسابك الجاري.",
      time: "منذ 3 أيام",
      unread: true
    },
    {
      id: "not_2",
      userId: "usr_1",
      title: "خدمة كليك (CliQ) مفعلة",
      body: "حسابك جاهز لاستقبال وإرسال الحوالات الفورية داخل الأردن.",
      time: "منذ 5 أيام",
      unread: true
    },
    {
      id: "not_3",
      userId: "usr_2",
      title: "أهلاً بك في بنك الاتحاد",
      body: "حسابك التوفيري جاهز لاستقبال الحوالات الفورية عبر كليك.",
      time: "منذ يومين",
      unread: true
    },
    {
      id: "not_4",
      userId: "usr_3",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 3,200.00 د.أ إلى حسابك الجاري.",
      time: "منذ أسبوع",
      unread: false
    },
    {
      id: "not_5",
      userId: "usr_4",
      title: "حوالة واردة من عمر الطراونة",
      body: "تمت إضافة مبلغ 750.00 د.أ إلى حساب التوفير.",
      time: "منذ 8 أيام",
      unread: false
    },
    // ---- إشعارات محمد: إيداع راتب + اقتطاع 2% للادخار (شهران) ----
    {
      id: "not_7",
      userId: "usr_1",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ 3 أيام",
      unread: true,
      action: "savings",
      savings: true,
      amount: 49.00,
      salary: 2450.00,
      month: "ديسمبر 2026"
    },
    {
      id: "not_8",
      userId: "usr_1",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 2,450.00 د.أ إلى حسابك الجاري.",
      time: "منذ شهر",
      unread: false
    },
    {
      id: "not_9",
      userId: "usr_1",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ شهر",
      unread: false,
      action: "savings",
      savings: true,
      amount: 49.00,
      salary: 2450.00,
      month: "نوفمبر 2026"
    },
    // ---- إشعارات سارة ----
    {
      id: "not_10",
      userId: "usr_2",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 1,850.00 د.أ إلى حسابك الجاري.",
      time: "منذ 4 أيام",
      unread: true
    },
    {
      id: "not_11",
      userId: "usr_2",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ 4 أيام",
      unread: true,
      action: "savings",
      savings: true,
      amount: 37.00,
      salary: 1850.00,
      month: "ديسمبر 2026"
    },
    {
      id: "not_12",
      userId: "usr_2",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 1,850.00 د.أ إلى حسابك الجاري.",
      time: "منذ شهر",
      unread: false
    },
    {
      id: "not_13",
      userId: "usr_2",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ شهر",
      unread: false,
      action: "savings",
      savings: true,
      amount: 37.00,
      salary: 1850.00,
      month: "نوفمبر 2026"
    },
    // ---- إشعارات عمر (not_4 إيداع الشهر الحالي موجود) ----
    {
      id: "not_14",
      userId: "usr_3",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ أسبوع",
      unread: true,
      action: "savings",
      savings: true,
      amount: 64.00,
      salary: 3200.00,
      month: "ديسمبر 2026"
    },
    {
      id: "not_15",
      userId: "usr_3",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 3,200.00 د.أ إلى حسابك الجاري.",
      time: "منذ شهر",
      unread: false
    },
    {
      id: "not_16",
      userId: "usr_3",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ شهر",
      unread: false,
      action: "savings",
      savings: true,
      amount: 64.00,
      salary: 3200.00,
      month: "نوفمبر 2026"
    },
    // ---- إشعارات خالد ----
    {
      id: "not_17",
      userId: "usr_4",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 2,100.00 د.أ إلى حسابك الجاري.",
      time: "منذ 5 أيام",
      unread: true
    },
    {
      id: "not_18",
      userId: "usr_4",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ 5 أيام",
      unread: true,
      action: "savings",
      savings: true,
      amount: 42.00,
      salary: 2100.00,
      month: "ديسمبر 2026"
    },
    {
      id: "not_19",
      userId: "usr_4",
      title: "تم إيداع الراتب بنجاح",
      body: "تمت إضافة مبلغ 2,100.00 د.أ إلى حسابك الجاري.",
      time: "منذ شهر",
      unread: false
    },
    {
      id: "not_20",
      userId: "usr_4",
      title: "اقتطاع ادخار السفر",
      body: "تم اقتطاع 2% من راتب الشهر الحالي لغايات ادخار بداعي السفر.",
      time: "منذ شهر",
      unread: false,
      action: "savings",
      savings: true,
      amount: 42.00,
      salary: 2100.00,
      month: "نوفمبر 2026"
    }
  ]
};

/**
 * مخزن البيانات المحلي (يحاكي قاعدة البيانات عبر localStorage)
 */
const BankStore = {
  init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      this.save(this.clone(INITIAL_BANK_DATA));
    }
  },

  clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  },

  getData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = this.clone(INITIAL_BANK_DATA);
      this.save(fresh);
      return fresh;
    }
    try {
      const parsed = JSON.parse(raw);
      this.migrate(parsed);
      this.save(parsed);
      return parsed;
    } catch {
      const fresh = this.clone(INITIAL_BANK_DATA);
      this.save(fresh);
      return fresh;
    }
  },

  /**
   * يزامن البيانات المحفوظة مسبقاً مع أحدث بذرة:
   * - يضيف أي يوزر أو حساب أو مستفيد جديد (مثل mohammad)
   * - يحذف السجلات القديمة غير الموجودة بالبذرة (مثل usr_5 المكرر)
   * - يحدّث هوية يوزرات البذرة (الاسم، البريد...) في البيانات القديمة
   * بدون مسح ما قام به المستخدم (أرصدته وعملياته ومستفيديه المضافون).
   */
  migrate(data) {
    const seed = this.clone(INITIAL_BANK_DATA);

    // سجلات قديمة أُزيلت من البذرة ويجب حذفها من البيانات المحفوظة
    const REMOVED_IDS = ["usr_5", "acc_501", "crd_5", "not_6", "ben_14", "ben_15", "ben_16", "ben_17", "ben_18", "ben_19", "ben_20", "ben_21", "TXN-983420", "TXN-983412"];

    // تحديث بيانات البنك (الاسم، SWIFT، إلخ) إلى أحدث إصدار
    if (seed.bankInfo) data.bankInfo = seed.bankInfo;

    const collections = ["users", "accounts", "cards", "beneficiaries", "transactions", "notifications"];
    collections.forEach((key) => {
      if (!Array.isArray(data[key])) data[key] = [];
      data[key] = data[key].filter((x) => !REMOVED_IDS.includes(x.id));
    });

    // 1) حذف اليوزرات الزائدة غير الموجودة في البذرة (يمنع تكرار mohammad)
    const seedUserIds = seed.users.map((u) => u.id);
    data.users = data.users.filter((u) => seedUserIds.includes(u.id));

    // 2) حذف أي سجل يعود ليوزر محذوف (حسابات/بطاقات/عمليات usr_5 القديمة)
    const aliveIds = data.users.map((u) => u.id);
    ["accounts", "cards", "beneficiaries", "transactions", "notifications"].forEach((key) => {
      data[key] = data[key].filter((x) => !x.userId || aliveIds.includes(x.userId));
    });

    // 3) إضافة السجلات الناقصة من البذرة
    collections.forEach((key) => {
      seed[key].forEach((item) => {
        if (!data[key].some((x) => x.id === item.id)) {
          data[key].push(item);
        }
      });
    });

    // 4) تحديث هوية يوزرات البذرة في البيانات القديمة (usr_1 صار mohammad مثلاً)
    seed.users.forEach((su) => {
      const stored = data.users.find((u) => u.id === su.id);
      if (stored) {
        ["username", "email", "password", "transferPin", "fullName", "phone", "nationalId", "tier", "avatarInitials", "joinedDate"].forEach((f) => {
          if (su[f] !== undefined) stored[f] = su[f];
        });
      }
    });

    // 5) مواءمة المستفيدين المزروعين (الاسم/الآيبان) مع البذرة
    seed.beneficiaries.forEach((sb) => {
      const stored = data.beneficiaries.find((b) => b.id === sb.id);
      if (stored) {
        stored.name = sb.name;
        stored.alias = sb.alias;
        stored.iban = sb.iban;
        stored.bankName = sb.bankName;
      }
    });

    return data;
  },

  save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  reset() {
    const fresh = this.clone(INITIAL_BANK_DATA);
    this.save(fresh);
    return fresh;
  },

  getSessionUserId() {
    return localStorage.getItem(SESSION_KEY);
  },

  setSessionUserId(userId) {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }
};
