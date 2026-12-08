package app.otlog

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** AES-256-GCM encrypted storage; the key lives in the Android Keystore and never leaves it. */
object Vault {
    private const val ALIAS = "otlog_vault"

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        kg.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return kg.generateKey()
    }

    private fun file(c: Context) = File(c.filesDir, "vault.bin")

    @Synchronized
    fun get(c: Context): String? {
        val f = file(c)
        if (!f.exists()) return null
        return try {
            val b = f.readBytes()
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, b, 0, 12))
            String(cipher.doFinal(b, 12, b.size - 12), Charsets.UTF_8)
        } catch (e: Exception) { null }
    }

    @Synchronized
    fun set(c: Context, text: String) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val out = cipher.iv + cipher.doFinal(text.toByteArray(Charsets.UTF_8))
        val tmp = File(c.filesDir, "vault.tmp")
        tmp.writeBytes(out)
        val f = file(c)
        if (f.exists()) f.copyTo(File(c.filesDir, "vault.prev"), overwrite = true)
        tmp.renameTo(f)
    }

    /** same encryption, separate named file (used for the AI key) */
    @Synchronized
    fun getF(c: Context, name: String): String? {
        val f = File(c.filesDir, "$name.bin"); if (!f.exists()) return null
        return try { val b = f.readBytes(); val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, b, 0, 12)); String(cipher.doFinal(b, 12, b.size - 12), Charsets.UTF_8) } catch (e: Exception) { null }
    }
    @Synchronized
    fun setF(c: Context, name: String, text: String) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding"); cipher.init(Cipher.ENCRYPT_MODE, key())
        File(c.filesDir, "$name.bin").writeBytes(cipher.iv + cipher.doFinal(text.toByteArray(Charsets.UTF_8)))
    }
}
