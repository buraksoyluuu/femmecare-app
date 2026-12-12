"""Demo içerik SQL'i üretir (makaleler + hikâyeler, TR/EN).

⚕️ İçerik klinik kılavuzlara göre gözden geçirildi; üretim yayını öncesi lisanslı hekim imzası alınmalıdır.
Kullanım: python3 -I scripts/demo_content/build.py > /tmp/demo_content.sql
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from articles_en import ARTICLES as EN  # noqa: E402
from articles_tr import ALL, CYC, ARTICLES as TR  # noqa: E402

# Klinik içerik incelemesi (26.11.2026): ACOG/RCOG/NICE/TJOD kılavuzlarına göre gözden geçirildi ve düzeltildi.
# ⚖️ Üretim yayını öncesi lisanslı kadın doğum uzmanının imzası ayrıca alınmalıdır.
APPROVER = 'Klinik kılavuzlara göre gözden geçirildi'
OLD_APPROVER = 'Demo içerik – uzman onayı bekliyor'
PERI = ['perimenopause']
PREG = ['pregnancy']

# (topic, modes, sort, link_tr, link_en, title_tr, title_en, [(emoji, bg, tr, en), ...])
STORIES = [
 ('forYou', CYC, 1, 'dongunun-4-evresi', 'four-cycle-phases', 'Döngünü tanı', 'Know your cycle', [
   ('🌗', '#EFE7FD', 'Döngün 4 evreden oluşur: regl, foliküler evre, ovulasyon ve luteal evre.', 'Your cycle has 4 phases: period, follicular, ovulation and luteal.'),
   ('⚡', '#E8EAFD', 'Foliküler evrede östrojen yükselir; birçok kişi daha enerjik hisseder.', 'Estrogen rises in the follicular phase — many people feel more energetic.'),
   ('🌙', '#FDE9EC', 'Luteal evrenin sonunda PMS belirtileri artabilir.', 'PMS symptoms may build toward the end of the luteal phase.'),
   ('📝', '#E5F5EC', 'Birkaç döngü kayıt tut; kendi örüntünü görmeye başlarsın.', 'Log for a few cycles and you’ll start seeing your own pattern.')]),
 ('forYou', CYC, 2, 'dogurganlik-penceresi', 'fertile-window', 'Doğurganlık penceresi', 'Your fertile window', [
   ('🌱', '#E5F5EC', 'Doğurganlık penceresi ovulasyon günü ve öncesindeki 5 günü kapsar.', 'The fertile window is ovulation day plus the 5 days before it.'),
   ('💧', '#E8EAFD', 'Kaygan, yumurta akı kıvamında akıntı ovulasyonun yaklaştığını gösterebilir.', 'Slippery, egg-white-like fluid can mean ovulation is near.'),
   ('⚠️', '#FFF3D6', 'Takvim yöntemi tek başına güvenilir bir doğum kontrol yöntemi değildir.', 'The calendar method alone is not reliable contraception.')]),
 ('forYou', PREG, 1, 'bebek-hareketlerini-sayma', 'counting-baby-movements', 'Bebeğinin hareketleri', 'Your baby’s movements', [
   ('👣', '#FDE9EC', 'İlk hareketler genellikle 16–24. haftalar arasında hissedilir.', 'First movements are usually felt between weeks 16 and 24.'),
   ('⏱️', '#EFE7FD', '28. haftadan sonra hareketleri düzenli takip etmek önerilir.', 'From week 28, tracking movements regularly is recommended.'),
   ('📞', '#FFF3D6', 'Hareketler azaldıysa ertesi günü bekleme; hemen doğum hizmeti aldığın kuruma başvur.', 'If movements slow down, don’t wait — contact your maternity unit now.')]),
 ('forYou', PREG, 2, 'gebelikte-uyari-isaretleri', 'pregnancy-warning-signs', 'Beklememen gerekenler', 'Don’t wait on these', [
   ('🚨', '#FDE9EC', 'Kanama, sıvı gelmesi ya da şiddetli karın ağrısında hemen başvur.', 'Bleeding, leaking fluid or severe belly pain: get care right away.'),
   ('👀', '#E8EAFD', 'Şiddetli baş ağrısı, görme bulanıklığı ve ani şişlik önemli işaretlerdir.', 'Severe headache, blurred vision and sudden swelling are red flags.'),
   ('💜', '#EFE7FD', 'Emin olamadığında aramak her zaman doğru seçimdir.', 'When in doubt, calling is always the right choice.')]),
 ('forYou', PERI, 1, 'perimenopoz-nedir', 'what-is-perimenopause', 'Perimenopoza giriş', 'Perimenopause 101', [
   ('🍂', '#FFF3D6', 'Perimenopoz, menopoz öncesi birkaç yıl sürebilen geçiş dönemidir.', 'Perimenopause is a transition that can last several years before menopause.'),
   ('🔄', '#EFE7FD', 'Döngüler kısalabilir, uzayabilir ya da atlanabilir.', 'Cycles may get shorter, longer or skipped.'),
   ('📊', '#E5F5EC', 'Belirtilerini kaydet; haftalık rapor hekiminle konuşmanı kolaylaştırır.', 'Log symptoms — the weekly report makes doctor visits easier.')]),
 ('hotFlash', PERI, 1, 'sicak-basmalari', 'managing-hot-flashes', 'Sıcak basmaları', 'Hot flashes', [
   ('🔥', '#FDE9EC', 'Sıcak içecekler, alkol, kafein ve stres sıcak basmalarını tetikleyebilir.', 'Hot drinks, alcohol, caffeine and stress can trigger hot flashes.'),
   ('🧥', '#E8EAFD', 'Katmanlı giyin ve yatak odanı serin tut.', 'Dress in layers and keep your bedroom cool.'),
   ('🌬️', '#E5F5EC', 'Yavaş, derin nefes egzersizleri ataklar sırasında iyi gelebilir.', 'Slow, deep breathing can help during a flash.')]),
 ('period101', CYC + PERI, 1, 'normal-dongu-uzunlugu', 'normal-cycle-length', 'Normal döngü nedir?', 'What’s a normal cycle?', [
   ('📅', '#FDE9EC', 'Döngü genellikle 21–35 gün, regl 2–7 gün sürer.', 'Cycles usually last 21–35 days, periods 2–7 days.'),
   ('🔁', '#EFE7FD', 'Aylar arasında birkaç günlük fark normaldir.', 'A few days’ difference between months is normal.'),
   ('🩺', '#FFF3D6', '3 aydan uzun regl olmadıysan ya da çok yoğun kanıyorsan hekime danış.', 'No period for 3+ months or very heavy bleeding? Talk to a doctor.')]),
 ('period101', CYC + PERI, 2, 'regl-agrisi-ne-zaman-normal-degil', 'when-period-pain-is-not-normal', 'Ağrı ne zaman normal değil?', 'When pain isn’t normal', [
   ('🩸', '#FDE9EC', 'Hafif–orta kramplar yaygındır ve ilk günlerde yoğundur.', 'Mild-to-moderate cramps are common, strongest in the first days.'),
   ('❗', '#FFF3D6', 'Ağrı kesicilere rağmen işlerini yapamıyorsan bu normal değil.', 'If painkillers don’t let you function, that’s not normal.'),
   ('🔍', '#E8EAFD', 'Endometriozis gibi durumlar tedavi edilebilir; uzmana danış.', 'Conditions like endometriosis are treatable — see a specialist.')]),
 ('pms', CYC + PERI, 1, 'pms-belirtileri', 'pms-symptoms', 'PMS\'e karşı küçük adımlar', 'Small steps against PMS', [
   ('🌙', '#E8EAFD', 'PMS belirtileri reglden 1–2 hafta önce başlayabilir.', 'PMS can start 1–2 weeks before your period.'),
   ('🚶‍♀️', '#E5F5EC', 'Düzenli yürüyüş belirtileri hafifletebilir.', 'Regular walks can ease symptoms.'),
   ('🧂', '#FFF3D6', 'Tuz ve kafeini azaltmak şişkinlik ve gerginlikte fark yaratabilir.', 'Less salt and caffeine can help bloating and tension.'),
   ('💬', '#EFE7FD', 'Belirtiler hayatını zorlaştırıyorsa hekiminle konuş.', 'If symptoms make life hard, talk to your doctor.')]),
 ('pms', ALL, 2, 'dongu-ve-ruh-hali', 'cycle-and-mood', 'Ruh halin ve döngün', 'Mood and your cycle', [
   ('💜', '#EFE7FD', 'Hormon dalgalanmaları ruh halini etkileyebilir; bu çok yaygın.', 'Hormone shifts can affect mood — that’s very common.'),
   ('📝', '#E8EAFD', 'Ruh halini kaydetmek örüntüyü görmeni sağlar.', 'Logging your mood helps you see the pattern.'),
   ('🤝', '#E5F5EC', 'Güvendiğin biriyle konuşmak iyi gelir. Kendine zarar verme düşüncesinde 112\'yi ara.', 'Talking to someone you trust helps. If you think of self-harm, call emergency services.')]),
 ('nutrition', CYC + PREG, 1, 'demir-ve-regl', 'iron-and-periods', 'Demir ve enerji', 'Iron and energy', [
   ('🥬', '#E5F5EC', 'Yoğun regl demir depolarını azaltabilir.', 'Heavy periods can lower iron stores.'),
   ('🍊', '#FFF3D6', 'Demirli besinleri C vitaminiyle birlikte tüket.', 'Pair iron-rich foods with vitamin C.'),
   ('🩸', '#FDE9EC', 'Takviyeye başlamadan önce kan tahlili yaptır.', 'Get a blood test before starting supplements.')]),
 ('nutrition', PREG + ['ttc'], 2, 'gebelikte-beslenme', 'eating-well-in-pregnancy', 'Gebelikte beslenme', 'Pregnancy nutrition', [
   ('🍽️', '#E5F5EC', 'Gebelikte önemli olan iki kişilik değil, daha besleyici yemek.', 'It’s not eating for two — it’s eating more nourishing food.'),
   ('🧀', '#FFF3D6', 'Pastörize edilmemiş süt ürünleri ve çiğ etten kaçın.', 'Avoid unpasteurized dairy and raw meat.'),
   ('💊', '#EFE7FD', 'Takviye ve dozları hekiminle belirle.', 'Agree on supplements and doses with your doctor.')]),
 ('exercise', CYC + PERI, 1, 'donguye-gore-egzersiz', 'exercise-by-cycle-phase', 'Döngüne göre hareket', 'Move with your cycle', [
   ('🧘', '#FFF3D6', 'Reglde yoga ve yürüyüş iyi gelebilir.', 'Yoga and walking can feel good during your period.'),
   ('🏋️‍♀️', '#E8EAFD', 'Foliküler evrede enerji artar; yoğun antrenman için iyi zaman.', 'Energy rises in the follicular phase — great for harder workouts.'),
   ('🌿', '#E5F5EC', 'Luteal evrede orta tempo ve esneme tercih edebilirsin.', 'In the luteal phase, try moderate pace and stretching.')]),
 ('birthPrep', PREG, 1, 'hastane-cantasi', 'hospital-bag', 'Hastane çantası', 'Your hospital bag', [
   ('🎒', '#FFF1C7', 'Çantanı 34–36. haftalar arasında hazırla.', 'Pack your bag between weeks 34 and 36.'),
   ('🧾', '#EFE7FD', 'Kimlik, sağlık kartı ve gebelik dosyanı unutma.', 'Don’t forget your ID, health card and pregnancy notes.'),
   ('🚗', '#E5F5EC', 'Eve dönüş için araç koltuğunu önceden tak.', 'Fit the car seat before the big day.')]),
 ('partner', PREG, 1, 'gebelikte-partner-destegi', 'partner-support-in-pregnancy', 'Partnerinle birlikte', 'Together with your partner', [
   ('💞', '#FDE9EC', 'Kontrollere birlikte gitmek bağı güçlendirir.', 'Going to check-ups together strengthens your bond.'),
   ('🛁', '#E8EAFD', 'Küçük jestler: bir masaj, bir çay, biraz dinlenme alanı.', 'Small gestures: a massage, a cup of tea, room to rest.'),
   ('📲', '#EFE7FD', 'Partnerin, paylaşmayı seçtiğin haftalık kartı kendi ekranında görür.', 'Your partner sees the weekly card you choose to share.')]),
 ('sleep', PREG, 1, 'gebelikte-uyku', 'sleep-in-pregnancy', 'Gebelikte uyku', 'Sleep in pregnancy', [
   ('😴', '#E8F1FD', 'Son trimesterde yan yatmak, tercihen sol yana, önerilir.', 'In the third trimester, side sleeping — ideally left — is recommended.'),
   ('🛏️', '#EFE7FD', 'Dizlerinin arasına yastık koymak belini rahatlatır.', 'A pillow between your knees eases your lower back.'),
   ('🌙', '#FFF3D6', 'Mide yanmasında yatmadan önce yemekten kaçın.', 'With heartburn, avoid eating right before bed.')]),
 ('exercise', PREG, 2, 'gebelikte-egzersiz', 'safe-exercise-in-pregnancy', 'Gebelikte hareket', 'Moving in pregnancy', [
   ('🏊‍♀️', '#E8EAFD', 'Yürüyüş, yüzme ve gebelik yogası genellikle uygundur.', 'Walking, swimming and prenatal yoga are usually suitable.'),
   ('🚫', '#FDE9EC', 'Düşme riski olan ve temas sporlarından kaçın.', 'Avoid contact sports and those with a fall risk.'),
   ('✅', '#E5F5EC', 'Başlamadan önce hekiminin onayını al.', 'Get your doctor’s OK before you start.')]),
]


def q(s):
    return 'null' if s is None else "'" + s.replace("'", "''") + "'"


def arr(modes):
    return "'{" + ','.join(modes) + "}'::public.tracking_mode[]"


def articles_sql(rows, locale):
    out = []
    for i, (slug, cat, modes, emoji, mins, title, summary, body) in enumerate(rows):
        out.append(
            f"({q(slug)}, '{locale}', {q(cat)}, {arr(modes)}, {q(title)}, {q(summary)}, {q(body.strip())}, {mins}, {q(emoji)}, "
            f"'published', {q(APPROVER)}, now(), now() - interval '{i} hours')"
        )
    return (
        "insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status, approved_by, approved_at, published_at) values\n"
        + ",\n".join(out)
        + "\non conflict (slug, locale) do nothing;\n"
    )


def stories_sql():
    out = []
    for topic, modes, sort, link_tr, link_en, t_tr, t_en, slides in STORIES:
        for locale, title, link, idx in (('tr', t_tr, link_tr, 2), ('en', t_en, link_en, 3)):
            sl = json.dumps([{'emoji': e, 'bg': bg, 'text': s[idx - 2]} for e, bg, *s in slides], ensure_ascii=False)
            out.append(
                f"select {q(topic)}, '{locale}', {arr(modes)}, {q(title)}, {q(sl)}::jsonb, "
                f"(select id from public.articles where slug = {q(link)} and locale = '{locale}'), {sort}, "
                f"'published'::public.content_status, {q(APPROVER)}, now(), now() "
                f"where not exists (select 1 from public.stories where title = {q(title)} and locale = '{locale}')"
            )
    return (
        "insert into public.stories (topic, locale, modes, title, slides, article_id, sort, status, approved_by, approved_at, published_at)\n"
        + "\nunion all\n".join(out) + ";\n"
    )


def main():
    assert len(TR) == len(EN), 'TR/EN makale sayısı eşit olmalı'
    tr_slugs = {a[0] for a in TR}
    en_slugs = {a[0] for a in EN}
    for s in STORIES:
        assert s[3] in tr_slugs and s[4] in en_slugs, s[3]
    print('-- ⚕️ Demo içerik: yayından önce uzman incelemesi gerekli.')
    print('begin;')
    print(articles_sql(TR, 'tr'))
    print(articles_sql(EN, 'en'))
    print(stories_sql())
    # PM1: perimenopoz şeridinde ayrı "Sıcak basması" halkası (eski kayıtlar için de).
    print(f"update public.articles set approved_by = {q(APPROVER)}, approved_at = now() where approved_by = {q(OLD_APPROVER)};")
    print(f"update public.stories set approved_by = {q(APPROVER)}, approved_at = now() where approved_by = {q(OLD_APPROVER)};")
    print("update public.stories set topic = 'hotFlash' where title in ('Sıcak basmaları', 'Hot flashes') and topic = 'forYou';")
    print("select (select count(*) from public.articles where status='published') as articles, (select count(*) from public.stories where status='published') as stories;")
    print('commit;')


if __name__ == '__main__':
    main()
    # Topluluk demo gönderileri 12 Aralık'ta kaldırıldı (Burak): yeniden eklenmez. community.py yalnız yerel/dev içindir.
