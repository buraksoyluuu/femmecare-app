package expo.modules.googleid

import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.launch

/**
 * Google ile giriş — Android Credential Manager (sistem hesap seçicisi; alan adı görünmez).
 * nonce: SHA-256(raw) hex; Supabase signInWithIdToken ham nonce ile doğrular.
 */
class GoogleIdModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoogleId")

    AsyncFunction("signIn") { serverClientId: String, nonce: String, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.reject("E_NO_ACTIVITY", "No current activity", null)
        return@AsyncFunction
      }
      val option = GetSignInWithGoogleOption.Builder(serverClientId).setNonce(nonce).build()
      val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
      val manager = CredentialManager.create(activity)
      appContext.mainQueue.launch {
        try {
          val result = manager.getCredential(activity, request)
          val cred = result.credential
          if (cred is CustomCredential && cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
            val g = GoogleIdTokenCredential.createFrom(cred.data)
            promise.resolve(mapOf("idToken" to g.idToken, "givenName" to g.givenName))
          } else {
            promise.reject("E_TYPE", "Unexpected credential type", null)
          }
        } catch (e: GetCredentialCancellationException) {
          promise.reject("E_CANCELLED", "Cancelled", e)
        } catch (e: NoCredentialException) {
          promise.reject("E_NO_CREDENTIAL", e.message ?: "No credential", e)
        } catch (e: Exception) {
          promise.reject("E_FAILED", e.message ?: "Google sign-in failed", e)
        }
      }
    }
  }
}
