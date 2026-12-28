/**
 * The Terms and Privacy texts. They describe what the platform really does, so change them
 * together with the behaviour they describe. `updated` is the date shown on the page.
 */
export interface LegalText {
  title: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
}

export interface LegalDocument {
  updated: string;
  en: LegalText;
  ar: LegalText;
}

export const TERMS: LegalDocument = {
  updated: '2026-12-28',
  en: {
    title: 'Terms and Conditions',
    intro:
      'These terms apply when you create an account on Bechaalany Connect, add credits, or place an order.',
    sections: [
      {
        heading: 'Your account',
        body: [
          'Give us correct details when you sign up, and keep your password to yourself. You are responsible for orders placed from your account.',
          'Before your first order or top-up, we ask for photos of your identity document and a selfie. We review them by hand and can refuse an account if the photos are unclear or the details do not match.',
        ],
      },
      {
        heading: 'Credits',
        body: [
          'You pay for orders from the credits balance on your account, shown in US dollars.',
          'To add credits, choose one of the payment methods on the Add Credits page, send the payment, and upload your receipt. The credits reach your balance after our team has checked the receipt. If we reject a request, it stays in My Payments marked as rejected.',
        ],
      },
      {
        heading: 'Orders and delivery',
        body: [
          'We take the price of an order from your balance when you place it. Some orders are reviewed by our team first, and some are delivered by an outside supplier, so delivery time depends on the product.',
          'My Orders shows where each order stands: under review, being delivered, delivered, or rejected.',
          'Check the phone number, player ID, or link before you confirm. We deliver to exactly what you typed.',
        ],
      },
      {
        heading: 'Rejected orders and refunds',
        body: [
          'If we or the supplier reject an order, its full price goes back to your credits balance.',
          'A code or recharge that has been delivered cannot be taken back. If a code does not work or a recharge did not arrive, contact us with the order number and we will look into it.',
        ],
      },
      {
        heading: 'Prices and availability',
        body: [
          'Prices and stock can change at any time. The price you pay is the one shown when you confirm the order. Prices can differ between account types.',
        ],
      },
      {
        heading: 'Use of the site',
        body: [
          'Do not use someone else’s identity or payment, and do not try to interfere with the site. We can suspend an account while we look into suspected fraud.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: ['We can update these terms. The date at the top of this page shows the latest version.'],
      },
    ],
  },
  ar: {
    title: 'الشروط والأحكام',
    intro: 'تنطبق هذه الشروط عند إنشاء حساب على بشعلاني كونكت أو إضافة رصيد أو تقديم طلب.',
    sections: [
      {
        heading: 'حسابك',
        body: [
          'أدخل بيانات صحيحة عند التسجيل، واحتفظ بكلمة المرور لنفسك. أنت مسؤول عن الطلبات التي تُقدَّم من حسابك.',
          'قبل أول طلب أو أول إضافة رصيد، نطلب صوراً لوثيقة هويتك وصورة شخصية. يراجعها فريقنا يدوياً، ويمكننا رفض الحساب إذا كانت الصور غير واضحة أو كانت البيانات غير متطابقة.',
        ],
      },
      {
        heading: 'الرصيد',
        body: [
          'تدفع ثمن الطلبات من رصيد حسابك، وهو معروض بالدولار الأميركي.',
          'لإضافة رصيد، اختر إحدى طرق الدفع في صفحة إضافة رصيد، ثم أرسل الدفعة وحمّل الإيصال. يصل الرصيد إلى حسابك بعد أن يتحقق فريقنا من الإيصال. إذا رفضنا الطلب، يبقى ظاهراً في صفحة مدفوعاتي بحالة مرفوض.',
        ],
      },
      {
        heading: 'الطلبات والتسليم',
        body: [
          'نخصم ثمن الطلب من رصيدك عند تقديمه. يراجع فريقنا بعض الطلبات أولاً، ويسلّم مورّد خارجي بعضها الآخر، لذلك تختلف مدة التسليم بحسب المنتج.',
          'تعرض صفحة طلباتي حالة كل طلب: قيد المراجعة، أو قيد التسليم، أو تم التسليم، أو مرفوض.',
          'تحقق من رقم الهاتف أو معرّف اللاعب أو الرابط قبل التأكيد، فنحن نسلّم الطلب إلى ما كتبته تماماً.',
        ],
      },
      {
        heading: 'الطلبات المرفوضة واسترداد الرصيد',
        body: [
          'إذا رفضنا الطلب أو رفضه المورّد، يعود ثمنه كاملاً إلى رصيدك.',
          'لا يمكن استرجاع رمز أو شحن تم تسليمه. إذا لم يعمل الرمز أو لم يصل الشحن، تواصل معنا مع رقم الطلب وسنتحقق من الأمر.',
        ],
      },
      {
        heading: 'الأسعار والتوفّر',
        body: [
          'قد تتغير الأسعار والكميات في أي وقت. السعر الذي تدفعه هو السعر الظاهر عند تأكيد الطلب، وقد تختلف الأسعار بحسب نوع الحساب.',
        ],
      },
      {
        heading: 'استخدام الموقع',
        body: [
          'لا تستخدم هوية شخص آخر أو وسيلة دفعه، ولا تحاول تعطيل الموقع. يمكننا إيقاف الحساب أثناء التحقق من احتيال مشتبه به.',
        ],
      },
      {
        heading: 'تعديل هذه الشروط',
        body: ['يمكننا تحديث هذه الشروط. يُظهر التاريخ في أعلى الصفحة أحدث نسخة.'],
      },
    ],
  },
};

export const PRIVACY: LegalDocument = {
  updated: '2026-12-28',
  en: {
    title: 'Privacy Policy',
    intro: 'This page explains what information Bechaalany Connect collects, why we need it, and who receives it.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Account details: your username, email, phone number, and country. If you sign in with Google, Google gives us your name and email address.',
          'Identity check: photos of the front and back of your identity document, and a selfie.',
          'Orders and payments: what you bought, the phone number, player ID, or link you entered, and the receipts you upload when you add credits.',
          'Messages you send us through the contact form.',
        ],
      },
      {
        heading: 'Why we use it',
        body: [
          'We use this information to run your account, confirm who you are, deliver your orders, check your payments, answer your messages, and protect accounts from fraud.',
          'We email you about your account and orders, for example to confirm your address or tell you that an order was delivered.',
        ],
      },
      {
        heading: 'Who receives it',
        body: [
          'When an outside supplier delivers a product, we send them what the delivery needs, such as the phone number or player ID you entered. We do not send them your identity photos.',
          'Our staff see your identity photos and receipts only to review them.',
          'We do not sell your information.',
        ],
      },
      {
        heading: 'Cookies and browser storage',
        body: [
          'We use cookies to keep you signed in and, if you ask us to, to remember a device for two-factor sign-in. Your browser also stores your light or dark theme choice and some temporary page data. This site has no advertising or analytics cookies.',
        ],
      },
      {
        heading: 'How we protect it',
        body: [
          'Passwords are stored in a form we cannot read. Identity photos and receipts are kept in private storage that has no public link. You can also turn on two-factor sign-in in Account Settings.',
        ],
      },
      {
        heading: 'Your choices',
        body: [
          'You can change your username, phone number, and country in Account Settings. To ask for a copy of your information, or to ask us to correct or delete it, contact us. We may need to keep records of orders and payments for accounting.',
        ],
      },
      {
        heading: 'Changes to this policy',
        body: ['We can update this policy. The date at the top of this page shows the latest version.'],
      },
    ],
  },
  ar: {
    title: 'سياسة الخصوصية',
    intro: 'توضح هذه الصفحة المعلومات التي يجمعها بشعلاني كونكت، وسبب حاجتنا إليها، ومن يتلقاها.',
    sections: [
      {
        heading: 'ما نجمعه',
        body: [
          'بيانات الحساب: اسم المستخدم والبريد الإلكتروني ورقم الهاتف والبلد. إذا سجّلت الدخول عبر Google، تزوّدنا Google باسمك وبريدك الإلكتروني.',
          'التحقق من الهوية: صور للوجهين الأمامي والخلفي من وثيقة هويتك، وصورة شخصية.',
          'الطلبات والمدفوعات: ما اشتريته، ورقم الهاتف أو معرّف اللاعب أو الرابط الذي أدخلته، والإيصالات التي تحمّلها عند إضافة رصيد.',
          'الرسائل التي ترسلها إلينا عبر نموذج التواصل.',
        ],
      },
      {
        heading: 'لماذا نستخدمها',
        body: [
          'نستخدم هذه المعلومات لإدارة حسابك، والتأكد من هويتك، وتسليم طلباتك، والتحقق من مدفوعاتك، والرد على رسائلك، وحماية الحسابات من الاحتيال.',
          'نراسلك عبر البريد الإلكتروني بشأن حسابك وطلباتك، مثلاً لتأكيد عنوانك أو لإبلاغك بتسليم طلب.',
        ],
      },
      {
        heading: 'من يتلقاها',
        body: [
          'عندما يسلّم مورّد خارجي أحد المنتجات، نرسل إليه ما يتطلبه التسليم، مثل رقم الهاتف أو معرّف اللاعب الذي أدخلته. لا نرسل إليه صور هويتك.',
          'يطّلع موظفونا على صور هويتك وإيصالاتك لمراجعتها فقط.',
          'لا نبيع معلوماتك.',
        ],
      },
      {
        heading: 'ملفات تعريف الارتباط وتخزين المتصفح',
        body: [
          'نستخدم ملفات تعريف الارتباط لإبقائك مسجّل الدخول، ولتذكّر جهازك عند التحقق بخطوتين إذا طلبت ذلك. يحفظ متصفحك أيضاً اختيارك للوضع الفاتح أو الداكن وبعض بيانات الصفحات المؤقتة. لا يستخدم هذا الموقع ملفات تعريف ارتباط للإعلانات أو التحليلات.',
        ],
      },
      {
        heading: 'كيف نحميها',
        body: [
          'نحفظ كلمات المرور بصيغة لا يمكننا قراءتها. ونحفظ صور الهوية والإيصالات في مساحة تخزين خاصة لا رابط عاماً لها. يمكنك أيضاً تفعيل التحقق بخطوتين من إعدادات الحساب.',
        ],
      },
      {
        heading: 'خياراتك',
        body: [
          'يمكنك تغيير اسم المستخدم ورقم الهاتف والبلد من إعدادات الحساب. لطلب نسخة من معلوماتك أو تصحيحها أو حذفها، تواصل معنا. قد نحتاج إلى الاحتفاظ بسجلات الطلبات والمدفوعات لأغراض المحاسبة.',
        ],
      },
      {
        heading: 'تعديل هذه السياسة',
        body: ['يمكننا تحديث هذه السياسة. يُظهر التاريخ في أعلى الصفحة أحدث نسخة.'],
      },
    ],
  },
};
