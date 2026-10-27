// Rules & Regulations, word for word the same as the Flutter app (one text for the whole team).
// Lines that start with "•" are shown as a list.

export type Rule = { title: { ar: string; en: string }; body: { ar: string; en: string } };

export const RULES: Rule[] = [
  {
    title: {
      ar: "قبول الشروط",
      en: "Terms Acceptance"
    },
    body: {
      ar: "بتسجيلك في Bareeeeed أو استخدامك لأي من خدماتها، فإنك تقرّ بأنك قرأت هذه الشروط وتوافق عليها كاملة. إذا لم توافق عليها، يرجى عدم استخدام الخدمة.",
      en: "By registering on Bareeeeed or using any of its services, you confirm that you have read and agree to these terms in full. If you do not agree, please do not use the service."
    }
  },
  {
    title: {
      ar: "الحساب والعنوان الأمريكي",
      en: "Account & US Address"
    },
    body: {
      ar: "يحصل كل عميل عند التسجيل على صندوق بريد أمريكي واحد برقم فريد خاص به. استخدم هذا العنوان مع رقم الصندوق كاملاً عند التسوق من المتاجر الأمريكية، فالطرود التي لا تحمل رقم الصندوق الصحيح قد لا نتمكن من نسبتها إليك. أنت مسؤول عن سرية بيانات حسابك وعن كل ما يتم من خلاله، ولا يطّلع أي عميل على طرود غيره.",
      en: "Each customer receives one US PO box with a unique number at registration. Use this address, including the full PO box number, when shopping from US stores; packages without the correct PO box number may not be matched to you. You are responsible for keeping your account details confidential and for all activity under your account. No customer can see another customer's packages."
    }
  },
  {
    title: {
      ar: "استلام الطرود وتخزينها",
      en: "Receiving & Storing Packages"
    },
    body: {
      ar: "عند وصول طرد إلى المستودع نسجّل وزنه وحجمه ونلتقط له صورة تظهر لك في التطبيق، وتُعتمد هذه البيانات عند وقوع أي خلاف. التخزين مجاني لمدة 30 يوماً من تاريخ الوصول، وبعدها تُفرض رسوم تخزين يومية. يُعتبر الطرد مهجوراً بعد مرور 60 يوماً، وقد نتصرف به أو نتلفه دون أي تعويض.",
      en: "When a package reaches our warehouse we record its weight and size and take a photo that appears in the app; this record is used if any dispute arises. Storage is free for 30 days from arrival, after which a daily storage fee applies. A package is considered abandoned after 60 days and may be disposed of without compensation."
    }
  },
  {
    title: {
      ar: "طلب الشحن والأسعار",
      en: "Shipping Requests & Pricing"
    },
    body: {
      ar: "يمكنك شحن طرودك الواصلة فقط، وتختار مدينة التوصيل ثم تؤكد الطلب. السعر = وزن الشحنة × سعر الكيلو لمدينتك + رسوم التوصيل للمنزل، ويظهر لك قبل التأكيد. تُقرَّب الأوزان لأقرب 0.5 كغم. تحدّد الشركة الأسعار وقد تعدّلها، ولا يؤثر التعديل على طلب تم تأكيده. بعد تأكيد الطلب لا يمكن إضافة طرود إليه أو إزالتها منه. تُسدَّد الأجور بالطريقة التي تعتمدها الشركة.",
      en: "You can ship only packages that have already arrived: choose your delivery city, then confirm the request. Price = shipment weight × the rate per kg for your city + the home delivery fee, shown before you confirm. Weights are rounded up to the nearest 0.5 kg. Rates are set by the company and may change, without affecting an already confirmed request. After confirmation, packages cannot be added to or removed from the request. Fees are paid by the method the company provides."
    }
  },
  {
    title: {
      ar: "مراحل الشحنة والتتبع",
      en: "Shipment Stages & Tracking"
    },
    body: {
      ar: "تمر الشحنة بالمراحل التالية بالترتيب: قيد التجهيز، تم الشحن، وصلت العراق، خرجت للتوصيل، تم التسليم. تتقدم الحالة للأمام فقط، وتستطيع متابعتها من شاشة التتبع في أي وقت.",
      en: "A shipment moves through these stages in order: Packing, Shipped, Arrived in Iraq, Out for Delivery, Delivered. The status only moves forward, and you can follow it from the Track screen at any time."
    }
  },
  {
    title: {
      ar: "التوصيل والاستلام",
      en: "Delivery & Receipt"
    },
    body: {
      ar: "يُوصَل الطرد إلى العنوان الذي أدخلته عند الطلب، لذا تأكد من صحته ومن إمكانية الوصول إليك بالهاتف. يُسجَّل التسليم من قبل السائق في التطبيق، وتظهر لك حالة \"تم التسليم\". إذا تعذّر التسليم بسبب عنوان خاطئ أو عدم الرد، فقد تُفرض رسوم إعادة توصيل.",
      en: "The package is delivered to the address you entered in your request, so make sure it is correct and that you can be reached by phone. The driver records the delivery in the app and you will see the \"Delivered\" status. If delivery fails because of a wrong address or no response, a re-delivery fee may apply."
    }
  },
  {
    title: {
      ar: "البضائع المحظورة والمقيّدة",
      en: "Prohibited & Restricted Goods"
    },
    body: {
      ar: "يُمنع شحن ما يلي:\n• الأسلحة والذخيرة والمتفجرات والألعاب النارية.\n• المخدرات والمؤثرات العقلية والكحول.\n• السوائل والغازات القابلة للاشتعال والمواد الكيميائية الخطرة.\n• بطاريات الليثيوم غير المثبتة داخل الجهاز.\n• أجهزة التجسس والكاميرات المخفية.\n• البضائع المقلّدة والمواد المخالفة للآداب العامة.\n• النقود والذهب والمجوهرات والمستندات الرسمية.\n• المواد الغذائية سريعة التلف والحيوانات الحية.\n• أي مادة يمنع القانون العراقي أو الأمريكي نقلها.\n\nتخضع العطور والأدوية ومواد التجميل السائلة للمراجعة، وقد نرفضها أو نطلب تغليفها بإحكام. يحق للشركة فتح أي طرد للتحقق منه ورفض شحنه أو إتلافه أو إبلاغ الجهات المختصة، دون تعويض. ويتحمل العميل المسؤولية القانونية والمالية الكاملة عن مخالفة ذلك.",
      en: "The following may not be shipped:\n• Weapons, ammunition, explosives and fireworks.\n• Narcotics, psychotropic substances and alcohol.\n• Flammable liquids and gases and hazardous chemicals.\n• Loose lithium batteries (not installed in a device).\n• Surveillance devices and hidden cameras.\n• Counterfeit goods and indecent materials.\n• Cash, gold, jewelry and official documents.\n• Perishable food and live animals.\n• Anything prohibited by Iraqi or US law.\n\nPerfumes, medicines and liquid cosmetics are subject to review and may be refused or require sealed packaging. The company may open any package to inspect it, refuse to ship it, dispose of it or report it to the authorities, without compensation. The customer bears full legal and financial responsibility for any violation."
    }
  },
  {
    title: {
      ar: "الجمارك والرسوم",
      en: "Customs & Duties"
    },
    body: {
      ar: "أجور الشحن لا تشمل أي رسوم جمركية أو ضرائب في العراق. العميل مسؤول عن سدادها وعن توفير أي مستندات يطلبها التخليص الجمركي، وللجهات الجمركية حق احتجاز الشحنة أو مصادرتها دون أي مسؤولية على الشركة.",
      en: "Shipping fees do not include any customs duties or taxes in Iraq. The customer is responsible for paying them and for providing any documents required for customs clearance. Customs authorities may hold or confiscate a shipment, and the company is not liable for this."
    }
  },
  {
    title: {
      ar: "التلف والضياع والتعويض",
      en: "Damage, Loss & Compensation"
    },
    body: {
      ar: "تتحمل الشركة مسؤولية الطرد من لحظة تسجيل وصوله إلى المستودع حتى تسليمه. إذا تلف أو ضاع خلال هذه الفترة، يحق لك التعويض بالشروط التالية:\n• الإبلاغ عن التلف خلال 3 أيام من التسليم مع صور واضحة للطرد والمحتوى.\n• تُعتبر الشحنة مفقودة إذا لم تصل خلال 30 يوماً من حالة \"تم الشحن\".\n• يشمل التعويض استرجاع أجور الشحن مع القيمة المثبتة للمحتوى بفاتورة الشراء، بحد أقصى 100 دولاراً للشحنة.\n• تُراجَع الصور المسجّلة عند الوصول للمستودع كدليل على حالة الطرد.\n• تنظر الشركة بالطلب وتبلغك بقرارها، ويُدفع التعويض بالطريقة التي تحددها الشركة.\n\nلا يشمل التعويض: المواد القابلة للكسر غير المغلّفة بإحكام، التلف الموجود قبل وصول الطرد، البضائع المحظورة، الاحتجاز أو المصادرة الجمركية، الظروف القاهرة، والتلف الناتج عن سوء التغليف من المتجر. القيمة الأعلى من الحد المذكور تتطلب اتفاقاً مسبقاً مع الشركة.",
      en: "The company is responsible for a package from the moment its arrival is recorded at the warehouse until it is delivered. If it is damaged or lost during this period, you are entitled to compensation under these conditions:\n• Report damage within 3 days of delivery with clear photos of the package and its contents.\n• A shipment is considered lost if it does not arrive within 30 days of the \"Shipped\" status.\n• Compensation covers a refund of the shipping fees plus the content value proven by the purchase invoice, up to a maximum of USD 100 per shipment.\n• The photos recorded at warehouse arrival are used as evidence of the package condition.\n• The company reviews the claim and informs you of its decision; compensation is paid by the method the company decides.\n\nExcluded: breakables not packed securely, damage that existed before arrival, prohibited goods, customs holds or confiscation, force majeure, and damage caused by poor packaging from the store. Value above the stated limit requires prior agreement with the company."
    }
  },
  {
    title: {
      ar: "التأخير والظروف القاهرة",
      en: "Delays & Force Majeure"
    },
    body: {
      ar: "المواعيد المذكورة تقديرية. لا تتحمل الشركة مسؤولية التأخير الناتج عن شركات الطيران أو الجمارك أو الأحوال الجوية أو الظروف الأمنية أو أي ظرف خارج عن إرادتها.",
      en: "Stated timelines are estimates. The company is not liable for delays caused by airlines, customs, weather, security conditions or any circumstance beyond its control."
    }
  },
  {
    title: {
      ar: "الخصوصية وإيقاف الحساب",
      en: "Privacy & Account Suspension"
    },
    body: {
      ar: "نستخدم بياناتك (الاسم، الهاتف، العنوان) لتقديم الخدمة فقط، ولا نشاركها إلا مع من يلزم لإتمام الشحن أو إذا طلبتها جهة قانونية. يحق للشركة إيقاف أي حساب يخالف هذه الشروط أو يقدّم بيانات غير صحيحة.",
      en: "We use your data (name, phone, address) only to provide the service and share it only with those needed to complete the shipment or when required by a legal authority. The company may suspend any account that violates these terms or provides false information."
    }
  },
  {
    title: {
      ar: "تعديل الشروط",
      en: "Changes to the Terms"
    },
    body: {
      ar: "يحق للشركة تعديل هذه الشروط في أي وقت، ويُعدّ استمرارك باستخدام الخدمة بعد التعديل موافقة عليه.",
      en: "The company may update these terms at any time. Continuing to use the service after an update means you accept it."
    }
  }
];

/** Clause 7 is the prohibited goods list (linked from the guide and the sign-up page). */
export const PROHIBITED_RULE = 7;
