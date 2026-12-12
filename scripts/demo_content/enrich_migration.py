"""12 Aralık içerik paketini migration SQL'i olarak üretir (topluluk + taslak makale/hikâye)."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import community  # noqa: E402
from articles_more import ARTICLES_MORE, STORIES_MORE  # noqa: E402

q = lambda s: "'" + s.replace("'", "''") + "'"
arr = lambda m: "'{" + ','.join(m) + "}'::public.tracking_mode[]"


def main():
    out = ['-- 12 Aralık: topluluk başlangıç sohbetleri geri + 40 yeni sohbet; 14 makale + 13 hikâye (TR/EN) TASLAK.',
           '-- ⚕️ Makale/hikâyeler hekim onayıyla yayına alınır (approved_by/approved_at/published_at + status).']
    out.append(community.sql(tx=False))
    for (s_tr, s_en, cat, modes, emoji, mins, tr, en) in ARTICLES_MORE:
        for slug, loc, (title, summary, body) in ((s_tr, 'tr', tr), (s_en, 'en', en)):
            out.append(
                'insert into public.articles (slug, locale, category, modes, title, summary, body, read_minutes, cover_emoji, status) values '
                f"({q(slug)}, '{loc}', {q(cat)}, {arr(modes)}, {q(title)}, {q(summary)}, {q(body.strip())}, {mins}, {q(emoji)}, 'draft') "
                'on conflict (slug, locale) do nothing;')
    for (topic, modes, sort, l_tr, l_en, t_tr, t_en, slides) in STORIES_MORE:
        for loc, title, link, idx in (('tr', t_tr, l_tr, 0), ('en', t_en, l_en, 1)):
            sl = json.dumps([{'emoji': e, 'bg': bg, 'text': (tr, en)[idx]} for e, bg, tr, en in slides], ensure_ascii=False)
            out.append(
                'insert into public.stories (topic, locale, modes, title, slides, article_id, sort, status) '
                f"select {q(topic)}, '{loc}', {arr(modes)}, {q(title)}, {q(sl)}::jsonb, "
                f"(select id from public.articles where slug = {q(link)} and locale = '{loc}'), {sort}, 'draft' "
                f"where not exists (select 1 from public.stories where title = {q(title)} and locale = '{loc}');")
    print('\n'.join(out))


if __name__ == '__main__':
    main()
