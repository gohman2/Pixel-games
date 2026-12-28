import java.util.Properties

plugins {
    id("com.android.application")
}

// Данные ключа подписи: google-play-key+pass/keystore.properties или keystore.properties в корне.
// storeFile указывается относительно папки, где лежит keystore.properties.
// Файл и сам ключ в git не попадают (см. .gitignore). Образец: keystore.properties.example
val keystoreFile = listOf("google-play-key+pass/keystore.properties", "keystore.properties")
    .map { rootProject.file(it) }.firstOrNull { it.exists() }
val keystoreProps = Properties().apply {
    keystoreFile?.inputStream()?.use { load(it) }
}

android {
    namespace = "com.softbrewer.pixelshelf"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.softbrewer.pixelshelf"
        minSdk = 24
        targetSdk = 36
        versionCode = 4
        versionName = "1.2"
    }

    signingConfigs {
        create("release") {
            if (keystoreProps.isNotEmpty()) {
                storeFile = keystoreFile!!.parentFile.resolve(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keystoreProps.isNotEmpty()) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        // шрифты и картинки уже сжаты, а без сжатия WebView читает их быстрее
        noCompress += listOf("woff2", "jpg")
    }
}
