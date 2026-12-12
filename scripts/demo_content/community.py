"""Topluluk demo içeriği (dev): demo üyeler, gönderiler, yanıtlar, beğeniler.

Demo kullanıcılar giriş yapamaz (parola yok, e-posta .invalid) ve app_metadata.demo=true ile işaretlidir.
Kimlikler sabittir; betik tekrar çalıştırılabilir (on conflict do nothing).
⚕️ Gönderiler akran deneyimidir; tıbbi tavsiye vermez, gerektiğinde hekime yönlendirir.
"""
import uuid

NS = uuid.UUID('6f1c1b8e-6a51-4b6f-9a2e-1f6c9d0a7e11')
uid = lambda name: str(uuid.uuid5(NS, name))
q = lambda s: "'" + s.replace("'", "''") + "'"

USERS = ['mutlu_bulut_31', 'icten_deniz_16', 'gamze_adayi_24', 'pcos_savascisi', 'dongu_takipcisi', 'selin.anne', 'umut_isigi', 'sakin_deniz_42',
         'serin_nefes', 'gece_kusu_49', 'ela_ve_minik', 'zeynep_ay_27']

# (slug, yazar, saat önce, gövde, [(yanıtlayan, gövde)], beğeni sayısı)
POSTS = [
 ('preg_t3', 'mutlu_bulut_31', 168, 'Doğum çantasına neler koydunuz? Önerileriniz?\n36. haftadayım, listemi tamamlamak istiyorum. Unutulan ama çok lazım olan neler vardı?', [
   ('selin.anne', 'Uzun şarj kablosu! Prizler hep yatağa uzak oluyor 😅'),
   ('ela_ve_minik', 'Dudak nemlendirici ve kaymaz çorap. Bir de bebeğe hava durumuna uygun çıkış kıyafeti.'),
   ('zeynep_ay_27', 'Hastaneye neyin verildiğini önceden sorun, listem yarıya indi.')], 37),
 ('preg_t1', 'icten_deniz_16', 170, 'İlk trimester bulantısı için ne iyi geldi?\nSabahları çok zorlanıyorum, işe gitmeden önce bir şey yiyemiyorum.', [
   ('gamze_adayi_24', 'Yataktan kalkmadan önce birkaç kraker yemek bana çok iyi geldi.'),
   ('selin.anne', 'Az az ve sık yemek. Hiç sıvı tutamıyorsan doktoruna mutlaka söyle, tedavisi var.')], 22),
 ('preg_t2', 'gamze_adayi_24', 30, '24. haftada şeker yükleme testi yaptıran var mı?\nDoktorum önümüzdeki hafta istedi. Süreç nasıl geçti?', [
   ('umut_isigi', 'Ben 1 saatlik testi yaptım, şekerli içecek biraz ağır ama geçiyor. Yanına kitap al.'),
   ('zeynep_ay_27', 'Açlık durumunu doktorunla netleştir; benimkinde aç gitmem gerekiyordu.'),
   ('ela_ve_minik', 'Test sırasında çok yürümemem söylendi, oturup bekledim.')], 14),
 ('preg_t2', 'ela_ve_minik', 52, 'İlk tekmeleri hissettim! 🥹\n20. haftadayım, akşam uzanırken minik pıtırtılar gibi. Siz ne zaman hissetmiştiniz?', [
   ('icten_deniz_16', 'Ben 19. haftada, tam da böyle akşam uzanırken. Ne güzel!'),
   ('selin.anne', 'İlk gebeliğimde 22. haftayı bulmuştu, merak etme 💜')], 41),
 ('birth_prep', 'zeynep_ay_27', 75, 'Doğum planı yazdınız mı?\nHangi başlıkları eklemek gerekiyor, ebeyle mi konuştunuz?', [
   ('mutlu_bulut_31', 'Ağrı yönetimi tercihleri, ten tene temas ve emzirme başlıklarını yazdım; ebemle üzerinden geçtik.'),
   ('umut_isigi', 'Esnek tutmak önemli, her şey plana uymuyor ama konuşmuş olmak rahatlatıyor.')], 19),
 ('preg_t3', 'umut_isigi', 20, 'Gece sol yana yatmak çok zor geliyor 😴\nYastık önerisi olan var mı?', [
   ('ela_ve_minik', 'Dizlerin arasına yastık ve karnının altına küçük bir yastık. Hamile yastığı da işe yaradı.')], 11),
 ('peri_hot', 'serin_nefes', 26, 'Sıcak basmaları öğleden sonra yoğunlaşıyor\nKahveyi azaltınca fark ettim. Sizde tetikleyici ne?', [
   ('gece_kusu_49', 'Bende baharatlı yemek ve sıcak ortam. Katmanlı giyinmek çok işe yarıyor.'),
   ('sakin_deniz_42', 'Uygulamadaki serinleme nefesini deniyorum, 2 dakika gerçekten sakinleştiriyor.')], 28),
 ('peri_sleep', 'gece_kusu_49', 40, 'Gece terlemesi yüzünden 3 kez uyanıyorum\nOdayı serin tutuyorum ama yetmiyor. Neler denediniz?', [
   ('serin_nefes', 'Pamuklu, katmanlı nevresim ve başucunda su. Hekimime de danıştım, seçenekleri konuştuk.'),
   ('sakin_deniz_42', 'Akşam alkolü bırakınca belirgin azaldı bende.')], 17),
 ('peri_hrt', 'sakin_deniz_42', 96, 'Hormon tedavisine başlamadan önce neleri sordunuz?\nDoktor randevum var, soru listesi hazırlıyorum.', [
   ('serin_nefes', 'Ailedeki meme kanseri ve pıhtı öyküsünü, tedavinin süresini ve alternatifleri sordum.'),
   ('gece_kusu_49', 'Uygulamadaki raporu yazdırıp götürdüm, belirtilerimi göstermek kolay oldu.')], 23),
 ('peri', 'serin_nefes', 120, 'Reglim 3 aydır gelmiyor, normal mi?\n47 yaşındayım, perimenopozda olduğumu düşünüyorum.', [
   ('sakin_deniz_42', 'Perimenopozda atlamalar sık ama bir kez hekimine göstermen iyi olur, gebelik testini de unutma.')], 12),
 ('pcos', 'pcos_savascisi', 18, 'PCOS\'ta inositol kullanan var mı?\nDoktorum önerdi ama deneyimlerinizi merak ediyorum.', [
   ('dongu_takipcisi', 'Ben 4 aydır kullanıyorum, döngülerim biraz düzenlendi. Dozu doktorumla belirledik.'),
   ('icten_deniz_16', 'Herkeste farklı oluyor, kan değerlerini takip ettirmek önemli.')], 31),
 ('pcos', 'dongu_takipcisi', 60, 'Tahmin aralığı özelliği çok iyi olmuş\nArtık "belirsiz" yerine bir aralık görüyorum, içim rahatladı.', [
   ('pcos_savascisi', 'Aynen! Aralık bitince test önerisi de mantıklı.')], 26),
 ('endo', 'umut_isigi', 140, 'Endometriozis tanısı ne kadar sürdü?\nYıllarca "normal ağrı" dendi. Şimdi tedaviye başlıyorum.', [
   ('dongu_takipcisi', 'Benimki 6 yıl sürdü. Ağrı günlüğü tutmak doktora anlatmamı çok kolaylaştırdı.'),
   ('pcos_savascisi', 'Ağrı kesicilere rağmen günlük hayatı durduran ağrı normal değil, iyi ki takip etmişsin 💜')], 34),
 ('pms', 'icten_deniz_16', 34, 'PMS döneminde tatlı krizine ne yapıyorsunuz? 🍫\nBir hafta boyunca her şeye saldırıyorum.', [
   ('gamze_adayi_24', 'Bitter çikolata ve yürüyüş. Uyku düzenim bozulunca çok daha kötü oluyor.')], 15),
 ('cycle', 'dongu_takipcisi', 10, 'Regl gecikmesi 10 gün oldu, testler negatif — siz ne yaptınız?\nStres dönemimdeyim, bekleyeyim mi?', [
   ('sakin_deniz_42', 'Bende stresli dönemlerde 1-2 hafta kayma oluyor. Birkaç gün sonra tekrar test ettim.'),
   ('pcos_savascisi', '3 ayı geçerse ya da ağrı/kanama olursa hekime git derim.')], 18),
 ('wellbeing', 'selin.anne', 80, 'Kendinize ayırdığınız 10 dakika ne?\nYeni anne olarak kendime vakit bulamıyorum, küçük öneriler arıyorum.', [
   ('serin_nefes', 'Sabah ilk kahveyi pencere önünde, telefonsuz içmek 🌿'),
   ('ela_ve_minik', 'Duş sonrası 5 dakika nefes egzersizi.')], 29),
]


def sql(tx: bool = True):
    from community_more import POSTS_MORE, USERS_MORE  # noqa: E402
    users = USERS + USERS_MORE
    posts = POSTS + [(g, a, h, b, r, l) for (g, a, h, b, r, l) in POSTS_MORE]
    out = ['-- Topluluk başlangıç sohbetleri'] + (['begin;'] if tx else [])
    for u in users:
        i = uid(u)
        out.append(
            "insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) "
            f"values ('00000000-0000-0000-0000-000000000000', '{i}', 'authenticated', 'authenticated', {q(u.replace('.', '_') + '@demo.femmecare.invalid')}, '', now(), now(), now(), "
            "'{\"provider\":\"email\",\"providers\":[\"email\"],\"demo\":true}'::jsonb, '{}'::jsonb) on conflict (id) do nothing;")
        out.append(f"insert into public.community_members (user_id, alias, approved_count) values ('{i}', {q(u)}, 5) on conflict do nothing;")
    for n, (slug, author, hours, body, replies, likes) in enumerate(posts):
        # İlk paket eski kimliklerle (post-0..), ikinci paket ayrı ad alanıyla.
        pid = uid(f'post-{n}') if n < len(POSTS) else uid(f'post2-{n - len(POSTS)}')
        out.append(
            "insert into public.posts (id, group_id, author_id, body, status, reply_count, like_count, created_at) "
            f"select '{pid}', g.id, '{uid(author)}', {q(body)}, 'published', {len(replies)}, {likes}, now() - interval '{hours} hours' "
            f"from public.community_groups g where g.slug = {q(slug)} on conflict (id) do nothing;")
        for m, (who, text) in enumerate(replies):
            out.append(
                "insert into public.replies (id, post_id, author_id, body, status, created_at) "
                f"select '{uid(f'reply-{n}-{m}') if n < len(POSTS) else uid(f'reply2-{n - len(POSTS)}-{m}')}', '{pid}', '{uid(who)}', {q(text)}, 'published', now() - interval '{max(1, hours - 2 * (m + 1))} hours' "
                f"where exists (select 1 from public.posts where id = '{pid}') on conflict (id) do nothing;")
        likers = [x for x in users if x != author][: min(len(users) - 1, max(1, likes // 3))]
        for who in likers:
            out.append(f"insert into public.post_likes (post_id, user_id) select '{pid}', '{uid(who)}' where exists (select 1 from public.posts where id = '{pid}') on conflict do nothing;")
    if tx:
        out.append("select count(*) as demo_posts from public.posts p join auth.users u on u.id = p.author_id where (u.raw_app_meta_data->>'demo')::boolean;")
    if tx:
        out.append('commit;')
    return '\n'.join(out)


if __name__ == '__main__':
    print(sql())
