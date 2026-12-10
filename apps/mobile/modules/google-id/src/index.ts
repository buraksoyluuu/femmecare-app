import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type NativeGoogleId = {
  signIn(serverClientId: string, nonce: string): Promise<{ idToken: string; givenName?: string | null }>;
};

/** Android Credential Manager modülü (yalnızca native Android build'de var; yoksa null). */
export const GoogleId: NativeGoogleId | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<NativeGoogleId>('GoogleId') : null;
