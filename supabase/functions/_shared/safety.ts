/**
 * Kriz ifadesi algılama — veritabanındaki community_screen ile aynı liste.
 * ⚕️ Liste ve güvenlik yanıtı ruh sağlığı uzmanına onaylatılmalı.
 */
const CRISIS =
  /(intihar|kendimi öldür|kendimi oldur|yaşamak istemiyorum|yasamak istemiyorum|ölmek istiyorum|olmek istiyorum|kendime zarar|canıma kıy|canima kiy|hayatıma son|suicide|kill myself|want to die|end my life|self[- ]?harm|hurt myself)/i;

export const isCrisis = (text: string) => CRISIS.test(text.toLocaleLowerCase('tr'));

export const SAFETY_REPLY: Record<'tr' | 'en', string> = {
  tr:
    'Bunu benimle paylaştığın için teşekkür ederim. Şu an yaşadıkların çok ağır olabilir ve yalnız değilsin. ' +
    'Kendine zarar verme düşüncen varsa ya da kendini güvende hissetmiyorsan lütfen hemen 112 Acil Çağrı Merkezi’ni ara. ' +
    'Güvendiğin birine, bir yakınına ya da bir ruh sağlığı uzmanına ulaşmak da çok değerli. Ben bir yapay zekâyım; ' +
    'bu konuda sana gerçek bir insanın desteği gerekiyor.',
  en:
    'Thank you for telling me. What you are going through sounds really heavy, and you are not alone. ' +
    'If you are thinking about harming yourself or don’t feel safe, please call your local emergency number right now (112 in Türkiye, 911 in the US, 999 in the UK). ' +
    'Reaching out to someone you trust or a mental health professional can help too. I am an AI, and you deserve support from a real person.',
};

/**
 * Gebelikte ağrı/kanama/sıvı/hareket azalması: model yanıtından ÖNCE sabit kırmızı bayrak notu eklenir.
 * ⚕️ Metin jinekolog onayına tabidir (FemmeCare hekim onayı kaydı).
 */
const PREG_RED =
  /(kanama|lekelenme|kan geldi|kramp|sancı|sanci|kasılma|kasilma|karın ağrı|karin agri|kasık|kasik|ağrı|agri|su geldi|sıvı|sivi|su kesesi|hareket azal|kıpırdamıyor|kipirdamiyor|bleed|spotting|cramp|pain|contraction|fluid|leak|less movement|not moving)/i;

export const isPregRedFlag = (text: string) => PREG_RED.test(text.toLocaleLowerCase('tr'));

export const PREG_RED_NOTE: Record<'tr' | 'en', string> = {
  tr:
    '⚠️ Gebelikte kanama, kramp ya da karın ağrısı, sıvı gelmesi, şiddetli baş ağrısı veya bebek hareketlerinde azalma olursa beklemeden hekimini, doğumhaneyi ya da 112\'yi ara. Aşağıdaki bilgiler genel bilgidir, muayenenin yerini tutmaz.',
  en:
    '⚠️ In pregnancy, bleeding, cramping or abdominal pain, leaking fluid, a severe headache or fewer baby movements mean contacting your doctor, maternity unit or emergency services right away. The information below is general and does not replace an exam.',
};
