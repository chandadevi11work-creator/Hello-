
# Android Video Vault - Source Code (Kotlin & Jetpack Compose)

## 1. Dependencies (build.gradle)
```gradle
dependencies {
    // Jetpack Compose
    implementation "androidx.compose.ui:ui:1.5.4"
    implementation "androidx.compose.material3:material3:1.1.2"
    
    // Navigation
    implementation "androidx.navigation:navigation-compose:2.7.5"
    
    // Security/Crypto (AES-256)
    implementation "androidx.security:security-crypto:1.1.0-alpha06"
    
    // Media3 (ExoPlayer successor)
    implementation "androidx.media3:media3-exoplayer:1.2.0"
    implementation "androidx.media3:media3-ui:1.2.0"
}
```

## 2. Encryption Helper (AES-256 GCM)
```kotlin
package com.vault.secure

import android.content.Context
import androidx.security.crypto.EncryptedFile
import androidx.security.crypto.MasterKeys
import java.io.File

class EncryptionHelper(private val context: Context) {
    private val masterKeyAlias = MasterKeys.getOrCreate(MasterKeys.AES256_GCM_SPEC)

    fun encryptVideo(sourceFile: File, targetFileName: String): File {
        val targetFile = File(context.filesDir, targetFileName) // Private storage
        val encryptedFile = EncryptedFile.Builder(
            targetFile,
            context,
            masterKeyAlias,
            EncryptedFile.FileEncryptionScheme.AES256_GCM_HKDF_4KB
        ).build()

        encryptedFile.openFileOutput().use { output ->
            sourceFile.inputStream().use { input ->
                input.copyTo(output)
            }
        }
        return targetFile
    }

    fun getDecryptedStream(fileName: String) = EncryptedFile.Builder(
        File(context.filesDir, fileName),
        context,
        masterKeyAlias,
        EncryptedFile.FileEncryptionScheme.AES256_GCM_HKDF_4KB
    ).build().openFileInput()
}
```

## 3. UI Implementation (MainActivity.kt)
```kotlin
@Composable
fun VideoVaultApp() {
    val navController = rememberNavController()
    var isUnlocked by remember { mutableStateOf(false) }

    if (!isUnlocked) {
        PinScreen(onSuccess = { isUnlocked = true })
    } else {
        VaultGallery(
            onVideoSelect = { video -> navController.navigate("player/${video.id}") }
        )
    }
}

@Composable
fun PinScreen(onSuccess: () -> Unit) {
    var pin by remember { mutableStateOf("") }
    Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.Center) {
        Text("Enter 4-Digit PIN", style = MaterialTheme.typography.headlineMedium)
        // Numeric keypad implementation here...
        if (pin == "1234") onSuccess()
    }
}
```

## 4. Permissions Handling
In Android 13 (API 33)+, use `READ_MEDIA_VIDEO`. Below that, use `READ_EXTERNAL_STORAGE`. 
Use `rememberLauncherForActivityResult` with `ActivityResultContracts.RequestPermission()` in Compose to handle the flow gracefully before opening the file picker.
