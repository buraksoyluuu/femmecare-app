"""Topluluk başlangıç sohbetleri — 2. paket (12 Aralık 2026). Her gruba 3+ sohbet.

⚕️ Akran dili; teşhis/doz yok, gerektiğinde hekime yönlendirir. Uygulamada "✨ Başlangıç sohbeti" etiketiyle gösterilir.
"""

USERS_MORE = ['nazli_papatya', 'ece.ve.kahve', 'ayca_yolda', 'mavi_gunes_33', 'defne_anne', 'sema_45', 'lale_bahar',
              'ilk_bebegim', 'rahat_nefes', 'gokce_ay', 'beyza_dongu', 'yildiz_tozu_28']

# (grup, yazar, saat önce, gövde, [(yanıtlayan, gövde)], beğeni)
POSTS_MORE = [
 # ── Döngü & regl
 ('cycle', 'beyza_dongu', 6, 'Regl öncesi lekelenme oluyor, sizde de var mı?\nReglden 2 gün önce kahverengi lekelenme başlıyor. Uygulamaya "lekelenme" diye kaydediyorum.', [
   ('dongu_takipcisi', 'Bende de oluyordu, kayıtları hekimime gösterdim. Kontrolde bir şey çıkmadı ama göstermek iyi oldu.'),
   ('nazli_papatya', 'Birkaç döngü boyunca kaydetmek çok işe yarıyor, örüntü netleşiyor.')], 12),
 ('cycle', 'nazli_papatya', 44, 'Regl kupasına geçen var mı? 🌸\nİlk denemede biraz zorlandım, alışma süreci nasıldı?', [
   ('beyza_dongu', 'İlk 2-3 döngü pratik gerektiriyor; katlama şeklini değiştirince çok rahatladım.'),
   ('ece.ve.kahve', 'Boyunu doğru seçmek önemliymiş, ben bir küçüğüne geçince sorun kalmadı.'),
   ('sakin_deniz_42', 'Temizlik talimatına dikkat et, bende kaynatma yöntemi önerilmişti.')], 21),
 ('cycle', 'ece.ve.kahve', 90, 'Takvimde tahmin aralığı neden bu kadar geniş?\nYeni başladım, 2 regl girdim. Aralık daralır mı?', [
   ('dongu_takipcisi', 'Kayıt arttıkça daralıyor. Bende 4. döngüden sonra 3-4 güne indi.'),
   ('pcos_savascisi', 'Döngülerin değişkense aralık geniş kalıyor, bu aslında dürüst bir tahmin.')], 9),
 # ── Bebek bekleyenler (TTC)
 ('ttc', 'ayca_yolda', 12, 'Yumurtlama testlerinde ne zaman pozitif aldınız?\n28 günlük döngüdeyim, 11. günden başladım ama hâlâ silik.', [
   ('yildiz_tozu_28', 'Ben öğleden sonra test edince daha net sonuç aldım, sabah ilk idrar önerilmiyor dendi.'),
   ('gamze_adayi_24', 'Bende 15. günde pozitif oldu, herkesin günü farklı. Akıntıyı da kaydetmek yardımcı oldu.')], 18),
 ('ttc', 'yildiz_tozu_28', 36, 'Bekleme dönemi (2 hafta) nasıl geçiyor sizde? 🙈\nHer belirtiyi gebelik sanıyorum, nasıl sakin kalıyorsunuz?', [
   ('ayca_yolda', 'Test tarihini takvime yazıp öncesinde test almamaya söz verdim, çok rahatladım.'),
   ('rahat_nefes', 'Akşam yürüyüşleri ve nefes egzersizi. Bir de bu grupta yazmak iyi geliyor 💜'),
   ('ela_ve_minik', 'Erken test çoğu zaman yanıltıyor, regl gecikmesini beklemek en sağlıklısı.')], 33),
 ('ttc', 'mavi_gunes_33', 100, '1 yıldır deniyoruz, ne zaman doktora gitmeli?\n33 yaşındayım, eşimle ikimiz de sağlıklıyız.', [
   ('gamze_adayi_24', '35 yaş altında 1 yıl, üstünde 6 ay deneme sonrası değerlendirme öneriliyor diye biliyorum. Eşinin de kontrolü önemli.'),
   ('ayca_yolda', 'Biz gidince ikimize de basit testler yapıldı, süreç düşündüğümden kolaydı.')], 24),
 # ── Gebelik (genel)
 ('pregnancy', 'ilk_bebegim', 8, 'Gebelikte hangi uygulama özelliklerini kullanıyorsunuz?\nHafta rehberi ve randevu takvimi favorim. Siz?', [
   ('defne_anne', 'Kasılma sayacı son haftalarda hayat kurtardı, partnerime özeti gönderdim.'),
   ('icten_deniz_16', 'Kilo & tansiyon kaydı; kontrolde doktora tek ekrandan gösteriyorum.')], 16),
 ('pregnancy', 'defne_anne', 60, 'İkinci gebelik ilkinden farklı mı geçti sizde?\nBu sefer bulantı hiç yok, enerji de daha iyi. Biraz şaşırdım 😊', [
   ('selin.anne', 'Bende tam tersiydi! Her gebelik farklı olabiliyor.'),
   ('mutlu_bulut_31', 'Bulantının olmaması da normal olabilir, kontrollerin düzenliyse içini rahat tut.')], 22),
 ('pregnancy', 'lale_bahar', 130, 'Gebelikte seyahat ettiniz mi? ✈️\n2. trimesterdeyim, kısa bir uçak yolculuğu planlıyoruz.', [
   ('umut_isigi', 'Doktorumdan yazı istedim, havayolu şartlarını önceden kontrol ettik. Bol su ve sık yürümek önemli.'),
   ('ilk_bebegim', 'Çorap önerildi bana, ayak şişmesi için çok iyi geldi.')], 14),
 # ── 1. trimester
 ('preg_t1', 'ilk_bebegim', 14, 'İlk ultrasonda kalp atışını duymak 💓\n7. haftadaydım, ağladım resmen. Sizin ilk anınız nasıldı?', [
   ('defne_anne', 'Aynı duyguyu yaşadım, eşim de benden çok ağladı 😄'),
   ('lale_bahar', 'Bizde ilk kontrolde görülmedi, bir hafta sonra tekrar baktılar ve her şey yolundaydı. Erken haftada olabiliyormuş.')], 45),
 ('preg_t1', 'lale_bahar', 48, 'İkili tarama testi ne zaman yapılıyor?\n10. haftadayım, randevu almam gerekiyor mu?', [
   ('mutlu_bulut_31', '11–14. haftalar arasında yapılıyor, NT ultrasonla birlikte. Uygulamadaki randevu takviminde de çıkıyor.'),
   ('icten_deniz_16', 'Hekimine sor, bazı yerlerde önceden randevu gerekiyor.')], 13),
 ('preg_t1', 'nazli_papatya', 110, 'Sürekli yorgunum, normal mi? 😴\nÖğleden sonra ayakta duramıyorum.', [
   ('ilk_bebegim', 'İlk trimesterde çok sık, bende 14. haftadan sonra açıldı.'),
   ('selin.anne', 'Kontrollerde kan değerlerine de bakılıyor, aşırıysa söyle derim.')], 17),
 # ── 2. trimester
 ('preg_t2', 'mavi_gunes_33', 22, 'Detaylı ultrason heyecanı 🩵\n20. haftadayım, yarın detaylı ultrasona gidiyorum. Ne kadar sürdü sizde?', [
   ('ela_ve_minik', 'Bizde 30-40 dakika sürdü, bebek dönmeyince yürüyüp tekrar baktılar 😄'),
   ('gamze_adayi_24', 'Sorularını önceden yazıp götür, heyecandan unutuyorsun.')], 27),
 ('preg_t2', 'defne_anne', 70, 'Bel ağrısı için neler yapıyorsunuz?\n22. haftayım, akşamları belim çok ağrıyor.', [
   ('umut_isigi', 'Gebelik pilatesi ve yan yatarken dizlerin arasına yastık. Fizyoterapist önerisi aldım.'),
   ('mutlu_bulut_31', 'Ani ve şiddetli ağrı ya da kasılma gibi hissederse doktoruna danış, ben bir kez gittim içim rahatladı.')], 19),
 ('preg_t2', 'rahat_nefes', 150, 'Boğmaca aşısını yaptırdınız mı?\nDoktorum 27. haftadan sonra önerdi.', [
   ('ela_ve_minik', 'Evet, 28. haftada yaptırdım. Uygulamadaki takvimde de hatırlattı.'),
   ('zeynep_ay_27', 'Kolumda bir gün hafif ağrı oldu, o kadar.')], 15),
 # ── 3. trimester
 ('preg_t3', 'ece.ve.kahve', 16, 'Bebek hareketlerini sayıyor musunuz?\n30. haftadayım, hareket sayacını her akşam kullanıyorum.', [
   ('defne_anne', 'Evet, aynı saatte sayınca neyin normal olduğunu daha iyi anlıyorum.'),
   ('mutlu_bulut_31', 'Bir gün belirgin azaldığını hissettim, beklemeden hastaneye gittim; her şey yolundaydı ama gitmek doğruydu.')], 29),
 ('preg_t3', 'ayca_yolda', 54, 'Yalancı sancı mı gerçek mi, nasıl anladınız?\n34. haftadayım, akşamları karnım sertleşiyor.', [
   ('selin.anne', 'Benimkiler düzensizdi ve dinlenince geçiyordu. Kasılma sayacı ayırt etmeme çok yardımcı oldu.'),
   ('zeynep_ay_27', 'Düzenli ve giderek sıklaşıyorsa ya da su gelirse doğumhaneyi ara diye öğrendim.')], 25),
 # ── Doğuma hazırlık
 ('birth_prep', 'ilk_bebegim', 28, 'Doğum öncesi eğitimi aldınız mı?\nHastanenin ücretsiz sınıfı varmış, gitmeye değer mi?', [
   ('zeynep_ay_27', 'Kesinlikle! Nefes ve doğum pozisyonlarını pratik ettik, eşim de çok şey öğrendi.'),
   ('defne_anne', 'Emzirme oturumu ayrıca çok faydalıydı.')], 20),
 ('birth_prep', 'defne_anne', 96, 'Hastaneye ne zaman gitmeli? 🚗\nİlk doğum, eşim de çok heyecanlı 😅', [
   ('mutlu_bulut_31', 'Bize 5-1-1 kuralı söylendi: 5 dakikada bir, 1 dakika süren, 1 saattir devam eden kasılmalar. Su gelirse ya da kanama olursa beklemeden.'),
   ('umut_isigi', 'Yolu ve park yerini önceden prova etmek iyi geldi.')], 31),
 ('birth_prep', 'lale_bahar', 160, 'Bebek odası listemi paylaşıyorum 🧸\nİlk ay gerçekten gerekenler: bez, ıslak mendil, 6-8 badi, uyku tulumu... Ekleyen?', [
   ('selin.anne', 'Gece lambası! Gece emzirirken çok lazım.'),
   ('ela_ve_minik', 'Çok fazla yenidoğan kıyafeti almayın, çabuk büyüyorlar 😄')], 23),
 # ── Gebelik kaybı (destek)
 ('loss', 'rahat_nefes', 40, 'Kaybımdan sonra yeniden umut etmek\n8 ay önce erken bir kayıp yaşadım. Bu grubun varlığı bile iyi geliyor.', [
   ('sakin_deniz_42', 'Yanındayız 💜 Kendine zaman tanıman çok değerli.'),
   ('nazli_papatya', 'Ben de benzer bir süreçten geçtim. Bir psikologla konuşmak bana çok yardımcı oldu.')], 38),
 ('loss', 'sema_45', 120, 'Çevremdekilere nasıl anlattınız?\nNe diyeceğimi bilemiyorum, sorulardan kaçıyorum.', [
   ('rahat_nefes', 'Yakın birkaç kişiye anlattım, gerisine "şu an konuşmak istemiyorum" demeyi öğrendim.'),
   ('selin.anne', 'Hazır olduğunda, istediğin kadarını paylaşırsın. Kimseye açıklama borçlu değilsin.')], 26),
 ('loss', 'gokce_ay', 200, 'Eşlerimiz de yas tutuyor\nEşim güçlü durmaya çalışıyor ama zorlandığını görüyorum. Birlikte nasıl atlattınız?', [
   ('rahat_nefes', 'Birlikte bir çift terapistine gittik, birbirimizi anlamamızı kolaylaştırdı.'),
   ('sakin_deniz_42', 'Akşamları kısa yürüyüşler yapıp konuşmak bize iyi geldi.')], 21),
 # ── PCOS
 ('pcos', 'gokce_ay', 20, 'PCOS tanısı yeni aldım, nereden başlamalı?\nKafam çok karıştı, okuduklarım birbirini tutmuyor.', [
   ('pcos_savascisi', 'Önce hekiminle bir plan yap; ben döngü kaydı + beslenme + hareketle başladım.'),
   ('dongu_takipcisi', 'Uygulamadaki PCOS makalesi iyi bir özet. Sorularını yazıp kontrole götür.')], 24),
 ('pcos', 'beyza_dongu', 84, 'PCOS ile hareket rutini 🏃‍♀️\nHaftada 3 gün yürüyüş + 2 gün kuvvet antrenmanı yapıyorum. Siz?', [
   ('pcos_savascisi', 'Kuvvet antrenmanı bende enerjiyi çok artırdı.'),
   ('gokce_ay', 'Bu bana motivasyon oldu, yarın başlıyorum!')], 17),
 # ── PMS
 ('pms', 'nazli_papatya', 26, 'PMS haftasında uyku bozuluyor mu?\nReglden önceki 3-4 gece çok zor uyuyorum.', [
   ('ece.ve.kahve', 'Bende de! Akşam kafeini kesince ve ekran süresini azaltınca biraz düzeldi.'),
   ('icten_deniz_16', 'Uyku saatimi sabitlemek en çok işe yarayan şey oldu.')], 16),
 ('pms', 'yildiz_tozu_28', 72, 'PMS döneminde ağlama krizleri 😢\nKendimi tanıyamıyorum. Normal mi bu kadar yoğun olması?', [
   ('gamze_adayi_24', 'Günlük hayatı bu kadar etkiliyorsa hekime anlatmak önemli; bende PMDD olabileceği konuşuldu.'),
   ('rahat_nefes', 'Ruh hâlini kaydetmek doktora anlatmamı kolaylaştırdı 💜')], 28),
 # ── Endometriozis
 ('endo', 'sema_45', 30, 'Endometriozis ile iş hayatı\nAğrılı günlerde işe gitmek çok zor. İşvereninize anlattınız mı?', [
   ('umut_isigi', 'İK ile konuştum, ağrılı günlerde evden çalışma esnekliği aldım.'),
   ('dongu_takipcisi', 'Ağrı günlüğü ve doktor raporuyla konuşmak işi kolaylaştırdı.')], 22),
 ('endo', 'beyza_dongu', 140, 'Ağrı günlüğü tutuyor musunuz?\nDoktorum hangi günler, ne kadar şiddetli olduğunu not etmemi istedi.', [
   ('umut_isigi', 'Uygulamada kramp şiddetini her gün kaydediyorum, rapordan doktora gösteriyorum.'),
   ('pcos_savascisi', 'İlişki sırasında ağrı ve bağırsak belirtilerini de yazmak önemliymiş.')], 18),
 # ── Perimenopoz (genel)
 ('peri', 'sema_45', 10, 'Perimenopozda unutkanlık yaşayan var mı? 🧠\nKelimeleri bulamıyorum, toplantıda aklım gidiyor.', [
   ('serin_nefes', 'Çok tanıdık! Uyku düzelince bende belirgin iyileşti.'),
   ('gece_kusu_49', 'Hekimime söyledim, bu dönemde sık olduğunu ve izlenmesini önerdi.')], 30),
 ('peri', 'gece_kusu_49', 66, 'Perimenopozda kemik sağlığı\nD vitamini ve kalsiyum için hekimime danıştım, egzersiz de önerildi. Siz neler yapıyorsunuz?', [
   ('sema_45', 'Haftada 3 gün tempolu yürüyüş ve hafif ağırlık çalışıyorum.'),
   ('sakin_deniz_42', 'Kemik yoğunluğu ölçümü için hekimime sordum, yaşıma göre önerdi.')], 19),
 # ── Sıcak basmaları
 ('peri_hot', 'sema_45', 46, 'Toplantıda sıcak basması geldiğinde ne yapıyorsunuz? 🔥\nYüzüm kızarıyor, çok utanıyorum.', [
   ('serin_nefes', 'Masamda küçük bir vantilatör ve su var. Yavaş nefes vermek de hızlı geçmesini sağlıyor.'),
   ('gece_kusu_49', 'Katmanlı giyinmek şart. Kimse fark etmiyor aslında, biz abartıyoruz 💜')], 24),
 ('peri_hot', 'gokce_ay', 180, 'Sıcak basması kaydı işe yarıyor mu?\nHer seferinde +1 basıyorum, tetikleyicileri görmeye başladım.', [
   ('serin_nefes', 'Evet! Bende sıcak içecek ve stres öne çıktı, raporu hekime götürdüm.')], 12),
 # ── Perimenopozda uyku
 ('peri_sleep', 'sema_45', 34, 'Gece 3\'te uyanıp bir daha uyuyamıyorum\nSizde işe yarayan bir rutin var mı?', [
   ('rahat_nefes', 'Kalkıp loş ışıkta kitap okuyorum, uykum gelince dönüyorum. Saate bakmamak önemli.'),
   ('gece_kusu_49', 'Uzun sürerse hekimine söyle; uykusuzluk için bilişsel davranışçı terapi önerildi bana.')], 20),
 ('peri_sleep', 'serin_nefes', 150, 'Serin uyku ortamı için ipuçları ❄️\nBen pamuklu pijama ve hafif yorganla çok rahatladım.', [
   ('sakin_deniz_42', 'Yatmadan önce ılık duş bende işe yaradı.')], 15),
 # ── Hormon tedavisi
 ('peri_hrt', 'gece_kusu_49', 52, 'Hormon tedavisine başladım, ilk haftalar nasıldı?\n2 haftadır kullanıyorum, göğüslerde hassasiyet var.', [
   ('serin_nefes', 'Bende ilk 1-2 ay hafif yan etkiler oldu, kontrol randevumda konuştuk.'),
   ('sakin_deniz_42', 'Beklenmedik kanama olursa beklemeden hekimine haber ver dediler bana.')], 18),
 ('peri_hrt', 'sema_45', 170, 'Hormonsuz seçenekler kullanan var mı?\nAilede meme kanseri öyküsü olduğu için başka seçenekleri konuşacağım.', [
   ('serin_nefes', 'Hekimim hormon dışı ilaç seçeneklerini ve yaşam düzenini anlattı, bende işe yaradı.'),
   ('gece_kusu_49', 'Doktora soru listesiyle git, uygulamadaki "hekime hazırlık" bölümü çok iyi.')], 16),
 # ── Destek / iyi oluş
 ('wellbeing', 'rahat_nefes', 4, 'Bugün kendin için yaptığın küçük bir şey? 🌿\nBen 10 dakika güneşte oturdum.', [
   ('nazli_papatya', 'Sevdiğim şarkıyla dans ettim 💃'),
   ('sema_45', 'Telefonu sessize alıp çay içtim.'),
   ('ece.ve.kahve', 'Kutu nefes egzersizini yaptım, gün boyu iyi geldi.')], 34),
 ('wellbeing', 'ece.ve.kahve', 58, 'Kaygılı günlerde neler yapıyorsunuz?\nSon zamanlarda içim hep sıkışık.', [
   ('rahat_nefes', 'Nefes egzersizi ve yürüyüş. Uzun sürerse bir uzmanla konuşmak gerçekten fark yaratıyor.'),
   ('gece_kusu_49', 'Kaydetmek bile iyi geliyor, hangi günler zor geçiyor görebiliyorum.')], 22),
 ('wellbeing', 'mavi_gunes_33', 190, 'Spor motivasyonu nasıl bulunuyor? 🏃\nDöngüme göre plan yapmayı denemek istiyorum.', [
   ('beyza_dongu', 'Foliküler evrede yoğun, luteal evrede daha hafif çalışıyorum. Uygulamadaki makale yol gösterdi.'),
   ('nazli_papatya', 'Bir arkadaşla buluşmak en iyi motivasyon!')], 17),
]
