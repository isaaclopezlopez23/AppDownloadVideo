plugins {
    id("com.android.application")
}

// Firma propia opcional (para actualizar la app sin desinstalar entre compilaciones de CI).
// Si no se definen estas variables de entorno, la release se firma con la clave debug local.
val ksFile: String? = System.getenv("KEYSTORE_FILE")

android {
    namespace = "app.epya.estudio"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.epya.estudio"
        minSdk = 24
        targetSdk = 35
        // En CI se usa el número de ejecución para que cada APK sea una versión más nueva.
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("VERSION_CODE") ?: "0")
    }

    signingConfigs {
        if (ksFile != null && file(ksFile).exists()) {
            create("propia") {
                storeFile = file(ksFile)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("propia") ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}
