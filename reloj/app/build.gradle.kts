plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// El número de versión lo pone la Action (número de compilación) para que cada APK se instale encima del anterior.
val numeroVersion = (System.getenv("NUMERO_VERSION") ?: "1").toInt()

android {
    namespace = "io.github.nachobaru.seminarium.reloj"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.nachobaru.seminarium.reloj"
        minSdk = 30          // Wear OS 3 o posterior (Galaxy Watch 4 en adelante)
        targetSdk = 34
        versionCode = numeroVersion
        versionName = "1.$numeroVersion"
    }

    // Firma fija (reloj/firma/): así cada APK nuevo se instala encima del anterior sin desinstalar.
    // Solo sirve para esta app instalada a mano; no es la llave de nada más.
    signingConfigs {
        create("seminarium") {
            storeFile = rootProject.file("firma/seminarium-reloj.jks")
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
            signingConfig = signingConfigs.getByName("seminarium")
        }
        debug {
            signingConfig = signingConfigs.getByName("seminarium")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { compose = true }
    testOptions { unitTests.isReturnDefaultValues = true }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui:1.7.6")
    implementation("androidx.wear.compose:compose-material:1.4.0")
    implementation("androidx.wear.compose:compose-foundation:1.4.0")
    implementation("androidx.wear.compose:compose-navigation:1.4.0")
    implementation("androidx.wear.tiles:tiles:1.4.1")
    implementation("androidx.wear.protolayout:protolayout:1.2.1")
    implementation("androidx.wear.protolayout:protolayout-material:1.2.1")
    implementation("androidx.wear.protolayout:protolayout-expression:1.2.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-guava:1.9.0")
    implementation("com.google.guava:guava:33.3.1-android")

    testImplementation("junit:junit:4.13.2")
}
