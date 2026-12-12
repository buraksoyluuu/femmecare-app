-- 12 Aralık 3. paket: boş/zayıf kategoriler için 19 makale (TR/EN) TASLAK. ⚕️ Hekim onayıyla yayına alınır.
-- Kaynak: scripts/demo_content/articles_gap.py
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pelvik-taban-egzersizleri', 'tr', 'exercise', '{cycle,ttc,pregnancy,perimenopause}'::public.tracking_mode[], 'Pelvik taban egzersizleri (Kegel)', 'Gebelikte, doğum sonrasında ve perimenopozda idrar kaçırmayı önlemeye yardımcı basit bir rutin.', 'Pelvik taban kasları mesaneyi, rahmi ve bağırsağı destekler. Gebelik, doğum ve hormon değişimleri bu kasları zayıflatabilir; düzenli egzersiz idrar kaçırma riskini azaltır.

## Nasıl yapılır?
- Gazı ve idrarı tutuyormuş gibi kasları içe ve yukarı doğru sık.
- **3–5 saniye** tut, aynı süre gevşet.
- 10 tekrar, günde 3 kez. Zamanla tutma süresini 10 saniyeye çıkar.
- Nefesini tutma; karın, kalça ve uyluk kaslarını gevşek bırak.

## Dikkat
- İdrar yaparken egzersiz yapma; mesanenin tam boşalmasını engelleyebilir.
- Ağrı olursa ya da 3 ayda iyileşme görmezsen bir pelvik taban fizyoterapistine danış.

**İpucu:** Kegel sayacını uygulamadan açabilirsin.', 3, '🧘', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pelvic-floor-exercises', 'en', 'exercise', '{cycle,ttc,pregnancy,perimenopause}'::public.tracking_mode[], 'Pelvic floor exercises (Kegels)', 'A simple routine that helps prevent leaks in pregnancy, after birth and in perimenopause.', 'Your pelvic floor muscles support the bladder, uterus and bowel. Pregnancy, birth and hormone changes can weaken them; regular exercise lowers the risk of leaking urine.

## How to do them
- Squeeze in and up as if holding in wind and urine.
- Hold **3–5 seconds**, relax for the same time.
- 10 reps, 3 times a day. Build up to 10-second holds.
- Keep breathing; leave your belly, buttocks and thighs relaxed.

## Good to know
- Don''t do them while peeing — it can stop your bladder emptying fully.
- If it hurts or nothing improves after 3 months, see a pelvic floor physiotherapist.

**Tip:** You can open the Kegel counter from the app.', 3, '🧘', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('kemik-sagligi-kalsiyum-d-vitamini', 'tr', 'nutrition', '{cycle,pregnancy,perimenopause}'::public.tracking_mode[], 'Kemik sağlığı: kalsiyum ve D vitamini', 'Her yaşta güçlü kemikler için günlük ihtiyaç, iyi kaynaklar ve takviye ne zaman gerekir?', 'Kemik kütlesi 30''lu yaşlara kadar birikir; sonrasında korunması gerekir. Gebelik, emzirme ve menopoza geçiş kemikler için önemli dönemlerdir.

## Günlük ihtiyaç (yetişkin)
- **Kalsiyum:** yaklaşık 1000 mg (50 yaş üstü kadınlarda 1200 mg)
- **D vitamini:** yaklaşık 600 IU; eksiklik varsa hekimin önerdiği doz

## İyi kaynaklar
Süt, yoğurt, peynir, kemikli konserve balık, koyu yeşil yapraklılar, susam/tahin, kalsiyumla zenginleştirilmiş içecekler. D vitamini için öğle saatlerinde kısa süre güneş ve yağlı balık.

## Takviye
Besinle yetersiz kalıyorsa takviye düşünülebilir. Gebelikte D vitamini desteği yaygın olarak önerilir; dozu hekiminle belirle. Kalsiyum takviyesini demir takviyesiyle aynı saatte alma.

Ağırlık taşıyan egzersiz (yürüyüş, merdiven, direnç çalışması) kemikleri güçlendirir.', 3, '🥛', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('calcium-and-vitamin-d', 'en', 'nutrition', '{cycle,pregnancy,perimenopause}'::public.tracking_mode[], 'Bone health: calcium and vitamin D', 'Daily needs, good sources and when a supplement makes sense — at every age.', 'Bone mass builds until your 30s and needs protecting after that. Pregnancy, breastfeeding and the menopause transition are key times for bones.

## Daily needs (adults)
- **Calcium:** about 1000 mg (1200 mg for women over 50)
- **Vitamin D:** about 600 IU; if you''re deficient, the dose your doctor advises

## Good sources
Milk, yogurt, cheese, canned fish with bones, dark leafy greens, sesame/tahini, calcium-fortified drinks. For vitamin D: short midday sun exposure and oily fish.

## Supplements
If food isn''t enough, a supplement may help. Vitamin D is commonly recommended in pregnancy — agree the dose with your doctor. Don''t take calcium at the same time as iron.

Weight-bearing exercise (walking, stairs, strength work) also strengthens bones.', 3, '🥛', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('perimenopozda-beslenme', 'tr', 'nutrition', '{perimenopause}'::public.tracking_mode[], 'Perimenopozda beslenme ve kilo', 'Bel çevresinde kilo artışı, kas kaybı ve sıcak basmaları için tabağında neler değişebilir?', 'Östrojen azaldıkça yağ dağılımı bel çevresine kayar, kas kütlesi azalır ve insülin duyarlılığı düşebilir. Bu dönemde küçük ama sürekli değişiklikler fark yaratır.

## Öneriler
- **Protein:** her öğünde bir avuç (yumurta, baklagil, balık, yoğurt) kas kaybını yavaşlatır.
- **Lif:** sebze, tam tahıl ve baklagiller tokluk sağlar, kan şekerini dengeler.
- **Akdeniz tipi beslenme:** zeytinyağı, balık, kuruyemiş kalp sağlığını destekler.
- **Alkol ve kafein:** bazı kişilerde sıcak basmalarını ve uykusuzluğu artırabilir; günlüğünle kendi tetikleyicilerini gör.
- **Kalsiyum ve D vitamini:** kemik kaybı bu dönemde hızlanır.

## Hareket
Haftada en az 150 dakika orta tempo hareket ve 2 gün direnç egzersizi, kilo ve kemik sağlığı için beslenme kadar önemlidir.

Hızlı ve açıklanamayan kilo değişiminde tiroit ve kan şekeri için hekimine danış.', 4, '🥗', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('perimenopause-nutrition', 'en', 'nutrition', '{perimenopause}'::public.tracking_mode[], 'Nutrition and weight in perimenopause', 'Belly weight, muscle loss and hot flushes: what can change on your plate.', 'As estrogen falls, fat shifts toward the waist, muscle mass declines and insulin sensitivity can drop. Small, steady changes make a difference.

## What helps
- **Protein:** a palmful at each meal (eggs, legumes, fish, yogurt) slows muscle loss.
- **Fiber:** vegetables, whole grains and legumes keep you full and steady blood sugar.
- **Mediterranean-style eating:** olive oil, fish and nuts support heart health.
- **Alcohol and caffeine:** can worsen hot flushes and sleep for some people — use your log to spot your triggers.
- **Calcium and vitamin D:** bone loss speeds up in this phase.

## Movement
At least 150 minutes of moderate activity a week plus 2 days of strength training matter as much as food for weight and bones.

See your doctor about rapid, unexplained weight change so thyroid and blood sugar can be checked.', 4, '🥗', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pkos-ve-gebe-kalma', 'tr', 'pcos', '{cycle,ttc}'::public.tracking_mode[], 'PKOS ve gebe kalma', 'Düzensiz ovulasyonla gebe kalmak mümkün: kayıt, yaşam tarzı ve tedavi seçenekleri.', 'PKOS''ta ovulasyon seyrek ya da düzensiz olabilir; bu gebe kalmayı zorlaştırır ama çoğu kişi destekle gebe kalır.

## Kendin neler yapabilirsin?
- Döngünü ve ovulasyon belirtilerini kaydet; düzensiz döngüde ovulasyon testleri yanıltıcı olabilir.
- Fazla kilo varsa vücut ağırlığının **%5–10''u** kadar kayıp bile ovulasyonu yeniden başlatabilir.
- Gebelikten önce folik asite başla.

## Ne zaman hekime?
Döngülerin düzensizse 12 ay beklemeden, denemeye başlarken ya da birkaç ay içinde hekimine görün. Kan şekeri, tiroit ve prolaktin bakılabilir.

## Tedavi
Ovulasyonu uyarmak için ilk seçenek genellikle **letrozol** gibi ağızdan ilaçlardır; gerekirse iğneler ya da tüp bebek planlanır. Tedaviler hekim takibinde yapılmalıdır.', 4, '🌱', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pcos-and-conceiving', 'en', 'pcos', '{cycle,ttc}'::public.tracking_mode[], 'PCOS and getting pregnant', 'Pregnancy is possible with irregular ovulation: tracking, lifestyle and treatment options.', 'With PCOS, ovulation can be infrequent or irregular. That makes conceiving harder, but most people do get pregnant with support.

## What you can do
- Track your cycle and ovulation signs; ovulation tests can mislead when cycles are irregular.
- If you carry extra weight, losing even **5–10%** can restart ovulation.
- Start folic acid before pregnancy.

## When to see a doctor
If your cycles are irregular, don''t wait 12 months — see your doctor when you start trying or within a few months. Blood sugar, thyroid and prolactin may be checked.

## Treatment
The first option to trigger ovulation is usually an oral medicine such as **letrozole**; injections or IVF may follow if needed. Treatment should be monitored by a doctor.', 4, '🌱', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pkos-yasam-tarzi', 'tr', 'pcos', '{cycle,ttc,perimenopause}'::public.tracking_mode[], 'PKOS''ta yaşam tarzı ve insülin direnci', 'Beslenme, hareket ve uyku PKOS belirtilerini nasıl etkiler; hangi kontroller düzenli yapılmalı?', 'PKOS''lu kişilerin çoğunda kilodan bağımsız olarak insülin direnci görülür. İnsülin yüksekliği androjenleri artırarak döngü düzensizliği, akne ve tüylenmeyi kötüleştirebilir.

## İşe yarayanlar
- **Hareket:** haftada en az 150 dakika orta tempo; direnç egzersizi insülin duyarlılığını artırır.
- **Beslenme:** tek bir "PKOS diyeti" yok; lifli, işlenmemiş, dengeli öğünler ve şekerli içeceklerden uzak durmak yeterli bir başlangıç.
- **Uyku ve stres:** kötü uyku iştahı ve kan şekerini bozar.

## Düzenli kontroller
- Kan şekeri (HbA1c ya da şeker yükleme testi), kolesterol ve tansiyon
- Ruh hali: PKOS''ta kaygı ve depresyon daha sık; konuşmaktan çekinme
- 3 aydan uzun regl olmama durumunda rahim iç zarının korunması için hekime başvur

Metformin gibi ilaçlar bazı kişilere önerilebilir; karar hekimle verilir.', 4, '🔄', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pcos-lifestyle', 'en', 'pcos', '{cycle,ttc,perimenopause}'::public.tracking_mode[], 'PCOS: lifestyle and insulin resistance', 'How food, movement and sleep affect PCOS symptoms — and which checks to keep up with.', 'Many people with PCOS have insulin resistance, whatever their weight. High insulin raises androgens, which can worsen irregular cycles, acne and hair growth.

## What helps
- **Movement:** at least 150 minutes of moderate activity a week; strength training improves insulin sensitivity.
- **Food:** there''s no single "PCOS diet" — fiber-rich, minimally processed, balanced meals and avoiding sugary drinks are a good start.
- **Sleep and stress:** poor sleep disrupts appetite and blood sugar.

## Regular checks
- Blood sugar (HbA1c or a glucose tolerance test), cholesterol and blood pressure
- Mood: anxiety and depression are more common with PCOS — do speak up
- No period for more than 3 months: see your doctor to protect the womb lining

Medicines such as metformin may be offered to some people; decide together with your doctor.', 4, '🔄', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pkos-ve-gebelik', 'tr', 'pcos', '{pregnancy}'::public.tracking_mode[], 'PKOS ve gebelik: nelere dikkat?', 'PKOS''ta gebelik şekeri ve tansiyon riski daha yüksek; erken tarama ve takip neden önemli?', 'PKOS''lu kişilerin gebelikleri çoğunlukla sorunsuz geçer; yine de bazı riskler biraz daha yüksektir:

- Gebelik şekeri (gestasyonel diyabet)
- Gebelikte yüksek tansiyon ve preeklampsi
- Erken doğum

## Takip
- Gebelik şekeri taraması çoğu zaman **erken** (ilk kontrollerde ya da 20. haftadan önce) yapılır ve 24–28. haftada tekrarlanır.
- Tansiyonunu her kontrolde ölçtür; şiddetli baş ağrısı, görme bozukluğu ya da ani şişlikte beklemeden başvur.
- Gebelikte metformin kullanımı kişiye göre değerlendirilir; ilacını kendi başına bırakma ya da başlama.

## Senin yapabileceklerin
Önerilen kilo artışı aralığında kalmak, düzenli hareket ve dengeli beslenme riskleri azaltır. Bu bilgileri hekiminle paylaş ki takip planı buna göre yapılsın.', 4, '🤰', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pcos-and-pregnancy', 'en', 'pcos', '{pregnancy}'::public.tracking_mode[], 'PCOS and pregnancy: what to watch', 'Gestational diabetes and blood pressure risks are higher with PCOS — why early screening matters.', 'Most pregnancies with PCOS go smoothly, but some risks are a little higher:

- Gestational diabetes
- High blood pressure and pre-eclampsia
- Preterm birth

## Follow-up
- Gestational diabetes screening is often done **early** (at your first visits or before 20 weeks) and repeated at 24–28 weeks.
- Have your blood pressure checked at every visit; with a severe headache, vision changes or sudden swelling, get care right away.
- Metformin in pregnancy is decided case by case — don''t stop or start it on your own.

## What you can do
Staying within the recommended weight-gain range, regular movement and balanced meals lower these risks. Tell your doctor you have PCOS so your care plan reflects it.', 4, '🤰', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pkos-dogum-sonrasi', 'tr', 'pcos', '{pregnancy}'::public.tracking_mode[], 'PKOS''ta doğum sonrası: döngü ve uzun vadeli sağlık', 'Doğumdan sonra döngüler, emzirme ve gebelik şekeri geçirdiysen yapılması gereken kontrol.', 'Doğumdan sonra PKOS ortadan kalkmaz; döngülerin yine düzensiz olabilir.

## Emzirme
PKOS''lu bazı annelerde süt miktarı daha az olabilir. Erken dönemde sık emzirme ve bir emzirme danışmanından destek almak yardımcı olur.

## Gebelik şekeri geçirdiysen
Doğumdan **4–12 hafta** sonra şeker yükleme testi yapılması ve sonrasında 1–3 yılda bir kan şekeri kontrolü önerilir. PKOS ve gebelik şekeri birlikte ileride tip 2 diyabet riskini artırır.

## Döngü
Emzirme regli geciktirebilir. Emzirmiyorsan ve doğumdan 3 ay sonra hâlâ regl olmadıysan hekimine danış.

Doğum kontrolü için emzirmeye uygun yöntemleri hekiminle konuş.', 3, '🍼', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pcos-after-birth', 'en', 'pcos', '{pregnancy}'::public.tracking_mode[], 'PCOS after birth: cycles and long-term health', 'Cycles after birth, breastfeeding, and the check you need if you had gestational diabetes.', 'PCOS doesn''t go away after birth; your cycles may be irregular again.

## Breastfeeding
Some parents with PCOS have a lower milk supply. Frequent early feeds and support from a lactation consultant help.

## If you had gestational diabetes
A glucose tolerance test **4–12 weeks** after birth, then a blood sugar check every 1–3 years, is recommended. PCOS plus gestational diabetes raises the later risk of type 2 diabetes.

## Your cycle
Breastfeeding can delay periods. If you''re not breastfeeding and still have no period 3 months after birth, see your doctor.

Ask your doctor about contraception that is compatible with breastfeeding.', 3, '🍼', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pkos-ve-40-yas', 'tr', 'pcos', '{perimenopause}'::public.tracking_mode[], 'PKOS ve 40''lı yaşlar', 'Yaşla döngüler düzelebilir ama metabolik riskler sürer: perimenopozda PKOS''u yönetmek.', 'PKOS ömür boyu süren bir durumdur ama belirtileri yaşla değişir. 40''lı yaşlarda androjenler azalır, birçok kişide döngüler daha düzenli hale gelir.

## Değişmeyenler
- İnsülin direnci, tip 2 diyabet ve kalp-damar riski devam eder; yıllık kan şekeri, kolesterol ve tansiyon kontrolü önemlidir.
- Uzun süre regl olmamak rahim iç zarının kalınlaşmasına yol açabilir. **3 aydan uzun** regl görmemen ya da düzensiz, ağır kanaman varsa hekime başvur.

## Perimenopozla karışabilir
Düzensiz kanama, uyku sorunları ve ruh hali değişimleri hem PKOS hem perimenopozda görülebilir. Belirtilerini kaydetmek hekiminin ayırt etmesini kolaylaştırır.

Hormon tedavisi düşünülüyorsa PKOS''u ve metabolik değerlerini hekiminle birlikte değerlendir.', 3, '🍂', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pcos-in-your-40s', 'en', 'pcos', '{perimenopause}'::public.tracking_mode[], 'PCOS in your 40s', 'Cycles may settle with age, but metabolic risks remain: managing PCOS in perimenopause.', 'PCOS is lifelong, but its symptoms change with age. Androgens fall in your 40s and for many people cycles become more regular.

## What stays the same
- Insulin resistance, type 2 diabetes and heart risk continue; yearly blood sugar, cholesterol and blood pressure checks matter.
- Long gaps without a period can thicken the womb lining. See your doctor if you go **more than 3 months** without a period or have irregular, heavy bleeding.

## Easy to mix up with perimenopause
Irregular bleeding, sleep problems and mood changes happen in both. Logging your symptoms helps your doctor tell them apart.

If you''re considering hormone therapy, review your PCOS and metabolic results with your doctor.', 3, '🍂', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('dogum-kontrol-yontemleri', 'tr', 'fertility', '{cycle,perimenopause}'::public.tracking_mode[], 'Doğum kontrol yöntemlerine genel bakış', 'Spiral, çubuk, hap, kondom ve acil kontrasepsiyon: etkinlik ve kime uygun?', 'Doğru yöntem; sağlığına, yaşına, gebelik planına ve tercihlerine göre değişir.

## Gerçek hayatta etkinlik (tipik kullanım)
- **Rahim içi araç (spiral) ve deri altı çubuk:** %99''un üzerinde; yıllarca etkili, unutma riski yok
- **Hap, bant, halka:** yaklaşık %93; her gün ya da düzenli kullanım gerekir
- **Kondom:** yaklaşık %87; cinsel yolla bulaşan enfeksiyonlardan da korur
- **Takvim/doğurganlık takibi:** tek başına daha az güvenilir

⚠️ Bu uygulamadaki doğurganlık tahminleri doğum kontrol yöntemi değildir.

## Acil kontrasepsiyon
Korunmasız ilişki sonrası mümkün olan en kısa sürede: hap (ilaca göre 72–120 saat içinde) ya da 5 gün içinde takılan bakırlı spiral.

## Kimler dikkat etmeli?
Östrojenli yöntemler; migren (auralı), sigara içen 35 yaş üstü kişiler ve pıhtı öyküsü olanlar için uygun olmayabilir. Hekiminle birlikte seç.', 4, '🛡️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('contraception-overview', 'en', 'fertility', '{cycle,perimenopause}'::public.tracking_mode[], 'Contraception: an overview', 'IUD, implant, pill, condoms and emergency contraception: how well they work and who they suit.', 'The right method depends on your health, age, pregnancy plans and preferences.

## Real-life effectiveness (typical use)
- **IUD and implant:** over 99%; work for years, nothing to remember
- **Pill, patch, ring:** about 93%; need daily or regular use
- **Condoms:** about 87%; also protect against STIs
- **Calendar/fertility tracking:** less reliable on its own

⚠️ Fertility predictions in this app are not a method of contraception.

## Emergency contraception
As soon as possible after unprotected sex: a pill (within 72–120 hours depending on the type) or a copper IUD fitted within 5 days.

## Who needs extra care?
Estrogen-containing methods may not suit people with migraine with aura, smokers over 35 or anyone with a history of clots. Choose together with your doctor.', 4, '🛡️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('perimenopozda-gebelik', 'tr', 'fertility', '{perimenopause}'::public.tracking_mode[], 'Perimenopozda gebe kalınır mı?', 'Düzensiz de olsa ovulasyon sürer: doğum kontrolüne ne zamana kadar devam etmeli?', 'Perimenopozda doğurganlık azalır ama sıfırlanmaz. Döngüler düzensizleşse de ara ara ovulasyon olur; istenmeyen gebelikler bu yaş grubunda azımsanmayacak sıklıktadır.

## Doğum kontrolü ne zamana kadar?
Genel öneri:
- **50 yaşından önce** son reglden sonra **2 yıl**
- **50 yaşından sonra** son reglden sonra **1 yıl**
boyunca korunmaya devam etmek. 55 yaşından sonra genellikle gerekmez.

## Hangi yöntem?
Hormonlu spiral hem korur hem ağır kanamayı azaltır; hormon tedavisiyle birlikte rahmi korumak için de kullanılabilir. Hormon tedavisi (HRT) tek başına doğum kontrol yöntemi değildir.

Regl gecikirse ve korunmasız ilişki olduysa gebelik testi yap; perimenopoz belirtileri erken gebelikle karışabilir.', 3, '❔', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('pregnancy-in-perimenopause', 'en', 'fertility', '{perimenopause}'::public.tracking_mode[], 'Can you get pregnant in perimenopause?', 'Ovulation continues, even if irregularly: how long to keep using contraception.', 'Fertility declines in perimenopause but doesn''t drop to zero. Even with irregular cycles you still ovulate now and then, and unplanned pregnancies are not rare at this age.

## How long to use contraception
The usual advice is to keep using it for:
- **2 years** after your last period if you''re **under 50**
- **1 year** after your last period if you''re **over 50**
It''s generally no longer needed after 55.

## Which method?
A hormonal IUD protects against pregnancy and reduces heavy bleeding; it can also protect the womb alongside HRT. HRT on its own is not contraception.

If your period is late and you''ve had unprotected sex, take a test — perimenopause symptoms can look like early pregnancy.', 3, '❔', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('dogum-sonrasi-dogurganlik', 'tr', 'fertility', '{pregnancy}'::public.tracking_mode[], 'Doğum sonrası doğurganlık ve doğum kontrolü', 'İlk reglden önce de gebe kalınabilir: emzirme ne zaman korur, hangi yöntemler uygundur?', 'Doğumdan sonra ovulasyon ilk reglden **önce** geri dönebilir; emzirmeyenlerde 3–4. haftada bile olabilir. Bu yüzden doğum kontrolünü doğumdan önce planlamak iyi olur.

## Emzirme korur mu?
Şu üç koşulun **hepsi** varsa emzirme %98''e yakın koruma sağlar:
- Bebek 6 aydan küçük
- Gece dahil yalnızca anne sütüyle besleniyor
- Henüz regl olmadın
Biri bile bozulursa başka bir yöntem gerekir.

## Uygun yöntemler
- Yalnızca progesteronlu hap, çubuk, iğne ve spiraller emzirmede güvenle kullanılabilir.
- Östrojenli yöntemler pıhtı riski nedeniyle doğumdan sonraki ilk haftalarda kullanılmaz; emziriyorsan genellikle 6. haftadan sonra değerlendirilir.
- Spiral doğumdan hemen sonra ya da 4–6. haftada takılabilir.

Lohusa kontrolünde yöntemini hekiminle konuş.', 3, '🌼', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('fertility-after-birth', 'en', 'fertility', '{pregnancy}'::public.tracking_mode[], 'Fertility and contraception after birth', 'You can get pregnant before your first period: when breastfeeding protects and which methods suit.', 'After birth, ovulation can return **before** your first period — as early as 3–4 weeks if you''re not breastfeeding. It''s worth planning contraception before the birth.

## Does breastfeeding protect?
Breastfeeding gives close to 98% protection only if **all three** apply:
- Your baby is under 6 months
- Your baby is fed only breast milk, including at night
- Your period hasn''t returned
If any one changes, you need another method.

## Suitable methods
- Progestogen-only pills, implants, injections and IUDs are safe while breastfeeding.
- Estrogen-containing methods aren''t used in the first weeks after birth because of clot risk; if breastfeeding, they''re usually considered after 6 weeks.
- An IUD can be fitted right after birth or at 4–6 weeks.

Discuss your method at your postnatal check.', 3, '🌼', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('gebelikler-arasi-sure', 'tr', 'fertility', '{pregnancy}'::public.tracking_mode[], 'Bir sonraki gebelik için ne kadar beklemeli?', 'Doğumdan sonra iki gebelik arasında önerilen süre ve nedenleri.', 'Doğumdan sonra vücudun dinlenmeye, demir ve folik asit depolarının yenilenmeye ihtiyacı vardır.

## Önerilen aralık
- Canlı doğumdan sonra yeni gebelik için **en az 18–24 ay** beklemek önerilir.
- **6 aydan kısa** aralık; erken doğum, düşük doğum ağırlığı ve anne sağlığı açısından daha risklidir.
- Sezaryen sonrası kısa aralık, yeni gebelikte rahim yırtılması riskini artırabilir; özellikle normal doğum planlanıyorsa önemlidir.

## Gebelik kaybından sonra
Erken gebelik kaybından sonra uzun süre beklemek genellikle gerekmez; fiziksel ve duygusal olarak hazır hissettiğinde denenebilir. Özel durumlarda hekimin farklı önerebilir.

## Hazırlık
Yeni gebelikten en az 1 ay önce folik asite başla, kronik hastalıklarını ve ilaçlarını hekiminle gözden geçir.', 3, '🗓️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('spacing-pregnancies', 'en', 'fertility', '{pregnancy}'::public.tracking_mode[], 'How long to wait before the next pregnancy?', 'The recommended gap between pregnancies after birth — and why.', 'After birth, your body needs time to recover and to rebuild iron and folate stores.

## Recommended gap
- After a live birth, waiting **at least 18–24 months** before the next pregnancy is advised.
- A gap **under 6 months** carries higher risks of preterm birth, low birth weight and problems for the mother.
- After a caesarean, a short gap can raise the risk of uterine rupture, especially if a vaginal birth is planned.

## After a pregnancy loss
After an early loss there''s usually no need for a long wait; you can try when you feel physically and emotionally ready. Your doctor may advise otherwise in specific cases.

## Getting ready
Start folic acid at least 1 month before conceiving, and review long-term conditions and medicines with your doctor.', 3, '🗓️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('dogum-sonrasi-ilk-regl', 'tr', 'cycle', '{pregnancy}'::public.tracking_mode[], 'Doğum sonrası ilk regl ne zaman gelir?', 'Emzirme, ilk döngülerin düzeni ve hangi kanamaların kontrol gerektirdiği.', 'İlk regl zamanı büyük ölçüde emzirmeye bağlıdır.

- **Emzirmiyorsan:** çoğunlukla doğumdan 6–8 hafta sonra
- **Yalnızca emziriyorsan:** aylarca gecikebilir; ek gıdaya geçince ya da gece emzirmeleri azalınca geri döner

İlk birkaç döngü düzensiz, normalden ağır ya da hafif olabilir; bu genellikle zamanla oturur.

⚠️ İlk reglden önce ovulasyon olabileceğinden, gebelik istemiyorsan korunmaya baştan başla.

## Ne zaman hekime?
- Bir saatte pedi tamamen ıslatan kanama ya da büyük pıhtılar
- Emzirmiyorsan doğumdan 3 ay sonra hâlâ regl olmamak
- Kötü kokulu akıntı, ateş, karın ağrısı

Döngün geri geldiğinde uygulamada döngü moduna geçebilirsin.', 3, '🔁', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('first-period-after-birth', 'en', 'cycle', '{pregnancy}'::public.tracking_mode[], 'When does your period return after birth?', 'Breastfeeding, early cycles, and which bleeding needs a check.', 'When your first period comes back depends mostly on breastfeeding.

- **Not breastfeeding:** usually 6–8 weeks after birth
- **Exclusively breastfeeding:** can be delayed for months; it often returns when solids start or night feeds drop

The first few cycles may be irregular, heavier or lighter than before; this usually settles.

⚠️ You can ovulate before your first period, so start contraception early if you don''t want another pregnancy yet.

## When to see a doctor
- Soaking a pad in an hour, or large clots
- No period 3 months after birth if you''re not breastfeeding
- Foul-smelling discharge, fever or belly pain

When your cycle returns, you can switch the app to cycle mode.', 3, '🔁', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('lohusa-kanamasi', 'tr', 'cycle', '{pregnancy}'::public.tracking_mode[], 'Lohusa kanaması (loşia): normal olan ne?', 'Doğumdan sonraki 6 haftada kanamanın seyri ve acil işaretler.', 'Doğumdan sonra rahim iç yüzeyi iyileşirken kanama ve akıntı olur; normal doğumda da sezaryende de görülür.

## Olağan seyir
- **İlk günler:** parlak kırmızı, ped dolabilir, küçük pıhtılar olabilir
- **1–2. hafta:** pembe-kahverengiye döner, azalır
- **2–6. hafta:** sarımsı-beyaz akıntı

Emzirirken ya da hareket artınca kısa süreli artış normaldir. Tampon yerine ped kullan.

## Hemen başvur
- Bir saatten kısa sürede pedi tamamen ıslatan kanama
- Erik büyüklüğünde ya da daha büyük pıhtılar
- Baş dönmesi, bayılma hissi, hızlı kalp atışı
- Kötü kokulu akıntı, ateş ya da artan karın ağrısı
- Azalmışken yeniden parlak kırmızı, bol kanama başlaması', 3, '🩹', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('bleeding-after-birth', 'en', 'cycle', '{pregnancy}'::public.tracking_mode[], 'Bleeding after birth (lochia): what''s normal?', 'How bleeding changes over the 6 weeks after birth — and the urgent signs.', 'After birth, you bleed while the lining of the womb heals — after both vaginal births and caesareans.

## Usual course
- **First days:** bright red, can fill a pad, small clots possible
- **Weeks 1–2:** turns pink-brown and lighter
- **Weeks 2–6:** yellowish-white discharge

A short increase when breastfeeding or moving more is normal. Use pads, not tampons.

## Get care right away
- Soaking a pad in less than an hour
- Clots the size of a plum or bigger
- Dizziness, feeling faint, racing heart
- Foul-smelling discharge, fever or worsening belly pain
- Heavy bright red bleeding returning after it had eased', 3, '🩹', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('perimenopoz-ne-zaman-baslar', 'tr', 'perimenopause', '{cycle}'::public.tracking_mode[], 'Perimenopoz kaç yaşında başlar?', '40''lı yaşlarda döngün değişmeye başladıysa: ilk işaretler ve kayıt tutmanın faydası.', 'Perimenopoz, son regle kadar süren geçiş dönemidir. Çoğunlukla **40''lı yaşlarda** başlar ve ortalama 4 yıl (bazen 8–10 yıl) sürer. Menopoz yaşı ortalama 51''dir.

## İlk işaretler
- Döngü süresinin değişmesi: önce kısalma, sonra atlanan regller
- Daha ağır ya da daha hafif kanama
- Gece terlemesi, sıcak basmaları, uyku bozukluğu
- PMS''nin artması, ruh hali dalgalanmaları

## Kayıt tutmak neden önemli?
Hormon testleri bu dönemde gün gün değiştiği için tek başına tanı koydurmaz; tanı çoğunlukla belirtiler ve döngü örüntüsüyle konur. Düzenli kayıt hekimine en net tabloyu sunar.

Belirtilerin belirginleştiğinde uygulamada perimenopoz moduna geçebilirsin.', 3, '⏳', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('when-does-perimenopause-start', 'en', 'perimenopause', '{cycle}'::public.tracking_mode[], 'When does perimenopause start?', 'If your cycle is changing in your 40s: early signs and why tracking helps.', 'Perimenopause is the transition leading up to your last period. It usually starts in your **40s** and lasts about 4 years on average (sometimes 8–10). The average age of menopause is 51.

## Early signs
- Changing cycle length: first shorter, then skipped periods
- Heavier or lighter bleeding
- Night sweats, hot flushes, poor sleep
- Worse PMS, mood swings

## Why tracking helps
Hormone levels swing from day to day in this phase, so a single blood test rarely confirms it; diagnosis is usually based on symptoms and your cycle pattern. Regular logs give your doctor the clearest picture.

When symptoms become clearer, you can switch the app to perimenopause mode.', 3, '⏳', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('erken-menopoz', 'tr', 'perimenopause', '{cycle,perimenopause}'::public.tracking_mode[], 'Erken menopoz ve erken yumurtalık yetmezliği', '45 yaşından önce menopoz neden önemli, nasıl anlaşılır ve tedavi neden önerilir?', '- **45 yaşından önce** menopoza girmek *erken menopoz*,
- **40 yaşından önce** yumurtalık işlevlerinin azalması *erken yumurtalık yetmezliği (POI)* olarak adlandırılır; yaklaşık 100 kadından 1''inde görülür.

## Belirtiler
Regllerin seyrekleşmesi ya da kesilmesi, sıcak basmaları, gece terlemesi, vajinal kuruluk, ruh hali değişimleri.

## Tanı
40 yaş altında 4 aydan uzun regl olmama ve belirtiler varsa, birkaç hafta arayla iki kez FSH bakılır. Gebelik, tiroit ve prolaktin de değerlendirilir.

## Neden önemli?
Östrojen erken azaldığında kemik erimesi ve kalp-damar hastalığı riski artar. Bu yüzden karşı bir neden yoksa doğal menopoz yaşına kadar **hormon tedavisi** genellikle önerilir.

POI''de ara ara ovulasyon olabilir; gebelik istemiyorsan korunmaya devam et, istiyorsan seçenekleri hekiminle konuş.', 4, '⚠️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('early-menopause', 'en', 'perimenopause', '{cycle,perimenopause}'::public.tracking_mode[], 'Early menopause and premature ovarian insufficiency', 'Why menopause before 45 matters, how it''s diagnosed and why treatment is advised.', '- Menopause **before 45** is called *early menopause*.
- Ovaries slowing down **before 40** is called *premature ovarian insufficiency (POI)*; it affects about 1 in 100 women.

## Symptoms
Periods becoming infrequent or stopping, hot flushes, night sweats, vaginal dryness, mood changes.

## Diagnosis
Under 40, with no period for over 4 months plus symptoms, FSH is checked twice a few weeks apart. Pregnancy, thyroid and prolactin are also checked.

## Why it matters
Losing estrogen early raises the risk of osteoporosis and heart disease. So unless there''s a reason not to, **hormone therapy** is usually recommended until the natural age of menopause.

With POI you may still ovulate occasionally: keep using contraception if you don''t want to conceive, or discuss options with your doctor if you do.', 4, '⚠️', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('erken-gebelik-belirtileri', 'tr', 'pregnancy', '{ttc,pregnancy}'::public.tracking_mode[], 'Erken gebelik belirtileri ve test zamanı', 'Regl gecikmesinden önce ne hissedilebilir, test ne zaman en güvenilir?', 'Erken gebelik belirtileri PMS''ye çok benzeyebilir; bu yüzden tek başına belirtiye bakarak karar vermek zordur.

## Sık görülen belirtiler
- Regl gecikmesi (en güvenilir işaret)
- Memelerde hassasiyet, dolgunluk
- Yorgunluk, uyku hali
- Bulantı, koku hassasiyeti
- Sık idrara çıkma
- Hafif lekelenme (yerleşme kanaması) ve kasık çekilmesi

## Test ne zaman?
Ev testleri gebelik hormonunu (hCG) ölçer. En güvenilir sonuç, **regl beklenen günden** itibaren alınır. Sabah ilk idrar en yoğun olanıdır. Erken negatif sonuçta 2–3 gün sonra tekrarla.

⚠️ Pozitif testle birlikte tek taraflı şiddetli ağrı, omuz ağrısı, baş dönmesi ya da kanama olursa beklemeden acile başvur.', 3, '🔍', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('early-pregnancy-signs', 'en', 'pregnancy', '{ttc,pregnancy}'::public.tracking_mode[], 'Early pregnancy signs and when to test', 'What you might feel before a missed period, and when a test is most reliable.', 'Early pregnancy signs can look a lot like PMS, so symptoms alone are hard to go by.

## Common signs
- A missed period (the most reliable sign)
- Tender, fuller breasts
- Tiredness
- Nausea, sensitivity to smells
- Peeing more often
- Light spotting (implantation bleeding) and mild cramps

## When to test
Home tests detect the pregnancy hormone hCG. Results are most reliable from **the day your period is due**. First-morning urine is the most concentrated. If an early test is negative, repeat it in 2–3 days.

⚠️ With a positive test plus severe one-sided pain, shoulder-tip pain, dizziness or bleeding, get emergency care right away.', 3, '🔍', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('gebelik-testi-pozitif', 'tr', 'pregnancy', '{ttc,pregnancy}'::public.tracking_mode[], 'Gebelik testin pozitif: ilk adımlar', 'İlk haftalarda yapılacaklar: folik asit, ilk muayene ve kaçınılması gerekenler.', 'Tebrikler! İlk haftalarda yapılacaklar kısa bir listeye sığar.

## Hemen
- **Folik asit:** başlamadıysan bugün başla (genellikle günde 400 mikrogram; hekimin farklı doz önerebilir).
- **İlaçlar:** düzenli kullandığın ilaçları kendi başına bırakma; hekimine ya da eczacına danış.
- **Alkol ve sigara:** güvenli bir miktarı yok; bırakmak için destek iste.

## İlk muayene
Genellikle son reglinin ilk gününden **6–8 hafta** sonra yapılır; gebeliğin rahim içinde olduğu ve kalp atışı ultrasonla görülür.

## Beklemeden başvur
- Tek taraflı şiddetli kasık ağrısı, omuz ağrısı, bayılma hissi (dış gebelik olabilir)
- Ped dolduracak kadar kanama
- Hiç sıvı alamayacak kadar kusma

Uygulamada gebelik moduna geçerek haftalık gelişimi takip edebilirsin.', 3, '💗', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('positive-pregnancy-test', 'en', 'pregnancy', '{ttc,pregnancy}'::public.tracking_mode[], 'Positive pregnancy test: first steps', 'What to do in the first weeks: folic acid, your first appointment and what to avoid.', 'Congratulations! The to-do list for the first weeks is short.

## Right away
- **Folic acid:** if you haven''t started, start today (usually 400 micrograms a day; your doctor may advise a different dose).
- **Medicines:** don''t stop regular medicines on your own — ask your doctor or pharmacist.
- **Alcohol and smoking:** there''s no safe amount; ask for support to stop.

## First appointment
Usually around **6–8 weeks** after the first day of your last period; an ultrasound checks the pregnancy is in the womb and looks for a heartbeat.

## Get care right away
- Severe one-sided pain, shoulder-tip pain or feeling faint (possible ectopic pregnancy)
- Bleeding heavy enough to fill a pad
- Vomiting so much you can''t keep fluids down

Switch the app to pregnancy mode to follow your baby''s week-by-week growth.', 3, '💗', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('kayip-sonrasi-yeniden-denemek', 'tr', 'loss', '{ttc,pregnancy}'::public.tracking_mode[], 'Kayıptan sonra yeniden denemek', 'Bedenin ve duyguların için zaman: ne zaman denenebilir, hangi durumlarda araştırma gerekir?', 'Gebelik kaybından sonra yeniden denemeye karar vermek kişiseldir; doğru zaman, senin ve partnerinin hazır hissettiği zamandır.

## Beden ne zaman hazır?
- Kanama genellikle 1–2 haftada azalır; ilk regl çoğunlukla **4–6 hafta** sonra gelir.
- Erken gebelik kaybından sonra çoğu durumda uzun süre beklemek gerekmez. Mol gebelik, dış gebelik tedavisi ya da ileri haftada kayıp gibi durumlarda hekimin farklı bir süre önerebilir.
- Folik asite devam et.

## Ne zaman araştırma?
**İki ya da daha fazla** gebelik kaybında nedenleri araştırmak için hekimine danış. Çoğu tek kayıp tekrarlamaz.

## Duygular
Yeni gebelikte kaygı çok doğaldır. Erken ultrason ve sık kontrol hakkında hekiminle konuşmak, yaşadıklarını paylaşmak iyi gelebilir. Kayıp topluluğu da yanında.

Uzun süren yoğun üzüntü, uykusuzluk ya da günlük hayatı sürdürememe durumunda profesyonel destek al.', 4, '🤍', 'draft') on conflict (slug, locale) do nothing;
insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values ('trying-again-after-loss', 'en', 'loss', '{ttc,pregnancy}'::public.tracking_mode[], 'Trying again after a loss', 'Time for your body and your feelings: when you can try, and when tests are needed.', 'Deciding to try again after a pregnancy loss is personal; the right time is when you and your partner feel ready.

## When is your body ready?
- Bleeding usually eases within 1–2 weeks; your first period typically comes **4–6 weeks** later.
- After an early loss, most people don''t need a long wait. After a molar pregnancy, treatment for ectopic pregnancy or a later loss, your doctor may advise a specific wait.
- Keep taking folic acid.

## When to get tests
After **two or more** losses, ask your doctor about looking for causes. Most single losses don''t happen again.

## Feelings
Anxiety in a new pregnancy is very natural. Talking with your doctor about an early scan and extra checks, and sharing what you''ve been through, can help. The loss community is there too.

If deep sadness, sleeplessness or struggling with daily life persists, seek professional support.', 4, '🤍', 'draft') on conflict (slug, locale) do nothing;
