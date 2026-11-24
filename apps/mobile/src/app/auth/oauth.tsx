import { Redirect } from 'expo-router';

/**
 * OAuth dönüş adresi (femmecare(-dev)://auth/oauth). Oturum, açılan tarayıcı
 * oturumunun sonucundan socialAuth.ts içinde kurulur; bu ekran yalnızca
 * uygulama doğrudan bu adresle açılırsa boş ekran kalmasın diye var.
 */
export default function OAuthReturn() {
  return <Redirect href="/today" />;
}
