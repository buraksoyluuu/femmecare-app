ALL = ['cycle', 'ttc', 'pregnancy', 'perimenopause']
CYC = ['cycle', 'ttc']

# (slug, category, modes, emoji, minutes, title, summary, body)
ARTICLES = [
('dongunun-4-evresi', 'cycle', CYC + ['perimenopause'], '🌗', 4,
 'Döngünün 4 evresi: vücudunda neler oluyor?',
 'Menstruasyon, foliküler evre, ovulasyon ve luteal evre; her birinde hormonlar ve hislerin nasıl değişir.',
 """Adet döngüsü yalnızca regl günlerinden ibaret değil. Ortalama 21–35 gün süren döngü dört evreden oluşur.

## 1. Menstruasyon (1.–5. gün civarı)
Rahim iç zarı dökülür. Östrojen ve progesteron en düşük seviyededir; yorgunluk ve kramp sık görülür.

## 2. Foliküler evre
Yumurtalıkta foliküller olgunlaşır, östrojen yükselir. Birçok kişi bu dönemde kendini daha enerjik hisseder.

## 3. Ovulasyon
Olgun yumurta serbest bırakılır. 28 günlük döngüde genellikle 14. gün civarıdır ama kişiden kişiye değişir. Servikal akıntı şeffaf ve kaygan hale gelebilir.

## 4. Luteal evre
Progesteron yükselir. Gebelik olmazsa hormonlar düşer ve yeni regl başlar. PMS belirtileri bu evrenin sonunda artabilir.

**İpucu:** Belirtilerini birkaç döngü boyunca kaydetmek, kendi örüntünü görmeni kolaylaştırır.
"""),
('normal-dongu-uzunlugu', 'cycle', CYC, '📅', 3,
 'Normal döngü uzunluğu ne kadar?',
 'Her döngünün 28 gün olması gerekmez. Hangi aralık normal sayılır, ne zaman doktora gitmeli?',
 """Yetişkinlerde döngü uzunluğu genellikle **21–35 gün**, regl süresi ise **2–7 gün** arasındadır. 28 gün yalnızca bir ortalamadır.

## Döngüden döngüye değişim
Aylar arasında birkaç günlük fark normaldir. Stres, uyku düzeni, yolculuk, hastalık ve yoğun egzersiz döngüyü kaydırabilir.

## Ne zaman doktora danışmalı?
- Döngü sürekli 21 günden kısa ya da 35 günden uzunsa
- 3 aydan uzun süre regl olmadıysan (gebelik dışında)
- Regl 7 günden uzun sürüyorsa ya da saatte bir ped/tampon değiştiriyorsan
- Reglar arasında ya da ilişki sonrası kanama oluyorsa

Uygulamadaki tahminler kayıtların arttıkça daha isabetli hale gelir.
"""),
('pms-belirtileri', 'pms', CYC + ['perimenopause'], '🌙', 4,
 'PMS: belirtiler ve hafifletme yolları',
 'Regl öncesi şişkinlik, gerginlik, göğüs hassasiyeti… Neden olur ve neler iyi gelebilir?',
 """Premenstrüel sendrom (PMS), regl başlamadan önceki 1–2 haftada ortaya çıkan fiziksel ve duygusal belirtilerin genel adıdır. Regl başlayınca genellikle geçer.

## Sık görülen belirtiler
- Şişkinlik, göğüs hassasiyeti
- Gerginlik, ani duygu değişimleri
- Baş ağrısı, yorgunluk
- Tatlı ya da tuzlu yiyecek isteği

## Neler iyi gelebilir?
- **Düzenli hareket:** Yürüyüş ve hafif egzersiz belirtileri azaltabilir.
- **Tuz ve kafeini azaltmak:** Şişkinlik ve gerginlikte fark yaratabilir.
- **Uyku:** Düzenli uyku saatleri ruh halini dengeler.
- **Kayıt tutmak:** Belirtilerin hangi günlerde yoğunlaştığını görmek planlamayı kolaylaştırır.

Belirtiler günlük hayatını, işini ya da ilişkilerini belirgin şekilde etkiliyorsa bir hekimle konuşmanı öneririz; PMDD gibi tedavi edilebilir durumlar olabilir.
"""),
('regl-agrisi-ne-zaman-normal-degil', 'pms', CYC + ['perimenopause'], '🩺', 3,
 'Regl ağrısı ne zaman normal değil?',
 'Hafif kramplar yaygındır; ama bazı ağrılar endometriozis gibi durumların işareti olabilir.',
 """Regl sırasında rahmin kasılması kramplara yol açar. Hafif–orta ağrı yaygındır ve genellikle ilk 1–3 günde yoğundur.

## Dikkat edilmesi gereken durumlar
- Ağrı kesicilere rağmen günlük işlerini yapamıyorsan
- Ağrı yıllar içinde giderek artıyorsa
- İlişki sırasında, idrar ya da dışkılama sırasında ağrı oluyorsa
- Regl dışında da kasık ağrısı sürüyorsa
- Gebe kalmakta zorlanıyorsan

Bu belirtiler endometriozis, adenomiyozis ya da miyom gibi durumlarla ilişkili olabilir. Tanı ve tedavi için kadın doğum uzmanına başvur.

**Ani ve çok şiddetli kasık ağrısı, ateş ya da bayılma hissi varsa acil servise git.**
"""),
('dogurganlik-penceresi', 'fertility', ['cycle', 'ttc'], '🌱', 4,
 'Doğurganlık penceresi nasıl hesaplanır?',
 'Gebe kalma olasılığının en yüksek olduğu 6 gün ve tahminleri güçlendiren işaretler.',
 """Doğurganlık penceresi, ovulasyon günü ve öncesindeki 5 günü kapsar. Sperm vücutta 5 güne kadar yaşayabilirken yumurta yaklaşık 12–24 saat canlı kalır.

## Tahmin nasıl yapılır?
Uygulama, geçmiş döngülerine göre ovulasyonun bir sonraki reglden yaklaşık 14 gün önce olacağını varsayar. Döngülerin düzensizse tahmin aralığı genişler.

## Tahmini güçlendiren işaretler
- **Servikal akıntı:** Yumurta akı kıvamında, kaygan akıntı ovulasyona yaklaşıldığını gösterir.
- **Ovulasyon testleri (LH):** İdrarda LH artışı genellikle 24–36 saat içinde ovulasyon olacağını gösterir.
- **Bazal vücut ısısı:** Ovulasyondan sonra hafifçe yükselir; geriye dönük doğrulama sağlar.

⚠️ Takvim yöntemi tek başına güvenilir bir doğum kontrol yöntemi değildir.
"""),
('gebe-kalmaya-hazirlik', 'fertility', ['ttc'], '🤍', 5,
 'Gebeliğe hazırlık: ilk adımlar',
 'Folik asit, kontroller ve yaşam tarzı; gebe kalmayı planlarken nereden başlamalı?',
 """Gebeliği planlamaya başladığında birkaç adım hem senin hem de bebeğin sağlığı için fark yaratır.

## Gebelik öncesi kontrol
Hekiminle mevcut ilaçlarını, aşılarını ve kronik durumlarını gözden geçir.

## Folik asit
Gebelikten en az 1 ay önce başlanması önerilir; nöral tüp defektleri riskini azaltır. Doz için hekimine danış.

## Yaşam tarzı
- Sigara ve alkolü bırakmak
- Kafeini sınırlamak
- Dengeli beslenme ve düzenli hareket

## Ne zaman destek almalı?
35 yaş altındaysan 12 ay, 35 yaş ve üzerindeysen 6 ay düzenli ilişkiye rağmen gebelik olmadıysa bir uzmana başvurman önerilir. Düzensiz döngü ya da bilinen bir durum varsa daha erken gidebilirsin.
"""),
('ilk-trimester', 'pregnancy', ['pregnancy'], '🤰', 5,
 'İlk trimester: 1–13. haftalar',
 'Bulantı, yorgunluk ve ilk kontroller. İlk üç ayda bilmen gerekenler.',
 """İlk trimester, bebeğin organlarının oluştuğu dönemdir. Vücudundaki hızlı hormon değişimi birçok belirtiye yol açabilir.

## Sık görülenler
- Bulantı (sabah bulantısı günün her saatinde olabilir)
- Yorgunluk ve uyku ihtiyacı
- Göğüs hassasiyeti
- Sık idrara çıkma

## İlk kontroller
İlk muayenede gebelik haftası belirlenir, kan tahlilleri yapılır ve takip planı oluşturulur. Folik asit kullanımına devam etmen önerilir.

## Hemen hekime başvur
- Yoğun kanama ya da şiddetli karın ağrısı
- Hiç sıvı tutamayacak kadar kusma
- Yüksek ateş

Uygulamada gebelik haftana göre bilgiler her hafta güncellenir.
"""),
('bebek-hareketlerini-sayma', 'pregnancy', ['pregnancy'], '👣', 3,
 'Bebek hareketlerini neden ve nasıl sayarsın?',
 'Hareket örüntüsünü tanımak, değişimi fark etmeni sağlar. Tekme sayacı nasıl kullanılır?',
 """Bebek hareketlerini ilk kez genellikle 16–24. haftalar arasında hissedersin. 28. haftadan sonra hareketleri düzenli takip etmek önerilir.

## Nasıl sayılır?
Bebeğin genellikle aktif olduğu bir saatte rahatça otur ya da sol yanına uzan. Tekme, dönme, itme gibi her hareketi say. Uygulamadaki **Tekme sayacı** süreyi ve sayıyı senin için tutar.

## Önemli olan senin bebeğinin örüntüsü
Her bebeğin ritmi farklıdır. Belirli bir sayıya ulaşmaktan çok, bebeğinin normaline göre azalma olup olmadığına dikkat et.

**Hareketlerin azaldığını ya da değiştiğini düşünüyorsan beklemeden doğum hizmeti aldığın kuruma başvur.** Ertesi günü bekleme.
"""),
('gebelikte-uyari-isaretleri', 'pregnancy', ['pregnancy'], '🚨', 3,
 'Gebelikte hemen başvurman gereken durumlar',
 'Bazı belirtiler beklememeyi gerektirir. Acil durum işaretlerinin kısa listesi.',
 """Gebelikte birçok değişiklik normaldir; ancak aşağıdaki durumlarda vakit kaybetmeden hekimine ya da acil servise başvur:

- Vajinal kanama ya da sıvı gelmesi
- Şiddetli ya da geçmeyen karın ağrısı
- Şiddetli baş ağrısı, görme bulanıklığı, yüzde ve ellerde ani şişlik
- Yüksek ateş
- Bebek hareketlerinde azalma (28. haftadan sonra)
- 37. haftadan önce düzenli kasılmalar
- Bayılma, nefes darlığı ya da göğüs ağrısı

Emin olamadığında aramak her zaman doğru seçimdir.
"""),
('perimenopoz-nedir', 'perimenopause', ['perimenopause'], '🍂', 4,
 'Perimenopoz nedir, ne kadar sürer?',
 'Menopoz öncesi geçiş dönemi; düzensiz döngüler, sıcak basmaları ve uyku değişiklikleri.',
 """Perimenopoz, menopoza geçişten önceki dönemdir. Genellikle 40'lı yaşlarda başlar ve birkaç yıl sürebilir. Son reglden itibaren 12 ay geçtiğinde menopoza girilmiş sayılır.

## Sık görülen değişiklikler
- Döngülerin kısalması, uzaması ya da atlanması
- Sıcak basmaları ve gece terlemeleri
- Uyku sorunları
- Ruh hali değişiklikleri, odaklanmada zorluk
- Vajinal kuruluk

## Takibin faydası
Belirtilerini kaydetmek, hekiminle konuşurken somut bir tablo sunmanı sağlar. Uygulamadaki **perimenopoz raporu** haftalık özet çıkarır.

Bu dönemde de gebelik mümkündür; doğum kontrolü konusunda hekimine danış.
"""),
('sicak-basmalari', 'perimenopause', ['perimenopause'], '🔥', 3,
 'Sıcak basmalarıyla başa çıkmak',
 'Tetikleyicileri tanımak ve günlük hayatta işe yarayan pratik önlemler.',
 """Sıcak basması; yüz, boyun ve göğüste aniden yayılan sıcaklık hissidir. Terleme ve çarpıntı eşlik edebilir.

## Olası tetikleyiciler
- Sıcak içecekler, baharatlı yiyecekler
- Alkol ve kafein
- Stres
- Sıcak ortamlar

## Pratik öneriler
- Katmanlı giyin, kolayca çıkarabileceğin kıyafetler seç
- Yatak odasını serin tut
- Yavaş ve derin nefes egzersizleri dene
- Tetikleyicilerini uygulamaya kaydet; örüntüyü gör

Belirtiler yaşam kaliteni belirgin şekilde düşürüyorsa hormon tedavisi dahil seçenekleri hekiminle konuşabilirsin.
"""),
('kramplar-icin-isi-ve-hareket', 'relief', CYC + ['perimenopause'], '♨️', 3,
 'Kramplar için ısı ve hafif hareket',
 'Sıcak kompres, esneme ve yürüyüş; ilaç dışı yöntemler kramplara nasıl iyi gelir?',
 """Regl kramplarında ilaç dışı yöntemler de rahatlama sağlayabilir.

## Isı
Karnına ya da beline sıcak su torbası koymak kasları gevşetir. Cildini korumak için arada bir bez kullan.

## Hafif hareket
- 10–20 dakikalık yürüyüş
- Çocuk pozu, kedi-inek gibi yumuşak esnemeler
- Diz göğse çekme

## Diğerleri
- Ilık duş
- Yeterli su içmek
- Karın bölgesine nazik masaj

Ağrı bu yöntemlere ve ağrı kesicilere rağmen geçmiyorsa hekimine danış.
"""),
('siskinlik-icin-ipuclari', 'relief', CYC + ['perimenopause'], '🫧', 3,
 'Regl öncesi şişkinlik için ipuçları',
 'Tuz, su ve hareket dengesiyle şişkinliği azaltmanın yolları.',
 """Regl öncesi hormon değişimleri vücudun su tutmasına yol açabilir.

## Neler yardımcı olabilir?
- **Tuzu azalt:** Hazır gıdalar ve atıştırmalıklar gizli tuz içerir.
- **Su iç:** Paradoks gibi görünse de yeterli su, su tutulumunu azaltabilir.
- **Potasyum:** Muz, ıspanak, yoğurt gibi besinler dengeye yardımcı olabilir.
- **Hareket et:** Yürüyüş sindirimi ve dolaşımı destekler.
- **Gazlı içecekleri sınırla.**

Şişkinlik regl ile ilişkisiz, sürekli ve giderek artıyorsa hekime başvur.
"""),
('uyku-ve-dongu', 'relief', ALL, '😴', 3,
 'Uyku ve döngü: neden bazı geceler uyuyamıyorsun?',
 'Hormonlar uykuyu nasıl etkiler ve daha iyi uyku için küçük adımlar.',
 """Progesteron ve östrojendeki değişimler uyku kalitesini etkileyebilir. Özellikle regl öncesi, gebelik ve perimenopozda uyku sorunları artabilir.

## Daha iyi uyku için
- Her gün aynı saatte yat ve kalk
- Yatmadan 1 saat önce ekranları kapat
- Öğleden sonra kafeini bırak
- Yatak odasını serin, karanlık ve sessiz tut
- Akşamları ağır yemeklerden kaçın

Uyku kaydını tutarak hangi günlerde zorlandığını görebilirsin. Haftalarca süren uykusuzluk için hekiminle konuş.
"""),
('demir-ve-regl', 'nutrition', CYC + ['pregnancy'], '🥬', 4,
 'Demir ve regl: yorgunluğun gizli nedeni olabilir mi?',
 'Yoğun kanamada demir eksikliği riski ve demirden zengin besinler.',
 """Her ay kan kaybı, özellikle regl yoğunsa demir depolarını azaltabilir. Demir eksikliği yorgunluk, halsizlik, baş dönmesi ve solukluğa yol açabilir.

## Demirden zengin besinler
- Kırmızı et, tavuk, balık
- Kuru baklagiller (mercimek, nohut)
- Koyu yeşil yapraklı sebzeler
- Pekmez, kuru kayısı

## Emilimi artırmak için
C vitamini içeren besinlerle (portakal, biber, domates) birlikte tüket. Çay ve kahveyi yemekle birlikte değil, araya zaman koyarak iç.

Takviyeyi kendi başına başlama; demir seviyen için hekiminden kan tahlili iste.
"""),
('gebelikte-beslenme', 'nutrition', ['pregnancy', 'ttc'], '🍽️', 4,
 'Gebelikte beslenme: temel ilkeler',
 'Folik asit, iyot, kalsiyum ve kaçınılması gereken besinler.',
 """Gebelikte "iki kişilik yemek" değil, daha besleyici yemek önemlidir.

## Öne çıkan besin öğeleri
- **Folik asit:** Özellikle ilk trimesterde
- **Demir:** Kan hacmi arttığı için ihtiyaç yükselir
- **Kalsiyum ve D vitamini:** Kemik gelişimi için
- **İyot:** İyotlu tuz kullan

## Kaçınılması önerilenler
- Pastörize edilmemiş süt ve peynirler
- Çiğ ya da az pişmiş et, yumurta ve deniz ürünleri
- Cıvası yüksek büyük balıklar
- Alkol

Takviyeleri ve dozları mutlaka hekiminle belirle.
"""),
('donguye-gore-egzersiz', 'exercise', CYC + ['perimenopause'], '🏃‍♀️', 4,
 'Döngüne göre egzersiz',
 'Enerjin evreden evreye değişir; antrenmanını buna göre ayarlamak için öneriler.',
 """Her evrede aynı performansı beklemek zorunda değilsin. Vücudunu dinleyerek antrenmanını ayarlayabilirsin.

- **Regl:** Yürüyüş, yoga, hafif esneme. Kendini iyi hissediyorsan normal antrenmanına devam etmende sakınca yok.
- **Foliküler evre:** Enerji artar; yeni hareketler ve yoğun antrenmanlar için iyi bir zaman.
- **Ovulasyon:** Güç ve dayanıklılık yüksek olabilir. Isınmayı ihmal etme.
- **Luteal evre:** Yorgunluk artabilir; orta tempolu kardiyo, pilates ve esneme iyi gelir.

Haftada en az 150 dakika orta yoğunlukta hareket genel sağlık için önerilir.
"""),
('gebelikte-egzersiz', 'exercise', ['pregnancy'], '🧘‍♀️', 3,
 'Gebelikte güvenli egzersiz',
 'Hangi hareketler genellikle güvenlidir, nelerden kaçınmalı?',
 """Komplikasyonsuz gebeliklerde düzenli hareket hem anne hem bebek için faydalıdır. Başlamadan önce hekiminin onayını al.

## Genellikle uygun olanlar
- Yürüyüş
- Yüzme
- Gebelik yogası ve pilatesi
- Sabit bisiklet

## Kaçınılması önerilenler
- Düşme riski olan sporlar
- Temas sporları
- İlk trimesterden sonra uzun süre sırtüstü yatarak yapılan hareketler
- Aşırı sıcak ortamda egzersiz

Kanama, baş dönmesi, göğüs ağrısı, sıvı gelmesi ya da düzenli kasılma olursa egzersizi bırak ve hekimine başvur.
"""),
('dongu-ve-ruh-hali', 'mental', ALL, '💜', 4,
 'Döngü ve ruh hali: PMS mi, PMDD mi?',
 'Duygu değişimleri normal olabilir; ama bazen daha fazlasına işaret eder.',
 """Hormon dalgalanmaları ruh halini etkileyebilir. Regl öncesi daha hassas ya da gergin hissetmek yaygındır.

## PMDD nedir?
Premenstrüel disforik bozukluk (PMDD), PMS'in daha ağır bir formudur. Belirgin depresif duygu durumu, öfke, kaygı ve umutsuzluk regl öncesi ortaya çıkar ve günlük yaşamı ciddi şekilde etkiler.

## Kendine iyi bakmak
- Ruh halini kaydet; örüntüyü görmek kontrol hissi verir
- Uyku ve hareketi önceliklendir
- Güvendiğin biriyle konuş

Belirtiler yaşamını zorlaştırıyorsa bir hekim ya da ruh sağlığı uzmanıyla görüş. **Kendine zarar verme düşüncelerin varsa hemen 112'yi ara.**
"""),
('pkos-nedir', 'pcos', CYC, '🔄', 4,
 'PKOS (Polikistik over sendromu) nedir?',
 'Düzensiz döngüler, akne, tüylenme; PKOS belirtileri ve takip.',
 """PKOS, üreme çağındaki kadınlarda sık görülen hormonal bir durumdur.

## Olası belirtiler
- Düzensiz ya da seyrek regl
- Akne, yüzde ve vücutta tüylenme artışı
- Kilo kontrolünde zorluk
- Gebe kalmakta zorluk

## Tanı
Tanı hekim tarafından; belirtiler, kan tahlilleri ve gerektiğinde ultrasonla konur. Yalnızca ultrasonda kist görülmesi tanı için yeterli değildir.

## Takip
Döngülerin düzensiz olduğu için uygulamanın tahminleri daha geniş aralıklı olacaktır. Profilinde PKOS'u belirtirsen tahminler buna göre ayarlanır.

Tedavi kişiye özeldir; yaşam tarzı değişiklikleri ve ilaç seçeneklerini hekiminle konuş.
"""),
('gebelik-kaybi-sonrasi', 'loss', ['pregnancy', 'ttc'], '🕊️', 4,
 'Gebelik kaybından sonra',
 'Fiziksel iyileşme, duygusal süreç ve destek almak.',
 """Gebelik kaybı yaşamak çok zor bir deneyim. Hissettiğin her şey — üzüntü, öfke, suçluluk, uyuşukluk — geçerli.

## Fiziksel iyileşme
Kanama ve kramplar birkaç gün ile birkaç hafta sürebilir. Yoğun kanama, ateş ya da kötü kokulu akıntı olursa hekimine başvur.

## Duygusal süreç
- Kendine zaman tanı; yasın bir takvimi yok
- Partnerin ya da yakınlarınla konuş
- Profesyonel destek almaktan çekinme

## Uygulamada
Hazır hissettiğinde takip modunu değiştirebilirsin. Hatırlatmaları ve gebelik içeriklerini kapatmak için Ayarlar'a göz atabilirsin.

Yalnız değilsin. 💜
"""),
('perimenopozda-uyku', 'relief', ['perimenopause'], '🌙', 3,
 'Perimenopozda daha iyi uyumak',
 'Gece terlemeleri ve sık uyanmalarla başa çıkmak için öneriler.',
 """Perimenopozda gece terlemeleri ve hormon değişimleri sık uyanmalara yol açabilir.

## Öneriler
- Nefes alan pamuklu pijama ve çarşaf kullan
- Yatağının yanında bir bardak su bulundur
- Yatak odasını 18–20°C civarında tut
- Akşam alkol ve kafeinden uzak dur
- Uyanınca saate bakmamaya çalış; nefes egzersizi yap

Uyku sorunları uzun sürüyorsa ya da gündüz işlevini bozuyorsa hekiminle tedavi seçeneklerini konuş.
"""),
('gebelikte-bulanti', 'relief', ['pregnancy'], '🍋', 3,
 'Gebelikte bulantıyı hafifletmek',
 'Az ve sık yemek, zencefil ve ne zaman hekime başvurmalı.',
 """Bulantı ilk trimesterde çok yaygındır ve genellikle 12–16. haftalarda azalır.

## Neler yardımcı olabilir?
- Az ve sık ye; midenin boş kalmamasına dikkat et
- Sabah kalkmadan önce birkaç kraker ye
- Yağlı ve kokulu yiyeceklerden uzak dur
- Zencefil içeren içecekler bazı kişilere iyi gelebilir
- Gün boyunca küçük yudumlarla sıvı al

## Hekime başvur
Hiç sıvı tutamıyorsan, kilo kaybediyorsan, idrarın koyulaştıysa ya da baş dönmesi varsa beklemeden başvur; hiperemezis gravidarum tedavi gerektirir.
"""),
('hastane-cantasi', 'pregnancy', ['pregnancy'], '🎒', 4,
 'Hastane çantasına neler koymalı?',
 'Doğumdan birkaç hafta önce hazırlanan çanta son dakika telaşını azaltır. Senin, bebeğin ve partnerin için kısa liste.',
 """Hastane çantasını 34–36. haftalar arasında hazırlamak, beklenmedik erken doğumda da hazırlıklı olmanı sağlar. Doğum yapacağın kurumun ne sağladığını önceden sormak listeyi kısaltır.

## Senin için
- Kimlik, sağlık kartı ve gebelik takip dosyan
- Önden açılan gecelik, rahat bir sabahlık ve kaymaz terlik
- Emzirme sütyeni ve göğüs pedleri
- Doğum sonrası ped ve birkaç yüksek belli iç çamaşırı
- Diş fırçası, dudak nemlendirici, saç tokası

## Bebek için
- 2–3 zıbın ve tulum, şapka, çorap
- Hastaneden çıkışta hava durumuna uygun kıyafet ve battaniye
- Araç için bebek koltuğu (eve dönüşte gerekli)

## Partnerin için
- Şarj aleti ve uzun kablo, atıştırmalık ve su
- Bir yedek kıyafet

## Ne zaman yola çıkmalı?
Düzenli kasılmalar, suyun gelmesi, kanama ya da bebek hareketlerinde azalma olduğunda beklemeden doğum yapacağın kuruma başvur. Uygulamadaki kasılma sayacı aralıkları takip etmene yardımcı olur.
"""),
('gebelikte-partner-destegi', 'pregnancy', ['pregnancy'], '💞', 3,
 'Partnerler gebelikte nasıl destek olabilir?',
 'Küçük, düzenli dokunuşlar büyük fark yaratır. Partnerler için pratik öneriler.',
 """Gebelik iki kişinin birlikte yaşadığı bir dönem. Partnerin desteği hem duygusal hem de pratik olarak yükü hafifletir.

## Pratik destek
- Kontrollere birlikte gitmek ve soruları not almak
- Ev işlerini ve alışverişi daha çok üstlenmek
- Hastane çantası ve doğum planını birlikte hazırlamak

## Duygusal destek
- Belirtileri ve kaygıları yargılamadan dinlemek
- Uyku ve dinlenme için alan açmak
- Bedendeki değişimlere sabırla eşlik etmek

## Birlikte takip
FemmeCare Partner ile, paylaşmayı seçtiğin bilgiler (ör. gebelik haftası) partnerinin ekranında görünür. Neyi paylaşacağına sen karar verirsin ve istediğin an kapatabilirsin.
"""),
('gebelikte-uyku', 'pregnancy', ['pregnancy'], '😴', 3,
 'Gebelikte daha iyi uyumak için',
 'Büyüyen karın, mide yanması ve sık tuvalet ihtiyacı uykuyu bölebilir. İşe yarayan küçük adımlar.',
 """Gebelikte uykunun bölünmesi çok yaygındır; özellikle son trimesterde rahat pozisyon bulmak zorlaşır.

## Pozisyon
- Özellikle 28. haftadan sonra yan yatmak, tercihen sol yana, önerilir
- Dizlerin arasına ve karnının altına yastık koymak destek sağlar

## Akşam alışkanlıkları
- Mide yanması varsa yattıktan hemen önce yemek yeme, başını biraz yükselt
- Sıvıyı gün içine yay, yatmadan önce azalt
- Ekranı yatmadan bir saat önce bırak

## Hekime danış
Horlama ile birlikte gün içi aşırı uykululuk, bacaklarda huzursuzluk ya da uykusuzluğun günlük yaşamı zorlaması durumunda hekiminle konuş. Uyku ilacı kullanmadan önce mutlaka danış.
"""),
]
