"""2. içerik paketi (12 Aralık 2026): 14 makale + 13 hikâye, TR/EN.

⚕️ Hekim onayı (Burak Soylu) alınana kadar TASLAK olarak eklenir; onayla yayına alınır.
"""
ALL = ['cycle', 'ttc', 'pregnancy', 'perimenopause']
CYC = ['cycle', 'ttc']
TTC_PREG = ['ttc', 'pregnancy']
PREG = ['pregnancy']
PERI = ['perimenopause']

# (slug_tr, slug_en, category, modes, emoji, minutes, (title, summary, body)_tr, (title, summary, body)_en)
ARTICLES_MORE = [
('regl-gecikmesi', 'late-period', 'cycle', CYC, '⏳', 3,
 ('Regl gecikti: ne zaman endişelenmeli?',
  'Gecikmenin en sık nedenleri, gebelik testinin zamanı ve hekime gitmeyi gerektiren durumlar.',
  """Birkaç günlük kayma çoğu zaman normaldir. Stres, uyku düzensizliği, yolculuk, hastalık, ani kilo değişimi ve yoğun egzersiz ovulasyonu geciktirebilir; ovulasyon geciktiğinde regl de gecikir.

## Gebelik testi ne zaman?
Cinsel ilişki olduysa, regl beklenen günden itibaren yapılan ev testi güvenilirdir. Negatif çıkıp regl hâlâ gelmiyorsa birkaç gün sonra tekrarlanabilir.

## Ne zaman hekime?
- Gebelik dışı nedenle **3 aydır** regl olmadıysan
- Gecikmeye şiddetli karın ağrısı, ateş ya da anormal kanama eşlik ediyorsa
- Test pozitif ve tek taraflı ağrı ya da kanama varsa (beklemeden)

**İpucu:** Uygulamaya kaydettiğin uyku, stres ve belirtiler, gecikmenin nedenini hekiminle konuşurken işini kolaylaştırır."""),
 ('My period is late: when should I worry?',
  'The most common causes of a late period, when to take a test and when to see a doctor.',
  """A few days' shift is usually normal. Stress, poor sleep, travel, illness, sudden weight change and intense exercise can delay ovulation — and when ovulation is late, so is your period.

## When to test?
If you've had sex, a home test from the day your period is due is reliable. If it's negative and your period still hasn't come, repeat it a few days later.

## When to see a doctor
- No period for **3 months** (not pregnant)
- Severe abdominal pain, fever or unusual bleeding with the delay
- A positive test with one-sided pain or bleeding (right away)

**Tip:** Logging sleep, stress and symptoms makes it easier to discuss the cause with your doctor.""")),
('agir-regl-kanamasi', 'heavy-periods', 'cycle', CYC + PERI, '🩸', 4,
 ('Ağır regl kanaması: normal ne, değil ne?',
  'Saatte bir ped değiştirmek, büyük pıhtılar ve yorgunluk: ağır kanamanın işaretleri ve yapılabilecekler.',
  """Ağır regl kanaması yaygındır ve tedavi edilebilir. Aşağıdakiler normalden fazla kanamanın işaretleri olabilir:

- Birkaç saat boyunca **saatte bir** ped/tampon değiştirmek
- Gece de değiştirmek için uyanmak
- 2–3 cm'den büyük pıhtılar
- 7 günden uzun süren regl
- Yorgunluk, nefes darlığı, solukluk (demir eksikliği olabilir)

## Nedenler
Miyomlar, polipler, hormon dengesizlikleri, bazı kanama bozuklukları ve perimenopoz dönemi sık nedenlerdir.

## Ne yapmalı?
Kanamayı ve kullandığın ped sayısını kaydet, hekiminle paylaş. Kan sayımı ve gerekirse ultrason ile neden araştırılır; ilaçlı ve ilaçsız birçok tedavi seçeneği vardır.

⚠️ Baş dönmesi, bayılma hissi ya da çok hızlı kanamada beklemeden acile başvur."""),
 ("Heavy periods: what's normal and what isn't?",
  'Changing a pad every hour, large clots and tiredness: signs of heavy bleeding and what can help.',
  """Heavy menstrual bleeding is common and treatable. These can be signs of heavier-than-normal bleeding:

- Changing a pad/tampon **every hour** for several hours
- Waking at night to change
- Clots larger than 2–3 cm
- Periods lasting more than 7 days
- Tiredness, breathlessness or paleness (possible iron deficiency)

## Causes
Fibroids, polyps, hormone imbalances, some bleeding disorders and perimenopause are common causes.

## What to do
Log your bleeding and the products you use, and share it with your doctor. A blood count and, if needed, an ultrasound help find the cause; there are many treatment options, with and without medication.

⚠️ Seek urgent care if you feel dizzy or faint, or bleeding is very fast.""")),
('endometriozis-nedir', 'what-is-endometriosis', 'cycle', CYC, '🌺', 4,
 ('Endometriozis nedir? Ağrı normal değilse',
  'Günlük hayatı durduran regl ağrısı, ilişki sırasında ağrı ve tanı süreci hakkında bilmen gerekenler.',
  """Endometriozis, rahim iç zarına benzeyen dokunun rahim dışında bulunmasıdır. Her 10 kadından yaklaşık 1'ini etkiler ve tanı sıklıkla yıllar alır.

## Sık belirtiler
- Ağrı kesicilere rağmen okul/işe gitmeyi engelleyen regl ağrısı
- İlişki sırasında ya da sonrasında derin ağrı
- Regl döneminde dışkılama ya da idrar yaparken ağrı
- Gebe kalmada güçlük

## Tanı ve tedavi
Muayene ve görüntüleme ile şüphelenilir; kesin tanı bazen laparoskopi gerektirir. Ağrı tedavisi, hormonal tedaviler ve cerrahi seçenekler kişiye göre planlanır.

**İpucu:** Ağrının şiddetini ve gününü her döngü kaydetmek, hekimine örüntüyü göstermenin en güçlü yoludur. "Normal ağrı" deyip geçme."""),
 ("What is endometriosis? When pain isn't normal",
  'Period pain that stops daily life, pain during sex and the diagnosis journey.',
  """Endometriosis is when tissue similar to the lining of the womb grows outside it. It affects about 1 in 10 women, and diagnosis often takes years.

## Common symptoms
- Period pain that stops school or work despite painkillers
- Deep pain during or after sex
- Pain with bowel movements or peeing during your period
- Difficulty getting pregnant

## Diagnosis and treatment
It's suspected from examination and imaging; a definite diagnosis sometimes needs laparoscopy. Pain relief, hormonal treatments and surgery are tailored to each person.

**Tip:** Logging pain severity and timing every cycle is the strongest way to show your doctor the pattern. Don't dismiss it as "normal pain".""")),
('pmdd', 'pmdd', 'pms', CYC, '🌧️', 3,
 ('PMS mi, PMDD mi?',
  'Regl öncesi ruh hâli değişiklikleri günlük hayatı bozuyorsa: PMDD belirtileri ve destek yolları.',
  """PMS birçok kişide hafif-orta şiddette görülür. **PMDD (premenstrüel disforik bozukluk)** ise daha ağır bir tablodur ve yaklaşık her 20 kişiden 1'ini etkiler.

## PMDD'yi düşündüren işaretler
- Regl öncesi haftada belirgin çökkünlük, umutsuzluk ya da yoğun öfke
- Kaygı, gerginlik, ağlama krizleri
- İş, okul ve ilişkileri bozan belirtiler
- Regl başladıktan birkaç gün sonra belirgin rahatlama

## Ne yapmalı?
En az iki döngü boyunca ruh hâlini kaydet ve hekimine göster. Yaşam düzeni değişiklikleri, terapi ve ilaç tedavileri etkili olabilir.

⚠️ Kendine zarar verme düşüncelerin olursa beklemeden 112'yi ara ya da güvendiğin biriyle konuş."""),
 ('PMS or PMDD?',
  'When pre-period mood changes disrupt daily life: signs of PMDD and ways to get support.',
  """Many people have mild to moderate PMS. **PMDD (premenstrual dysphoric disorder)** is more severe and affects about 1 in 20.

## Signs that suggest PMDD
- Marked low mood, hopelessness or intense anger in the week before your period
- Anxiety, tension, crying spells
- Symptoms that disrupt work, school or relationships
- Clear relief within a few days of your period starting

## What to do
Log your mood for at least two cycles and show your doctor. Lifestyle changes, therapy and medication can all help.

⚠️ If you have thoughts of harming yourself, call emergency services right away or talk to someone you trust.""")),
('folik-asit', 'folic-acid', 'nutrition', TTC_PREG, '🥬', 3,
 ('Folik asit: ne zaman başlamalı?',
  'Gebelik planlarken folik asidin önemi, ne zaman başlanacağı ve hangi besinlerde bulunduğu.',
  """Folik asit, bebeğin beyin ve omuriliğinin gelişiminde rol oynar ve **nöral tüp defekti** riskini azaltır.

## Ne zaman?
Gebelik planlamaya başladığın andan itibaren, ideal olarak gebelikten **en az 1 ay önce** başlanması ve ilk 12 hafta boyunca sürdürülmesi önerilir. Doz için hekimine danış; bazı durumlarda (önceki gebelikte nöral tüp defekti, bazı ilaçlar, diyabet) daha yüksek doz gerekebilir.

## Besinler
Yeşil yapraklı sebzeler, mercimek, nohut, portakal ve tam tahıllar folat içerir; ancak tek başına besinler yeterli olmayabilir.

**İpucu:** Uygulamadaki ilaç & takviye hatırlatıcısını kullanarak her gün aynı saatte almayı alışkanlık hâline getirebilirsin."""),
 ('Folic acid: when to start?',
  'Why folic acid matters when planning pregnancy, when to start and which foods contain it.',
  """Folic acid supports the development of the baby's brain and spinal cord and lowers the risk of **neural tube defects**.

## When?
Start as soon as you begin planning, ideally **at least 1 month before** pregnancy, and continue through the first 12 weeks. Ask your doctor about the dose; some situations (a previous neural tube defect, some medicines, diabetes) need a higher dose.

## Foods
Leafy greens, lentils, chickpeas, oranges and whole grains contain folate, but food alone may not be enough.

**Tip:** Use the app's medication reminder to take it at the same time every day.""")),
('ovulasyon-testleri', 'ovulation-tests', 'fertility', ['ttc'], '🧪', 3,
 ('Ovulasyon testi nasıl kullanılır?',
  'LH testlerinin mantığı, ne zaman başlanacağı ve sonuçların nasıl okunacağı.',
  """Ovulasyon testleri idrardaki **LH hormonu artışını** ölçer. LH yükseldikten yaklaşık 24–36 saat sonra yumurtlama olur.

## Ne zaman başlamalı?
Döngü uzunluğundan 17 çıkar: 28 günlük döngüde 11. gün civarı. Döngülerin düzensizse daha erken başlayıp daha uzun sürdürmen gerekebilir.

## Nasıl okunur?
Test çizgisi kontrol çizgisi kadar ya da ondan koyuysa sonuç pozitiftir. Silik çizgi pozitif sayılmaz.

## İpuçları
- Sabah ilk idrar yerine gün içinde, aynı saatte test et
- Önce çok sıvı içme
- Servikal akıntıyı da kaydet: kaygan, yumurta akı kıvamı yumurtlamaya yakın olduğunu gösterir

PCOS'ta LH yüksek seyredebildiği için testler yanıltıcı olabilir; hekiminle konuş."""),
 ('How to use ovulation tests',
  'How LH tests work, when to start and how to read the results.',
  """Ovulation tests detect the **LH surge** in urine. Ovulation usually follows about 24–36 hours after LH rises.

## When to start?
Subtract 17 from your cycle length: around day 11 in a 28-day cycle. If your cycles are irregular you may need to start earlier and test longer.

## How to read
A test line as dark as or darker than the control line is positive. A faint line is not.

## Tips
- Test at the same time in the afternoon rather than first morning urine
- Don't drink lots of fluid beforehand
- Log cervical fluid too: slippery, egg-white fluid suggests ovulation is near

With PCOS, LH can stay high and tests can mislead — talk to your doctor.""")),
('ikinci-trimester', 'second-trimester', 'pregnancy', PREG, '🌼', 4,
 ('İkinci trimester (14–27. haftalar)',
  'Enerjinin geri geldiği dönem: bebeğin gelişimi, ilk hareketler, detaylı ultrason ve şeker testi.',
  """İkinci trimester çoğu kişi için gebeliğin en rahat dönemidir; bulantı genellikle azalır, enerji artar.

## Bebeğin gelişimi
Organlar olgunlaşır, iskelet kemikleşir. **18–22. haftalar** arasında ilk hareketler hissedilmeye başlar (ilk gebelikte biraz daha geç olabilir).

## Önemli kontroller
- **Detaylı ultrason:** 18–22. hafta
- **Şeker yükleme testi:** 24–28. hafta
- Demir ve D vitamini desteği hekiminin önerisine göre

## Vücudunda neler değişir?
Karın belirginleşir, bel ve kasık ağrıları, burun tıkanıklığı ve bacak krampları görülebilir. Düzenli hareket ve iyi uyku pozisyonu (yan yatış) rahatlatır.

⚠️ Kanama, su gelmesi, düzenli ağrılı kasılmalar ya da şiddetli baş ağrısı olursa beklemeden başvur."""),
 ('The second trimester (weeks 14–27)',
  "When energy returns: baby's development, first movements, the anomaly scan and glucose test.",
  """For many, the second trimester is the most comfortable; nausea usually eases and energy returns.

## Baby's development
Organs mature and the skeleton hardens. First movements are usually felt between **weeks 18–22** (a bit later in a first pregnancy).

## Key checks
- **Anomaly scan:** weeks 18–22
- **Glucose tolerance test:** weeks 24–28
- Iron and vitamin D as your doctor advises

## Changes in your body
Your bump shows; back and groin pain, a stuffy nose and leg cramps are common. Regular movement and side-sleeping help.

⚠️ Seek care right away for bleeding, leaking fluid, regular painful contractions or a severe headache.""")),
('ucuncu-trimester', 'third-trimester', 'pregnancy', PREG, '🍉', 4,
 ('Üçüncü trimester (28–40. haftalar)',
  'Son düzlük: hareket takibi, kontrol sıklığı, doğum belirtileri ve hazırlık.',
  """Üçüncü trimesterde bebek hızla kilo alır, sen de daha çabuk yorulabilirsin.

## Hareket takibi
28. haftadan itibaren bebeğin hareket örüntüsünü tanı. Hareketlerde **belirgin azalma** fark edersen beklemeden doğumhaneyi ara; sabahı bekleme.

## Kontroller
Kontroller sıklaşır; tansiyon, idrar ve bebeğin büyümesi izlenir. Boğmaca aşısı genellikle 27–36. haftalar arasında önerilir.

## Doğum belirtileri
- Düzenli ve giderek sıklaşan kasılmalar (5 dakikada bir, 1 dakika süren, 1 saattir)
- Su gelmesi
- Nişan (kanlı mukus)

## Hazırlık
Hastane çantası, ulaşım planı ve doğum tercihlerini 36. haftaya kadar tamamlamak içini rahatlatır.

⚠️ Kanama, şiddetli baş ağrısı, görme bozukluğu, ani yüz/el şişliği ya da şiddetli karın ağrısında beklemeden başvur."""),
 ('The third trimester (weeks 28–40)',
  'The home stretch: movement tracking, check-ups, signs of labour and getting ready.',
  """In the third trimester your baby gains weight quickly and you may tire more easily.

## Tracking movements
From week 28, get to know your baby's movement pattern. If you notice **clearly fewer movements**, call your maternity unit right away — don't wait until morning.

## Check-ups
Visits become more frequent; blood pressure, urine and growth are monitored. The whooping cough vaccine is usually offered between weeks 27–36.

## Signs of labour
- Regular contractions getting closer (every 5 minutes, lasting 1 minute, for 1 hour)
- Waters breaking
- A "show" (blood-stained mucus)

## Getting ready
Having your hospital bag, travel plan and birth preferences ready by week 36 brings peace of mind.

⚠️ Seek care right away for bleeding, a severe headache, vision changes, sudden swelling of face/hands or severe abdominal pain.""")),
('gebelikte-tarama-testleri', 'pregnancy-screening', 'pregnancy', PREG, '🩺', 4,
 ('Gebelikte tarama testleri rehberi',
  'İkili, üçlü/dörtlü test, NIPT, detaylı ultrason ve şeker testi: ne zaman, neden?',
  """Tarama testleri **risk** hesaplar, tanı koymaz. Yüksek risk çıkarsa kesin tanı için ek testler önerilir.

## Takvim
- **11–14. hafta:** İkili test + NT ultrasonu (ense kalınlığı)
- **15–20. hafta:** Üçlü/dörtlü test (ikili test yapılmadıysa)
- **10. haftadan itibaren:** NIPT (anne kanında bebek DNA'sı) — seçenek olarak
- **18–22. hafta:** Detaylı (anomali) ultrason
- **24–28. hafta:** Şeker yükleme testi

## Sonuçları konuşurken
Hangi testin neyi taradığını, yanlış pozitif/negatif olasılığını ve sonraki adımları hekiminle konuş. Karar her zaman senindir.

**İpucu:** Uygulamadaki randevu takvimi bu haftaları senin tarihlerine göre hesaplar."""),
 ('A guide to pregnancy screening tests',
  'Combined test, triple/quad, NIPT, anomaly scan and glucose test: when and why?',
  """Screening tests estimate **risk**; they don't diagnose. If the risk is high, further tests are offered for a definite answer.

## Timeline
- **Weeks 11–14:** Combined test + NT scan
- **Weeks 15–20:** Triple/quad test (if no combined test)
- **From week 10:** NIPT (baby's DNA in mother's blood) — optional
- **Weeks 18–22:** Anomaly scan
- **Weeks 24–28:** Glucose tolerance test

## Discussing results
Ask what each test screens for, the chance of false positives/negatives and the next steps. The decision is always yours.

**Tip:** The app's appointment planner works out these weeks from your dates.""")),
('dogum-sonrasi-ilk-haftalar', 'first-weeks-after-birth', 'pregnancy', PREG, '👶', 4,
 ('Doğum sonrası ilk haftalar',
  'Lohusalık döneminde vücut, ruh hâli ve ne zaman yardım istemeli.',
  """Doğumdan sonraki ilk 6 hafta (lohusalık) bedenin ve hayatın yeniden düzenlendiği bir dönemdir.

## Bedenin
- **Loşi (lohusa kanaması):** Birkaç hafta sürer, giderek açılır ve azalır
- Rahim kasılmaları özellikle emzirirken hissedilebilir
- Dikiş varsa temiz ve kuru tutmak önemli

## Ruh hâlin
İlk 2 hafta duygusal dalgalanma ("lohusa hüznü") çok sık görülür. **2 haftadan uzun süren** çökkünlük, kaygı ya da bebeğe bağlanmada zorluk lohusalık depresyonu olabilir; tedavisi vardır.

## Hemen başvur
- Saatte bir pedi dolduran kanama ya da büyük pıhtılar
- Ateş, kötü kokulu akıntı
- Bacakta tek taraflı şişlik-ağrı, nefes darlığı, göğüs ağrısı
- Şiddetli baş ağrısı ya da görme bozukluğu
- Kendine ya da bebeğe zarar verme düşünceleri (112)"""),
 ('The first weeks after birth',
  'Your body, your mood and when to ask for help in the postnatal period.',
  """The first 6 weeks after birth are a time when your body and life reset.

## Your body
- **Lochia (postnatal bleeding):** lasts a few weeks, getting lighter and less
- You may feel cramps, especially while breastfeeding
- Keep any stitches clean and dry

## Your mood
Emotional ups and downs in the first 2 weeks ("baby blues") are very common. Low mood, anxiety or difficulty bonding **lasting more than 2 weeks** may be postnatal depression — it's treatable.

## Get help right away for
- Bleeding that soaks a pad an hour or large clots
- Fever or foul-smelling discharge
- One-sided leg swelling/pain, breathlessness or chest pain
- A severe headache or vision changes
- Thoughts of harming yourself or your baby (emergency services)""")),
('perimenopozda-ruh-hali', 'perimenopause-mood', 'perimenopause', PERI, '🌦️', 3,
 ('Perimenopozda ruh hâli ve kaygı',
  'Hormon dalgalanmaları duyguları nasıl etkiler, neler iyi gelir, ne zaman destek almalı?',
  """Perimenopozda östrojenin iniş çıkışları **kaygı, sinirlilik, ani ağlama ve çökkünlük** ile ilişkili olabilir. Uykusuzluk ve sıcak basmaları bu belirtileri ağırlaştırır.

## Neler iyi gelir?
- Düzenli uyku ve hareket
- Kafein ve alkolü azaltmak
- Nefes egzersizleri ve gevşeme
- Sevdiklerinle konuşmak, bu dönemi anlatmak

## Tedavi seçenekleri
Hormon tedavisi bazı kişilerde ruh hâli belirtilerini de rahatlatabilir; bilişsel davranışçı terapi ve gerekirse antidepresanlar diğer seçeneklerdir. Hangisinin uygun olduğuna hekiminle birlikte karar ver.

**İpucu:** Ruh hâlini sıcak basmaları ve uykuyla birlikte kaydetmek, bağlantıları görmeni sağlar.

⚠️ Kendine zarar verme düşüncelerin olursa beklemeden 112'yi ara."""),
 ('Mood and anxiety in perimenopause',
  'How hormone swings affect emotions, what helps and when to get support.',
  """In perimenopause, swings in estrogen can be linked to **anxiety, irritability, sudden tears and low mood**. Poor sleep and hot flashes make these worse.

## What helps
- Regular sleep and movement
- Cutting back on caffeine and alcohol
- Breathing and relaxation exercises
- Talking with people close to you about this stage

## Treatment options
Hormone therapy can ease mood symptoms for some people; cognitive behavioural therapy and, if needed, antidepressants are other options. Decide together with your doctor.

**Tip:** Logging mood alongside hot flashes and sleep helps you spot links.

⚠️ If you have thoughts of harming yourself, call emergency services right away.""")),
('perimenopozda-kemik-sagligi', 'bone-health-perimenopause', 'perimenopause', PERI, '🦴', 3,
 ('Perimenopozda kemik ve kalp sağlığı',
  'Östrojen azaldıkça kemik yoğunluğu ve kalp sağlığı için neler yapabilirsin?',
  """Östrojen kemikleri ve damarları korur. Menopoza geçişte azalınca **kemik kaybı hızlanır** ve kalp-damar riski artar.

## Kemikler için
- Haftada birkaç gün yük bindiren egzersiz (tempolu yürüyüş, dans) ve kuvvet çalışması
- Kalsiyumdan zengin beslenme (süt ürünleri, yeşil yapraklılar, susam)
- D vitamini düzeyini hekiminle değerlendirmek
- Sigarayı bırakmak, alkolü sınırlamak

## Kalp için
Tansiyon, kolesterol ve kan şekerini düzenli kontrol ettir. Uygulamadaki tansiyon ve kilo kaydı kontrollerde işine yarar.

## Kemik yoğunluğu ölçümü
Risk faktörlerin (erken menopoz, kırık öyküsü, düşük kilo, uzun süreli kortizon) varsa ölçümün zamanlamasını hekiminle konuş."""),
 ('Bone and heart health in perimenopause',
  'What you can do for bone density and heart health as estrogen falls.',
  """Estrogen protects bones and blood vessels. As it falls around menopause, **bone loss speeds up** and heart risk rises.

## For your bones
- Weight-bearing exercise (brisk walking, dancing) and strength training a few days a week
- Calcium-rich foods (dairy, leafy greens, sesame)
- Have your vitamin D checked with your doctor
- Stop smoking, limit alcohol

## For your heart
Get your blood pressure, cholesterol and blood sugar checked regularly. Logging blood pressure and weight in the app helps at check-ups.

## Bone density scan
If you have risk factors (early menopause, past fractures, low weight, long-term steroids), ask your doctor when to have one.""")),
('hormon-tedavisi-sorular', 'hrt-questions', 'perimenopause', PERI, '💊', 4,
 ('Hormon tedavisi (HRT): sık sorulanlar',
  'Kimler için uygun, faydaları, riskleri ve hekime sorulacak sorular.',
  """Hormon tedavisi (HRT), **sıcak basmaları ve gece terlemeleri** için en etkili tedavilerden biridir; vajinal kuruluk, uyku ve kemik sağlığına da faydası olabilir.

## Kimler için uygun?
Karar kişiye özeldir. Meme kanseri, pıhtı, inme, ciddi karaciğer hastalığı öyküsü ya da açıklanamayan vajinal kanama varsa genellikle uygun olmayabilir ya da özel değerlendirme gerekir.

## Riskler
Riskler yaşa, menopozdan bu yana geçen süreye, kullanılan hormon türüne ve yoluna (hap, bant, jel) göre değişir. Rahmi olanlarda östrojenin yanında progestojen de kullanılır.

## Hekime sorulabilecekler
- Benim için faydası ve riski ne?
- Hangi form ve doz, ne kadar süre?
- Hormon dışı seçenekler neler?
- Ne sıklıkla kontrol gerekir?

**İpucu:** Uygulamadaki doktor raporu belirtilerini tek sayfada gösterir."""),
 ('Hormone therapy (HRT): common questions',
  'Who it suits, benefits, risks and questions to ask your doctor.',
  """Hormone therapy (HRT) is one of the most effective treatments for **hot flashes and night sweats**; it may also help vaginal dryness, sleep and bone health.

## Who is it for?
It's a personal decision. A history of breast cancer, blood clots, stroke, serious liver disease or unexplained vaginal bleeding usually means it may not be suitable or needs special assessment.

## Risks
Risks depend on age, time since menopause, the type of hormone and how it's taken (pill, patch, gel). If you have a womb, a progestogen is used alongside estrogen.

## Questions to ask
- What are the benefits and risks for me?
- Which form and dose, for how long?
- What are the non-hormonal options?
- How often do I need check-ups?

**Tip:** The app's doctor report shows your symptoms on one page.""")),
('kaygi-ve-nefes', 'anxiety-and-breathing', 'mental', ALL, '🫁', 3,
 ('Kaygı anında 3 dakikalık nefes',
  'Kalp çarpıntısı ve gerginlik anında sinir sistemini sakinleştiren basit teknikler.',
  """Kaygı anında nefes hızlanır ve yüzeyselleşir. **Nefesi yavaşlatmak**, özellikle nefes verişi uzatmak, sinir sistemine "güvendeyim" sinyali gönderir.

## Kutu nefes (4-4-4-4)
4 saniye nefes al, 4 tut, 4 ver, 4 bekle. 4–6 tur tekrarla.

## Uzun nefes verme (4-6)
4 saniyede al, 6 saniyede ver. Sıcak basmalarında ve uykuya dalarken de işe yarar.

## 5-4-3-2-1
Gördüğün 5, dokunduğun 4, duyduğun 3, kokladığın 2, tattığın 1 şeyi say.

Uygulamadaki **Rahatla** bölümünde sesli rehberli nefes egzersizleri var.

Kaygı günlük hayatını uzun süre zorluyorsa bir uzmandan destek almak çok değerlidir. Göğüs ağrısı, bayılma ya da nefes darlığı geçmiyorsa acile başvur."""),
 ('A 3-minute breath for anxious moments',
  'Simple techniques to calm your nervous system when your heart races and you feel tense.',
  """When you're anxious, breathing gets fast and shallow. **Slowing your breath** — especially making the out-breath longer — tells your nervous system you're safe.

## Box breathing (4-4-4-4)
Breathe in for 4, hold for 4, out for 4, wait for 4. Repeat 4–6 rounds.

## Long exhale (4-6)
In for 4, out for 6. It also helps with hot flashes and falling asleep.

## 5-4-3-2-1
Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.

The app's **Relief** section has voice-guided breathing exercises.

If anxiety makes daily life hard for a long time, professional support really helps. Seek urgent care for chest pain, fainting or breathlessness that doesn't pass.""")),
]

# (topic, modes, sort, slug_tr, slug_en, title_tr, title_en, [(emoji, bg, tr, en)])
STORIES_MORE = [
 ('period101', CYC, 3, 'regl-gecikmesi', 'late-period', 'Regl gecikmesi', 'Late period', [
   ('⏳', '#EFE7FD', 'Birkaç günlük kayma çoğu zaman normaldir.', 'A few days’ shift is usually normal.'),
   ('😮‍💨', '#E8EAFD', 'Stres, uyku ve yolculuk ovulasyonu geciktirebilir.', 'Stress, sleep and travel can delay ovulation.'),
   ('🧪', '#FDE9EC', 'İlişki olduysa, regl beklenen günden itibaren test güvenilirdir.', 'If you’ve had sex, a test from your due day is reliable.'),
   ('🩺', '#E5F5EC', '3 aydır regl yoksa hekimine danış.', 'No period for 3 months? See your doctor.')]),
 ('period101', CYC + PERI, 4, 'agir-regl-kanamasi', 'heavy-periods', 'Ağır kanama', 'Heavy bleeding', [
   ('🩸', '#FDE9EC', 'Saatte bir ped değiştirmek ağır kanama işaretidir.', 'Changing a pad every hour is a sign of heavy bleeding.'),
   ('🔴', '#EFE7FD', '2–3 cm’den büyük pıhtılar da önemlidir.', 'Clots bigger than 2–3 cm matter too.'),
   ('😴', '#E8EAFD', 'Yorgunluk ve solukluk demir eksikliği olabilir.', 'Tiredness and paleness may mean low iron.'),
   ('🩺', '#E5F5EC', 'Tedavisi var: kayıtlarını hekimine göster.', 'It’s treatable — show your logs to your doctor.')]),
 ('pms', CYC, 3, 'pmdd', 'pmdd', 'PMS mi, PMDD mi?', 'PMS or PMDD?', [
   ('🌧️', '#E8EAFD', 'PMDD, regl öncesi ağır ruh hâli değişiklikleridir.', 'PMDD is severe mood change before your period.'),
   ('📉', '#EFE7FD', 'İş, okul ve ilişkileri bozuyorsa önemlidir.', 'It matters when it disrupts work, school or relationships.'),
   ('📝', '#E5F5EC', '2 döngü ruh hâlini kaydet, hekimine göster.', 'Log your mood for 2 cycles and show your doctor.'),
   ('💜', '#FDE9EC', 'Terapi ve tedavi seçenekleri etkilidir.', 'Therapy and treatments work.')]),
 ('nutrition', TTC_PREG, 3, 'folik-asit', 'folic-acid', 'Folik asit', 'Folic acid', [
   ('🥬', '#E5F5EC', 'Folik asit nöral tüp defekti riskini azaltır.', 'Folic acid lowers the risk of neural tube defects.'),
   ('📅', '#EFE7FD', 'Gebelikten en az 1 ay önce başlanması önerilir.', 'Start at least 1 month before pregnancy.'),
   ('🧑‍⚕️', '#E8EAFD', 'Doz için hekimine danış.', 'Ask your doctor about the dose.'),
   ('⏰', '#FDE9EC', 'Uygulamada günlük hatırlatıcı kurabilirsin.', 'Set a daily reminder in the app.')]),
 ('partner', ['ttc'], 3, 'ovulasyon-testleri', 'ovulation-tests', 'Ovulasyon testi', 'Ovulation tests', [
   ('🧪', '#EFE7FD', 'Test, LH hormonundaki artışı ölçer.', 'The test detects the LH surge.'),
   ('📆', '#E8EAFD', 'Döngü uzunluğundan 17 çıkar: başlangıç günün.', 'Subtract 17 from your cycle length to find your start day.'),
   ('🌗', '#FDE9EC', 'Çizgi kontrol kadar koyuysa pozitif.', 'Positive when the line is as dark as control.'),
   ('💧', '#E5F5EC', 'Akıntıyı da kaydet: yumurta akı kıvamı yakın demek.', 'Log fluid too: egg-white means close.')]),
 ('forYou', PREG, 3, 'ikinci-trimester', 'second-trimester', '2. trimester', '2nd trimester', [
   ('🌼', '#E5F5EC', 'Bulantı genelde azalır, enerji geri gelir.', 'Nausea usually eases and energy returns.'),
   ('🦶', '#EFE7FD', 'İlk hareketler 18–22. haftalarda hissedilir.', 'First movements come around weeks 18–22.'),
   ('🩺', '#E8EAFD', 'Detaylı ultrason 18–22, şeker testi 24–28. hafta.', 'Anomaly scan 18–22, glucose test 24–28.'),
   ('⚠️', '#FDE9EC', 'Kanama ya da su gelmesinde beklemeden başvur.', 'Bleeding or leaking fluid? Seek care right away.')]),
 ('forYou', PREG, 4, 'gebelikte-tarama-testleri', 'pregnancy-screening', 'Tarama testleri', 'Screening tests', [
   ('🩺', '#E8EAFD', 'Tarama testleri risk hesaplar, tanı koymaz.', 'Screening estimates risk; it doesn’t diagnose.'),
   ('📅', '#EFE7FD', 'İkili test + NT: 11–14. hafta.', 'Combined test + NT: weeks 11–14.'),
   ('🔬', '#E5F5EC', 'Detaylı ultrason: 18–22. hafta.', 'Anomaly scan: weeks 18–22.'),
   ('💬', '#FDE9EC', 'Sonuçları ve seçenekleri hekiminle konuş.', 'Talk through results and options with your doctor.')]),
 ('birthPrep', PREG, 2, 'ucuncu-trimester', 'third-trimester', 'Son düzlük', 'The home stretch', [
   ('🍉', '#E5F5EC', '28. haftadan itibaren hareketleri tanı.', 'From week 28, get to know the movements.'),
   ('📉', '#FDE9EC', 'Hareket belirgin azalırsa beklemeden ara.', 'Clearly fewer movements? Call right away.'),
   ('⏱️', '#E8EAFD', '5-1-1: 5 dakikada bir, 1 dakika, 1 saattir.', '5-1-1: every 5 min, lasting 1 min, for 1 hour.'),
   ('🎒', '#EFE7FD', 'Çantayı 36. haftaya kadar hazırla.', 'Have your bag ready by week 36.')]),
 ('sleep', PREG, 2, 'dogum-sonrasi-ilk-haftalar', 'first-weeks-after-birth', 'Lohusalık', 'After birth', [
   ('👶', '#EFE7FD', 'İlk 6 hafta beden ve hayat yeniden düzenlenir.', 'The first 6 weeks are a reset for body and life.'),
   ('🌧️', '#E8EAFD', 'İlk 2 haftadaki hüzün çok sık görülür.', 'Low mood in the first 2 weeks is very common.'),
   ('💜', '#FDE9EC', '2 haftadan uzun sürerse destek al; tedavisi var.', 'Lasting over 2 weeks? Get support — it’s treatable.'),
   ('⚠️', '#E5F5EC', 'Ağır kanama, ateş ya da göğüs ağrısında hemen başvur.', 'Heavy bleeding, fever or chest pain? Get help now.')]),
 ('forYou', PERI, 3, 'perimenopozda-ruh-hali', 'perimenopause-mood', 'Ruh hâli', 'Mood', [
   ('🌦️', '#E8EAFD', 'Hormon dalgalanmaları kaygı ve sinirlilik yapabilir.', 'Hormone swings can bring anxiety and irritability.'),
   ('😴', '#EFE7FD', 'Uykusuzluk ve sıcak basması bunu ağırlaştırır.', 'Poor sleep and hot flashes make it worse.'),
   ('🫁', '#E5F5EC', 'Nefes egzersizi ve hareket iyi gelir.', 'Breathing and movement help.'),
   ('🩺', '#FDE9EC', 'Tedavi seçeneklerini hekiminle konuş.', 'Discuss treatment options with your doctor.')]),
 ('exercise', PERI, 3, 'perimenopozda-kemik-sagligi', 'bone-health-perimenopause', 'Kemik sağlığı', 'Bone health', [
   ('🦴', '#EFE7FD', 'Östrojen azalınca kemik kaybı hızlanır.', 'Bone loss speeds up as estrogen falls.'),
   ('🚶‍♀️', '#E5F5EC', 'Tempolu yürüyüş ve kuvvet çalışması korur.', 'Brisk walking and strength training protect.'),
   ('🥛', '#E8EAFD', 'Kalsiyumdan zengin beslen, D vitaminini kontrol ettir.', 'Eat calcium-rich foods; check vitamin D.'),
   ('❤️', '#FDE9EC', 'Tansiyon ve kolesterolü de takip et.', 'Track blood pressure and cholesterol too.')]),
 ('hotFlash', PERI, 2, 'hormon-tedavisi-sorular', 'hrt-questions', 'Hormon tedavisi', 'Hormone therapy', [
   ('💊', '#EFE7FD', 'HRT, sıcak basmaları için en etkili seçeneklerden biri.', 'HRT is one of the most effective options for hot flashes.'),
   ('⚖️', '#E8EAFD', 'Fayda ve risk kişiye göre değişir.', 'Benefits and risks depend on you.'),
   ('🌿', '#E5F5EC', 'Hormon dışı seçenekler de var.', 'Non-hormonal options exist too.'),
   ('📝', '#FDE9EC', 'Soru listeni ve raporunu hekimine götür.', 'Take your questions and report to your doctor.')]),
 ('sleep', ALL, 3, 'kaygi-ve-nefes', 'anxiety-and-breathing', '3 dakikalık nefes', '3-minute breath', [
   ('🫁', '#E8EAFD', 'Nefesi yavaşlatmak sinir sistemini sakinleştirir.', 'Slowing your breath calms your nervous system.'),
   ('⬜', '#EFE7FD', 'Kutu nefes: 4 al, 4 tut, 4 ver, 4 bekle.', 'Box breathing: in 4, hold 4, out 4, wait 4.'),
   ('🌬️', '#E5F5EC', 'Uzun nefes verme: 4 al, 6 ver.', 'Long exhale: in 4, out 6.'),
   ('🧘‍♀️', '#FDE9EC', 'Rahatla bölümünde sesli rehber seni bekliyor.', 'Voice guides wait for you in Relief.')]),
]
