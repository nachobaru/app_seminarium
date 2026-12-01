plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// El número de versión lo pone la Action (número de compilación) para que cada APK se instale encima del anterior.
val numeroVersion = (System.getenv("NUMERO_VERSION") ?: "1").toInt()

// La firma: en la Action sale del secreto FIRMA_ANDROID (el .jks en base64), que nunca se sube al repositorio.
// Sin él (compilar en otra rama o en el PC) se firma con la llave de depuración, que no sirve para actualizar la app instalada.
val firma: File? = System.getenv("FIRMA_ANDROID_JKS")?.let { file(it) }?.takeIf { it.exists() }

android {
    namespace = "io.github.nachobaru.seminarium"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.nachobaru.seminarium"
        minSdk = 26          // Android 8 o posterior
        targetSdk = 34
        versionCode = numeroVersion
        versionName = "1.$numeroVersion"
    }

    signingConfigs {
        if (firma != null) create("seminarium") {
            storeFile = firma
            storePassword = "seminarium"
            keyAlias = "seminarium"
            keyPassword = "seminarium"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = if (firma != null) signingConfigs.getByName("seminarium") else signingConfigs.getByName("debug")
        }
    }

    // Lo que se calcula igual que en la web (tareas, liturgia, lavadoras) se comparte con la app del reloj:
    // un solo sitio que mantener si cambia el formato de los datos.
    sourceSets["main"].java.srcDir("../../reloj/app/src/main/java/io/github/nachobaru/seminarium/reloj/datos")

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { buildConfig = true }
    testOptions { unitTests.isReturnDefaultValues = true }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    testImplementation("junit:junit:4.13.2")
}
