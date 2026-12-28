import java.util.Properties

plugins {
    id("com.android.application")
}

// Данные ключа подписи лежат в keystore.properties рядом с этим репозиторием.
// Файл и сам ключ в git не попадают (см. .gitignore). Образец: keystore.properties.example
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.softbrewer.pixelshelf"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.softbrewer.pixelshelf"
        minSdk = 24
        targetSdk = 36
        versionCode = 2
        versionName = "1.1"
    }

    signingConfigs {
        create("release") {
            if (keystoreProps.isNotEmpty()) {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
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
