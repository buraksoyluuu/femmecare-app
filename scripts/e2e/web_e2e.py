"""
FemmeCare web uçtan uca testi (son kullanıcı gözüyle).

Mobil görünümde (390x844, tr-TR) yeni bir kullanıcı olarak tüm ana akışları ve butonları dener; her adım için
OK/FAIL, ekrandaki metnin özeti, okunabilirlik (12.5px altı yazı) ve dokunma alanı (<40px) ölçümleri,
konsol hataları ve 4xx/5xx istekleri yazdırılır. Sonunda test hesabı uygulamanın kendi "hesabımı sil" akışıyla silinir.

Kullanım: python3 web_e2e.py http://localhost:8081
"""
import json
import re
import sys
import time

from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://localhost:8081'
results: list[tuple[str, bool, str]] = []
console_errors: list[str] = []
bad_requests: list[str] = []

AUDIT_JS = r"""
() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && r.bottom > 0 && r.top < innerHeight * 3; };
  const small = []; const taps = [];
  for (const el of document.querySelectorAll('div[dir="auto"], span')) {
    if (!vis(el) || !el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12.5) small.push(`${fs}px:${el.textContent.trim().slice(0, 30)}`);
  }
  for (const el of document.querySelectorAll('[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="tab"],button')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    if ((r.height < 40 || r.width < 40) && el.textContent.trim()) taps.push(`${Math.round(r.width)}x${Math.round(r.height)}:${el.textContent.trim().slice(0, 24)}`);
  }
  return { small: small.slice(0, 12), smallCount: small.length, taps: taps.slice(0, 12), tapCount: taps.length,
           text: document.body.innerText.replace(/[\ud800-\udfff]/g, '').replace(/\s+/g, ' ').slice(0, 420) };
}
"""


def log(name: str, ok: bool, info: str = '') -> None:
    results.append((name, ok, info))
    print(f"{'OK  ' if ok else 'FAIL'} | {name}{' | ' + info if info else ''}", flush=True)


def audit(page, name: str) -> None:
    try:
        a = page.evaluate(AUDIT_JS)
        print(f"  ── [{name}] ekran: {a['text']}".encode('utf-8', 'replace').decode('utf-8'))
        if a['smallCount']:
            print(f"  ── [{name}] küçük yazı ({a['smallCount']}): {a['small']}".encode('utf-8', 'replace').decode('utf-8'))
        if a['tapCount']:
            print(f"  ── [{name}] küçük dokunma alanı ({a['tapCount']}): {a['taps']}".encode('utf-8', 'replace').decode('utf-8'))
    except Exception as e:  # noqa: BLE001
        print(f"  ── [{name}] denetim yapılamadı: {e}")


def tap(page, text: str, *, exact: bool = False, timeout: int = 8000, nth: int = 0) -> bool:
    try:
        # Yığındaki gizli (önceki) ekranlar da DOM'da kalır: yalnızca görünür eşleşmeler.
        loc = page.get_by_text(text, exact=exact).locator('visible=true')
        loc.nth(nth).wait_for(state='visible', timeout=timeout)
        loc.nth(nth).click()
        page.wait_for_timeout(700)
        return True
    except PWTimeout:
        return False


def tap_tid(page, tid: str, timeout: int = 8000) -> bool:
    try:
        loc = page.get_by_test_id(tid).locator('visible=true')
        loc.first.wait_for(state='visible', timeout=timeout)
        loc.first.click()
        page.wait_for_timeout(600)
        return True
    except PWTimeout:
        return False


def step(page, name: str, fn) -> bool:
    try:
        ok = fn()
        ok = True if ok is None else bool(ok)
    except Exception as e:  # noqa: BLE001
        ok = False
        log(name, False, f'istisna: {str(e)[:160]}')
        audit(page, name)
        return False
    log(name, ok)
    audit(page, name)
    return ok


def visible(page, text: str, timeout: int = 6000) -> bool:
    try:
        page.get_by_text(text).locator('visible=true').first.wait_for(state='visible', timeout=timeout)
        return True
    except PWTimeout:
        return False


def go(page, path: str) -> None:
    page.goto(BASE + path)
    page.wait_for_timeout(2200)


def run() -> int:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, locale='tr-TR', timezone_id='Europe/Istanbul',
                                  device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        page.on('console', lambda m: m.type == 'error' and console_errors.append(m.text[:200]))
        page.on('response', lambda r: r.status >= 400 and bad_requests.append(f'{r.status} {r.url[:120]}'))
        page.set_default_timeout(10000)

        # ── Onboarding (B-28/B-29: önce sorular, en sonda açık rıza) ──
        page.goto(BASE + '/')
        page.wait_for_timeout(3500)
        step(page, 'Açılış → tanışma (Luna)', lambda: visible(page, 'Başlayalım', 12000))
        step(page, 'Başlayalım → ad sorusu (onam ilk ekran değil)', lambda: tap(page, 'Başlayalım') and visible(page, 'Sana nasıl hitap edeyim?'))
        def name():
            page.get_by_test_id('name-input').locator('visible=true').first.fill('Deneme')
            return tap(page, 'Devam', exact=True)
        step(page, 'Ad gir → Devam', name)
        step(page, 'Amaç: Regl döngümü takip etmek', lambda: tap_tid(page, 'goal-cycle') and tap(page, 'Devam', exact=True))
        def last_period():
            d = time.strftime('%Y-%m-%d', time.localtime(time.time() - 12 * 86400))
            page.locator('input[type="date"] >> visible=true').first.fill(d)
            page.wait_for_timeout(400)
            return tap(page, 'Devam', exact=True)
        step(page, 'Son regl tarihi (12 gün önce)', last_period)
        step(page, 'Döngü/regl süresi → Devam', lambda: tap(page, 'Devam', exact=True))
        step(page, 'Bildirim adımı → Şimdi değil', lambda: tap(page, 'Şimdi değil', exact=True))
        def consent():
            ok = visible(page, 'Planın hazır, son bir adım')
            for label in ['KVKK Aydınlatma Metni’ni okudum', 'Sağlık verilerimin işlenmesine', '18 yaşından büyüğüm']:
                ok = tap(page, label) and ok
            return ok and tap(page, 'Devam', exact=True)
        step(page, 'Açık rıza (sonda) → 3 onay → Devam', consent)
        step(page, 'Plan hazır → Devam', lambda: visible(page, 'Planın hazır', 15000) and tap(page, 'Devam', exact=True))
        step(page, 'Hesap ekranı: Google güven notu görünür', lambda: visible(page, 'supabase.co'))
        step(page, 'Hesapsız devam et → Bugün', lambda: tap(page, 'Şimdilik hesapsız devam et'))

        # ── Bugün + tur ──
        def tour():
            n = 0
            while n < 6 and (tap(page, 'Devam', exact=True, timeout=2500) or False):
                n += 1
            tap(page, 'Başlayalım', exact=True, timeout=2500)
            return True
        step(page, 'İlk giriş turu (4 adım)', tour)
        step(page, 'Bugün: ana kart en üstte, Bugünü kaydet butonu', lambda: visible(page, 'Bugünü kaydet'))
        step(page, 'Hızlı kayıt kutusu (dokun)', lambda: page.locator('[data-testid^="quick-"] >> visible=true').first.click() or True)
        def log_flow():
            if not tap(page, 'Kaydı tamamla', timeout=4000) and not tap(page, 'Bugünü kaydet', timeout=4000):
                return False
            page.wait_for_timeout(1500)
            ok = tap(page, 'Kaydet', timeout=6000)
            page.wait_for_timeout(2500)
            return ok
        step(page, 'Kayıt ekranı → Kaydet', log_flow)
        step(page, 'Seri kutlaması (1. gün kilometre taşı) kapat', lambda: tap(page, 'Devam', timeout=4000) or tap(page, 'Harika', timeout=2000) or tap(page, 'Kapat', timeout=2000) or True)
        go(page, '/today')
        audit(page, 'Bugün (kayıt sonrası)')

        # ── Sekmeler (B-34: sabit adlar) ──
        for tab in ['Takvim', 'Topluluk', 'Rahatla', 'Profil', 'Bugün']:
            step(page, f'Sekme: {tab}', lambda tab=tab: tap(page, tab, exact=True, nth=0) or tap(page, tab, exact=True, nth=1))

        # ── Topluluk ──
        go(page, '/community')
        # Başlangıç sohbetleri: eski "Örnek paylaşım · FemmeCare ekibi" etiketi yok, küçük "Başlangıç sohbeti" rozeti var.
        step(page, 'Topluluk: başlangıç sohbetleri', lambda: visible(page, 'Başlangıç sohbeti', 8000) and not visible(page, 'Örnek paylaşım', 1500))
        def open_post():
            page.get_by_text('Başlangıç sohbeti').locator('visible=true').first.click()
            page.wait_for_timeout(2000)
            return visible(page, 'Şikâyet et', 5000) or visible(page, 'Bildir', 3000)
        step(page, 'Gönderi detayı: yanıtlar + Şikâyet', open_post)

        # ── Profil, Ayarlar, Yasal (B-40) ──
        go(page, '/profile')
        step(page, 'Profil: mod tek satır + Değiştir', lambda: visible(page, 'Değiştir'))
        step(page, 'Profil → Ayarlar', lambda: tap(page, 'Ayarlar', exact=False) and visible(page, 'Dil'))
        page.go_back(); page.wait_for_timeout(1200)
        step(page, 'Profil → Yasal ve gizlilik', lambda: tap(page, 'Yasal ve gizlilik') and visible(page, 'Gizlilik'))
        page.go_back(); page.wait_for_timeout(1200)

        # ── Dolap (B-38), Ödüller (B-32), Paywall (B-37), Rapor, Makaleler, Luna ──
        go(page, '/avatar')
        step(page, 'Dolap: Aksesuar → Fiyonk giydir', lambda: tap(page, 'Fiyonk') and visible(page, 'Giyiyor'))
        step(page, 'Dolap: Renk sekmesi → Nane (ilk kayıtla açık)', lambda: tap(page, 'Renk', exact=True) and tap(page, 'Nane', exact=True) and not visible(page, 'İlk kaydınla açılır', 1500))
        step(page, 'Dolap: Arka plan → Lavanta + Kaydet + bildirim', lambda: tap(page, 'Arka plan', exact=True) and tap(page, 'Lavanta', exact=True) and tap(page, 'Kaydet', exact=True) and visible(page, 'görünümü kaydedildi', 5000))
        go(page, '/rewards')
        step(page, 'Ödüller: sıradaki ödül kartı', lambda: visible(page, 'SIRADAKİ ÖDÜLÜN'))
        go(page, '/paywall')
        step(page, 'Paywall: ilk 4 madde + Tümünü gör', lambda: tap(page, 'Tümünü gör') and visible(page, 'Perimenopoz analizi'))
        step(page, 'Paywall: Şimdi değil', lambda: tap(page, 'Şimdi değil', exact=True))
        go(page, '/report')
        step(page, 'Döngü karnesi açılır', lambda: visible(page, 'Karne', 6000) or visible(page, 'rapor', 3000))
        go(page, '/articles')
        step(page, 'Makaleler listesi → makale aç', lambda: tap(page, 'Döngünün 4 evresi') and visible(page, 'Menstruasyon', 6000))
        go(page, '/calendar')
        step(page, 'Takvim: grafik/boş durum metni', lambda: visible(page, 'grafiğin', 4000) or visible(page, 'Döngü', 4000))
        go(page, '/luna')
        step(page, 'Luna: kişisel öneriler + kategori sekmeleri', lambda: visible(page, 'Senin için', 8000) and visible(page, 'Tahmini yumurtlama dönemindesin', 3000) and (tap(page, 'Kabul ediyorum, devam et', timeout=3000) or True) and tap(page, 'Beslenme', exact=True) and visible(page, 'Magnezyum', 3000))
        go(page, '/settings/notifications')
        step(page, 'Bildirim ayarları', lambda: visible(page, 'Bildirim', 6000))

        # ── Temizlik: test hesabını uygulamanın kendi akışıyla sil ──
        go(page, '/profile')
        page.mouse.wheel(0, 4000); page.wait_for_timeout(600)
        step(page, 'Hesabımı ve verilerimi sil → onay penceresi', lambda: tap(page, 'Hesabımı ve verilerimi sil') and visible(page, 'Kalıcı olarak sil'))
        step(page, 'Kalıcı olarak sil', lambda: tap(page, 'Kalıcı olarak sil', exact=True))
        page.wait_for_timeout(6000)
        step(page, 'Silme sonrası yeniden karşılama', lambda: visible(page, 'Başlayalım', 20000) or visible(page, 'Ben Luna', 3000))

        browser.close()

    print('\n=== Konsol hataları (ilk 15) ===')
    for e in sorted(set(console_errors))[:15]:
        print(' -', e)
    print('=== 4xx/5xx istekler (ilk 15) ===')
    for r in sorted(set(bad_requests))[:15]:
        print(' -', r)
    fails = [r for r in results if not r[1]]
    print(f'\nÖZET: {len(results) - len(fails)}/{len(results)} adım başarılı')
    print(json.dumps([r[0] for r in fails], ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(run())
