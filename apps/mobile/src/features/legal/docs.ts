/**
 * ⚖️ FemmeCare hukuki metinleri (KVKK aydınlatma, sağlık verisi açık rızası, gizlilik politikası, kullanım koşulları).
 *
 * Metinler uygulamanın GERÇEK veri akışına göre yazıldı (Supabase altyapısı, Expo/Apple/Google bildirimleri,
 * RevenueCat abonelik, Luna için yapay zekâ sağlayıcısı, kullanıcının talebiyle uzman ve partner paylaşımı).
 * Veri akışı değişirse (ör. reklam SDK'sı, analitik eklenirse) bu dosya ve CONSENT_VERSION birlikte güncellenir.
 *
 * Yayın öncesi: CONTROLLER alanları doldurulur, metin Türkiye'de KVKK alanında yetkili bir avukata son kez okutulur
 * ve VERBİS kaydı (gerekliyse) yapılır.
 */
export const LEGAL_VERSION = '2026-12-v4';
export const LEGAL_UPDATED = { tr: '12 Aralık 2026', en: '12 December 2026' };

/** Veri sorumlusu gerçek kişidir (şahıs geliştirici hesabı). Şirket kurulursa burası ve metinler güncellenir. */
export const CONTROLLER = {
  name: 'Burak Soylu',
  email: 'buraksoyluu@gmail.com',
};

export type LegalDocId = 'kvkk' | 'health' | 'privacy' | 'terms' | 'luna' | 'delete';
type Section = { h?: string; p: string[] };
export type LegalDoc = { title: string; sections: Section[] };

const C = CONTROLLER;

const tr: Record<LegalDocId, LegalDoc> = {
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    sections: [
      {
        p: [
          `6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, FemmeCare & Pair uygulaması ("Uygulama") kapsamında kişisel verileriniz veri sorumlusu sıfatıyla ${C.name} ("Veri Sorumlusu") tarafından aşağıda açıklanan şekilde işlenir.`,
        ],
      },
      {
        h: '1. İşlenen kişisel veriler',
        p: [
          '• Kimlik ve iletişim: ad veya takma ad, e-posta adresi (hesap açarsanız), doğum yılı (girerseniz).',
          '• Özel nitelikli sağlık verileri: regl tarihleri ve akışı, belirtiler, ruh hali, cinsel sağlık kayıtları, bazal ısı, kilo, gebelik bilgileri (son adet/tahmini doğum tarihi, hafta, hareket ve kasılma kayıtları, randevular), perimenopoz kayıtları (sıcak basması, uyku), notlarınız, Luna ile yazışmalarınız ve uzmana sorduğunuz sorular ile yüklediğiniz tahlil/ultrason belgeleri.',
          '• Topluluk içerikleri: takma adınızla paylaştığınız gönderi ve yorumlar.',
          '• Müşteri işlem: abonelik durumu ve satın alma kayıtları (ödeme kartı bilgileriniz bize ulaşmaz; Apple/Google tarafından işlenir).',
          '• İşlem güvenliği: anonim kullanıcı kimliği, bildirim (push) belirteci, cihaz platformu, uygulama sürümü, hata kayıtları, IP adresi ve oturum kayıtları.',
        ],
      },
      {
        h: '2. İşleme amaçları',
        p: [
          'Regl, doğurganlık, gebelik ve perimenopoz takibinin sunulması; tahminlerin ve kişisel içgörülerin hazırlanması; hatırlatma ve bildirimlerin gönderilmesi; talep etmeniz halinde Luna (yapay zekâ asistanı) yanıtlarının ve uzman yanıtlarının sağlanması; partnerinizle seçtiğiniz özetin paylaşılması; topluluk hizmetinin güvenli işletilmesi ve moderasyonu; abonelik işlemlerinin yürütülmesi; bilgi güvenliğinin sağlanması, hataların giderilmesi; hukuki yükümlülüklerin yerine getirilmesi.',
          'Sağlık verileriniz satılmaz, reklam hedeflemesinde ya da profillemede kullanılmaz.',
        ],
      },
      {
        h: '3. Hukuki sebepler',
        p: [
          '• Kimlik, iletişim, müşteri işlem ve işlem güvenliği verileri: sözleşmenin kurulması ve ifası (KVKK m.5/2-c), hukuki yükümlülük (m.5/2-ç) ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaat (m.5/2-f; güvenlik ve hata giderme).',
          '• Sağlık ve cinsel hayata ilişkin veriler: açık rızanız (KVKK m.6/2). Bu veriler olmadan takip hizmeti sunulamayacağından, rızanızı geri almanız halinde hizmetin bu bölümü kullanılamaz.',
        ],
      },
      {
        h: '4. Aktarım ve alıcılar',
        p: [
          '• Barındırma ve veritabanı: Supabase Inc. (sunucular yurt dışında olabilir).',
          '• Bildirimler: Expo (650 Industries Inc.), Apple Push Notification Service ve Google Firebase Cloud Messaging. Bildirim metni, ayarlarınıza göre kilit ekranında gizlenir.',
          '• Abonelik: RevenueCat Inc., Apple ve Google mağazaları.',
          '• Kullanım analitiği: Google LLC (Firebase Analytics). Yalnızca hangi ekranların açıldığı ve hangi özelliklerin kullanıldığı (ör. "kayıt kaydedildi", "paywall açıldı") kimliğinize bağlanmadan ölçülür; sağlık verisi, kayıt içerikleri ve reklam kimliği gönderilmez. Profil > Yasal bölümünden kapatabilirsiniz.',
          '• Hata ve çökme raporları: Google LLC (Firebase Crashlytics). Uygulama çöktüğünde veya hata oluştuğunda yalnızca teknik bilgiler (hata kaydı, ekran adı, cihaz modeli, işletim sistemi ve uygulama sürümü) gönderilir; sağlık verisi, kayıt içerikleri ve kimliğiniz gönderilmez. Kullanım analitiğiyle aynı anahtardan kapatabilirsiniz.',
          '• Reklam (yalnızca ücretsiz sürüm): Google LLC (AdMob). Yalnızca kişiselleştirilmemiş reklam istenir; sağlık verisi, kullanıcı kimliği veya kayıtlarınız Google\'a gönderilmez. Google reklamı sunmak, sahtekârlığı önlemek ve ölçmek için cihaz ve IP bilgisini kendi politikası kapsamında işler.',
          '• Luna: yalnızca Luna\'yı kullanmayı kabul ederseniz, yazdığınız mesaj ve döngü özetiniz (mod, ortalama döngü süresi gibi) yanıt üretmek için yapay zekâ sağlayıcısına (Anthropic PBC veya OpenAI LLC) iletilir. Sağlayıcılar bu verileri kendi modellerini eğitmek için kullanmaz.',
          '• Uzmana sor: sorunuz ve eklediğiniz belgeler yalnızca sizin talebinizle, yanıt veren hekim/ebe ile paylaşılır.',
          '• Partner: yalnızca siz eşleştirme yaptığınızda, partnerinize döngü evresi, regle kalan gün veya gebelik haftası gibi özet bilgiler gösterilir; ayrıntılı kayıtlarınız gösterilmez.',
          '• Topluluk: gönderileriniz takma adınızla diğer kullanıcılara görünür.',
          '• Yetkili kurum ve kuruluşlar: kanunen zorunlu hallerde.',
          'Yurt dışına aktarım, KVKK m.9 uyarınca Kurul\'un ilan ettiği standart sözleşmeler imzalanarak ve Kurul\'a bildirilerek yapılır.',
        ],
      },
      {
        h: '5. Toplama yöntemi',
        p: ['Verileriniz Uygulama üzerinden sizin girdiğiniz bilgilerle, cihazınızdan otomatik olarak (bildirim belirteci, hata kayıtları) ve mağaza abonelik bildirimleriyle elektronik ortamda toplanır.'],
      },
      {
        h: '6. Saklama süresi',
        p: [
          'Verileriniz hesabınız/anonim profiliniz devam ettiği sürece saklanır. "Hesabımı ve verilerimi sil" ile tüm kayıtlarınız ve yüklediğiniz belgeler derhal silinir; sistem yedeklerinden en geç 30 gün içinde kalkar. Kanunen saklanması zorunlu kayıtlar (ör. abonelik işlemleri) ilgili süre boyunca saklanır.',
        ],
      },
      {
        h: '7. Haklarınız (KVKK m.11)',
        p: [
          'Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik/yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan kişilere bildirilmesini isteme, otomatik sistemlerle analiz sonucu aleyhinize bir sonuca itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz.',
          `Taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ uyarınca kimliğinizi doğrulayan bilgilerle birlikte ${C.email} adresine iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz sonuçlandırılır. Uygulama içinden "Profil > Verilerim" bölümünden verilerinizi indirebilir ve silebilirsiniz.`,
          'Başvurunuzun reddedilmesi veya yanıtı yetersiz bulmanız halinde Kişisel Verileri Koruma Kurulu\'na şikâyette bulunabilirsiniz.',
        ],
      },
    ],
  },
  health: {
    title: 'Sağlık verisi açık rıza metni',
    sections: [
      {
        p: [
          `KVKK Aydınlatma Metni'ni okudum. FemmeCare & Pair uygulamasına girdiğim regl, belirti, ruh hali, cinsel sağlık, gebelik, perimenopoz ve ölçüm kayıtlarımın, notlarımın ve uzmana yüklediğim belgelerin; takip, tahmin, hatırlatma ve kişisel içgörü hizmetlerinin bana sunulması amacıyla ${C.name} tarafından işlenmesine ve bu amaçla altyapı hizmet sağlayıcısına (Supabase Inc.) yurt dışında bulunabilecek sunucularda saklanmak üzere aktarılmasına açık rıza veriyorum.`,
        ],
      },
      {
        h: 'Bilmeniz gerekenler',
        p: [
          '• Bu rıza, takip hizmetinin çalışması için gereklidir; vermezseniz Uygulama\'yı kullanamazsınız.',
          '• Luna (yapay zekâ) ve uzmana soru gönderme ayrı onayınızla, yalnızca kullandığınızda çalışır.',
          '• Sağlık verileriniz satılmaz ve reklam hedeflemesinde kullanılmaz.',
          '• Rızanızı istediğiniz an "Profil > Hesabımı ve verilerimi sil" ile ya da veri sorumlusuna başvurarak geri alabilirsiniz; geri alma geçmişe etkili değildir.',
        ],
      },
    ],
  },
  luna: {
    title: 'Luna (yapay zekâ) bilgilendirmesi',
    sections: [
      {
        p: [
          'Luna bir yapay zekâ asistanıdır; genel bilgi verir, tanı koymaz ve tedavi önermez. Acil bir durumda 112\'yi arayın.',
          'Luna\'yı kullandığınızda yazdığınız mesaj ve yanıtı kişiselleştirmek için döngü özetiniz (takip modu, ortalama döngü/regl süresi, düzen bilgisi, son regl başlangıcından hesaplanan bugünkü döngü günü/gebelik haftası) yanıt üretilmesi amacıyla yapay zekâ sağlayıcısına (Anthropic PBC veya OpenAI LLC, ABD) iletilir. Sağlayıcılar bu verileri model eğitiminde kullanmaz; yazışmalarınız sizin hesabınızda saklanır ve istediğiniz an silebilirsiniz.',
          'Mesajlarınıza ad, telefon, adres gibi kimliğinizi belirleyen bilgiler yazmamanızı öneririz.',
          'Devam ederek bu aktarıma açık rıza vermiş olursunuz. Rızanızı vermezseniz Uygulama\'nın diğer tüm özelliklerini kullanmaya devam edebilirsiniz.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Gizlilik politikası',
    sections: [
      {
        p: [
          'FemmeCare & Pair, kadın sağlığı verilerinin ne kadar özel olduğunu bilerek tasarlandı. Bu politika hangi verileri neden topladığımızı ve nasıl koruduğumuzu sade bir dille anlatır. Ayrıntılı yasal bilgi için KVKK Aydınlatma Metni\'ne bakın.',
        ],
      },
      {
        h: 'Kısaca',
        p: [
          '• Sağlık verilerini satmayız, reklam ağlarına göndermeyiz, reklam hedeflemesinde kullanmayız.',
          '• Hesap açmadan kullanabilirsiniz; bu durumda verileriniz cihazınıza bağlı anonim bir profilde tutulur.',
          '• Verileriniz şifreli bağlantıyla (TLS) iletilir, sağlayıcı tarafında şifreli olarak saklanır ve satır düzeyi erişim kurallarıyla yalnızca size açıktır.',
          '• İstediğiniz an verilerinizi indirebilir ve tamamen silebilirsiniz.',
        ],
      },
      {
        h: 'Kimlerle paylaşılır',
        p: [
          'Yalnızca hizmeti sunmak için çalıştığımız sağlayıcılarla (barındırma: Supabase; bildirim: Expo, Apple, Google; abonelik: RevenueCat, Apple, Google; Luna için yapay zekâ sağlayıcısı; ücretsiz sürümde reklam: Google AdMob, sağlık verisi olmadan) ve sizin seçtiğiniz kişilerle (partneriniz, sorunuzu yanıtlayan uzman). Topluluk gönderileriniz takma adınızla görünür.',
        ],
      },
      {
        h: 'Reklamlar',
        p: [
          'Ücretsiz sürümde Google AdMob üzerinden yalnızca kişiselleştirilmemiş, bağlamsal reklamlar gösterilir. Sağlık verileriniz ve kayıtlarınız reklam ağına gönderilmez, sizi hedeflemek için kullanılmaz. Google reklamı sunmak için cihaz ve IP bilgisini kendi gizlilik politikası kapsamında işler. AB/İngiltere\'de gerekli onay ayrıca sorulur; Profil > Reklam gizlilik ayarları\'ndan değiştirebilirsiniz. PRO ile reklam görmezsiniz.',
        ],
      },
      {
        h: 'Yaş sınırı',
        p: ['Uygulama 18 yaş ve üzeri içindir.'],
      },
      {
        h: 'İletişim',
        p: [`${C.name} · ${C.email}`],
      },
    ],
  },
  delete: {
    title: 'Hesap ve veri silme',
    sections: [
      {
        h: 'Uygulama içinden silme',
        p: [
          'FemmeCare & Pair hesabını ve hesabına bağlı tüm verileri uygulamanın içinden, kimseye başvurmadan silebilirsin: Profil → Verilerim → "Hesabımı ve verilerimi sil".',
          'Silme işlemi onayından hemen sonra başlar ve geri alınamaz.',
        ],
      },
      {
        h: 'Uygulamaya erişemiyorsan',
        p: [
          `${C.email} adresine, hesabında kayıtlı e-posta adresinden "Hesabımı sil" konulu bir e-posta gönder. Kimliğini doğruladıktan sonra talebini en geç 30 gün içinde yerine getiririz.`,
        ],
      },
      {
        h: 'Neler silinir',
        p: [
          'Hesap bilgilerin (e-posta, profil), döngü, belirti, gebelik ve perimenopoz kayıtların, Luna sohbetlerin, uzman soruların ve yüklediğin belgeler, bildirim ayarların ve partner bağlantın kalıcı olarak silinir.',
          'Kulüp gönderilerin ve yanıtların silinir. Başkalarının yanıt verdiği gönderilerin metni silinir ve adın kaldırılır; yerinde yalnızca "Bu gönderi silindi" ifadesi kalır.',
        ],
      },
      {
        h: 'Neler silinmez',
        p: [
          'App Store ya da Google Play üzerinden yaptığın abonelik ve ödeme kayıtları ilgili mağazada tutulur; hesabını silmek aboneliğini iptal etmez. Aboneliğini mağaza hesabından iptal etmelisin.',
          'Yasal olarak saklamak zorunda olduğumuz kayıtlar, yalnızca yasanın öngördüğü süre boyunca saklanır.',
        ],
      },
      {
        h: 'Hesabı silmeden yalnızca verileri silmek',
        p: ['Belirli kayıtlarını uygulama içinden tek tek silebilir ya da Verilerim ekranından verilerinin bir kopyasını indirebilirsin. Hesabını açık tutup tüm sağlık kayıtlarının silinmesini istersen yukarıdaki e-posta adresine yazman yeterli.'],
      },
    ],
  },
  terms: {
    title: 'Kullanım koşulları',
    sections: [
      {
        h: '1. Hizmet',
        p: [
          'FemmeCare & Pair; regl, doğurganlık, gebelik ve perimenopoz dönemlerinde kişisel kayıt, tahmin ve bilgilendirme sunan bir uygulamadır. Uygulama 18 yaş ve üzeri kullanıcılar içindir.',
        ],
      },
      {
        h: '2. Tıbbi uyarı',
        p: [
          'Uygulama tıbbi cihaz değildir; tanı koymaz, tedavi önermez ve hekim muayenesinin yerine geçmez. Tahminler ortalamalara ve girdiğiniz kayıtlara dayanır ve hatalı olabilir. Doğurganlık ve "gebe kalma ihtimali" bilgileri doğum kontrol yöntemi olarak kullanılamaz. Luna ve topluluk içerikleri genel bilgi niteliğindedir. Acil durumlarda 112\'yi arayın.',
        ],
      },
      {
        h: '3. Hesap',
        p: ['Hesabınızın güvenliğinden siz sorumlusunuz. Anonim kullanımda cihazınızı kaybederseniz verilerinize ulaşılamayabilir; hesap oluşturmanızı öneririz.'],
      },
      {
        h: '4. Topluluk kuralları',
        p: [
          'Saygılı olun; kişisel bilgi (ad, telefon, adres), tıbbi ürün satışı, reklam, nefret söylemi ve zararlı içerik paylaşmayın. Kurallara aykırı içerikler kaldırılabilir ve hesaplar kısıtlanabilir. Paylaştığınız içerikten siz sorumlusunuz.',
        ],
      },
      {
        h: '5. Uzmana sor',
        p: ['Uzman yanıtları sunduğunuz bilgiye dayalı genel değerlendirmedir; muayene yerine geçmez. Acil durumlarda yanıt beklemeyin.'],
      },
      {
        h: '6. Abonelik (PRO)',
        p: [
          'PRO aboneliği Apple App Store veya Google Play üzerinden satın alınır ve dönem bitiminden en az 24 saat önce iptal edilmezse otomatik yenilenir. Ödeme mağaza hesabınızdan alınır; yönetim, iptal ve iade talepleri mağaza kurallarına tabidir. Ücretsiz deneme sunulursa, deneme bitmeden iptal edilmezse ücretlendirme başlar.',
        ],
      },
      {
        h: '7. Sorumluluk',
        p: [
          'Uygulama "olduğu gibi" sunulur. Kanunun izin verdiği ölçüde, tahminlere veya genel bilgilere dayanarak alınan kararlardan doğan dolaylı zararlardan sorumluluk kabul edilmez. Tüketici olarak kanundan doğan haklarınız saklıdır.',
        ],
      },
      {
        h: '8. Değişiklikler ve uygulanacak hukuk',
        p: [
          'Koşullar güncellenebilir; önemli değişiklikler uygulama içinde duyurulur. Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır; tüketici uyuşmazlıklarında Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.',
          `İletişim: ${C.email}`,
        ],
      },
    ],
  },
};

const en: Record<LegalDocId, LegalDoc> = {
  kvkk: {
    title: 'Privacy notice (KVKK)',
    sections: [
      {
        p: [
          `Under Turkish Personal Data Protection Law No. 6698 ("KVKK"), your personal data in the FemmeCare & Pair app is processed by ${C.name} as data controller, as described below.`,
        ],
      },
      {
        h: '1. Data we process',
        p: [
          '• Identity and contact: name or nickname, email (if you create an account), birth year (if provided).',
          '• Special category health data: period dates and flow, symptoms, mood, sexual health logs, basal temperature, weight, pregnancy data (LMP/due date, week, kicks, contractions, appointments), perimenopause logs (hot flashes, sleep), your notes, Luna conversations, questions to experts and documents you upload.',
          '• Community content you post under your nickname.',
          '• Purchases: subscription status (card details are handled by Apple/Google and never reach us).',
          '• Security: anonymous user ID, push token, device platform, app version, error logs, IP address and session logs.',
        ],
      },
      {
        h: '2. Purposes',
        p: [
          'Providing cycle, fertility, pregnancy and perimenopause tracking; predictions and insights; reminders; Luna (AI assistant) and expert answers when you request them; sharing the summary you choose with your partner; operating and moderating the community; subscriptions; security and bug fixing; legal obligations.',
          'Your health data is never sold, used for ad targeting or profiling.',
        ],
      },
      {
        h: '3. Legal bases',
        p: [
          '• Identity, contact, purchase and security data: performance of contract (Art. 5/2-c), legal obligation (5/2-ç), legitimate interest (5/2-f; security, bug fixing).',
          '• Health and sexual life data: your explicit consent (Art. 6/2). Tracking cannot be provided without it.',
        ],
      },
      {
        h: '4. Recipients and transfers',
        p: [
          '• Hosting/database: Supabase Inc. (servers may be outside Turkey).',
          '• Notifications: Expo (650 Industries Inc.), Apple Push Notification Service, Google Firebase Cloud Messaging.',
          '• Subscriptions: RevenueCat Inc., Apple, Google.',
          '• Usage analytics: Google LLC (Firebase Analytics). Only which screens are opened and which features are used (e.g. "log saved", "paywall opened") are measured, not linked to your identity; no health data, log contents or advertising ID are sent. You can turn it off in Profile > Legal.',
          '• Crash and error reports: Google LLC (Firebase Crashlytics). When the app crashes or hits an error, only technical details (error log, screen name, device model, OS and app version) are sent; no health data, log contents or identity. You can turn it off with the same switch as usage analytics.',
          '• Ads (free version only): Google LLC (AdMob). Only non-personalised ads are requested; no health data, user ID or logs are sent to Google. Google processes device and IP data to serve ads, prevent fraud and measure, under its own policy.',
          '• Luna: only if you agree to use Luna, your message and a cycle summary are sent to an AI provider (Anthropic PBC or OpenAI LLC) to generate a reply. Providers do not use this data to train their models.',
          '• Ask an expert: your question and documents are shared only with the answering doctor/midwife, at your request.',
          '• Partner: only if you link, your partner sees a summary (cycle phase, days to period or pregnancy week), not your detailed logs.',
          '• Community: posts are visible to other users under your nickname.',
          '• Authorities where required by law.',
          'International transfers rely on the standard contractual clauses published by the Turkish DPA (KVKK Art. 9).',
        ],
      },
      {
        h: '5. Retention',
        p: ['We keep your data while your account/anonymous profile exists. "Delete my account and data" removes all records and uploaded documents immediately; backups are cleared within 30 days. Records we must keep by law (e.g. purchases) are kept for the legal period.'],
      },
      {
        h: '6. Your rights (Art. 11)',
        p: [
          'You may request information about processing, access, correction, deletion, notification of third parties, object to automated decisions and claim damages.',
          `Contact: ${C.email}. Requests are answered free of charge within 30 days. You can export and delete your data in "Profile > My data". You may also complain to the Turkish Personal Data Protection Authority.`,
        ],
      },
    ],
  },
  health: {
    title: 'Explicit consent for health data',
    sections: [
      {
        p: [
          `I have read the privacy notice. I give explicit consent for ${C.name} to process my period, symptom, mood, sexual health, pregnancy, perimenopause and measurement logs, notes and documents I upload, to provide tracking, predictions, reminders and personal insights, and to store them with its hosting provider (Supabase Inc.) on servers that may be located abroad.`,
        ],
      },
      {
        h: 'Good to know',
        p: [
          '• This consent is required for tracking to work.',
          '• Luna (AI) and Ask an expert run only with your separate agreement, when you use them.',
          '• Your health data is never sold or used for ad targeting.',
          '• You can withdraw consent at any time by deleting your account in Profile or contacting us; withdrawal is not retroactive.',
        ],
      },
    ],
  },
  luna: {
    title: 'About Luna (AI)',
    sections: [
      {
        p: [
          'Luna is an AI assistant. It gives general information, does not diagnose or prescribe. In an emergency call your local emergency number.',
          'When you use Luna, your message and a cycle summary (tracking mode, average cycle/period length, regularity, and today’s cycle day/pregnancy week calculated from your last period start) are sent to an AI provider (Anthropic PBC or OpenAI LLC, USA) to generate a reply. Providers do not train on this data; conversations are stored in your account and you can delete them anytime.',
          'Please avoid writing your name, phone number or address in messages.',
          'By continuing you give explicit consent to this transfer. If you decline, all other features remain available.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    sections: [
      { p: ["FemmeCare & Pair was built knowing how private women's health data is. This policy explains in plain words what we collect, why, and how we protect it. See the privacy notice (KVKK) for legal detail."] },
      {
        h: 'In short',
        p: [
          '• We never sell health data, use it for ad targeting or share it with data brokers.',
          '• You can use the app without an account; your data then lives in an anonymous profile tied to your device.',
          '• Data travels over TLS, is encrypted at rest by our provider and row-level access rules make it visible only to you.',
          '• You can export and fully delete your data anytime.',
        ],
      },
      { h: 'Who we share with', p: ['Only providers that run the service (hosting: Supabase; notifications: Expo, Apple, Google; subscriptions: RevenueCat, Apple, Google; AI provider for Luna) and people you choose (your partner, the expert answering you). Community posts show your nickname.'] },
      { h: 'Ads', p: ['The free version shows only non-personalised, contextual ads via Google AdMob. Your health data and logs are never sent to the ad network or used to target you. Google processes device and IP data to serve ads under its own privacy policy. Where required (EU/UK) consent is asked separately; change it in Profile > Ad privacy settings. PRO is ad-free.'] },
      { h: 'Age', p: ['The app is for users aged 18 and over.'] },
      { h: 'Contact', p: [`${C.name} · ${C.email}`] },
    ],
  },
  delete: {
    title: 'Account and data deletion',
    sections: [
      { h: 'Delete in the app', p: ['You can delete your FemmeCare & Pair account and all data linked to it yourself, inside the app: Profile → My data → "Delete my account and data".', 'Deletion starts as soon as you confirm and cannot be undone.'] },
      { h: 'If you cannot access the app', p: [`Email ${C.email} from the address registered on your account with the subject "Delete my account". After verifying your identity we complete the request within 30 days.`] },
      { h: 'What is deleted', p: ['Your account details (email, profile), cycle, symptom, pregnancy and perimenopause logs, Luna chats, expert questions and uploaded documents, notification settings and partner link are permanently deleted.', 'Your community posts and replies are deleted. For posts others have replied to, the text and your name are removed and only "This post was deleted" remains.'] },
      { h: 'What is not deleted', p: ['Subscription and payment records made through the App Store or Google Play are kept by the store; deleting your account does not cancel your subscription. Cancel it from your store account.', 'Records we are legally required to keep are retained only for the period the law requires.'] },
      { h: 'Deleting data without deleting the account', p: ['You can delete individual entries in the app or download a copy of your data from the My data screen. To have all health records removed while keeping the account, write to the email address above.'] },
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      { h: '1. Service', p: ['FemmeCare & Pair offers personal logging, predictions and information for periods, fertility, pregnancy and perimenopause. It is for users aged 18+.'] },
      { h: '2. Medical notice', p: ['The app is not a medical device; it does not diagnose, treat or replace a doctor. Predictions are based on averages and your logs and may be wrong. Fertility information must not be used as contraception. Luna and community content are general information. In an emergency call your local emergency number.'] },
      { h: '3. Account', p: ['You are responsible for your account security. With anonymous use, losing your device may mean losing your data; we recommend creating an account.'] },
      { h: '4. Community rules', p: ['Be respectful; do not share personal details, sell medical products, advertise, post hate speech or harmful content. Violating content may be removed and accounts restricted.'] },
      { h: '5. Ask an expert', p: ['Expert answers are general assessments based on what you share and do not replace an examination. Do not wait for an answer in an emergency.'] },
      { h: '6. Subscription (PRO)', p: ['PRO is purchased via the App Store or Google Play and renews automatically unless cancelled at least 24 hours before the period ends. Payment, management, cancellation and refunds follow store rules.'] },
      { h: '7. Liability', p: ['The app is provided "as is". To the extent permitted by law we are not liable for indirect damages arising from decisions based on predictions or general information. Your statutory consumer rights are unaffected.'] },
      { h: '8. Changes and law', p: ['We may update these terms and will announce material changes in the app. Turkish law applies; consumer disputes go to Consumer Arbitration Committees and Consumer Courts.', `Contact: ${C.email}`] },
    ],
  },
};

export function legalDoc(id: string, lang: 'tr' | 'en'): LegalDoc | null {
  const set = lang === 'tr' ? tr : en;
  return (set as Record<string, LegalDoc>)[id] ?? null;
}
